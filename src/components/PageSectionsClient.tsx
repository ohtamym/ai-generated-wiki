'use client' // クライアントコンポーネント: useState、onClick イベントハンドラー、useRouter を使用

/**
 * クライアントコンポーネントである理由:
 * - useState でセクション編集モーダルと成功メッセージの状態管理
 * - onClick イベントハンドラー（編集ボタン、関連項目のリンク）
 * - useRouter で関連項目クリック時の検索ページ遷移とページリフレッシュ
 * - 動的なコンテンツ変更（編集保存後のページ再取得）
 */

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { PageSection } from '@/types'
import SectionEditModal from '@/components/SectionEditModal'
import MarkdownContent from '@/components/MarkdownContent'

interface PageSectionsClientProps {
  sections: PageSection[]
  pageId: string
  isAuthenticated: boolean
}

export default function PageSectionsClient({
  sections,
  pageId,
  isAuthenticated,
}: PageSectionsClientProps) {
  const router = useRouter()
  const [editingSection, setEditingSection] = useState<PageSection | null>(null)
  const [isEditModalOpen, setIsEditModalOpen] = useState(false)
  const [successMessage, setSuccessMessage] = useState<string | null>(null)

  // 関連項目セクションのコンテンツをリンク化する
  const renderRelatedContent = (content: string) => {
    // 行ごとに分割
    const lines = content.split('\n')
    return lines.map((line, index) => {
      // 箇条書き（-や•で始まる行）を検出
      const bulletMatch = line.match(/^[\s]*[-•]\s*(.+)$/)
      if (bulletMatch) {
        const keyword = bulletMatch[1].trim()
        return (
          <div key={index} className="flex items-start mb-2">
            <span className="mr-2">•</span>
            <button
              onClick={() => router.push(`/search?q=${encodeURIComponent(keyword)}`)}
              className="text-blue-600 hover:text-blue-800 hover:underline text-left"
            >
              {keyword}
            </button>
          </div>
        )
      }
      // 通常のテキスト
      return line ? (
        <div key={index} className="mb-2">
          {line}
        </div>
      ) : (
        <div key={index} className="mb-2"></div>
      )
    })
  }

  // 編集ボタンクリック時の処理
  const handleEditClick = (section: PageSection) => {
    setEditingSection(section)
    setIsEditModalOpen(true)
  }

  // 編集モーダルを閉じる
  const handleCloseEditModal = () => {
    setIsEditModalOpen(false)
    setEditingSection(null)
  }

  // 編集保存後の処理
  const handleSaveEdit = () => {
    // サーバーコンポーネントを再レンダリングして最新データを取得
    router.refresh()
    // 成功メッセージを表示
    setSuccessMessage('保存しました')
    setTimeout(() => {
      setSuccessMessage(null)
    }, 3000)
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

      {/* セクション表示 */}
      <div className="space-y-6">
        {sections.map((section) => (
          <section
            key={section.id}
            className="bg-white border border-gray-300 rounded-lg p-6"
          >
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-2xl font-semibold text-gray-900 flex items-center">
                {getSectionIcon(section.section_type)}
                {getSectionTitle(section.section_type)}
              </h2>
              {isAuthenticated && (
                <button
                  type="button"
                  className="px-3 py-1 text-sm bg-blue-500 hover:bg-blue-600 text-white rounded transition-colors"
                  onClick={() => handleEditClick(section)}
                >
                  編集
                </button>
              )}
            </div>
            <div className="text-gray-700 leading-relaxed">
              {section.section_type === 'related' ? (
                renderRelatedContent(section.content)
              ) : (
                <MarkdownContent content={section.content} />
              )}
            </div>
          </section>
        ))}
      </div>

      {/* セクション編集モーダル */}
      <SectionEditModal
        isOpen={isEditModalOpen}
        section={editingSection}
        pageId={pageId}
        onClose={handleCloseEditModal}
        onSave={handleSaveEdit}
      />
    </>
  )
}

// セクションタイトルを取得
function getSectionTitle(sectionType: string): string {
  const titles: Record<string, string> = {
    overview: '概要',
    biography: '略歴',
    detail: '詳細説明',
    related: '関連項目',
    references: '参考文献',
  }
  return titles[sectionType] || sectionType
}

// セクションアイコンを取得
function getSectionIcon(sectionType: string) {
  const iconClass = 'w-6 h-6 mr-2'
  const icons: Record<string, JSX.Element> = {
    overview: (
      <svg
        className={`${iconClass} text-blue-500`}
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
    ),
    biography: (
      <svg
        className={`${iconClass} text-green-500`}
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
    ),
    detail: (
      <svg
        className={`${iconClass} text-purple-500`}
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
    ),
    related: (
      <svg
        className={`${iconClass} text-orange-500`}
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 20 20"
        fill="currentColor"
      >
        <path d="M11 3a1 1 0 10-2 0v1a1 1 0 102 0V3zM15.657 5.757a1 1 0 00-1.414-1.414l-.707.707a1 1 0 001.414 1.414l.707-.707zM18 10a1 1 0 01-1 1h-1a1 1 0 110-2h1a1 1 0 011 1zM5.05 6.464A1 1 0 106.464 5.05l-.707-.707a1 1 0 00-1.414 1.414l.707.707zM5 10a1 1 0 01-1 1H3a1 1 0 110-2h1a1 1 0 011 1zM8 16v-1h4v1a2 2 0 11-4 0zM12 14c.015-.34.208-.646.477-.859a4 4 0 10-4.954 0c.27.213.462.519.476.859h4.002z" />
      </svg>
    ),
    references: (
      <svg
        className={`${iconClass} text-red-500`}
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 20 20"
        fill="currentColor"
      >
        <path d="M9 4.804A7.968 7.968 0 005.5 4c-1.255 0-2.443.29-3.5.804v10A7.969 7.969 0 015.5 14c1.669 0 3.218.51 4.5 1.385A7.962 7.962 0 0114.5 14c1.255 0 2.443.29 3.5.804v-10A7.968 7.968 0 0014.5 4c-1.255 0-2.443.29-3.5.804V12a1 1 0 11-2 0V4.804z" />
      </svg>
    ),
  }
  return icons[sectionType] || null
}
