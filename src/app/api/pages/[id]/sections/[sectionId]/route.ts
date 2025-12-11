import { NextResponse } from 'next/server'
import { createServerClient } from '@supabase/ssr'
import { cookies } from 'next/headers'

/**
 * セクション編集APIエンドポイント
 *
 * PUT /api/pages/:id/sections/:sectionId
 *
 * 機能:
 * - セクションのコンテンツを更新
 * - 認証チェック（認証済みユーザーのみ編集可能）
 * - 編集履歴の記録
 * - ページのupdated_atを自動更新（トリガーで実行）
 */

interface UpdateSectionRequest {
  content: string
}

export async function PUT(
  request: Request,
  { params }: { params: Promise<{ id: string; sectionId: string }> }
) {
  try {
    const { id: pageId, sectionId } = await params
    const body: UpdateSectionRequest = await request.json()

    // バリデーション
    if (!body.content || typeof body.content !== 'string') {
      return NextResponse.json(
        { error: 'コンテンツが指定されていません' },
        { status: 400 }
      )
    }

    if (body.content.trim().length === 0) {
      return NextResponse.json(
        { error: 'コンテンツを入力してください' },
        { status: 400 }
      )
    }

    if (body.content.length > 10000) {
      return NextResponse.json(
        { error: 'コンテンツは10000文字以内で入力してください' },
        { status: 400 }
      )
    }

    // Supabase クライアントを作成（SSR対応）
    const cookieStore = await cookies()
    const supabase = createServerClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
      {
        cookies: {
          getAll() {
            return cookieStore.getAll()
          },
          setAll(cookiesToSet) {
            try {
              cookiesToSet.forEach(({ name, value, options }) =>
                cookieStore.set(name, value, options)
              )
            } catch {
              // Server Component内では set できないので無視
            }
          },
        },
      }
    )

    // 認証チェック
    const {
      data: { user },
    } = await supabase.auth.getUser()

    if (!user) {
      return NextResponse.json(
        { error: '認証が必要です' },
        { status: 401 }
      )
    }

    // セクションの存在確認と現在のコンテンツ取得
    const { data: currentSection, error: sectionError } = await supabase
      .from('page_sections')
      .select('id, content, page_id, section_type')
      .eq('id', sectionId)
      .eq('page_id', pageId)
      .maybeSingle()

    if (sectionError) {
      console.error('セクション取得エラー:', sectionError)
      return NextResponse.json(
        { error: 'セクションの取得に失敗しました' },
        { status: 500 }
      )
    }

    if (!currentSection) {
      return NextResponse.json(
        { error: 'セクションが見つかりません' },
        { status: 404 }
      )
    }

    // セクションを更新
    const { error: updateError } = await supabase
      .from('page_sections')
      .update({
        content: body.content.trim(),
      })
      .eq('id', sectionId)

    if (updateError) {
      console.error('セクション更新エラー:', updateError)
      return NextResponse.json(
        { error: 'セクションの更新に失敗しました' },
        { status: 500 }
      )
    }

    // 編集履歴を記録
    const { error: historyError } = await supabase
      .from('edit_history')
      .insert({
        page_id: pageId,
        section_id: sectionId,
        editor_id: user.id,
        edit_type: 'update',
        previous_content: currentSection.content,
        new_content: body.content.trim(),
      })

    if (historyError) {
      console.error('編集履歴記録エラー:', historyError)
      // 履歴記録は失敗してもセクション更新は成功とする
    }

    // 更新されたセクション情報を取得
    const { data: updatedSection, error: fetchError } = await supabase
      .from('page_sections')
      .select('id, page_id, section_type, content, order, updated_at')
      .eq('id', sectionId)
      .single()

    if (fetchError) {
      console.error('更新後のセクション取得エラー:', fetchError)
      return NextResponse.json(
        { error: '更新後のセクション取得に失敗しました' },
        { status: 500 }
      )
    }

    return NextResponse.json({
      success: true,
      section: updatedSection,
    })
  } catch (error) {
    console.error('セクション編集APIエラー:', error)
    return NextResponse.json(
      { error: error instanceof Error ? error.message : '予期しないエラーが発生しました' },
      { status: 500 }
    )
  }
}
