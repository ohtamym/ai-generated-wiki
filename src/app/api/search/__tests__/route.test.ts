/**
 * 検索APIエンドポイントのテスト
 */

import { GET } from '../route'
import { NextResponse } from 'next/server'

// Next.jsのモジュールをモック
jest.mock('next/headers', () => ({
  cookies: jest.fn(() => Promise.resolve({
    getAll: jest.fn(() => []),
    set: jest.fn(),
  })),
}))

jest.mock('@supabase/ssr', () => ({
  createServerClient: jest.fn(),
}))

// モックされた関数をインポート（モックの後に実行される）
import { createServerClient } from '@supabase/ssr'

describe('GET /api/search', () => {
  let mockSupabaseClient: any

  beforeEach(() => {
    // 各テストの前にモックをリセット
    jest.clearAllMocks()

    // デフォルトのSupabaseモッククライアントを作成
    mockSupabaseClient = {
      from: jest.fn(),
    }

    createServerClient.mockReturnValue(mockSupabaseClient)
  })

  describe('バリデーション', () => {
    it('検索キーワードが空の場合、400エラーを返す', async () => {
      const request = new Request('http://localhost:3000/api/search?q=')

      const response = await GET(request)
      const data = await response.json()

      expect(response.status).toBe(400)
      expect(data.error).toBe('検索キーワードを入力してください')
    })

    it('検索キーワードが空白のみの場合、400エラーを返す', async () => {
      const request = new Request('http://localhost:3000/api/search?q=%20%20%20')

      const response = await GET(request)
      const data = await response.json()

      expect(response.status).toBe(400)
      expect(data.error).toBe('検索キーワードを入力してください')
    })

    it('検索キーワードが100文字を超える場合、400エラーを返す', async () => {
      const longQuery = 'あ'.repeat(101)
      const request = new Request(`http://localhost:3000/api/search?q=${encodeURIComponent(longQuery)}`)

      const response = await GET(request)
      const data = await response.json()

      expect(response.status).toBe(400)
      expect(data.error).toBe('検索キーワードは100文字以内で入力してください')
    })

    it('limitが1未満の場合、400エラーを返す', async () => {
      const request = new Request('http://localhost:3000/api/search?q=test&limit=0')

      const response = await GET(request)
      const data = await response.json()

      expect(response.status).toBe(400)
      expect(data.error).toBe('limitは1から100の範囲で指定してください')
    })

    it('limitが100を超える場合、400エラーを返す', async () => {
      const request = new Request('http://localhost:3000/api/search?q=test&limit=101')

      const response = await GET(request)
      const data = await response.json()

      expect(response.status).toBe(400)
      expect(data.error).toBe('limitは1から100の範囲で指定してください')
    })

    it('offsetが0未満の場合、400エラーを返す', async () => {
      const request = new Request('http://localhost:3000/api/search?q=test&offset=-1')

      const response = await GET(request)
      const data = await response.json()

      expect(response.status).toBe(400)
      expect(data.error).toBe('offsetは0以上で指定してください')
    })
  })

  describe('エラー処理', () => {
    it('データベースエラーが発生した場合、500エラーを返す', async () => {
      const selectMock = jest.fn()
      selectMock.mockReturnValue({
        eq: jest.fn().mockReturnValue({
          or: jest.fn().mockReturnValue({
            order: jest.fn().mockResolvedValue({
              data: null,
              error: { message: 'Database error' },
            }),
          }),
        }),
      })

      mockSupabaseClient.from.mockReturnValue({ select: selectMock })

      const request = new Request('http://localhost:3000/api/search?q=テスト')

      const response = await GET(request)
      const data = await response.json()

      expect(response.status).toBe(500)
      expect(data.error).toBe('検索に失敗しました')
    })

    it('予期しないエラーが発生した場合、500エラーを返す', async () => {
      mockSupabaseClient.from.mockImplementation(() => {
        throw new Error('Unexpected error')
      })

      const request = new Request('http://localhost:3000/api/search?q=テスト')

      const response = await GET(request)
      const data = await response.json()

      expect(response.status).toBe(500)
      expect(data.error).toBe('Unexpected error')
    })
  })
})
