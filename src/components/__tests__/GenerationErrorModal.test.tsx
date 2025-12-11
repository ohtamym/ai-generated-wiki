import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import GenerationErrorModal from '../GenerationErrorModal'

describe('GenerationErrorModal', () => {
  const mockOnRetry = jest.fn()
  const mockOnCancel = jest.fn()

  beforeEach(() => {
    mockOnRetry.mockClear()
    mockOnCancel.mockClear()
  })

  it('isOpenがfalseの場合、何も表示されない', () => {
    const { container } = render(
      <GenerationErrorModal
        isOpen={false}
        onRetry={mockOnRetry}
        onCancel={mockOnCancel}
      />
    )

    expect(container.firstChild).toBeNull()
  })

  it('isOpenがtrueの場合、モーダルが表示される', () => {
    render(
      <GenerationErrorModal
        isOpen={true}
        onRetry={mockOnRetry}
        onCancel={mockOnCancel}
      />
    )

    expect(screen.getByText('ページの生成に失敗しました')).toBeInTheDocument()
    expect(
      screen.getByText('AIサービスとの通信に問題が発生しました。')
    ).toBeInTheDocument()
  })

  it('再試行ボタンをクリックするとonRetryが呼ばれる', async () => {
    const user = userEvent.setup()

    render(
      <GenerationErrorModal
        isOpen={true}
        onRetry={mockOnRetry}
        onCancel={mockOnCancel}
      />
    )

    const retryButton = screen.getByRole('button', { name: '再試行' })
    await user.click(retryButton)

    expect(mockOnRetry).toHaveBeenCalledTimes(1)
  })

  it('キャンセルボタンをクリックするとonCancelが呼ばれる', async () => {
    const user = userEvent.setup()

    render(
      <GenerationErrorModal
        isOpen={true}
        onRetry={mockOnRetry}
        onCancel={mockOnCancel}
      />
    )

    const cancelButton = screen.getByRole('button', { name: 'キャンセル' })
    await user.click(cancelButton)

    expect(mockOnCancel).toHaveBeenCalledTimes(1)
  })

  it('エラーメッセージが渡された場合、開発環境では表示される', () => {
    const originalNodeEnv = process.env.NODE_ENV
    process.env.NODE_ENV = 'development'

    const errorMessage = 'テストエラーメッセージ'

    render(
      <GenerationErrorModal
        isOpen={true}
        errorMessage={errorMessage}
        onRetry={mockOnRetry}
        onCancel={mockOnCancel}
      />
    )

    expect(screen.getByText(errorMessage)).toBeInTheDocument()

    process.env.NODE_ENV = originalNodeEnv
  })

  it('警告アイコンが表示される', () => {
    const { container } = render(
      <GenerationErrorModal
        isOpen={true}
        onRetry={mockOnRetry}
        onCancel={mockOnCancel}
      />
    )

    const svg = container.querySelector('svg')
    expect(svg).toBeInTheDocument()
  })
})
