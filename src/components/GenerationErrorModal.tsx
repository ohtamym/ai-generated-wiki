'use client' // クライアントコンポーネント: onClick イベントハンドラーを使用

/**
 * 生成失敗エラーモーダル
 *
 * クライアントコンポーネントである理由:
 * - onClick イベントハンドラーで再試行・キャンセル処理
 * - 条件付きレンダリング（isOpenによる表示制御）
 *
 * 機能:
 * - AI生成失敗時に表示するエラーモーダル
 * - 再試行ボタン
 * - キャンセルボタン
 */
interface GenerationErrorModalProps {
  isOpen: boolean
  errorMessage?: string
  onRetry: () => void
  onCancel: () => void
}

export default function GenerationErrorModal({
  isOpen,
  errorMessage,
  onRetry,
  onCancel,
}: GenerationErrorModalProps) {
  if (!isOpen) return null

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg shadow-xl max-w-md w-full p-8 relative">
        {/* 警告アイコン */}
        <div className="mb-6 text-center">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-amber-100 mb-4">
            <svg
              className="w-10 h-10 text-amber-500"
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
          <h2 className="text-2xl font-bold text-gray-900 mb-3">
            ページの生成に失敗しました
          </h2>

          <p className="text-gray-600 leading-relaxed mb-2">
            AIサービスとの通信に問題が発生しました。
          </p>
          <p className="text-gray-600 leading-relaxed">
            もう一度お試しください。
          </p>

          {/* エラー詳細（開発環境のみ） */}
          {process.env.NODE_ENV === 'development' && errorMessage && (
            <div className="mt-4 p-3 bg-red-50 border border-red-200 rounded text-left">
              <p className="text-xs font-mono text-red-800 break-all">
                {errorMessage}
              </p>
            </div>
          )}
        </div>

        {/* アクションボタン */}
        <div className="flex gap-3">
          <button
            onClick={onRetry}
            className="flex-1 px-6 py-3 bg-blue-500 text-white font-semibold rounded-lg hover:bg-blue-600 transition-colors shadow"
          >
            再試行
          </button>

          <button
            onClick={onCancel}
            className="flex-1 px-6 py-3 bg-gray-200 text-gray-700 font-semibold rounded-lg hover:bg-gray-300 transition-colors"
          >
            キャンセル
          </button>
        </div>
      </div>
    </div>
  )
}
