'use client' // クライアントコンポーネント: useState、useRouter、localStorage、イベントハンドラーを使用

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { GeneratedPageContent, PageSection } from '@/types'
import SectionEditModal from '@/components/SectionEditModal'
import MarkdownContent from '@/components/MarkdownContent'

/**
 * SC-05: 生成プレビュー画面
 *
 * クライアントコンポーネントである理由:
 * - useState でプレビューデータ、公開中状態、編集モーダル状態の管理
 * - useEffect で localStorage からプレビューデータを取得
 * - useRouter でページ遷移（公開後、キャンセル後）
 * - localStorage でセクション編集内容の更新
 * - onClick イベントハンドラー（編集、公開、キャンセルボタン）
 *
 * 機能:
 * - 生成されたコンテンツのプレビュー表示
 * - 各セクションの編集機能
 * - キャンセルと公開のアクション
 */
export default function PreviewPage() {
  const router = useRouter()
  const [keyword, setKeyword] = useState<string | null>(null)
  const [content, setContent] = useState<GeneratedPageContent | null>(null)
  const [isPublishing, setIsPublishing] = useState(false)
  const [showCancelConfirm, setShowCancelConfirm] = useState(false)
  const [editingSection, setEditingSection] = useState<PageSection | null>(null)
  const [isEditModalOpen, setIsEditModalOpen] = useState(false)
  const [regeneratePageId, setRegeneratePageId] = useState<string | null>(null) // 再生成元のページID

  useEffect(() => {
    // ローカルストレージから生成されたコンテンツを取得
    // 新規生成の場合は'preview_content'、再生成の場合は'generatedPageData'
    const previewData = localStorage.getItem('preview_content')
    const regenerateData = localStorage.getItem('generatedPageData')

    // 再生成モードのデータがあればそちらを優先
    const dataSource = regenerateData || previewData

    if (!dataSource) {
      // データがない場合はトップページへリダイレクト
      router.push('/')
      return
    }

    try {
      console.log('読み込んだlocalStorageデータ(raw):', dataSource)
      const data = JSON.parse(dataSource)
      console.log('パース後のデータ:', data)

      // データの妥当性チェック
      if (!data.keyword || !data.content || !data.content.sections) {
        console.error('無効なプレビューデータ:', data)
        console.error('keyword:', data.keyword)
        console.error('content:', data.content)
        console.error('sections:', data.content?.sections)
        router.push('/')
        return
      }

      setKeyword(data.keyword)
      setContent(data.content)

      // 再生成モードの場合は元のページIDを保存
      if (data.regeneratePageId) {
        console.log('再生成モード: 元のページID =', data.regeneratePageId)
        setRegeneratePageId(data.regeneratePageId)
      }
    } catch (error) {
      console.error('プレビューデータのパースエラー:', error)
      router.push('/')
    }
  }, [router])

  // キャンセル処理
  const handleCancel = () => {
    setShowCancelConfirm(true)
  }

  // キャンセル確認ダイアログでの確定
  const handleCancelConfirm = () => {
    // ローカルストレージをクリア
    localStorage.removeItem('preview_content')
    localStorage.removeItem('generatedPageData')

    // 再生成モードの場合は元のページに戻る、それ以外は新規作成画面へ
    if (regeneratePageId) {
      router.push(`/pages/${regeneratePageId}`)
    } else {
      router.push('/pages/new')
    }
  }

  // セクション編集ボタンのハンドラー
  const handleEditSection = (sectionType: string) => {
    if (!content) return

    // プレビュー用の擬似PageSectionオブジェクトを作成
    const pseudoSection: PageSection = {
      id: `preview-${sectionType}`, // プレビュー用の一時ID
      page_id: 'preview', // プレビュー用の一時page_id
      section_type: sectionType as 'overview' | 'biography' | 'detail' | 'related' | 'references',
      content: content.sections[sectionType as keyof typeof content.sections],
      order: 0,
      updated_at: new Date().toISOString(),
    }

    setEditingSection(pseudoSection)
    setIsEditModalOpen(true)
  }

  // セクション編集後の保存処理（プレビューページ用）
  const handleSectionSave = () => {
    if (!editingSection || !content) return

    // localStorageのプレビューデータを更新
    const updatedContent = {
      ...content,
      sections: {
        ...content.sections,
        [editingSection.section_type]: editingSection.content,
      },
    }

    // 再生成モードかどうかで保存先を変える
    const storageKey = regeneratePageId ? 'generatedPageData' : 'preview_content'
    const storageData = regeneratePageId
      ? {
          keyword,
          content: updatedContent,
          regeneratePageId,
        }
      : {
          keyword,
          content: updatedContent,
        }

    // localStorageに保存
    localStorage.setItem(storageKey, JSON.stringify(storageData))

    // ステートを更新
    setContent(updatedContent)
    setIsEditModalOpen(false)
    setEditingSection(null)
  }

  // 公開処理
  const handlePublish = async () => {
    if (!keyword || !content) {
      alert('コンテンツが見つかりません')
      return
    }

    setIsPublishing(true)

    try {
      // 再生成モードの場合はPUT、新規作成の場合はPOST
      const isRegenerateMode = !!regeneratePageId

      const url = isRegenerateMode
        ? `/api/pages/${regeneratePageId}`
        : '/api/pages/save'

      const method = isRegenerateMode ? 'PUT' : 'POST'

      const body = isRegenerateMode
        ? JSON.stringify({
            title: content.title,
            sections: content.sections,
          })
        : JSON.stringify({
            keyword,
            content,
          })

      const response = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
        },
        body,
      })

      const data = await response.json()

      if (!response.ok) {
        if (response.status === 401) {
          alert('ログインが必要です。ログインページに移動します。')
          router.push('/login?redirect=/pages/preview')
          return
        }

        if (response.status === 409) {
          alert(`エラー: ${data.error}\n既存のページに移動します。`)
          router.push(`/pages/${data.existingPage.id}`)
          return
        }

        throw new Error(data.error || 'ページの保存に失敗しました')
      }

      // 成功: ローカルストレージをクリアして詳細ページへ
      localStorage.removeItem('preview_content')
      localStorage.removeItem('generatedPageData')

      const targetPageId = isRegenerateMode ? regeneratePageId : data.page.id
      const message = isRegenerateMode
        ? 'ページを更新しました！'
        : 'ページを公開しました！'

      alert(message)
      router.push(`/pages/${targetPageId}`)
    } catch (error) {
      console.error('公開エラー:', error)
      alert(error instanceof Error ? error.message : 'ページの公開に失敗しました')
      setIsPublishing(false)
    }
  }

  if (!content || !keyword) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-8">
        <div className="text-center">
          <div className="inline-block animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500"></div>
          <p className="mt-4 text-gray-600">読み込み中...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="max-w-4xl mx-auto px-4 py-8">
      {/* 警告バナー */}
      <div className="mb-6 p-4 bg-amber-50 border-l-4 border-amber-500 rounded-lg">
        <div className="flex items-start">
          <div className="flex-shrink-0">
            <svg
              className="h-5 w-5 text-amber-500"
              xmlns="http://www.w3.org/2000/svg"
              viewBox="0 0 20 20"
              fill="currentColor"
            >
              <path
                fillRule="evenodd"
                d="M8.485 2.495c.673-1.167 2.357-1.167 3.03 0l6.28 10.875c.673 1.167-.17 2.625-1.516 2.625H3.72c-1.347 0-2.189-1.458-1.515-2.625L8.485 2.495zM10 5a.75.75 0 01.75.75v3.5a.75.75 0 01-1.5 0v-3.5A.75.75 0 0110 5zm0 9a1 1 0 100-2 1 1 0 000 2z"
                clipRule="evenodd"
              />
            </svg>
          </div>
          <div className="ml-3">
            <p className="text-sm font-medium text-amber-800">
              {regeneratePageId
                ? '⚠️ ページの再生成プレビュー'
                : '⚠️ このページはまだ公開されていません'}
            </p>
            <p className="mt-1 text-sm text-amber-700">
              {regeneratePageId
                ? '再生成された内容です。確認・編集してから公開すると、既存のページが更新されます。'
                : '内容を確認し、必要に応じて各セクションを編集してから公開してください。'}
            </p>
          </div>
        </div>
      </div>

      {/* ページタイトル */}
      <div className="bg-white border border-gray-300 rounded-lg p-6 mb-6">
        <h1 className="text-3xl font-bold text-gray-900 mb-2">
          {content.title}
        </h1>
        <p className="text-sm text-gray-500">
          キーワード: <span className="font-medium">{keyword}</span>
        </p>
      </div>

      {/* コンテンツセクション */}
      <div className="space-y-6 mb-8">
        {/* 概要 */}
        <section className="bg-white border border-gray-300 rounded-lg p-6">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-xl font-semibold text-gray-900 flex items-center">
              <svg
                className="w-5 h-5 mr-2 text-blue-500"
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
              概要
            </h2>
            <button
              type="button"
              className="px-3 py-1 text-sm bg-blue-500 hover:bg-blue-600 text-white rounded transition-colors"
              onClick={() => handleEditSection('overview')}
            >
              編集
            </button>
          </div>
          <div className="text-gray-700 leading-relaxed">
            <MarkdownContent content={content.sections?.overview || '内容がありません'} />
          </div>
        </section>

        {/* 略歴 */}
        <section className="bg-white border border-gray-300 rounded-lg p-6">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-xl font-semibold text-gray-900 flex items-center">
              <svg
                className="w-5 h-5 mr-2 text-green-500"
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
              略歴
            </h2>
            <button
              type="button"
              className="px-3 py-1 text-sm bg-blue-500 hover:bg-blue-600 text-white rounded transition-colors"
              onClick={() => handleEditSection('biography')}
            >
              編集
            </button>
          </div>
          <div className="text-gray-700 leading-relaxed">
            <MarkdownContent content={content.sections?.biography || '内容がありません'} />
          </div>
        </section>

        {/* 詳細説明 */}
        <section className="bg-white border border-gray-300 rounded-lg p-6">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-xl font-semibold text-gray-900 flex items-center">
              <svg
                className="w-5 h-5 mr-2 text-purple-500"
                xmlns="http://www.w3.org/2000/svg"
                viewBox="0 0 20 20"
                fill="currentColor"
              >
                <path
                  fillRule="evenodd"
                  d="M4 4a2 2 0 012-2h4.586A2 2 0 0112 2.586L15.414 6A2 2 0 0116 7.414V16a2 2 0 01-2 2H6a2 2 0 01-2-2V4zm2 6a1 1 0 011-1h6a1 1 0 110 2H7a1 1 0 01-1-1zm1 3a1 1 0 100 2h6a1 1 0 100-2H7z"
                  clipRule="evenodd"
                />
              </svg>
              詳細説明
            </h2>
            <button
              type="button"
              className="px-3 py-1 text-sm bg-blue-500 hover:bg-blue-600 text-white rounded transition-colors"
              onClick={() => handleEditSection('detail')}
            >
              編集
            </button>
          </div>
          <div className="text-gray-700 leading-relaxed">
            <MarkdownContent content={content.sections?.detail || '内容がありません'} />
          </div>
        </section>

        {/* 関連項目 */}
        <section className="bg-white border border-gray-300 rounded-lg p-6">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-xl font-semibold text-gray-900 flex items-center">
              <svg
                className="w-5 h-5 mr-2 text-orange-500"
                xmlns="http://www.w3.org/2000/svg"
                viewBox="0 0 20 20"
                fill="currentColor"
              >
                <path d="M11 3a1 1 0 10-2 0v1a1 1 0 102 0V3zM15.657 5.757a1 1 0 00-1.414-1.414l-.707.707a1 1 0 001.414 1.414l.707-.707zM18 10a1 1 0 01-1 1h-1a1 1 0 110-2h1a1 1 0 011 1zM5.05 6.464A1 1 0 106.464 5.05l-.707-.707a1 1 0 00-1.414 1.414l.707.707zM5 10a1 1 0 01-1 1H3a1 1 0 110-2h1a1 1 0 011 1zM8 16v-1h4v1a2 2 0 11-4 0zM12 14c.015-.34.208-.646.477-.859a4 4 0 10-4.954 0c.27.213.462.519.476.859h4.002z" />
              </svg>
              関連項目
            </h2>
            <button
              type="button"
              className="px-3 py-1 text-sm bg-blue-500 hover:bg-blue-600 text-white rounded transition-colors"
              onClick={() => handleEditSection('related')}
            >
              編集
            </button>
          </div>
          <div className="text-gray-700 leading-relaxed">
            <MarkdownContent content={content.sections?.related || '内容がありません'} />
          </div>
        </section>

        {/* 参考文献 */}
        <section className="bg-white border border-gray-300 rounded-lg p-6">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-xl font-semibold text-gray-900 flex items-center">
              <svg
                className="w-5 h-5 mr-2 text-red-500"
                xmlns="http://www.w3.org/2000/svg"
                viewBox="0 0 20 20"
                fill="currentColor"
              >
                <path d="M9 4.804A7.968 7.968 0 005.5 4c-1.255 0-2.443.29-3.5.804v10A7.969 7.969 0 015.5 14c1.669 0 3.218.51 4.5 1.385A7.962 7.962 0 0114.5 14c1.255 0 2.443.29 3.5.804v-10A7.968 7.968 0 0014.5 4c-1.255 0-2.443.29-3.5.804V12a1 1 0 11-2 0V4.804z" />
              </svg>
              参考文献
            </h2>
            <button
              type="button"
              className="px-3 py-1 text-sm bg-blue-500 hover:bg-blue-600 text-white rounded transition-colors"
              onClick={() => handleEditSection('references')}
            >
              編集
            </button>
          </div>
          <div className="text-gray-700 leading-relaxed">
            <MarkdownContent content={content.sections?.references || '内容がありません'} />
          </div>
        </section>
      </div>

      {/* アクションボタン */}
      <div className="flex space-x-4">
        <button
          type="button"
          onClick={handleCancel}
          disabled={isPublishing}
          className="flex-1 px-6 py-3 bg-gray-500 hover:bg-gray-600 text-white font-semibold rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
        >
          キャンセル
        </button>
        <button
          type="button"
          onClick={handlePublish}
          disabled={isPublishing}
          className="flex-1 px-6 py-3 bg-blue-500 hover:bg-blue-600 text-white font-semibold rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center"
        >
          {isPublishing ? (
            <>
              <svg
                className="animate-spin -ml-1 mr-3 h-5 w-5 text-white"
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
              公開中...
            </>
          ) : (
            '公開する'
          )}
        </button>
      </div>

      {/* キャンセル確認ダイアログ */}
      {showCancelConfirm && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 px-4">
          <div className="bg-white rounded-lg shadow-xl max-w-md w-full p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">
              ページ作成をキャンセルしますか？
            </h3>
            <p className="text-gray-600 mb-6">
              生成されたコンテンツは破棄されます。この操作は取り消せません。
            </p>
            <div className="flex space-x-4">
              <button
                type="button"
                onClick={() => setShowCancelConfirm(false)}
                className="flex-1 px-4 py-2 bg-gray-500 hover:bg-gray-600 text-white rounded-lg transition-colors"
              >
                戻る
              </button>
              <button
                type="button"
                onClick={handleCancelConfirm}
                className="flex-1 px-4 py-2 bg-red-500 hover:bg-red-600 text-white rounded-lg transition-colors"
              >
                キャンセルする
              </button>
            </div>
          </div>
        </div>
      )}

      {/* セクション編集モーダル */}
      <SectionEditModal
        isOpen={isEditModalOpen}
        section={editingSection}
        pageId="preview" // プレビューページ用のダミーID
        onClose={() => {
          setIsEditModalOpen(false)
          setEditingSection(null)
        }}
        onSave={handleSectionSave}
      />
    </div>
  )
}
