import { cookies } from 'next/headers'
import { createServerClient } from '@supabase/ssr'
import SearchResultsClient from '@/components/SearchResultsClient'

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

interface SearchPageProps {
  searchParams: Promise<{ q?: string }>
}

/**
 * SC-08: 検索結果画面 - サーバーコンポーネント
 *
 * サーバーコンポーネントとして実装:
 * - 初期検索をサーバーサイドで実行
 * - SEO対応（検索結果がサーバーサイドレンダリング）
 * - インタラクティブな部分（ページネーション、ハイライト）は子のクライアントコンポーネントに委譲
 */
export default async function SearchPage({ searchParams }: SearchPageProps) {
  const resolvedSearchParams = await searchParams
  const query = resolvedSearchParams?.q || ''
  const limit = 10

  // クエリが空の場合
  if (!query || query.trim() === '') {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="bg-red-50 border-l-4 border-red-500 p-6 rounded-lg">
          <div className="flex items-start">
            <svg
              className="h-6 w-6 text-red-500 mr-2 flex-shrink-0"
              xmlns="http://www.w3.org/2000/svg"
              viewBox="0 0 20 20"
              fill="currentColor"
            >
              <path
                fillRule="evenodd"
                d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z"
                clipRule="evenodd"
              />
            </svg>
            <div>
              <h3 className="text-lg font-semibold text-red-800">エラー</h3>
              <p className="mt-2 text-red-700">
                検索キーワードが指定されていません
              </p>
            </div>
          </div>
        </div>
      </div>
    )
  }

  // サーバーサイドで検索を実行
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
            // Server Component内でのcookie設定は無視
          }
        },
      },
    }
  )

  let results: SearchResult[] = []
  let total = 0

  try {
    // タイトルとキーワードで検索
    const { data: pagesData, error: pagesError } = await supabase
      .from('pages')
      .select('id, keyword, title, created_at, view_count, creator_id')
      .eq('is_deleted', false)
      .or(`title.ilike.%${query}%,keyword.ilike.%${query}%`)
      .order('created_at', { ascending: false })
      .range(0, limit - 1)

    if (pagesError) {
      console.error('検索エラー:', pagesError)
    } else if (pagesData && pagesData.length > 0) {
      // 概要セクションを取得
      const pageIds = pagesData.map((p) => p.id)
      const { data: sectionsData } = await supabase
        .from('page_sections')
        .select('page_id, content')
        .eq('section_type', 'overview')
        .in('page_id', pageIds)

      const overviewMap = new Map(
        sectionsData?.map((s) => [s.page_id, s.content]) || []
      )

      // 作成者情報を別途取得
      const creatorIds = pagesData.map((p) => p.creator_id)
      const { data: creatorsData, error: creatorsError } = await supabase
        .from('user_profiles')
        .select('id, username, avatar_url')
        .in('id', creatorIds)

      if (creatorsError) {
        console.error('作成者情報取得エラー:', creatorsError)
      }

      // マップを作成
      const creatorsMap = new Map(
        creatorsData?.map((c) => [c.id, c]) || []
      )

      results = pagesData.map((page) => ({
        id: page.id,
        keyword: page.keyword,
        title: page.title,
        overview: (overviewMap.get(page.id) || '').substring(0, 200),
        created_at: page.created_at,
        view_count: page.view_count,
        creator: creatorsMap.get(page.creator_id) || {
          id: page.creator_id,
          username: 'Unknown',
          avatar_url: null,
        },
      }))

      // 総数を取得
      const { count } = await supabase
        .from('pages')
        .select('*', { count: 'exact', head: true })
        .eq('is_deleted', false)
        .or(`title.ilike.%${query}%,keyword.ilike.%${query}%`)

      total = count || 0
    }
  } catch (error) {
    console.error('検索エラー:', error)
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      {/* 検索結果ヘッダー */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900 mb-2">
          検索結果: &quot;{query}&quot;
        </h1>
        <p className="text-gray-600">{total}件の結果が見つかりました</p>
      </div>

      {/* 検索結果リスト（クライアントコンポーネント） */}
      <SearchResultsClient
        initialResults={results}
        query={query}
        total={total}
        limit={limit}
        offset={0}
      />
    </div>
  )
}
