import { cookies } from 'next/headers'
import { createServerClient } from '@supabase/ssr'
import { notFound } from 'next/navigation'
import PageActionsClient from '@/components/PageActionsClient'
import PageSectionsClient from '@/components/PageSectionsClient'
import PageImagesClient from '@/components/PageImagesClient'

interface PageDetailParams {
  params: Promise<{ id: string }>
}

/**
 * SC-06: ページ詳細画面 - サーバーコンポーネント
 *
 * サーバーコンポーネントとして実装:
 * - 認証状態をサーバーサイドで確認（cookiesから）
 * - 初期ページデータをサーバーサイドで取得
 * - SEO対応（ページ内容がサーバーサイドレンダリング）
 * - インタラクティブな部分（編集、削除、再生成、画像削除）は子のクライアントコンポーネントに委譲
 *
 * 機能:
 * - ページ情報の表示（タイトル、メタ情報、セクション、画像）
 * - 作成者のみに再生成/削除ボタンを表示
 * - 認証済みユーザーに編集ボタンを表示
 * - セクション編集モーダル（SC-07）の統合
 */
export default async function PageDetailPage({ params }: PageDetailParams) {
  const resolvedParams = await params
  const pageId = resolvedParams.id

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

  // サーバーサイドでページ詳細を取得（Supabaseから直接取得）
  const { data: pageData, error: pageError } = await supabase
    .from('pages')
    .select('id, keyword, title, created_at, updated_at, view_count, creator_id')
    .eq('id', pageId)
    .eq('is_deleted', false)
    .single()

  if (pageError || !pageData) {
    notFound()
  }

  // 作成者情報を取得
  const { data: creatorData } = await supabase
    .from('user_profiles')
    .select('id, username, avatar_url')
    .eq('id', pageData.creator_id)
    .single()

  // セクション情報を取得
  const { data: sectionsData } = await supabase
    .from('page_sections')
    .select('id, page_id, section_type, content, order')
    .eq('page_id', pageId)
    .order('order', { ascending: true })

  // 画像情報を取得
  const { data: imagesData } = await supabase
    .from('page_images')
    .select('id, page_id, image_url, caption, uploaded_by, created_at')
    .eq('page_id', pageId)
    .order('created_at', { ascending: true })

  // 閲覧数をインクリメント
  await supabase
    .from('pages')
    .update({ view_count: pageData.view_count + 1 })
    .eq('id', pageId)

  const page = {
    ...pageData,
    creator: creatorData || {
      id: pageData.creator_id,
      username: 'Unknown',
      avatar_url: null,
    },
  }

  const sections = sectionsData || []
  const images = imagesData || []
  const isCreator = user?.id === page.creator_id

  return (
    <div className="max-w-4xl mx-auto px-4 py-8">
      {/* ページヘッダー */}
      <div className="bg-white border border-gray-300 rounded-lg p-6 mb-6">
        <h1 className="text-4xl font-bold text-gray-900 mb-4">{page.title}</h1>

        {/* メタ情報 */}
        <div className="flex flex-wrap items-center gap-4 text-sm text-gray-600 mb-4">
          <div className="flex items-center">
            <svg
              className="w-4 h-4 mr-1"
              xmlns="http://www.w3.org/2000/svg"
              viewBox="0 0 20 20"
              fill="currentColor"
            >
              <path
                fillRule="evenodd"
                d="M10 9a3 3 0 100-6 3 3 0 000 6zm-7 9a7 7 0 1114 0H3z"
                clipRule="evenodd"
              />
            </svg>
            <span>作成者: {page.creator.username}</span>
          </div>
          <div className="flex items-center">
            <svg
              className="w-4 h-4 mr-1"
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
            <span>
              作成日: {new Date(page.created_at).toLocaleDateString('ja-JP')}
            </span>
          </div>
          <div className="flex items-center">
            <svg
              className="w-4 h-4 mr-1"
              xmlns="http://www.w3.org/2000/svg"
              viewBox="0 0 20 20"
              fill="currentColor"
            >
              <path
                fillRule="evenodd"
                d="M10 18a8 8 0 100-16 8 8 0 000 16zm1-12a1 1 0 10-2 0v4a1 1 0 00.293.707l2.828 2.829a1 1 0 101.415-1.415L11 9.586V6z"
                clipRule="evenodd"
              />
            </svg>
            <span>
              最終更新: {new Date(page.updated_at).toLocaleDateString('ja-JP')}
            </span>
          </div>
          <div className="flex items-center">
            <svg
              className="w-4 h-4 mr-1"
              xmlns="http://www.w3.org/2000/svg"
              viewBox="0 0 20 20"
              fill="currentColor"
            >
              <path d="M10 12a2 2 0 100-4 2 2 0 000 4z" />
              <path
                fillRule="evenodd"
                d="M.458 10C1.732 5.943 5.522 3 10 3s8.268 2.943 9.542 7c-1.274 4.057-5.064 7-9.542 7S1.732 14.057.458 10zM14 10a4 4 0 11-8 0 4 4 0 018 0z"
                clipRule="evenodd"
              />
            </svg>
            <span>閲覧数: {page.view_count}</span>
          </div>
        </div>

        {/* アクションボタン（クライアントコンポーネント） */}
        <PageActionsClient pageId={pageId} isCreator={isCreator} />
      </div>

      {/* セクション表示（クライアントコンポーネント） */}
      <PageSectionsClient
        sections={sections}
        pageId={pageId}
        isAuthenticated={!!user}
      />

      {/* 画像表示（クライアントコンポーネント） */}
      {images && images.length > 0 && (
        <PageImagesClient images={images} pageId={pageId} userId={user?.id} />
      )}
    </div>
  )
}
