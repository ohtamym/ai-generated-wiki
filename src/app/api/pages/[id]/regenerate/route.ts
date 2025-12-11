import { NextResponse } from 'next/server'
import { createServerClient } from '@supabase/ssr'
import { cookies } from 'next/headers'
import { generateWikiPage } from '@/lib/gemini'

/**
 * ページ再生成APIエンドポイント
 *
 * POST /api/pages/:id/regenerate
 *
 * 機能:
 * 1. 認証チェック（作成者のみ）
 * 2. 既存のkeywordを使用してGemini APIで新しいコンテンツを生成
 * 3. 生成されたコンテンツを返却（データベースには保存しない）
 * 4. フロントエンドでプレビュー画面に遷移して編集→公開の流れ
 */
export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params

    // バリデーション: UUIDフォーマットチェック
    const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
    if (!uuidRegex.test(id)) {
      return NextResponse.json(
        { error: '無効なページIDです' },
        { status: 400 }
      )
    }

    // Supabase クライアントを作成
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

    // ページの存在確認と作成者チェック
    const { data: page, error: pageError } = await supabase
      .from('pages')
      .select('id, keyword, creator_id, is_deleted')
      .eq('id', id)
      .maybeSingle()

    if (pageError) {
      console.error('ページ取得エラー:', pageError)
      return NextResponse.json(
        { error: 'ページの取得に失敗しました' },
        { status: 500 }
      )
    }

    if (!page) {
      return NextResponse.json(
        { error: 'ページが見つかりません' },
        { status: 404 }
      )
    }

    // 削除済みページのチェック
    if (page.is_deleted) {
      return NextResponse.json(
        { error: 'このページは削除されています' },
        { status: 404 }
      )
    }

    // 作成者チェック
    if (page.creator_id !== user.id) {
      return NextResponse.json(
        { error: 'このページを再生成する権限がありません' },
        { status: 403 }
      )
    }

    // Gemini APIを使用してコンテンツを再生成
    console.log(`ページ再生成開始: keyword="${page.keyword}", pageId="${id}"`)
    const result = await generateWikiPage(page.keyword)

    // エラーチェック
    if (result.error || !result.content) {
      console.error('コンテンツ生成エラー:', result.error)
      return NextResponse.json(
        { error: result.error || 'コンテンツの生成に失敗しました' },
        { status: 500 }
      )
    }

    // 生成成功
    return NextResponse.json({
      success: true,
      keyword: page.keyword,
      content: result.content,
      pageId: id,
    })
  } catch (error) {
    console.error('ページ再生成APIエラー:', error)
    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : '予期しないエラーが発生しました',
      },
      { status: 500 }
    )
  }
}
