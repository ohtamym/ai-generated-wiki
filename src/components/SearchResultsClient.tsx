'use client' // クライアントコンポーネント: useState、ページネーションボタンのクリックイベントを使用

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'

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

interface SearchResultsClientProps {
  initialResults: SearchResult[]
  query: string
  total: number
  limit: number
  offset: number
}

/**
 * 検索結果クライアントコンポーネント
 *
 * クライアントコンポーネントである理由:
 * - useState でページネーション状態管理
 * - onClick イベントハンドラーでページング
 * - 動的なテキストハイライト（JSX要素生成）
 * - useRouter でページ遷移
 */
export default function SearchResultsClient({
  initialResults,
  query,
  total,
  limit,
  offset: initialOffset,
}: SearchResultsClientProps) {
  const router = useRouter()
  const [results, setResults] = useState<SearchResult[]>(initialResults)
  const [isLoading, setIsLoading] = useState(false)
  const [offset, setOffset] = useState(initialOffset)

  /**
   * テキスト内の検索キーワードをハイライト表示する
   */
  const highlightText = (text: string, searchQuery: string) => {
    if (!searchQuery || !text) return text

    // 特殊文字をエスケープ
    const escapedQuery = searchQuery.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
    const regex = new RegExp(`(${escapedQuery})`, 'gi')
    const parts = text.split(regex)

    return (
      <>
        {parts.map((part, index) =>
          regex.test(part) ? (
            <mark key={index} className="bg-yellow-200 font-medium">
              {part}
            </mark>
          ) : (
            <span key={index}>{part}</span>
          )
        )}
      </>
    )
  }

  const fetchSearchResults = async (currentOffset: number) => {
    try {
      setIsLoading(true)

      const response = await fetch(
        `/api/search?q=${encodeURIComponent(query)}&limit=${limit}&offset=${currentOffset}`
      )
      const data = await response.json()

      if (response.ok) {
        setResults(data.results)
        setOffset(currentOffset)
      }
    } catch (err) {
      console.error('検索エラー:', err)
    } finally {
      setIsLoading(false)
    }
  }

  const handleLoadMore = () => {
    fetchSearchResults(offset + limit)
  }

  const handlePrevious = () => {
    if (offset > 0) {
      fetchSearchResults(Math.max(0, offset - limit))
    }
  }

  const handlePageClick = (page: number) => {
    const newOffset = (page - 1) * limit
    fetchSearchResults(newOffset)
  }

  // 現在のページ番号を計算
  const currentPage = Math.floor(offset / limit) + 1
  const totalPages = Math.ceil(total / limit)

  // ページネーション用のページ番号配列を生成
  const getPageNumbers = () => {
    const pages: (number | string)[] = []
    const maxPagesToShow = 5

    if (totalPages <= maxPagesToShow) {
      // 全ページを表示
      for (let i = 1; i <= totalPages; i++) {
        pages.push(i)
      }
    } else {
      // 現在のページを中心に表示
      if (currentPage <= 3) {
        // 最初の方のページ
        for (let i = 1; i <= 4; i++) {
          pages.push(i)
        }
        pages.push('...')
        pages.push(totalPages)
      } else if (currentPage >= totalPages - 2) {
        // 最後の方のページ
        pages.push(1)
        pages.push('...')
        for (let i = totalPages - 3; i <= totalPages; i++) {
          pages.push(i)
        }
      } else {
        // 中間のページ
        pages.push(1)
        pages.push('...')
        for (let i = currentPage - 1; i <= currentPage + 1; i++) {
          pages.push(i)
        }
        pages.push('...')
        pages.push(totalPages)
      }
    }

    return pages
  }

  if (results.length === 0) {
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
            d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
          />
        </svg>
        <h2 className="text-xl font-semibold text-gray-900 mb-2">
          該当するページが見つかりませんでした
        </h2>
        <p className="text-gray-600 mb-6">
          別のキーワードで検索するか、新しいページを作成してみませんか？
        </p>
        <button
          onClick={() =>
            router.push(`/pages/new?keyword=${encodeURIComponent(query)}`)
          }
          className="px-6 py-3 bg-blue-500 text-white font-semibold rounded-lg hover:bg-blue-600 transition-colors"
        >
          「{query}」のページを作成
        </button>
      </div>
    )
  }

  return (
    <>
      <div className="space-y-6">
        {results.map((result) => (
          <Link
            key={result.id}
            href={`/pages/${result.id}`}
            className="block bg-white border border-gray-300 rounded-lg p-6 hover:shadow-lg transition-shadow"
          >
            <div className="flex items-start">
              {/* サムネイル */}
              <div className="flex-shrink-0 w-24 h-24 bg-gradient-to-br from-blue-400 to-purple-500 rounded-lg flex items-center justify-center mr-6">
                <span className="text-white text-3xl font-bold opacity-20">
                  Wiki
                </span>
              </div>

              {/* コンテンツ */}
              <div className="flex-1 min-w-0">
                <h2 className="text-xl font-semibold text-gray-900 mb-2 hover:text-blue-600">
                  {highlightText(result.title, query)}
                </h2>
                <p className="text-gray-700 mb-3 line-clamp-2">
                  {highlightText(result.overview, query)}
                </p>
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
                        d="M10 9a3 3 0 100-6 3 3 0 000 6zm-7 9a7 7 0 1114 0H3z"
                        clipRule="evenodd"
                      />
                    </svg>
                    <span>作成者: {result.creator.username}</span>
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
                      {new Date(result.created_at).toLocaleDateString('ja-JP')}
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
                    <span>{result.view_count} 閲覧</span>
                  </div>
                </div>
              </div>
            </div>
          </Link>
        ))}
      </div>

      {/* ページネーション */}
      {totalPages > 1 && (
        <div className="mt-8 flex items-center justify-center">
          <nav className="flex items-center space-x-2">
            {/* 前へボタン */}
            <button
              onClick={handlePrevious}
              disabled={currentPage === 1 || isLoading}
              className="px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              aria-label="前のページ"
            >
              ← 前へ
            </button>

            {/* ページ番号 */}
            <div className="flex items-center space-x-1">
              {getPageNumbers().map((pageNum, index) => {
                if (pageNum === '...') {
                  return (
                    <span
                      key={`ellipsis-${index}`}
                      className="px-3 py-2 text-gray-500"
                    >
                      ...
                    </span>
                  )
                }

                const page = pageNum as number
                const isActive = page === currentPage

                return (
                  <button
                    key={page}
                    onClick={() => handlePageClick(page)}
                    disabled={isActive || isLoading}
                    className={`px-4 py-2 rounded-lg font-medium transition-colors ${
                      isActive
                        ? 'bg-blue-500 text-white'
                        : 'border border-gray-300 text-gray-700 hover:bg-gray-50'
                    } disabled:cursor-not-allowed`}
                    aria-label={`ページ ${page}`}
                    aria-current={isActive ? 'page' : undefined}
                  >
                    {page}
                  </button>
                )
              })}
            </div>

            {/* 次へボタン */}
            <button
              onClick={handleLoadMore}
              disabled={currentPage === totalPages || isLoading}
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
