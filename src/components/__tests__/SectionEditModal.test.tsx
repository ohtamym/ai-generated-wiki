/**
 * SectionEditModalコンポーネントのテスト
 */

import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import SectionEditModal from '../SectionEditModal'
import { PageSection } from '@/types'

// fetchのモック
global.fetch = jest.fn()

describe('SectionEditModal', () => {
  const mockSection: PageSection = {
    id: 'section-1',
    page_id: 'page-1',
    section_type: 'overview',
    content: 'テスト概要コンテンツ',
    order: 1,
    updated_at: '2025-01-01T00:00:00.000Z',
  }

  const mockOnClose = jest.fn()
  const mockOnSave = jest.fn()

  beforeEach(() => {
    jest.clearAllMocks()
    ;(global.fetch as jest.Mock).mockClear()
  })

  describe('表示・非表示', () => {
    it('isOpenがfalseの場合、何も表示されない', () => {
      const { container } = render(
        <SectionEditModal
          isOpen={false}
          section={mockSection}
          pageId="page-1"
          onClose={mockOnClose}
          onSave={mockOnSave}
        />
      )

      expect(container.firstChild).toBeNull()
    })

    it('sectionがnullの場合、何も表示されない', () => {
      const { container } = render(
        <SectionEditModal
          isOpen={true}
          section={null}
          pageId="page-1"
          onClose={mockOnClose}
          onSave={mockOnSave}
        />
      )

      expect(container.firstChild).toBeNull()
    })

    it('isOpenがtrueかつsectionがある場合、モーダルが表示される', () => {
      render(
        <SectionEditModal
          isOpen={true}
          section={mockSection}
          pageId="page-1"
          onClose={mockOnClose}
          onSave={mockOnSave}
        />
      )

      expect(screen.getByText('セクションを編集: 概要')).toBeInTheDocument()
      expect(screen.getByDisplayValue('テスト概要コンテンツ')).toBeInTheDocument()
    })
  })

  describe('セクションタイトル', () => {
    it('overview → 概要', () => {
      render(
        <SectionEditModal
          isOpen={true}
          section={{ ...mockSection, section_type: 'overview' }}
          pageId="page-1"
          onClose={mockOnClose}
          onSave={mockOnSave}
        />
      )

      expect(screen.getByText('セクションを編集: 概要')).toBeInTheDocument()
    })

    it('biography → 略歴', () => {
      render(
        <SectionEditModal
          isOpen={true}
          section={{ ...mockSection, section_type: 'biography' }}
          pageId="page-1"
          onClose={mockOnClose}
          onSave={mockOnSave}
        />
      )

      expect(screen.getByText('セクションを編集: 略歴')).toBeInTheDocument()
    })

    it('detail → 詳細説明', () => {
      render(
        <SectionEditModal
          isOpen={true}
          section={{ ...mockSection, section_type: 'detail' }}
          pageId="page-1"
          onClose={mockOnClose}
          onSave=  {mockOnSave}
        />
      )

      expect(screen.getByText('セクションを編集: 詳細説明')).toBeInTheDocument()
    })
  })

  describe('編集機能', () => {
    it('テキストエリアに入力できる', async () => {
      const user = userEvent.setup()
      render(
        <SectionEditModal
          isOpen={true}
          section={mockSection}
          pageId="page-1"
          onClose={mockOnClose}
          onSave={mockOnSave}
        />
      )

      const textarea = screen.getByLabelText('コンテンツ')
      await user.clear(textarea)
      await user.type(textarea, '新しいコンテンツ')

      expect(textarea).toHaveValue('新しいコンテンツ')
    })

    it('変更がある場合、未保存の変更メッセージが表示される', async () => {
      const user = userEvent.setup()
      render(
        <SectionEditModal
          isOpen={true}
          section={mockSection}
          pageId="page-1"
          onClose={mockOnClose}
          onSave={mockOnSave}
        />
      )

      const textarea = screen.getByLabelText('コンテンツ')
      await user.type(textarea, '追加テキスト')

      expect(screen.getByText('未保存の変更があります')).toBeInTheDocument()
    })

    it('文字数カウンターが表示される', () => {
      render(
        <SectionEditModal
          isOpen={true}
          section={mockSection}
          pageId="page-1"
          onClose={mockOnClose}
          onSave={mockOnSave}
        />
      )

      expect(screen.getByText(/\/10000 文字/)).toBeInTheDocument()
    })
  })

  describe('保存機能', () => {
    it('変更がない場合、保存ボタンが無効化される', () => {
      render(
        <SectionEditModal
          isOpen={true}
          section={mockSection}
          pageId="page-1"
          onClose={mockOnClose}
          onSave={mockOnSave}
        />
      )

      const saveButton = screen.getByText('保存')
      expect(saveButton).toBeDisabled()
    })

    it('空のコンテンツで保存しようとするとエラーが表示される', async () => {
      const user = userEvent.setup()
      render(
        <SectionEditModal
          isOpen={true}
          section={mockSection}
          pageId="page-1"
          onClose={mockOnClose}
          onSave={mockOnSave}
        />
      )

      const textarea = screen.getByLabelText('コンテンツ')
      await user.clear(textarea)

      const saveButton = screen.getByText('保存')
      await user.click(saveButton)

      expect(screen.getByText('コンテンツを入力してください')).toBeInTheDocument()
    })

    it('10000文字を超える場合、エラーが表示される', async () => {
      const user = userEvent.setup()
      render(
        <SectionEditModal
          isOpen={true}
          section={mockSection}
          pageId="page-1"
          onClose={mockOnClose}
          onSave={mockOnSave}
        />
      )

      const textarea = screen.getByLabelText('コンテンツ') as HTMLTextAreaElement
      // 直接値を設定（userEvent.typeだと遅すぎるため）
      fireEvent.change(textarea, { target: { value: 'あ'.repeat(10001) } })

      const saveButton = screen.getByText('保存')
      await user.click(saveButton)

      expect(screen.getByText('コンテンツは10000文字以内で入力してください')).toBeInTheDocument()
    })

    it('正常に保存できる', async () => {
      const user = userEvent.setup()
      ;(global.fetch as jest.Mock).mockResolvedValueOnce({
        ok: true,
        json: async () => ({ success: true }),
      })

      render(
        <SectionEditModal
          isOpen={true}
          section={mockSection}
          pageId="page-1"
          onClose={mockOnClose}
          onSave={mockOnSave}
        />
      )

      const textarea = screen.getByLabelText('コンテンツ') as HTMLTextAreaElement
      // 直接値を設定
      fireEvent.change(textarea, { target: { value: 'テスト概要コンテンツ追加' } })

      const saveButton = screen.getByText('保存')
      await user.click(saveButton)

      await waitFor(() => {
        expect(global.fetch).toHaveBeenCalledWith(
          '/api/pages/page-1/sections/section-1',
          expect.objectContaining({
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ content: 'テスト概要コンテンツ追加' }),
          })
        )
      })

      await waitFor(() => {
        expect(mockOnSave).toHaveBeenCalled()
        expect(mockOnClose).toHaveBeenCalled()
      })
    })

    it('プレビューモード（pageId="preview"）の場合、API呼び出しをスキップする', async () => {
      const user = userEvent.setup()
      const previewSection = { ...mockSection }

      render(
        <SectionEditModal
          isOpen={true}
          section={previewSection}
          pageId="preview"
          onClose={mockOnClose}
          onSave={mockOnSave}
        />
      )

      const textarea = screen.getByLabelText('コンテンツ') as HTMLTextAreaElement
      fireEvent.change(textarea, { target: { value: 'テスト概要コンテンツ追加' } })

      const saveButton = screen.getByText('保存')
      await user.click(saveButton)

      await waitFor(() => {
        expect(global.fetch).not.toHaveBeenCalled()
        expect(mockOnSave).toHaveBeenCalled()
        expect(mockOnClose).toHaveBeenCalled()
      })
    })

    it('保存エラー時にエラーメッセージが表示される', async () => {
      const user = userEvent.setup()
      ;(global.fetch as jest.Mock).mockResolvedValueOnce({
        ok: false,
        json: async () => ({ error: 'セクションの保存に失敗しました' }),
      })

      render(
        <SectionEditModal
          isOpen={true}
          section={mockSection}
          pageId="page-1"
          onClose={mockOnClose}
          onSave={mockOnSave}
        />
      )

      const textarea = screen.getByLabelText('コンテンツ') as HTMLTextAreaElement
      fireEvent.change(textarea, { target: { value: 'テスト概要コンテンツ追加' } })

      const saveButton = screen.getByText('保存')
      await user.click(saveButton)

      await waitFor(() => {
        expect(screen.getByText('セクションの保存に失敗しました')).toBeInTheDocument()
      })
    })
  })

  describe('閉じる機能', () => {
    it('変更がない場合、確認なしで閉じる', async () => {
      const user = userEvent.setup()
      render(
        <SectionEditModal
          isOpen={true}
          section={mockSection}
          pageId="page-1"
          onClose={mockOnClose}
          onSave={mockOnSave}
        />
      )

      const closeButton = screen.getByLabelText('閉じる')
      await user.click(closeButton)

      expect(mockOnClose).toHaveBeenCalled()
    })

    it('変更がある場合、確認ダイアログが表示される', async () => {
      const user = userEvent.setup()
      window.confirm = jest.fn(() => false)

      render(
        <SectionEditModal
          isOpen={true}
          section={mockSection}
          pageId="page-1"
          onClose={mockOnClose}
          onSave={mockOnSave}
        />
      )

      const textarea = screen.getByLabelText('コンテンツ')
      await user.type(textarea, '追加')

      const closeButton = screen.getByLabelText('閉じる')
      await user.click(closeButton)

      expect(window.confirm).toHaveBeenCalledWith(
        '未保存の変更があります。保存せずに閉じますか？'
      )
      expect(mockOnClose).not.toHaveBeenCalled()
    })

    it('キャンセルボタンで閉じる', async () => {
      const user = userEvent.setup()
      render(
        <SectionEditModal
          isOpen={true}
          section={mockSection}
          pageId="page-1"
          onClose={mockOnClose}
          onSave={mockOnSave}
        />
      )

      const cancelButton = screen.getByText('キャンセル')
      await user.click(cancelButton)

      expect(mockOnClose).toHaveBeenCalled()
    })
  })

  describe('画像アップロード機能', () => {
    it('プレビューモードでは画像アップロードが表示されない', () => {
      render(
        <SectionEditModal
          isOpen={true}
          section={mockSection}
          pageId="preview"
          onClose={mockOnClose}
          onSave={mockOnSave}
        />
      )

      expect(screen.queryByText('📎 画像をアップロード')).not.toBeInTheDocument()
    })

    it('通常モードでは画像アップロードが表示される', () => {
      render(
        <SectionEditModal
          isOpen={true}
          section={mockSection}
          pageId="page-1"
          onClose={mockOnClose}
          onSave={mockOnSave}
        />
      )

      expect(screen.getByText('📎 画像をアップロード')).toBeInTheDocument()
    })

    it('対応していないファイル形式の場合、エラーが表示される', async () => {
      render(
        <SectionEditModal
          isOpen={true}
          section={mockSection}
          pageId="page-1"
          onClose={mockOnClose}
          onSave={mockOnSave}
        />
      )

      const file = new File(['dummy'], 'test.txt', { type: 'text/plain' })
      const input = screen.getByLabelText('コンテンツ').parentElement?.parentElement?.parentElement?.querySelector('input[type="file"]') as HTMLInputElement

      if (input) {
        fireEvent.change(input, { target: { files: [file] } })

        await waitFor(() => {
          expect(screen.getByText('対応している形式はJPEG、PNG、GIFのみです')).toBeInTheDocument()
        })
      }
    })
  })
})
