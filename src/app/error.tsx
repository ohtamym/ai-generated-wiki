'use client' // クライアントコンポーネント: Next.jsエラーバウンダリー必須、useEffect、onClick使用

import { useEffect } from 'react'
import Link from 'next/link'

/**
 * SC-10: 500エラー画面（グローバルエラーハンドラー）
 *
 * クライアントコンポーネントである理由:
 * - Next.js App Routerのエラーバウンダリーは'use client'必須
 * - useEffectでエラーログを出力
 * - resetボタンのonClickイベントハンドラー使用
 *
 * 機能:
 * - サーバーエラーやアプリケーションエラーが発生した際に表示
 * - エラー情報のログ出力
 * - トップページへ戻るリンク
 * - リセットボタンでエラーから回復を試行
 */
export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  useEffect(() => {
    // エラーログを出力（開発環境での確認用）
    console.error('Application error:', error)
  }, [error])

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      <main className="flex-1 flex items-center justify-center px-4 sm:px-6 lg:px-8">
        <div className="max-w-md w-full text-center">
          {/* エラーアイコン */}
          <div className="mb-6">
            <svg
              className="mx-auto h-24 w-24 text-red-500"
              xmlns="http://www.w3.org/2000/svg"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"
              />
            </svg>
          </div>

          {/* エラーメッセージ */}
          <h1 className="text-4xl font-bold text-gray-900 mb-4">
            サーバーエラーが発生しました
          </h1>

          <p className="text-gray-600 mb-8 leading-relaxed">
            申し訳ございません。予期しないエラーが発生しました。
            <br />
            しばらく待ってから再度お試しください。
          </p>

          {/* 開発環境ではエラーメッセージを表示 */}
          {process.env.NODE_ENV === 'development' && error.message && (
            <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg text-left">
              <p className="text-sm font-mono text-red-800 break-all">
                {error.message}
              </p>
            </div>
          )}

          {/* アクションボタン */}
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <button
              onClick={reset}
              className="px-6 py-3 bg-blue-500 text-white font-semibold rounded-lg hover:bg-blue-600 transition-colors shadow-md"
            >
              もう一度試す
            </button>

            <Link
              href="/"
              className="px-6 py-3 bg-gray-200 text-gray-700 font-semibold rounded-lg hover:bg-gray-300 transition-colors"
            >
              トップページへ戻る
            </Link>
          </div>
        </div>
      </main>
    </div>
  )
}
