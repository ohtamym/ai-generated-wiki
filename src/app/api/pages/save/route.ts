import { NextResponse } from 'next/server'
import { createServerClient } from '@supabase/ssr'
import { cookies } from 'next/headers'
import { GeneratedPageContent } from '@/types'

/**
 * ページ保存APIエンドポイント
 *
 * POST /api/pages/save
 * Body: { keyword: string, content: GeneratedPageContent }
 *
 * 機能:
 * 1. 認証チェック
 * 2. pagesテーブルに新規ページを作成
 * 3. page_sectionsテーブルに5つのセクションを作成
 * 4. 作成したページIDを返す
 */
export async function POST(request: Request) {
  try {
    const body = await request.json()
    const { keyword, content } = body as { keyword: string; content: GeneratedPageContent }

    // バリデーション
    if (!keyword || typeof keyword !== 'string') {
      return NextResponse.json(
        { error: 'キーワードが必要です' },
        { status: 400 }
      )
    }

    if (!content || !content.title || !content.sections) {
      return NextResponse.json(
        { error: '生成されたコンテンツが不正です' },
        { status: 400 }
      )
    }

    // 必須セクションの確認
    const requiredSections = ['overview', 'biography', 'detail', 'related', 'references']
    for (const section of requiredSections) {
      if (!content.sections[section as keyof typeof content.sections]) {
        return NextResponse.json(
          { error: `セクション "${section}" が見つかりません` },
          { status: 400 }
        )
      }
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
      error: authError,
    } = await supabase.auth.getUser()

    if (authError || !user) {
      return NextResponse.json(
        { error: '認証が必要です。ログインしてください。' },
        { status: 401 }
      )
    }

    // キーワードの重複チェック（念のため再確認）
    const { data: existingPage } = await supabase
      .from('pages')
      .select('id, keyword')
      .eq('keyword', keyword.trim())
      .eq('is_deleted', false)
      .maybeSingle()

    if (existingPage) {
      return NextResponse.json(
        {
          error: 'このキーワードのページは既に存在します',
          existingPage,
        },
        { status: 409 }
      )
    }

    // トランザクション的な処理: ページを作成してからセクションを作成
    // 1. pagesテーブルに新規ページを作成
    const { data: newPage, error: pageError } = await supabase
      .from('pages')
      .insert({
        keyword: keyword.trim(),
        title: content.title,
        creator_id: user.id,
      })
      .select()
      .single()

    if (pageError || !newPage) {
      console.error('ページ作成エラー:', pageError)
      return NextResponse.json(
        { error: 'ページの作成に失敗しました' },
        { status: 500 }
      )
    }

    // 2. page_sectionsテーブルに5つのセクションを作成
    const sectionsToInsert = [
      {
        page_id: newPage.id,
        section_type: 'overview',
        content: content.sections.overview,
        order: 1,
      },
      {
        page_id: newPage.id,
        section_type: 'biography',
        content: content.sections.biography,
        order: 2,
      },
      {
        page_id: newPage.id,
        section_type: 'detail',
        content: content.sections.detail,
        order: 3,
      },
      {
        page_id: newPage.id,
        section_type: 'related',
        content: content.sections.related,
        order: 4,
      },
      {
        page_id: newPage.id,
        section_type: 'references',
        content: content.sections.references,
        order: 5,
      },
    ]

    const { error: sectionsError } = await supabase
      .from('page_sections')
      .insert(sectionsToInsert)

    if (sectionsError) {
      console.error('セクション作成エラー:', sectionsError)

      // セクション作成に失敗した場合、作成したページを削除（ロールバック）
      await supabase
        .from('pages')
        .delete()
        .eq('id', newPage.id)

      return NextResponse.json(
        { error: 'セクションの作成に失敗しました' },
        { status: 500 }
      )
    }

    // 成功レスポンス
    return NextResponse.json({
      success: true,
      page: {
        id: newPage.id,
        keyword: newPage.keyword,
        title: newPage.title,
      },
    })
  } catch (error) {
    console.error('ページ保存APIエラー:', error)
    return NextResponse.json(
      { error: error instanceof Error ? error.message : '予期しないエラーが発生しました' },
      { status: 500 }
    )
  }
}
