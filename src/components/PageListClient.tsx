'use client' // クライアントコンポーネント: useState、ボタンクリックイベントを使用

import { useState } from 'react'
import Link from 'next/link'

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

interface PageListClientProps {
  initialPages: PageListItem[]
  initialHasMore: boolean
  limit: number
}

/**
 * ページ一覧クライアントコンポーネント
 *
 * クライアントコンポーネントである理由:
 * - useState で追加ページの状態管理
 * - onClick イベントハンドラーで「もっと見る」機能
 * - 動的なデータフェッチングとUI更新
 */
export default function PageListClient({
  initialPages,
  initialHasMore,
  limit,
}: PageListClientProps) {
  const [pages, setPages] = useState<PageListItem[]>(initialPages)
  const [isLoading, setIsLoading] = useState(false)
  const [hasMore, setHasMore] = useState(initialHasMore)
  const [offset, setOffset] = useState(limit)

  const handleLoadMore = async () => {
    try {
      setIsLoading(true)
      const response = await fetch(`/api/pages?limit=${limit}&offset=${offset}`)
      const data = await response.json()

      if (response.ok) {
        setPages((prev) => [...prev, ...data.pages])
        setHasMore(data.hasMore)
        setOffset(offset + limit)
      }
    } catch (error) {
      console.error('ページ一覧取得エラー:', error)
    } finally {
      setIsLoading(false)
    }
  }

  if (pages.length === 0) {
    return (
      <div className="bg-white rounded-lg shadow p-8 text-center text-gray-500">
        <p>まだページが作成されていません</p>
        <p className="mt-2 text-sm">最初のページを作成してみましょう！</p>
      </div>
    )
  }

  return (
    <>
      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {pages.map((page) => (
          <Link
            key={page.id}
            href={`/pages/${page.id}`}
            className="block bg-white rounded-lg shadow hover:shadow-lg transition-shadow overflow-hidden border border-gray-200"
          >
            {/* サムネイル */}
            <div className="h-48 bg-gradient-to-br from-blue-400 to-purple-500 flex items-center justify-center">
              <div className="text-white text-6xl font-bold opacity-20">
                Wiki
              </div>
            </div>

            {/* カード内容 */}
            <div className="p-4">
              <h3 className="text-lg font-semibold text-gray-900 mb-2 line-clamp-2">
                {page.title}
              </h3>

              <div className="flex items-center text-sm text-gray-600 mb-2">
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
                <span>{page.creator.username}</span>
              </div>

              <div className="flex items-center justify-between text-xs text-gray-500">
                <div className="flex items-center">
                  <svg
                    className="w-3 h-3 mr-1"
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
                  <span>{new Date(page.created_at).toLocaleDateString('ja-JP')}</span>
                </div>
                <div className="flex items-center">
                  <svg
                    className="w-3 h-3 mr-1"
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
                  <span>{page.view_count} 閲覧</span>
                </div>
              </div>
            </div>
          </Link>
        ))}
      </div>

      {/* もっと見るボタン */}
      {hasMore && (
        <div className="text-center mt-8">
          <button
            onClick={handleLoadMore}
            disabled={isLoading}
            className="px-8 py-3 bg-gray-200 hover:bg-gray-300 text-gray-700 font-medium rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isLoading ? '読み込み中...' : 'もっと見る'}
          </button>
        </div>
      )}
    </>
  )
}
