import { cookies } from 'next/headers'
import { createServerClient } from '@supabase/ssr'
import NewPageButton from '@/components/NewPageButton'
import PageListClient from '@/components/PageListClient'

interface PageListItem {
  id: string
  keyword: string
  title: string
  created_at: string
  updated_at: string
  view_count: number
  creator: {
    id: string
    username: string
    avatar_url: string | null
  }
}

/**
 * トップページ - サーバーコンポーネント
 *
 * サーバーコンポーネントとして実装:
 * - 初期データフェッチングをサーバーサイドで実行
 * - 認証状態をサーバーサイドで確認（cookiesから）
 * - インタラクティブな部分は子のクライアントコンポーネントに委譲
 */
export default async function Home() {
  const limit = 10

  // サーバーサイドで認証状態を取得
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

  const {
    data: { user },
  } = await supabase.auth.getUser()

  // サーバーサイドでページ一覧を取得
  let initialPages: PageListItem[] = []
  let initialHasMore = false

  try {
    // ページ一覧を取得
    const { data: pagesData, error: pagesError } = await supabase
      .from('pages')
      .select('id, keyword, title, created_at, updated_at, view_count, creator_id')
      .eq('is_deleted', false)
      .order('created_at', { ascending: false })
      .range(0, limit - 1)

    if (pagesError) {
      console.error('ページ一覧取得エラー:', pagesError)
    } else if (pagesData && pagesData.length > 0) {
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

      initialPages = pagesData.map((page) => ({
        id: page.id,
        keyword: page.keyword,
        title: page.title,
        created_at: page.created_at,
        updated_at: page.updated_at,
        view_count: page.view_count,
        creator: creatorsMap.get(page.creator_id) || {
          id: page.creator_id,
          username: 'Unknown',
          avatar_url: null,
        },
      }))

      // 総数を取得して hasMore を判定
      const { count } = await supabase
        .from('pages')
        .select('*', { count: 'exact', head: true })
        .eq('is_deleted', false)

      initialHasMore = (count || 0) > limit
    }
  } catch (error) {
    console.error('ページ一覧取得エラー:', error)
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      {/* メインビジュアル */}
      <div className="text-center py-16">
        <h1 className="text-5xl font-bold text-gray-900 mb-6">
          Wiki Generator
        </h1>
        <p className="text-xl text-gray-600 mb-8">
          キーワードから自動でWikiを生成
        </p>

        {/* 新規作成ボタン（クライアントコンポーネント） */}
        <NewPageButton isAuthenticated={!!user} />
      </div>

      {/* 最近作成されたページ */}
      <div className="mt-16">
        <h2 className="text-2xl font-bold text-gray-900 mb-6">
          最近作成されたページ
        </h2>

        {/* ページ一覧（クライアントコンポーネント） */}
        <PageListClient
          initialPages={initialPages}
          initialHasMore={initialHasMore}
          limit={limit}
        />
      </div>
    </div>
  )
}
