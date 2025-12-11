'use client' // クライアントコンポーネント: useState、useRouter、useAuth、イベントハンドラーを使用

import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useAuth } from '@/contexts/AuthContext'

/**
 * ヘッダーコンポーネント
 *
 * クライアントコンポーネントである理由:
 * - useState で検索フォーム、メニュー、サジェストの状態管理
 * - useRouter でページ遷移
 * - useAuth で認証状態を取得
 * - onSubmit、onClick、onFocus、onBlurなど多数のイベントハンドラー
 */
export default function Header() {
  const router = useRouter()
  const { user, profile, signOut } = useAuth()
  const [searchQuery, setSearchQuery] = useState('')
  const [isMenuOpen, setIsMenuOpen] = useState(false)
  const [isMobileSearchOpen, setIsMobileSearchOpen] = useState(false)
  const [isSearchFocused, setIsSearchFocused] = useState(false)
  const [isMobileSearchFocused, setIsMobileSearchFocused] = useState(false)

  // 検索処理
  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault()
    if (searchQuery.trim()) {
      router.push(`/search?q=${encodeURIComponent(searchQuery.trim())}`)
      setSearchQuery('')
      setIsMobileSearchOpen(false)
    }
  }

  // 新規作成画面への遷移（検索キーワード付き）
  const handleCreateWithKeyword = () => {
    if (searchQuery.trim()) {
      router.push(`/pages/new?keyword=${encodeURIComponent(searchQuery.trim())}`)
      setSearchQuery('')
      setIsMobileSearchOpen(false)
    } else {
      router.push('/pages/new')
    }
  }

  // ログアウト処理
  const handleSignOut = async () => {
    await signOut()
    setIsMenuOpen(false)
    router.push('/')
  }

  return (
    <header className="bg-white border-b border-gray-200 sticky top-0 z-50 shadow-sm">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16">
          {/* ロゴ */}
          <div className="flex items-center">
            <Link href="/" className="flex items-center space-x-2">
              <span className="text-2xl font-bold text-blue-500">📚</span>
              <span className="text-xl font-bold text-gray-900 hidden sm:block">
                Wiki Generator
              </span>
              <span className="text-xl font-bold text-gray-900 sm:hidden">
                Wiki
              </span>
            </Link>
          </div>

          {/* デスクトップ検索ボックス */}
          <div className="hidden md:flex flex-1 max-w-md mx-8">
            <form onSubmit={handleSearch} className="w-full relative">
              <div className="relative">
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  onFocus={() => setIsSearchFocused(true)}
                  onBlur={() => setTimeout(() => setIsSearchFocused(false), 200)}
                  placeholder="ページを検索..."
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
                <button
                  type="submit"
                  className="absolute right-2 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600"
                  aria-label="検索"
                >
                  <svg
                    className="w-5 h-5"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
                    />
                  </svg>
                </button>
              </div>
              {/* 検索サジェスト */}
              {isSearchFocused && searchQuery.trim() && (
                <div className="absolute top-full left-0 right-0 mt-2 bg-white border border-gray-200 rounded-lg shadow-lg z-50">
                  <button
                    type="button"
                    onClick={handleCreateWithKeyword}
                    className="w-full px-4 py-3 text-left hover:bg-gray-50 flex items-center space-x-2 border-b border-gray-100"
                  >
                    <svg className="w-5 h-5 text-blue-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                    </svg>
                    <div>
                      <div className="text-sm font-medium text-gray-900">
                        「{searchQuery.trim()}」のページを作成
                      </div>
                      <div className="text-xs text-gray-500">
                        新しいWikiページを生成します
                      </div>
                    </div>
                  </button>
                  <button
                    type="submit"
                    className="w-full px-4 py-3 text-left hover:bg-gray-50 flex items-center space-x-2"
                  >
                    <svg className="w-5 h-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                    </svg>
                    <div>
                      <div className="text-sm font-medium text-gray-900">
                        「{searchQuery.trim()}」を検索
                      </div>
                      <div className="text-xs text-gray-500">
                        既存のページを探します
                      </div>
                    </div>
                  </button>
                </div>
              )}
            </form>
          </div>

          {/* ナビゲーション */}
          <div className="flex items-center space-x-4">
            {/* モバイル検索アイコン */}
            <button
              onClick={() => setIsMobileSearchOpen(!isMobileSearchOpen)}
              className="md:hidden text-gray-600 hover:text-gray-900"
              aria-label="検索を開く"
            >
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
                />
              </svg>
            </button>

            {user ? (
              <>
                {/* 新規作成ボタン */}
                <Link
                  href="/pages/new"
                  className="hidden sm:inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md text-white bg-blue-500 hover:bg-blue-600 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
                >
                  新規作成
                </Link>

                {/* ユーザーメニュー */}
                <div className="relative">
                  <button
                    onClick={() => setIsMenuOpen(!isMenuOpen)}
                    className="flex items-center space-x-2 text-gray-700 hover:text-gray-900 focus:outline-none"
                    aria-label="ユーザーメニュー"
                  >
                    <div className="w-8 h-8 rounded-full bg-blue-500 flex items-center justify-center text-white font-medium">
                      {profile?.username?.[0]?.toUpperCase() || 'U'}
                    </div>
                    <span className="hidden md:block text-sm font-medium">
                      {profile?.username || 'ユーザー'}
                    </span>
                    <svg
                      className="w-4 h-4"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M19 9l-7 7-7-7"
                      />
                    </svg>
                  </button>

                  {/* ドロップダウンメニュー */}
                  {isMenuOpen && (
                    <>
                      {/* オーバーレイ */}
                      <div
                        className="fixed inset-0 z-10"
                        onClick={() => setIsMenuOpen(false)}
                        onKeyDown={(e) => {
                          if (e.key === 'Escape' || e.key === 'Enter') {
                            setIsMenuOpen(false)
                          }
                        }}
                        role="button"
                        tabIndex={0}
                        aria-label="メニューを閉じる"
                      />
                      {/* メニュー */}
                      <div className="absolute right-0 mt-2 w-48 rounded-md shadow-lg bg-white ring-1 ring-black ring-opacity-5 z-20">
                        <div className="py-1">
                          <Link
                            href="/profile"
                            className="block px-4 py-2 text-sm text-gray-700 hover:bg-gray-100"
                            onClick={() => setIsMenuOpen(false)}
                          >
                            プロフィール
                          </Link>
                          <button
                            onClick={handleSignOut}
                            className="block w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-100"
                          >
                            ログアウト
                          </button>
                        </div>
                      </div>
                    </>
                  )}
                </div>

                {/* モバイル新規作成ボタン */}
                <Link
                  href="/pages/new"
                  className="sm:hidden text-blue-500 hover:text-blue-600"
                  aria-label="新規作成"
                >
                  <svg
                    className="w-6 h-6"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M12 4v16m8-8H4"
                    />
                  </svg>
                </Link>
              </>
            ) : (
              <>
                {/* 未認証時のボタン */}
                <Link
                  href="/login"
                  className="text-sm font-medium text-gray-700 hover:text-gray-900"
                >
                  ログイン
                </Link>
                <Link
                  href="/signup"
                  className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md text-white bg-blue-500 hover:bg-blue-600 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
                >
                  新規登録
                </Link>
              </>
            )}
          </div>
        </div>

        {/* モバイル検索ボックス */}
        {isMobileSearchOpen && (
          <div className="md:hidden pb-4">
            <form onSubmit={handleSearch} className="relative">
              <div className="relative">
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  onFocus={() => setIsMobileSearchFocused(true)}
                  onBlur={() => setTimeout(() => setIsMobileSearchFocused(false), 200)}
                  placeholder="ページを検索..."
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
                <button
                  type="submit"
                  className="absolute right-2 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600"
                  aria-label="検索"
                >
                  <svg
                    className="w-5 h-5"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
                    />
                  </svg>
                </button>
              </div>
              {/* モバイル検索サジェスト */}
              {isMobileSearchFocused && searchQuery.trim() && (
                <div className="absolute top-full left-0 right-0 mt-2 bg-white border border-gray-200 rounded-lg shadow-lg z-50">
                  <button
                    type="button"
                    onClick={handleCreateWithKeyword}
                    className="w-full px-4 py-3 text-left hover:bg-gray-50 flex items-center space-x-2 border-b border-gray-100"
                  >
                    <svg className="w-5 h-5 text-blue-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                    </svg>
                    <div>
                      <div className="text-sm font-medium text-gray-900">
                        「{searchQuery.trim()}」のページを作成
                      </div>
                      <div className="text-xs text-gray-500">
                        新しいWikiページを生成します
                      </div>
                    </div>
                  </button>
                  <button
                    type="submit"
                    className="w-full px-4 py-3 text-left hover:bg-gray-50 flex items-center space-x-2"
                  >
                    <svg className="w-5 h-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                    </svg>
                    <div>
                      <div className="text-sm font-medium text-gray-900">
                        「{searchQuery.trim()}」を検索
                      </div>
                      <div className="text-xs text-gray-500">
                        既存のページを探します
                      </div>
                    </div>
                  </button>
                </div>
              )}
            </form>
          </div>
        )}
      </div>
    </header>
  )
}
