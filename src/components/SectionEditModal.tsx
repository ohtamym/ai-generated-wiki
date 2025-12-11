'use client' // クライアントコンポーネント: useState、useEffect、useRef、localStorage、イベントハンドラーを使用

import { useState, useEffect, useRef } from 'react'
import { PageSection } from '@/types'

interface SectionEditModalProps {
  isOpen: boolean
  section: PageSection | null
  pageId: string
  onClose: () => void
  onSave: () => void
}

/**
 * SC-07: セクション編集モーダル
 *
 * クライアントコンポーネントである理由:
 * - useState でフォーム入力、画像アップロード、エラー状態の管理
 * - useEffect でモーダルの表示/非表示処理
 * - useRef でオーバーレイクリック判定
 * - localStorage でプレビューモードのデータ更新
 * - onChange、onClick、onSubmit など多数のイベントハンドラー
 *
 * 機能:
 * - セクションのコンテンツを編集
 * - テキストエリアでの編集（MVP段階）
 * - 画像のアップロード
 * - 保存/キャンセル
 * - 未保存の変更がある場合の確認ダイアログ
 */
export default function SectionEditModal({
  isOpen,
  section,
  pageId,
  onClose,
  onSave,
}: SectionEditModalProps) {
  const [content, setContent] = useState('')
  const [originalContent, setOriginalContent] = useState('')
  const [isSaving, setIsSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [isUploading, setIsUploading] = useState(false)
  const [uploadProgress, setUploadProgress] = useState<string | null>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)

  // セクションが変更されたら内容をリセット
  useEffect(() => {
    if (section) {
      setContent(section.content)
      setOriginalContent(section.content)
      setError(null)
    }
  }, [section])

  // モーダルが開いていない場合は何も表示しない
  if (!isOpen || !section) {
    return null
  }

  // セクション名を取得
  const getSectionTitle = (sectionType: string): string => {
    const titles: Record<string, string> = {
      overview: '概要',
      biography: '略歴',
      detail: '詳細説明',
      related: '関連項目',
      references: '参考文献',
    }
    return titles[sectionType] || sectionType
  }

  // 変更があるかチェック
  const hasChanges = content !== originalContent

  // 閉じる処理
  const handleClose = () => {
    if (hasChanges) {
      const confirmed = window.confirm(
        '未保存の変更があります。保存せずに閉じますか？'
      )
      if (!confirmed) {
        return
      }
    }
    setContent(originalContent)
    setError(null)
    onClose()
  }

  // 画像アップロード処理
  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    // バリデーション
    const allowedTypes = ['image/jpeg', 'image/png', 'image/gif']
    if (!allowedTypes.includes(file.type)) {
      setError('対応している形式はJPEG、PNG、GIFのみです')
      return
    }

    if (file.size > 5 * 1024 * 1024) {
      setError('ファイルサイズは5MB以下にしてください')
      return
    }

    setIsUploading(true)
    setError(null)
    setUploadProgress('アップロード中...')

    try {
      const formData = new FormData()
      formData.append('file', file)
      formData.append('caption', '') // キャプションは空で送信（今後拡張可能）

      const response = await fetch(`/api/pages/${pageId}/images`, {
        method: 'POST',
        body: formData,
      })

      const data = await response.json()

      if (!response.ok) {
        setError(data.error || '画像のアップロードに失敗しました')
        return
      }

      setUploadProgress('アップロードが完了しました')

      // 成功メッセージを表示後、モーダルを閉じてページを更新
      setTimeout(() => {
        setUploadProgress(null)
        // ファイル選択をリセット
        if (fileInputRef.current) {
          fileInputRef.current.value = ''
        }
        // セクション編集の変更がなければモーダルを閉じてページを更新
        if (!hasChanges) {
          onSave() // ページをリロード
          onClose()
        }
      }, 1500)
    } catch (err) {
      console.error('画像アップロードエラー:', err)
      setError('予期しないエラーが発生しました')
    } finally {
      setIsUploading(false)
    }
  }

  // 保存処理
  const handleSave = async () => {
    // バリデーション
    if (content.trim().length === 0) {
      setError('コンテンツを入力してください')
      return
    }

    if (content.length > 10000) {
      setError('コンテンツは10000文字以内で入力してください')
      return
    }

    setIsSaving(true)
    setError(null)

    try {
      // プレビューモードの場合はAPI呼び出しをスキップ
      if (pageId === 'preview') {
        // セクションのコンテンツを更新
        if (section) {
          section.content = content.trim()
        }
        setOriginalContent(content.trim())
        onSave()
        onClose()
        setIsSaving(false)
        return
      }

      // 通常モード: API経由で保存
      const response = await fetch(
        `/api/pages/${pageId}/sections/${section.id}`,
        {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ content: content.trim() }),
        }
      )

      const data = await response.json()

      if (!response.ok) {
        setError(data.error || 'セクションの保存に失敗しました')
        return
      }

      // 成功時
      setOriginalContent(content.trim())
      onSave()
      onClose()
    } catch (err) {
      console.error('セクション保存エラー:', err)
      setError('予期しないエラーが発生しました')
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <>
      {/* モーダルオーバーレイ */}
      <div
        className="fixed inset-0 bg-black bg-opacity-50 z-40"
        onClick={handleClose}
        onKeyDown={(e) => {
          if (e.key === 'Escape') {
            handleClose()
          }
        }}
        role="button"
        tabIndex={0}
        aria-label="モーダルを閉じる"
      ></div>

      {/* モーダルコンテンツ */}
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
        <div
          className="bg-white rounded-lg shadow-xl w-full max-w-4xl max-h-[90vh] flex flex-col"
          role="dialog"
          aria-modal="true"
        >
          {/* ヘッダー */}
          <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200">
            <h2 className="text-xl font-semibold text-gray-900">
              セクションを編集: {getSectionTitle(section.section_type)}
            </h2>
            <button
              type="button"
              onClick={handleClose}
              className="text-gray-400 hover:text-gray-600 transition-colors"
              aria-label="閉じる"
            >
              <svg
                className="w-6 h-6"
                xmlns="http://www.w3.org/2000/svg"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M6 18L18 6M6 6l12 12"
                />
              </svg>
            </button>
          </div>

          {/* コンテンツエリア */}
          <div className="flex-1 overflow-y-auto px-6 py-4">
            {/* エディタ（MVP段階はテキストエリア） */}
            <div className="mb-4">
              <label
                htmlFor="section-content"
                className="block text-sm font-semibold text-gray-700 mb-2"
              >
                コンテンツ
              </label>
              <textarea
                id="section-content"
                value={content}
                onChange={(e) => setContent(e.target.value)}
                disabled={isSaving}
                className="w-full h-96 px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:bg-gray-100 disabled:cursor-not-allowed font-mono text-sm"
                placeholder="セクションのコンテンツを入力してください..."
              />
              <div className="mt-1 flex items-center justify-between">
                <div className="text-sm text-gray-500">
                  {content.length}/10000 文字
                </div>
                {hasChanges && (
                  <div className="text-sm text-amber-600">未保存の変更があります</div>
                )}
              </div>
            </div>

            {/* エラーメッセージ */}
            {error && (
              <div className="mb-4 p-4 bg-red-50 border border-red-200 rounded-lg">
                <div className="flex items-start">
                  <svg
                    className="w-5 h-5 text-red-500 mr-2 flex-shrink-0 mt-0.5"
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
                  <p className="text-sm text-red-800">{error}</p>
                </div>
              </div>
            )}

            {/* 画像アップロード（プレビューモードでは非表示） */}
            {pageId !== 'preview' && (
              <div className="mb-4 p-4 border border-gray-300 rounded-lg">
                <h3 className="text-sm font-semibold text-gray-900 mb-2">
                  📎 画像をアップロード
                </h3>
                <p className="text-xs text-gray-600 mb-3">
                  対応形式: JPEG, PNG, GIF / 最大サイズ: 5MB
                </p>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/gif"
                  onChange={handleImageUpload}
                  disabled={isUploading || isSaving}
                  className="block w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-sm file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100 disabled:opacity-50 disabled:cursor-not-allowed"
                />
                {uploadProgress && (
                  <div className="mt-2 text-sm text-green-600">
                    {uploadProgress}
                  </div>
                )}
                <p className="mt-2 text-xs text-gray-500">
                  ※ アップロードした画像は保存後にページに表示されます
                </p>
              </div>
            )}

            {/* ヒント */}
            <div className="p-4 bg-blue-50 border border-blue-200 rounded-lg">
              <h3 className="text-sm font-semibold text-blue-900 mb-1">
                編集のヒント
              </h3>
              <ul className="text-sm text-blue-800 space-y-1 list-disc list-inside">
                <li>改行を入れることで段落を分けることができます</li>
                <li>保存後、変更はすぐにページに反映されます</li>
                <li>編集履歴は自動的に記録されます</li>
                <li>画像は編集とは別にアップロードされます</li>
              </ul>
            </div>
          </div>

          {/* フッター */}
          <div className="flex items-center justify-end gap-3 px-6 py-4 border-t border-gray-200">
            <button
              type="button"
              onClick={handleClose}
              disabled={isSaving}
              className="px-6 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              キャンセル
            </button>
            <button
              type="button"
              onClick={handleSave}
              disabled={isSaving || !hasChanges}
              className="px-6 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isSaving ? '保存中...' : '保存'}
            </button>
          </div>
        </div>
      </div>
    </>
  )
}
