import { NextResponse } from 'next/server'
import { createServerClient } from '@supabase/ssr'
import { cookies } from 'next/headers'

/**
 * 検索APIエンドポイント
 *
 * GET /api/search?q=keyword&limit=10&offset=0
 *
 * 機能:
 * - ページタイトルとコンテンツを全文検索
 * - ページネーション対応（limit, offset）
 * - 作成者情報を含む
 * - 削除されていないページのみ対象
 */

interface SearchResult {
  id: string
  keyword: string
  title: string
  overview: string
  created_at: string
  view_count: number
  creator: {
    id: string
    username: string
    avatar_url: string | null
  }
}

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url)
    const query = searchParams.get('q') || ''
    const limit = parseInt(searchParams.get('limit') || '10', 10)
    const offset = parseInt(searchParams.get('offset') || '0', 10)

    // バリデーション
    if (query.trim().length === 0) {
      return NextResponse.json(
        { error: '検索キーワードを入力してください' },
        { status: 400 }
      )
    }

    if (query.length > 100) {
      return NextResponse.json(
        { error: '検索キーワードは100文字以内で入力してください' },
        { status: 400 }
      )
    }

    if (limit < 1 || limit > 100) {
      return NextResponse.json(
        { error: 'limitは1から100の範囲で指定してください' },
        { status: 400 }
      )
    }

    if (offset < 0) {
      return NextResponse.json(
        { error: 'offsetは0以上で指定してください' },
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

    // ページを検索（全文検索 + 部分一致検索のハイブリッド）
    const searchTerm = `%${query.trim()}%`

    // PostgreSQLの全文検索を使用してページとセクションを検索
    // 1. タイトルとキーワードによる部分一致検索（優先度高）
    // 2. セクションコンテンツを含む全文検索（優先度中）

    // まず、タイトルとキーワードに一致するページを取得
    const { data: titleMatches, error: titleError } = await supabase
      .from('pages')
      .select('id, keyword, title, created_at, view_count, creator_id')
      .eq('is_deleted', false)
      .or(`title.ilike.${searchTerm},keyword.ilike.${searchTerm}`)
      .order('created_at', { ascending: false })

    if (titleError) {
      console.error('タイトル検索エラー:', titleError)
      return NextResponse.json(
        { error: '検索に失敗しました' },
        { status: 500 }
      )
    }

    // セクションコンテンツも検索（部分一致検索を使用）
    // 注：全文検索のGINインデックスが利用できない場合の代替手段
    const { data: contentMatches, error: contentError } = await supabase
      .from('page_sections')
      .select('page_id')
      .ilike('content', searchTerm)

    if (contentError) {
      console.error('コンテンツ検索エラー:', contentError)
      // コンテンツ検索が失敗してもタイトル検索結果は返す
    }

    // コンテンツにマッチしたページIDを取得（重複除去）
    const contentPageIds = contentMatches
      ? Array.from(new Set(contentMatches.map(s => s.page_id)))
      : []

    // タイトルマッチとコンテンツマッチを統合（重複除去）
    const titlePageIds = titleMatches?.map(p => p.id) || []

    // マッチしたページの詳細を取得
    let pages = titleMatches || []

    // コンテンツマッチのみのページを追加取得
    const additionalPageIds = contentPageIds.filter(id => !titlePageIds.includes(id))
    if (additionalPageIds.length > 0) {
      const { data: additionalPages, error: additionalError } = await supabase
        .from('pages')
        .select('id, keyword, title, created_at, view_count, creator_id')
        .eq('is_deleted', false)
        .in('id', additionalPageIds)
        .order('created_at', { ascending: false })

      if (!additionalError && additionalPages) {
        pages = [...pages, ...additionalPages]
      }
    }

    // ページネーションを適用
    const paginatedPages = pages.slice(offset, offset + limit)

    // 各ページの概要セクションと作成者情報を取得
    const results: SearchResult[] = await Promise.all(
      paginatedPages.map(async (page) => {
        // 概要セクションを取得
        const { data: overviewSection } = await supabase
          .from('page_sections')
          .select('content')
          .eq('page_id', page.id)
          .eq('section_type', 'overview')
          .maybeSingle()

        // 作成者情報を取得
        const { data: creator } = await supabase
          .from('user_profiles')
          .select('id, username, avatar_url')
          .eq('id', page.creator_id)
          .maybeSingle()

        // 概要を最大200文字に制限
        const overview = overviewSection?.content || ''
        const truncatedOverview = overview.length > 200
          ? overview.substring(0, 200) + '...'
          : overview

        return {
          id: page.id,
          keyword: page.keyword,
          title: page.title,
          overview: truncatedOverview,
          created_at: page.created_at,
          view_count: page.view_count,
          creator: creator || {
            id: page.creator_id,
            username: '不明なユーザー',
            avatar_url: null,
          },
        }
      })
    )

    // 総件数（統合されたページ数）
    const count = pages.length

    return NextResponse.json({
      results,
      query: query.trim(),
      total: count,
      limit,
      offset,
      hasMore: (offset + limit) < count,
    })
  } catch (error) {
    console.error('検索APIエラー:', error)
    return NextResponse.json(
      { error: error instanceof Error ? error.message : '予期しないエラーが発生しました' },
      { status: 500 }
    )
  }
}
