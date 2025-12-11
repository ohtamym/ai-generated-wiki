'use client' // クライアントコンポーネント: useState、useRouter、localStorage、フォームイベントハンドラーを使用

import { useState, useEffect } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { GeneratedPageContent } from '@/types'
import GenerationErrorModal from '@/components/GenerationErrorModal'

/**
 * SC-04: ページ生成画面
 *
 * クライアントコンポーネントである理由:
 * - useState でキーワード入力、生成中状態、エラー状態の管理
 * - useEffect でクエリパラメータからキーワードを取得
 * - useRouter でプレビューページへの遷移
 * - useSearchParams でURLパラメータ読み取り
 * - localStorage で生成データをプレビューページに受け渡し
 * - onSubmit、onChange、onClick イベントハンドラー
 *
 * 機能：
 * - キーワード入力フォーム
 * - 生成ボタン
 * - ローディング状態（スピナー、進捗メッセージ）
 * - 重複警告の表示
 * - エラー表示（リトライ/キャンセル）
 * - 生成成功後のプレビュー画面への遷移
 */
export default function NewPagePage() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const [keyword, setKeyword] = useState('')

  // クエリパラメータからキーワードを取得
  useEffect(() => {
    const keywordFromQuery = searchParams?.get('keyword')
    if (keywordFromQuery) {
      setKeyword(keywordFromQuery)
    }
  }, [searchParams])
  const [isGenerating, setIsGenerating] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [duplicatePageId, setDuplicatePageId] = useState<string | null>(null)
  const [validationError, setValidationError] = useState<string | null>(null)

  // キーワードのリアルタイムバリデーション
  const validateKeyword = (value: string): string | null => {
    if (value.length === 0) {
      return null // 空の場合はエラー表示しない
    }
    if (value.length > 100) {
      return 'キーワードは100文字以内で入力してください'
    }
    return null
  }

  // キーワード入力ハンドラ
  const handleKeywordChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value
    setKeyword(value)
    setValidationError(validateKeyword(value))
    setError(null)
    setDuplicatePageId(null)
  }

  // 生成処理
  const handleGenerate = async () => {
    // バリデーション
    const trimmedKeyword = keyword.trim()

    if (trimmedKeyword.length === 0) {
      setValidationError('キーワードを入力してください')
      return
    }

    if (trimmedKeyword.length > 100) {
      setValidationError('キーワードは100文字以内で入力してください')
      return
    }

    setValidationError(null)
    setError(null)
    setDuplicatePageId(null)
    setIsGenerating(true)

    try {
      const response = await fetch('/api/pages/generate', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ keyword: trimmedKeyword }),
      })

      const data = await response.json()

      if (!response.ok) {
        // 重複エラー（409）の場合
        if (response.status === 409 && data.existingPage) {
          setDuplicatePageId(data.existingPage.id)
          setError(data.message)
          return
        }

        // 認証エラー（401）の場合
        if (response.status === 401) {
          setError('ログインが必要です。ログインページに移動します。')
          setTimeout(() => {
            router.push('/login')
          }, 2000)
          return
        }

        // その他のエラー
        // Gemini API過負荷エラーの場合、よりわかりやすいメッセージを表示
        let errorMessage = data.message || 'ページの生成に失敗しました'

        if (errorMessage.includes('overloaded') || errorMessage.includes('503')) {
          errorMessage = 'AIサーバーが混雑しています。数秒待ってから「再試行」ボタンを押してください。'
        } else if (errorMessage.includes('quota') || errorMessage.includes('limit')) {
          errorMessage = 'API利用制限に達しました。しばらく時間をおいてから再度お試しください。'
        } else if (errorMessage.includes('timeout')) {
          errorMessage = 'タイムアウトしました。もう一度お試しください。'
        }

        setError(errorMessage)
        return
      }

      // 成功時：生成されたコンテンツをプレビュー画面に渡す
      // プレビュー画面は次のチケット（AIWIKI-013）で実装予定のため、
      // 現時点では一時的にローカルストレージに保存して遷移
      const generatedContent: GeneratedPageContent = data.content
      localStorage.setItem('preview_content', JSON.stringify({
        keyword: trimmedKeyword,
        content: generatedContent,
      }))

      // プレビュー画面へ遷移
      router.push('/pages/preview')
    } catch (err) {
      console.error('生成エラー:', err)
      setError('予期しないエラーが発生しました。もう一度お試しください。')
    } finally {
      setIsGenerating(false)
    }
  }

  // リトライ処理
  const handleRetry = () => {
    setError(null)
    setDuplicatePageId(null)
    handleGenerate()
  }

  // キャンセル処理
  const handleCancel = () => {
    setError(null)
    setDuplicatePageId(null)
    setKeyword('')
    setValidationError(null)
  }

  // Enterキーでの生成
  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' && !isGenerating && !validationError && keyword.trim().length > 0) {
      handleGenerate()
    }
  }

  return (
    <div className="max-w-4xl mx-auto px-4 py-8">
      {/* ページヘッダー */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900 mb-2">
          新しいページを生成
        </h1>
        <p className="text-gray-600">
          キーワードを入力すると、AI が Wikipedia 風のページを自動生成します。
        </p>
      </div>

      {/* メインコンテンツエリア */}
      <div className="bg-white border border-gray-300 rounded-lg shadow-sm p-6">
        {/* キーワード入力フォーム */}
        <div className="mb-6">
          <label htmlFor="keyword" className="block text-sm font-semibold text-gray-700 mb-2">
            キーワード
          </label>
          <input
            type="text"
            id="keyword"
            value={keyword}
            onChange={handleKeywordChange}
            onKeyDown={handleKeyDown}
            disabled={isGenerating}
            placeholder="例: 人工知能、富士山、夏目漱石"
            className={`w-full px-4 py-3 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:bg-gray-100 disabled:cursor-not-allowed ${
              validationError ? 'border-red-500' : 'border-gray-300'
            }`}
            maxLength={100}
          />

          {/* 文字数カウント */}
          <div className="mt-1 flex items-center justify-between">
            <div className="text-sm text-gray-500">
              {keyword.length}/100 文字
            </div>
            {validationError && (
              <div className="text-sm text-red-600">
                {validationError}
              </div>
            )}
          </div>
        </div>

        {/* 生成ボタン */}
        <button
          onClick={handleGenerate}
          disabled={isGenerating || !!validationError || keyword.trim().length === 0}
          className="w-full bg-blue-500 hover:bg-blue-600 text-white font-semibold py-3 px-6 rounded-lg disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors"
        >
          {isGenerating ? '生成中...' : '生成する'}
        </button>

        {/* ローディング状態 */}
        {isGenerating && (
          <div className="mt-6 p-4 bg-blue-50 border border-blue-200 rounded-lg">
            <div className="flex items-start">
              {/* スピナー */}
              <div className="flex-shrink-0 mr-3">
                <svg
                  className="animate-spin h-6 w-6 text-blue-500"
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
              </div>

              {/* 進捗メッセージ */}
              <div>
                <p className="text-sm font-semibold text-blue-900 mb-1">
                  ページを生成中...
                </p>
                <p className="text-xs text-blue-700">
                  AI が「{keyword.trim()}」について調べています。しばらくお待ちください。
                </p>
              </div>
            </div>
          </div>
        )}

        {/* 重複警告 */}
        {duplicatePageId && error && (
          <div className="mt-6 p-4 bg-amber-50 border border-amber-200 rounded-lg">
            <div className="flex items-start">
              {/* 警告アイコン */}
              <div className="flex-shrink-0 mr-3">
                <svg
                  className="h-6 w-6 text-amber-500"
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

              {/* メッセージ */}
              <div className="flex-1">
                <p className="text-sm font-semibold text-amber-900 mb-2">
                  {error}
                </p>
                <p className="text-xs text-amber-700 mb-3">
                  このキーワードのページは既に存在します。既存のページを表示しますか？
                </p>

                {/* アクションボタン */}
                <div className="flex space-x-2">
                  <a
                    href={`/pages/${duplicatePageId}`}
                    className="px-4 py-2 bg-amber-500 hover:bg-amber-600 text-white text-sm font-semibold rounded transition-colors inline-block"
                  >
                    ページを見る
                  </a>
                  <button
                    onClick={handleCancel}
                    className="px-4 py-2 bg-white hover:bg-gray-50 border border-gray-300 text-gray-700 text-sm font-semibold rounded transition-colors"
                  >
                    キャンセル
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

      </div>

      {/* 生成失敗エラーモーダル（重複以外） */}
      <GenerationErrorModal
        isOpen={!!error && !duplicatePageId}
        errorMessage={error || undefined}
        onRetry={handleRetry}
        onCancel={handleCancel}
      />

      {/* 使い方のヒント */}
      <div className="mt-8 p-4 bg-gray-50 border border-gray-200 rounded-lg">
        <h2 className="text-sm font-semibold text-gray-900 mb-2">
          使い方のヒント
        </h2>
        <ul className="text-sm text-gray-700 space-y-1 list-disc list-inside">
          <li>人物名、地名、概念、出来事など、様々なキーワードで生成できます</li>
          <li>既に存在するキーワードの場合は、重複警告が表示されます</li>
          <li>生成されたページは、公開前にプレビューで確認・編集できます</li>
          <li>生成には数秒から数十秒かかる場合があります</li>
        </ul>
      </div>
    </div>
  )
}
