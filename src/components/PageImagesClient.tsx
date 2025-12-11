'use client' // クライアントコンポーネント: useState、onClick イベントハンドラーを使用

/**
 * クライアントコンポーネントである理由:
 * - useState で画像削除確認ダイアログとローディング状態の管理
 * - onClick イベントハンドラー（削除ボタン）
 * - useRouter でページリフレッシュ
 * - API呼び出しとエラーハンドリング
 * - 削除成功後の動的なコンテンツ更新（サーバーコンポーネント再取得）
 */

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Image from 'next/image'

interface PageImage {
  id: string
  image_url: string
  caption: string | null
  uploaded_by: string
}

interface PageImagesClientProps {
  images: PageImage[]
  pageId: string
  userId: string | undefined
}

export default function PageImagesClient({
  images,
  pageId,
  userId,
}: PageImagesClientProps) {
  const router = useRouter()
  const [imageToDelete, setImageToDelete] = useState<string | null>(null)
  const [isDeletingImage, setIsDeletingImage] = useState(false)
  const [successMessage, setSuccessMessage] = useState<string | null>(null)

  // 画像削除ボタンクリック時の処理
  const handleImageDeleteClick = (imageId: string) => {
    setImageToDelete(imageId)
  }

  // 画像削除確認ダイアログでの削除実行
  const handleImageDeleteConfirm = async () => {
    if (!imageToDelete) return

    setIsDeletingImage(true)

    try {
      const response = await fetch(
        `/api/pages/${pageId}/images?imageId=${imageToDelete}`,
        {
          method: 'DELETE',
        }
      )

      const data = await response.json()

      if (!response.ok) {
        if (response.status === 401) {
          alert('ログインが必要です')
          return
        }

        if (response.status === 403) {
          alert('この画像を削除する権限がありません')
          return
        }

        throw new Error(data.error || '画像の削除に失敗しました')
      }

      // 削除成功: サーバーコンポーネントを再レンダリングして最新データを取得
      setSuccessMessage('画像を削除しました')
      setTimeout(() => {
        setSuccessMessage(null)
      }, 3000)

      router.refresh()
      setImageToDelete(null)
    } catch (err) {
      console.error('画像削除エラー:', err)
      alert(err instanceof Error ? err.message : '画像の削除に失敗しました')
    } finally {
      setIsDeletingImage(false)
    }
  }

  // 画像削除キャンセル
  const handleImageDeleteCancel = () => {
    setImageToDelete(null)
  }

  // 画像がない場合は何も表示しない
  if (!images || images.length === 0) {
    return null
  }

  return (
    <>
      {/* 成功メッセージ */}
      {successMessage && (
        <div className="mb-6 p-4 bg-green-50 border border-green-200 rounded-lg">
          <div className="flex items-center">
            <svg
              className="w-5 h-5 text-green-500 mr-2"
              xmlns="http://www.w3.org/2000/svg"
              viewBox="0 0 20 20"
              fill="currentColor"
            >
              <path
                fillRule="evenodd"
                d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z"
                clipRule="evenodd"
              />
            </svg>
            <p className="text-sm font-semibold text-green-800">{successMessage}</p>
          </div>
        </div>
      )}

      {/* 画像表示 */}
      <div className="mt-6 bg-white border border-gray-300 rounded-lg p-6">
        <h2 className="text-2xl font-semibold text-gray-900 mb-4">画像</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {images.map((image) => (
            <div
              key={image.id}
              className="border border-gray-200 rounded-lg p-4 relative"
            >
              <Image
                src={image.image_url}
                alt={image.caption || 'ページ画像'}
                width={800}
                height={600}
                className="w-full h-auto rounded-lg"
                style={{
                  width: '100%',
                  height: 'auto',
                }}
              />
              {image.caption && (
                <p className="mt-2 text-sm text-gray-600">{image.caption}</p>
              )}
              {/* 削除ボタン（アップロード者のみ表示） */}
              {userId && image.uploaded_by === userId && (
                <button
                  type="button"
                  onClick={() => handleImageDeleteClick(image.id)}
                  className="absolute top-2 right-2 px-3 py-1 text-sm bg-red-500 hover:bg-red-600 text-white rounded transition-colors"
                  aria-label="画像を削除"
                >
                  削除
                </button>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* 画像削除確認ダイアログ */}
      {imageToDelete && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 px-4">
          <div className="bg-white rounded-lg shadow-xl max-w-md w-full p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">
              この画像を削除しますか？
            </h3>
            <p className="text-gray-600 mb-6">
              削除した画像は復元できません。この操作は取り消せません。
            </p>
            <div className="flex space-x-4">
              <button
                type="button"
                onClick={handleImageDeleteCancel}
                disabled={isDeletingImage}
                className="flex-1 px-4 py-2 bg-gray-500 hover:bg-gray-600 text-white rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                キャンセル
              </button>
              <button
                type="button"
                onClick={handleImageDeleteConfirm}
                disabled={isDeletingImage}
                className="flex-1 px-4 py-2 bg-red-500 hover:bg-red-600 text-white rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center"
              >
                {isDeletingImage ? (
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
