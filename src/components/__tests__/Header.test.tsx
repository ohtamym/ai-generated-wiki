/**
 * Headerコンポーネントのテスト
 */

import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import Header from '../Header'
import { useAuth } from '@/contexts/AuthContext'
import { useRouter } from 'next/navigation'

// モック
jest.mock('@/contexts/AuthContext')
jest.mock('next/navigation', () => ({
  useRouter: jest.fn(),
}))

const mockUseAuth = useAuth as jest.MockedFunction<typeof useAuth>
const mockUseRouter = useRouter as jest.MockedFunction<typeof useRouter>

describe('Header', () => {
  let mockPush: jest.Mock
  let mockSignOut: jest.Mock

  beforeEach(() => {
    mockPush = jest.fn()
    mockSignOut = jest.fn()

    mockUseRouter.mockReturnValue({
      push: mockPush,
      back: jest.fn(),
      forward: jest.fn(),
      refresh: jest.fn(),
      replace: jest.fn(),
      prefetch: jest.fn(),
    } as any)
  })

  afterEach(() => {
    jest.clearAllMocks()
  })

  describe('未認証時', () => {
    beforeEach(() => {
      mockUseAuth.mockReturnValue({
        user: null,
        profile: null,
        loading: false,
        signOut: mockSignOut,
        updateProfile: jest.fn(),
      })
    })

    it('ログインと新規登録ボタンが表示される', () => {
      render(<Header />)

      expect(screen.getByText('ログイン')).toBeInTheDocument()
      expect(screen.getByText('新規登録')).toBeInTheDocument()
    })

    it('ロゴが表示される', () => {
      render(<Header />)

      expect(screen.getByText('📚')).toBeInTheDocument()
      expect(screen.getByText('Wiki Generator')).toBeInTheDocument()
    })

    it('検索ボックスが表示される', () => {
      render(<Header />)

      const searchInputs = screen.getAllByPlaceholderText('ページを検索...')
      expect(searchInputs.length).toBeGreaterThan(0)
    })
  })

  describe('認証済み時', () => {
    beforeEach(() => {
      mockUseAuth.mockReturnValue({
        user: { id: 'test-user-id', email: 'test@example.com' } as any,
        profile: {
          id: 'test-user-id',
          username: 'testuser',
          avatar_url: null,
          created_at: '2025-01-01T00:00:00.000Z',
        },
        loading: false,
        signOut: mockSignOut,
        updateProfile: jest.fn(),
      })
    })

    it('ユーザー名が表示される', () => {
      render(<Header />)

      expect(screen.getByText('testuser')).toBeInTheDocument()
    })

    it('新規作成ボタンが表示される', () => {
      render(<Header />)

      // デスクトップ版
      const createButtons = screen.getAllByText('新規作成')
      expect(createButtons.length).toBeGreaterThan(0)
    })

    it('ユーザーメニューをクリックするとドロップダウンが表示される', async () => {
      const user = userEvent.setup()
      render(<Header />)

      const menuButton = screen.getByLabelText('ユーザーメニュー')
      await user.click(menuButton)

      expect(screen.getByText('プロフィール')).toBeInTheDocument()
      expect(screen.getByText('ログアウト')).toBeInTheDocument()
    })

    it('ログアウトボタンをクリックするとサインアウト処理が実行される', async () => {
      const user = userEvent.setup()
      render(<Header />)

      // メニューを開く
      const menuButton = screen.getByLabelText('ユーザーメニュー')
      await user.click(menuButton)

      // ログアウトをクリック
      const logoutButton = screen.getByText('ログアウト')
      await user.click(logoutButton)

      expect(mockSignOut).toHaveBeenCalledTimes(1)
      await waitFor(() => {
        expect(mockPush).toHaveBeenCalledWith('/')
      })
    })
  })

  describe('検索機能', () => {
    beforeEach(() => {
      mockUseAuth.mockReturnValue({
        user: null,
        profile: null,
        loading: false,
        signOut: mockSignOut,
        updateProfile: jest.fn(),
      })
    })

    it('検索フォームに入力して送信すると検索ページに遷移する', async () => {
      const user = userEvent.setup()
      render(<Header />)

      // デスクトップの検索ボックスを取得（最初の要素）
      const searchInputs = screen.getAllByPlaceholderText('ページを検索...')
      const searchInput = searchInputs[0]

      await user.type(searchInput, 'テストキーワード')

      // フォーム送信
      const form = searchInput.closest('form')
      fireEvent.submit(form!)

      expect(mockPush).toHaveBeenCalledWith('/search?q=%E3%83%86%E3%82%B9%E3%83%88%E3%82%AD%E3%83%BC%E3%83%AF%E3%83%BC%E3%83%89')
    })

    it('空の検索は送信されない', async () => {
      const user = userEvent.setup()
      render(<Header />)

      const searchInputs = screen.getAllByPlaceholderText('ページを検索...')
      const searchInput = searchInputs[0]

      // 空白のみ入力
      await user.type(searchInput, '   ')

      const form = searchInput.closest('form')
      fireEvent.submit(form!)

      expect(mockPush).not.toHaveBeenCalled()
    })

    it('検索入力時にサジェストが表示される', async () => {
      const user = userEvent.setup()
      render(<Header />)

      const searchInputs = screen.getAllByPlaceholderText('ページを検索...')
      const searchInput = searchInputs[0]

      await user.type(searchInput, 'テスト')
      await user.click(searchInput) // フォーカスを確実にする

      await waitFor(() => {
        expect(screen.getByText(/「テスト」のページを作成/)).toBeInTheDocument()
        expect(screen.getByText(/「テスト」を検索/)).toBeInTheDocument()
      })
    })

    it('サジェストから「ページを作成」をクリックすると新規作成ページに遷移する', async () => {
      const user = userEvent.setup()
      render(<Header />)

      const searchInputs = screen.getAllByPlaceholderText('ページを検索...')
      const searchInput = searchInputs[0]

      await user.type(searchInput, 'テスト')
      await user.click(searchInput)

      await waitFor(() => {
        expect(screen.getByText(/「テスト」のページを作成/)).toBeInTheDocument()
      })

      const createButton = screen.getByText(/「テスト」のページを作成/)
      await user.click(createButton)

      expect(mockPush).toHaveBeenCalledWith('/pages/new?keyword=%E3%83%86%E3%82%B9%E3%83%88')
    })
  })

  describe('モバイル検索', () => {
    beforeEach(() => {
      mockUseAuth.mockReturnValue({
        user: null,
        profile: null,
        loading: false,
        signOut: mockSignOut,
        updateProfile: jest.fn(),
      })
    })

    it('検索アイコンをクリックするとモバイル検索ボックスが表示される', async () => {
      const user = userEvent.setup()
      render(<Header />)

      const searchButton = screen.getByLabelText('検索を開く')
      await user.click(searchButton)

      // モバイル検索ボックスが表示されている（2つ目の検索ボックス）
      const searchInputs = screen.getAllByPlaceholderText('ページを検索...')
      expect(searchInputs.length).toBe(2)
    })
  })

  describe('ユーザーアバター', () => {
    it('ユーザー名の最初の文字がアバターに表示される', () => {
      mockUseAuth.mockReturnValue({
        user: { id: 'test-user-id', email: 'test@example.com' } as any,
        profile: {
          id: 'test-user-id',
          username: 'testuser',
          avatar_url: null,
          created_at: '2025-01-01T00:00:00.000Z',
        },
        loading: false,
        signOut: mockSignOut,
        updateProfile: jest.fn(),
      })

      render(<Header />)

      expect(screen.getByText('T')).toBeInTheDocument()
    })

    it('ユーザー名がない場合はUが表示される', () => {
      mockUseAuth.mockReturnValue({
        user: { id: 'test-user-id', email: 'test@example.com' } as any,
        profile: {
          id: 'test-user-id',
          username: '',
          avatar_url: null,
          created_at: '2025-01-01T00:00:00.000Z',
        },
        loading: false,
        signOut: mockSignOut,
        updateProfile: jest.fn(),
      })

      render(<Header />)

      expect(screen.getByText('U')).toBeInTheDocument()
    })
  })
})
