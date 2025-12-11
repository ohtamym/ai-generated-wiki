/**
 * ページ生成APIエンドポイントのテスト
 */

import { POST } from '../route'

// Next.jsのモジュールをモック
jest.mock('next/headers', () => ({
  cookies: jest.fn(() => Promise.resolve({
    get: jest.fn((name: string) => ({ value: 'mock-cookie' })),
  })),
}))

jest.mock('@supabase/ssr', () => ({
  createServerClient: jest.fn(),
}))

jest.mock('@/lib/gemini', () => ({
  generateWikiPage: jest.fn(),
}))

// モックされた関数をインポート（モックの後に実行される）
import { createServerClient } from '@supabase/ssr'
import { generateWikiPage } from '@/lib/gemini'

describe('POST /api/pages/generate', () => {
  let mockSupabaseClient: any

  beforeEach(() => {
    jest.clearAllMocks()

    // デフォルトのSupabaseモッククライアント
    mockSupabaseClient = {
      from: jest.fn(),
      auth: {
        getSession: jest.fn(),
      },
    }

    createServerClient.mockReturnValue(mockSupabaseClient)
  })

  describe('バリデーション', () => {
    it('キーワードが指定されていない場合、400エラーを返す', async () => {
      const request = new Request('http://localhost:3000/api/pages/generate', {
        method: 'POST',
        body: JSON.stringify({}),
      })

      const response = await POST(request)
      const data = await response.json()

      expect(response.status).toBe(400)
      expect(data.success).toBe(false)
      expect(data.message).toBe('キーワードが指定されていません')
    })

    it('キーワードが文字列でない場合、400エラーを返す', async () => {
      const request = new Request('http://localhost:3000/api/pages/generate', {
        method: 'POST',
        body: JSON.stringify({ keyword: 123 }),
      })

      const response = await POST(request)
      const data = await response.json()

      expect(response.status).toBe(400)
      expect(data.success).toBe(false)
      expect(data.message).toBe('キーワードが指定されていません')
    })

    it('キーワードが空文字列の場合、400エラーを返す', async () => {
      const request = new Request('http://localhost:3000/api/pages/generate', {
        method: 'POST',
        body: JSON.stringify({ keyword: '' }),
      })

      const response = await POST(request)
      const data = await response.json()

      expect(response.status).toBe(400)
      expect(data.success).toBe(false)
      expect(data.message).toBe('キーワードが指定されていません')
    })

    it('キーワードが空白のみの場合、400エラーを返す', async () => {
      const request = new Request('http://localhost:3000/api/pages/generate', {
        method: 'POST',
        body: JSON.stringify({ keyword: '   ' }),
      })

      const response = await POST(request)
      const data = await response.json()

      expect(response.status).toBe(400)
      expect(data.success).toBe(false)
      expect(data.message).toBe('キーワードを入力してください')
    })

    it('キーワードが100文字を超える場合、400エラーを返す', async () => {
      const longKeyword = 'あ'.repeat(101)
      const request = new Request('http://localhost:3000/api/pages/generate', {
        method: 'POST',
        body: JSON.stringify({ keyword: longKeyword }),
      })

      const response = await POST(request)
      const data = await response.json()

      expect(response.status).toBe(400)
      expect(data.success).toBe(false)
      expect(data.message).toBe('キーワードは100文字以内で入力してください')
    })
  })

  describe('認証', () => {
    it('ログインしていない場合、401エラーを返す', async () => {
      mockSupabaseClient.auth.getSession.mockResolvedValue({
        data: { session: null },
        error: null,
      })

      const request = new Request('http://localhost:3000/api/pages/generate', {
        method: 'POST',
        body: JSON.stringify({ keyword: 'テスト' }),
      })

      const response = await POST(request)
      const data = await response.json()

      expect(response.status).toBe(401)
      expect(data.success).toBe(false)
      expect(data.message).toBe('ログインが必要です')
    })
  })

  describe('重複チェック', () => {
    beforeEach(() => {
      // 認証は成功する設定
      mockSupabaseClient.auth.getSession.mockResolvedValue({
        data: {
          session: {
            user: { id: 'user-1' },
            access_token: 'token',
          },
        },
        error: null,
      })
    })

    it('既存のページが存在する場合、409エラーを返す', async () => {
      const existingPage = {
        id: 'page-1',
        keyword: 'テスト',
        title: 'テストページ',
      }

      mockSupabaseClient.from.mockReturnValue({
        select: jest.fn().mockReturnValue({
          eq: jest.fn().mockReturnValue({
            eq: jest.fn().mockReturnValue({
              maybeSingle: jest.fn().mockResolvedValue({
                data: existingPage,
                error: null,
              }),
            }),
          }),
        }),
      })

      const request = new Request('http://localhost:3000/api/pages/generate', {
        method: 'POST',
        body: JSON.stringify({ keyword: 'テスト' }),
      })

      const response = await POST(request)
      const data = await response.json()

      expect(response.status).toBe(409)
      expect(data.success).toBe(false)
      expect(data.message).toBe('このキーワードのページは既に存在します')
      expect(data.existingPage).toEqual(existingPage)
    })

    it('重複チェック時にデータベースエラーが発生した場合、500エラーを返す', async () => {
      mockSupabaseClient.from.mockReturnValue({
        select: jest.fn().mockReturnValue({
          eq: jest.fn().mockReturnValue({
            eq: jest.fn().mockReturnValue({
              maybeSingle: jest.fn().mockResolvedValue({
                data: null,
                error: { message: 'Database error' },
              }),
            }),
          }),
        }),
      })

      const request = new Request('http://localhost:3000/api/pages/generate', {
        method: 'POST',
        body: JSON.stringify({ keyword: 'テスト' }),
      })

      const response = await POST(request)
      const data = await response.json()

      expect(response.status).toBe(500)
      expect(data.success).toBe(false)
      expect(data.message).toBe('データベースエラーが発生しました')
    })
  })

  describe('ページ生成', () => {
    beforeEach(() => {
      // 認証は成功する設定
      mockSupabaseClient.auth.getSession.mockResolvedValue({
        data: {
          session: {
            user: { id: 'user-1' },
            access_token: 'token',
          },
        },
        error: null,
      })

      // 重複なしの設定
      mockSupabaseClient.from.mockReturnValue({
        select: jest.fn().mockReturnValue({
          eq: jest.fn().mockReturnValue({
            eq: jest.fn().mockReturnValue({
              maybeSingle: jest.fn().mockResolvedValue({
                data: null,
                error: null,
              }),
            }),
          }),
        }),
      })
    })

    it('正常にページを生成する', async () => {
      const mockContent = {
        title: 'テストページ',
        sections: {
          overview: '概要',
          biography: '略歴',
          detail: '詳細',
          related: '関連項目',
          references: '参考文献',
        },
      }

      generateWikiPage.mockResolvedValue({
        content: mockContent,
        error: null,
      })

      const request = new Request('http://localhost:3000/api/pages/generate', {
        method: 'POST',
        body: JSON.stringify({ keyword: 'テスト' }),
      })

      const response = await POST(request)
      const data = await response.json()

      expect(response.status).toBe(200)
      expect(data.success).toBe(true)
      expect(data.keyword).toBe('テスト')
      expect(data.content).toEqual(mockContent)
      expect(generateWikiPage).toHaveBeenCalledWith('テスト')
    })

    it('Gemini APIがエラーを返した場合、500エラーを返す', async () => {
      generateWikiPage.mockResolvedValue({
        content: null,
        error: 'API error',
      })

      const request = new Request('http://localhost:3000/api/pages/generate', {
        method: 'POST',
        body: JSON.stringify({ keyword: 'テスト' }),
      })

      const response = await POST(request)
      const data = await response.json()

      expect(response.status).toBe(500)
      expect(data.success).toBe(false)
      expect(data.message).toContain('ページの生成に失敗しました')
    })

    it('Gemini APIがcontentなしを返した場合、500エラーを返す', async () => {
      generateWikiPage.mockResolvedValue({
        content: null,
        error: null,
      })

      const request = new Request('http://localhost:3000/api/pages/generate', {
        method: 'POST',
        body: JSON.stringify({ keyword: 'テスト' }),
      })

      const response = await POST(request)
      const data = await response.json()

      expect(response.status).toBe(500)
      expect(data.success).toBe(false)
      expect(data.message).toContain('ページの生成に失敗しました')
    })

    it('予期しないエラーが発生した場合、500エラーを返す', async () => {
      generateWikiPage.mockRejectedValue(new Error('Unexpected error'))

      const request = new Request('http://localhost:3000/api/pages/generate', {
        method: 'POST',
        body: JSON.stringify({ keyword: 'テスト' }),
      })

      const response = await POST(request)
      const data = await response.json()

      expect(response.status).toBe(500)
      expect(data.success).toBe(false)
      expect(data.message).toBe('Unexpected error')
    })
  })
})
