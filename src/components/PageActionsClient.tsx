'use client' // クライアントコンポーネント: useState、onClick イベントハンドラー、localStorage、useRouter を使用

/**
 * クライアントコンポーネントである理由:
 * - useState で確認ダイアログとローディング状態の管理
 * - onClick イベントハンドラー（再生成・削除ボタン）
 * - localStorage で再生成データの保存
 * - useRouter でページ遷移
 * - API呼び出しとエラーハンドリング
 */

import { useState } from 'react'
import { useRouter } from 'next/navigation'

interface PageActionsClientProps {
  pageId: string
  isCreator: boolean
}

export default function PageActionsClient({
  pageId,
  isCreator,
}: PageActionsClientProps) {
  const router = useRouter()
  const [showRegenerateConfirm, setShowRegenerateConfirm] = useState(false)
  const [isRegenerating, setIsRegenerating] = useState(false)
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false)
  const [isDeleting, setIsDeleting] = useState(false)

  // 再生成ボタンクリック時の処理
  const handleRegenerateClick = () => {
    setShowRegenerateConfirm(true)
  }

  // 再生成確認ダイアログでの再生成実行
  const handleRegenerateConfirm = async () => {
    setIsRegenerating(true)

    try {
      const response = await fetch(`/api/pages/${pageId}/regenerate`, {
        method: 'POST',
      })

      const data = await response.json()

      if (!response.ok) {
        if (response.status === 401) {
          alert('ログインが必要です')
          return
        }

        if (response.status === 403) {
          alert('このページを再生成する権限がありません')
          return
        }

        // エラーメッセージを改善
        let errorMessage = data.error || 'ページの再生成に失敗しました'

        if (errorMessage.includes('overloaded') || errorMessage.includes('503')) {
          errorMessage =
            'AIサーバーが混雑しています。数秒待ってから再度お試しください。'
        } else if (errorMessage.includes('quota') || errorMessage.includes('limit')) {
          errorMessage =
            'API利用制限に達しました。しばらく時間をおいてから再度お試しください。'
        } else if (errorMessage.includes('timeout')) {
          errorMessage = 'タイムアウトしました。もう一度お試しください。'
        }

        throw new Error(errorMessage)
      }

      // デバッグ: APIレスポンスを確認
      console.log('再生成APIレスポンス:', data)

      // データの妥当性チェック
      if (!data.keyword || !data.content) {
        console.error('無効な再生成データ:', data)
        throw new Error('再生成されたデータが不正です')
      }

      // 再生成成功: プレビューページへ遷移（編集可能）
      // localStorageに生成されたデータと元のページIDを保存
      const storageData = {
        keyword: data.keyword,
        content: data.content,
        regeneratePageId: pageId, // 再生成元のページID
      }

      console.log('localStorage保存データ:', storageData)
      localStorage.setItem('generatedPageData', JSON.stringify(storageData))

      // プレビューページへ遷移
      router.push('/pages/preview')
    } catch (err) {
      console.error('再生成エラー:', err)
      alert(err instanceof Error ? err.message : 'ページの再生成に失敗しました')
      setShowRegenerateConfirm(false)
      setIsRegenerating(false)
    }
  }

  // 削除ボタンクリック時の処理
  const handleDeleteClick = () => {
    setShowDeleteConfirm(true)
  }

  // 削除確認ダイアログでの削除実行
  const handleDeleteConfirm = async () => {
    setIsDeleting(true)

    try {
      const response = await fetch(`/api/pages/${pageId}`, {
        method: 'DELETE',
      })

      const data = await response.json()

      if (!response.ok) {
        if (response.status === 401) {
          alert('ログインが必要です')
          return
        }

        if (response.status === 403) {
          alert('このページを削除する権限がありません')
          return
        }

        throw new Error(data.error || 'ページの削除に失敗しました')
      }

      // 削除成功: トップページへリダイレクト
      alert('ページを削除しました')
      router.push('/')
    } catch (err) {
      console.error('削除エラー:', err)
      alert(err instanceof Error ? err.message : 'ページの削除に失敗しました')
      setShowDeleteConfirm(false)
      setIsDeleting(false)
    }
  }

  // 作成者でない場合は何も表示しない
  if (!isCreator) {
    return null
  }

  return (
    <>
      {/* アクションボタン */}
      <div className="flex gap-3 pt-4 border-t border-gray-200">
        <button
          onClick={handleRegenerateClick}
          disabled={isRegenerating}
          className="px-4 py-2 bg-blue-500 hover:bg-blue-600 text-white rounded-lg transition-colors text-sm disabled:opacity-50 disabled:cursor-not-allowed"
        >
          再生成
        </button>
        <button
          onClick={handleDeleteClick}
          disabled={isDeleting}
          className="px-4 py-2 bg-red-500 hover:bg-red-600 text-white rounded-lg transition-colors text-sm disabled:opacity-50 disabled:cursor-not-allowed"
        >
          削除
        </button>
      </div>

      {/* 再生成確認ダイアログ */}
      {showRegenerateConfirm && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 px-4">
          <div className="bg-white rounded-lg shadow-xl max-w-md w-full p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">
              このページを最新情報で再生成しますか？
            </h3>
            <p className="text-gray-600 mb-6">
              再生成すると、AIが最新の情報でコンテンツを作り直します。プレビュー画面で内容を確認してから公開できます。
            </p>
            <div className="flex space-x-4">
              <button
                type="button"
                onClick={() => setShowRegenerateConfirm(false)}
                disabled={isRegenerating}
                className="flex-1 px-4 py-2 bg-gray-500 hover:bg-gray-600 text-white rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                キャンセル
              </button>
              <button
                type="button"
                onClick={handleRegenerateConfirm}
                disabled={isRegenerating}
                className="flex-1 px-4 py-2 bg-blue-500 hover:bg-blue-600 text-white rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center"
              >
                {isRegenerating ? (
                  <>
                    <svg
                      className="animate-spin -ml-1 mr-2 h-4 w-4 text-white"
                      xmlns="http://www.w3.org/2000/svg"
                      fill="none"
                      viewBox="0 0 24 24"
                    >
                      <circle
                        className="opacity-25"
                        cx="12"
                        cy="12"
                        r="10"
                        stroke="currentColor"
                        strokeWidth="4"
                      ></circle>
                      <path
                        className="opacity-75"
                        fill="currentColor"
                        d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                      ></path>
                    </svg>
                    再生成中...
                  </>
                ) : (
                  '再生成する'
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 削除確認ダイアログ */}
      {showDeleteConfirm && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 px-4">
          <div className="bg-white rounded-lg shadow-xl max-w-md w-full p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">
              ページを削除しますか？
            </h3>
            <p className="text-gray-600 mb-6">
              このページを削除すると、すべてのセクションと画像が削除されます。この操作は取り消せません。
            </p>
            <div className="flex space-x-4">
              <button
                type="button"
                onClick={() => setShowDeleteConfirm(false)}
                disabled={isDeleting}
                className="flex-1 px-4 py-2 bg-gray-500 hover:bg-gray-600 text-white rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                キャンセル
              </button>
              <button
                type="button"
                onClick={handleDeleteConfirm}
                disabled={isDeleting}
                className="flex-1 px-4 py-2 bg-red-500 hover:bg-red-600 text-white rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center"
              >
                {isDeleting ? (
                  <>
                    <svg
                      className="animate-spin -ml-1 mr-2 h-4 w-4 text-white"
                      xmlns="http://www.w3.org/2000/svg"
                      fill="none"
                      viewBox="0 0 24 24"
                    >
                      <circle
                        className="opacity-25"
                        cx="12"
                        cy="12"
                        r="10"
                        stroke="currentColor"
                        strokeWidth="4"
                      ></circle>
                      <path
                        className="opacity-75"
                        fill="currentColor"
                        d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                      ></path>
                    </svg>
                    削除中...
                  </>
                ) : (
                  '削除する'
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
