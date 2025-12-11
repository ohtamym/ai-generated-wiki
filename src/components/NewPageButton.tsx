'use client' // クライアントコンポーネント: ボタンのクリックイベント、ルーター遷移を使用

import { useRouter } from 'next/navigation'

interface NewPageButtonProps {
  isAuthenticated: boolean
}

/**
 * 新規ページ作成ボタンコンポーネント
 *
 * クライアントコンポーネントである理由:
 * - onClick イベントハンドラーを使用
 * - useRouter フックを使用してルーター遷移
 */
export default function NewPageButton({ isAuthenticated }: NewPageButtonProps) {
  const router = useRouter()

  const handleNewPageClick = () => {
    if (!isAuthenticated) {
      router.push('/login?redirect=/pages/new')
      return
    }

    router.push('/pages/new')
  }

  return (
    <div className="text-center">
      <button
        onClick={handleNewPageClick}
        className="px-8 py-4 bg-blue-500 text-white font-medium text-lg rounded-lg hover:bg-blue-600 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 transition-colors shadow-md"
      >
        新規作成
      </button>
      {!isAuthenticated && (
        <p className="mt-4 text-sm text-gray-500">
          ※ ページを作成するにはログインが必要です
        </p>
      )}
    </div>
  )
}
