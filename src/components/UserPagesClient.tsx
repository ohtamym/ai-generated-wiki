'use client' // クライアントコンポーネント: useState、ページネーションボタンのクリックイベントを使用

/**
 * クライアントコンポーネントである理由:
 * - useState でページデータ、ページネーション状態、ローディング状態、エラー状態の管理
 * - onClick イベントハンドラー（前へ/次へボタン）
 * - 動的なデータフェッチング（ページネーション）
 */

import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'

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

interface UserPagesClientProps {
  userId: string
  initialData: UserPagesResponse
  limit: number
}

export default function UserPagesClient({
  userId,
  initialData,
  limit,
}: UserPagesClientProps) {
  const router = useRouter()
  const [pagesData, setPagesData] = useState<UserPagesResponse>(initialData)
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [offset, setOffset] = useState(initialData.offset)

  const fetchUserPages = async (currentOffset: number) => {
    try {
      setIsLoading(true)
      setError(null)

      const response = await fetch(
        `/api/users/${userId}/pages?limit=${limit}&offset=${currentOffset}`
      )
      const data: UserPagesResponse = await response.json()

      if (!response.ok) {
        setError(data.error || 'ページの取得に失敗しました')
        return
      }

      setPagesData(data)
      setOffset(currentOffset)
    } catch (err) {
      console.error('ページ取得エラー:', err)
      setError('予期しないエラーが発生しました')
    } finally {
      setIsLoading(false)
    }
  }

  const handleLoadMore = () => {
    fetchUserPages(offset + limit)
  }

  const handlePrevious = () => {
    if (offset > 0) {
      fetchUserPages(Math.max(0, offset - limit))
    }
  }

  // エラー状態
  if (error) {
    return (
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
            <p className="mt-2 text-red-700">{error}</p>
          </div>
        </div>
      </div>
    )
  }

  // ページがない場合
  if (pagesData.pages.length === 0) {
    return (
      <div className="bg-white border border-gray-300 rounded-lg p-12 text-center">
        <svg
          className="mx-auto h-12 w-12 text-gray-400 mb-4"
          xmlns="http://www.w3.org/2000/svg"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
          />
        </svg>
        <h3 className="text-xl font-semibold text-gray-900 mb-2">
          まだページを作成していません
        </h3>
        <p className="text-gray-600 mb-6">
          新しいWikiページを作成してみませんか？
        </p>
        <button
          onClick={() => router.push('/pages/new')}
          className="px-6 py-3 bg-blue-500 text-white font-semibold rounded-lg hover:bg-blue-600 transition-colors"
        >
          ページを作成
        </button>
      </div>
    )
  }

  return (
    <>
      <div className="space-y-4">
        {pagesData.pages.map((page) => (
          <Link
            key={page.id}
            href={`/pages/${page.id}`}
            className="block bg-white border border-gray-300 rounded-lg p-6 hover:shadow-lg transition-shadow"
          >
            <div className="flex items-start">
              {/* サムネイル */}
              <div className="flex-shrink-0 w-20 h-20 bg-gradient-to-br from-blue-400 to-purple-500 rounded-lg flex items-center justify-center mr-4">
                <span className="text-white text-2xl font-bold opacity-20">
                  Wiki
                </span>
              </div>

              {/* コンテンツ */}
              <div className="flex-1 min-w-0">
                <h3 className="text-xl font-semibold text-gray-900 mb-2 hover:text-blue-600">
                  {page.title}
                </h3>
                <div className="flex items-center text-sm text-gray-500 space-x-4">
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
                      {new Date(page.created_at).toLocaleDateString('ja-JP')}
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
                    <span>{page.view_count} 閲覧</span>
                  </div>
                </div>
              </div>
            </div>
          </Link>
        ))}
      </div>

      {/* ページネーション */}
      {pagesData.total > limit && (
        <div className="mt-8 flex items-center justify-center">
          <nav className="flex items-center space-x-2">
            {/* 前へボタン */}
            <button
              onClick={handlePrevious}
              disabled={offset === 0 || isLoading}
              className="px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              aria-label="前のページ"
            >
              ← 前へ
            </button>

            {/* ページ情報 */}
            <span className="px-4 py-2 text-gray-600">
              {offset + 1} - {Math.min(offset + limit, pagesData.total)} /{' '}
              {pagesData.total}件
            </span>

            {/* 次へボタン */}
            <button
              onClick={handleLoadMore}
              disabled={!pagesData.hasMore || isLoading}
              className="px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              aria-label="次のページ"
            >
              {isLoading ? '読み込み中...' : '次へ →'}
            </button>
          </nav>
        </div>
      )}
    </>
  )
}
