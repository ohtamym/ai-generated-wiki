import { cookies } from 'next/headers'
import { createServerClient } from '@supabase/ssr'
import { redirect } from 'next/navigation'
import UserPagesClient from '@/components/UserPagesClient'

interface UserPage {
  id: string
  keyword: string
  title: string
  created_at: string
  view_count: number
}

interface UserPagesResponse {
  pages: UserPage[]
  total: number
  limit: number
  offset: number
  hasMore: boolean
}

/**
 * SC-09: ユーザープロフィール画面 - サーバーコンポーネント
 *
 * サーバーコンポーネントとして実装:
 * - 認証状態をサーバーサイドで確認（cookiesから）
 * - 初期データフェッチングをサーバーサイドで実行
 * - SEO対応（プロフィール情報とページ一覧がサーバーサイドレンダリング）
 * - インタラクティブな部分（ページネーション）は子のクライアントコンポーネントに委譲
 *
 * 機能:
 * - プロフィール情報の表示（アバター、ユーザー名、メール、登録日）
 * - 自分が作成したページ一覧の表示
 * - ページネーション
 * - MVP段階: 自分のプロフィールのみ閲覧可能
 */
export default async function ProfilePage() {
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

  // 未認証の場合はログインページにリダイレクト
  if (!user) {
    redirect('/login?redirect=/profile')
  }

  // プロフィール情報を取得
  const { data: profile } = await supabase
    .from('user_profiles')
    .select('*')
    .eq('id', user.id)
    .single()

  // サーバーサイドでユーザーのページ一覧を取得
  let initialPages: UserPage[] = []
  let initialTotal = 0
  let initialHasMore = false

  try {
    const { data: pagesData, error } = await supabase
      .from('pages')
      .select('id, keyword, title, created_at, view_count')
      .eq('creator_id', user.id)
      .eq('is_deleted', false)
      .order('created_at', { ascending: false })
      .range(0, limit - 1)

    if (error) {
      console.error('ページ一覧取得エラー:', error)
    } else if (pagesData) {
      initialPages = pagesData

      // 総数を取得
      const { count } = await supabase
        .from('pages')
        .select('*', { count: 'exact', head: true })
        .eq('creator_id', user.id)
        .eq('is_deleted', false)

      initialTotal = count || 0
      initialHasMore = initialTotal > limit
    }
  } catch (error) {
    console.error('ページ一覧取得エラー:', error)
  }

  const initialData: UserPagesResponse = {
    pages: initialPages,
    total: initialTotal,
    limit,
    offset: 0,
    hasMore: initialHasMore,
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      {/* プロフィール情報 */}
      <div className="bg-white border border-gray-300 rounded-lg p-8 mb-8">
        <div className="flex items-start space-x-6">
          {/* アバター */}
          <div className="flex-shrink-0">
            <div className="w-24 h-24 rounded-full bg-blue-500 flex items-center justify-center text-white text-3xl font-bold">
              {profile?.username?.[0]?.toUpperCase() || 'U'}
            </div>
          </div>

          {/* プロフィール詳細 */}
          <div className="flex-1">
            <h1 className="text-3xl font-bold text-gray-900 mb-2">
              {profile?.username}
            </h1>
            <div className="space-y-1 text-gray-600">
              <p className="flex items-center">
                <svg
                  className="w-5 h-5 mr-2"
                  xmlns="http://www.w3.org/2000/svg"
                  viewBox="0 0 20 20"
                  fill="currentColor"
                >
                  <path d="M2.003 5.884L10 9.882l7.997-3.998A2 2 0 0016 4H4a2 2 0 00-1.997 1.884z" />
                  <path d="M18 8.118l-8 4-8-4V14a2 2 0 002 2h12a2 2 0 002-2V8.118z" />
                </svg>
                {user.email}
              </p>
              <p className="flex items-center">
                <svg
                  className="w-5 h-5 mr-2"
                  xmlns="http://www.w3.org/2000/svg"
                  viewBox="0 0 20 20"
                  fill="currentColor"
                >
                  <path
                    fillRule="evenodd"
                    d="M6 2a1 1 0 00-1 1v1H4a2 2 0 00-2 2v10a2 2 0 002 2h12a2 2 0 002-2V6a2 2 0 00-2-2h-1V3a1 1 0 10-2 0v1H7V3a1 1 0 00-1-1zm0 5a1 1 0 000 2h8a1 1 0 100-2H6z"
                    clipRule="evenodd"
                  />
                </svg>
                登録日:{' '}
                {profile?.created_at
                  ? new Date(profile.created_at).toLocaleDateString('ja-JP')
                  : ''}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* 作成したページ一覧 */}
      <div className="mb-8">
        <h2 className="text-2xl font-bold text-gray-900 mb-4">
          作成したページ ({initialTotal}件)
        </h2>

        {/* ページ一覧（クライアントコンポーネント） */}
        <UserPagesClient userId={user.id} initialData={initialData} limit={limit} />
      </div>
    </div>
  )
}
