/**
 * セクション編集APIエンドポイントのテスト
 */

import { PUT } from '../route'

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

describe('PUT /api/pages/:id/sections/:sectionId', () => {
  let mockSupabaseClient: any
  const validPageId = '123e4567-e89b-12d3-a456-426614174000'
  const validSectionId = '123e4567-e89b-12d3-a456-426614174001'

  beforeEach(() => {
    jest.clearAllMocks()

    mockSupabaseClient = {
      auth: {
        getUser: jest.fn(),
      },
      from: jest.fn(),
    }

    createServerClient.mockReturnValue(mockSupabaseClient)
  })

  describe('バリデーション', () => {
    it('コンテンツが指定されていない場合、400エラーを返す', async () => {
      const request = new Request('http://localhost:3000/api/pages/1/sections/1', {
        method: 'PUT',
        body: JSON.stringify({}),
      })

      const response = await PUT(request, {
        params: Promise.resolve({ id: validPageId, sectionId: validSectionId }),
      })
      const data = await response.json()

      expect(response.status).toBe(400)
      expect(data.error).toBe('コンテンツが指定されていません')
    })

    it('コンテンツが文字列でない場合、400エラーを返す', async () => {
      const request = new Request('http://localhost:3000/api/pages/1/sections/1', {
        method: 'PUT',
        body: JSON.stringify({ content: 123 }),
      })

      const response = await PUT(request, {
        params: Promise.resolve({ id: validPageId, sectionId: validSectionId }),
      })
      const data = await response.json()

      expect(response.status).toBe(400)
      expect(data.error).toBe('コンテンツが指定されていません')
    })

    it('コンテンツが空文字列の場合、400エラーを返す', async () => {
      const request = new Request('http://localhost:3000/api/pages/1/sections/1', {
        method: 'PUT',
        body: JSON.stringify({ content: '' }),
      })

      const response = await PUT(request, {
        params: Promise.resolve({ id: validPageId, sectionId: validSectionId }),
      })
      const data = await response.json()

      expect(response.status).toBe(400)
      expect(data.error).toBe('コンテンツが指定されていません')
    })

    it('コンテンツが空白のみの場合、400エラーを返す', async () => {
      const request = new Request('http://localhost:3000/api/pages/1/sections/1', {
        method: 'PUT',
        body: JSON.stringify({ content: '   ' }),
      })

      const response = await PUT(request, {
        params: Promise.resolve({ id: validPageId, sectionId: validSectionId }),
      })
      const data = await response.json()

      expect(response.status).toBe(400)
      expect(data.error).toBe('コンテンツを入力してください')
    })

    it('コンテンツが10000文字を超える場合、400エラーを返す', async () => {
      const longContent = 'あ'.repeat(10001)
      const request = new Request('http://localhost:3000/api/pages/1/sections/1', {
        method: 'PUT',
        body: JSON.stringify({ content: longContent }),
      })

      const response = await PUT(request, {
        params: Promise.resolve({ id: validPageId, sectionId: validSectionId }),
      })
      const data = await response.json()

      expect(response.status).toBe(400)
      expect(data.error).toBe('コンテンツは10000文字以内で入力してください')
    })
  })

  describe('認証', () => {
    it('ログインしていない場合、401エラーを返す', async () => {
      mockSupabaseClient.auth.getUser.mockResolvedValue({
        data: { user: null },
        error: null,
      })

      const request = new Request('http://localhost:3000/api/pages/1/sections/1', {
        method: 'PUT',
        body: JSON.stringify({ content: '更新されたコンテンツ' }),
      })

      const response = await PUT(request, {
        params: Promise.resolve({ id: validPageId, sectionId: validSectionId }),
      })
      const data = await response.json()

      expect(response.status).toBe(401)
      expect(data.error).toBe('認証が必要です')
    })
  })

  describe('セクション更新', () => {
    beforeEach(() => {
      mockSupabaseClient.auth.getUser.mockResolvedValue({
        data: {
          user: { id: 'user-1' },
        },
        error: null,
      })
    })

    it('正常にセクションを更新する', async () => {
      const mockCurrentSection = {
        id: validSectionId,
        page_id: validPageId,
        section_type: 'overview',
        content: '古いコンテンツ',
      }

      const mockUpdatedSection = {
        id: validSectionId,
        page_id: validPageId,
        section_type: 'overview',
        content: '更新されたコンテンツ',
        order: 1,
        updated_at: '2025-01-02T00:00:00.000Z',
      }

      let callCount = 0
      mockSupabaseClient.from.mockImplementation((table: string) => {
        callCount++

        if (table === 'page_sections' && callCount === 1) {
          // 最初のfromはセクション存在確認
          return {
            select: jest.fn().mockReturnValue({
              eq: jest.fn().mockReturnValue({
                eq: jest.fn().mockReturnValue({
                  maybeSingle: jest.fn().mockResolvedValue({
                    data: mockCurrentSection,
                    error: null,
                  }),
                }),
              }),
            }),
          }
        } else if (table === 'page_sections' && callCount === 2) {
          // 2番目のfromはセクション更新
          return {
            update: jest.fn().mockReturnValue({
              eq: jest.fn().mockResolvedValue({
                error: null,
              }),
            }),
          }
        } else if (table === 'edit_history') {
          // 編集履歴の記録
          return {
            insert: jest.fn().mockResolvedValue({
              error: null,
            }),
          }
        } else if (table === 'page_sections' && callCount === 4) {
          // 最後のfromは更新後のセクション取得
          return {
            select: jest.fn().mockReturnValue({
              eq: jest.fn().mockReturnValue({
                single: jest.fn().mockResolvedValue({
                  data: mockUpdatedSection,
                  error: null,
                }),
              }),
            }),
          }
        }

        return { select: jest.fn() }
      })

      const request = new Request('http://localhost:3000/api/pages/1/sections/1', {
        method: 'PUT',
        body: JSON.stringify({ content: '更新されたコンテンツ' }),
      })

      const response = await PUT(request, {
        params: Promise.resolve({ id: validPageId, sectionId: validSectionId }),
      })
      const data = await response.json()

      expect(response.status).toBe(200)
      expect(data.success).toBe(true)
      expect(data.section.content).toBe('更新されたコンテンツ')
    })

    it('セクションが見つからない場合、404エラーを返す', async () => {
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

      const request = new Request('http://localhost:3000/api/pages/1/sections/1', {
        method: 'PUT',
        body: JSON.stringify({ content: '更新されたコンテンツ' }),
      })

      const response = await PUT(request, {
        params: Promise.resolve({ id: validPageId, sectionId: validSectionId }),
      })
      const data = await response.json()

      expect(response.status).toBe(404)
      expect(data.error).toBe('セクションが見つかりません')
    })

    it('セクション取得時にエラーが発生した場合、500エラーを返す', async () => {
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

      const request = new Request('http://localhost:3000/api/pages/1/sections/1', {
        method: 'PUT',
        body: JSON.stringify({ content: '更新されたコンテンツ' }),
      })

      const response = await PUT(request, {
        params: Promise.resolve({ id: validPageId, sectionId: validSectionId }),
      })
      const data = await response.json()

      expect(response.status).toBe(500)
      expect(data.error).toBe('セクションの取得に失敗しました')
    })

    it('セクション更新時にエラーが発生した場合、500エラーを返す', async () => {
      const mockCurrentSection = {
        id: validSectionId,
        page_id: validPageId,
        section_type: 'overview',
        content: '古いコンテンツ',
      }

      let callCount = 0
      mockSupabaseClient.from.mockImplementation((table: string) => {
        callCount++

        if (table === 'page_sections' && callCount === 1) {
          return {
            select: jest.fn().mockReturnValue({
              eq: jest.fn().mockReturnValue({
                eq: jest.fn().mockReturnValue({
                  maybeSingle: jest.fn().mockResolvedValue({
                    data: mockCurrentSection,
                    error: null,
                  }),
                }),
              }),
            }),
          }
        } else if (table === 'page_sections' && callCount === 2) {
          return {
            update: jest.fn().mockReturnValue({
              eq: jest.fn().mockResolvedValue({
                error: { message: 'Update error' },
              }),
            }),
          }
        }

        return { select: jest.fn() }
      })

      const request = new Request('http://localhost:3000/api/pages/1/sections/1', {
        method: 'PUT',
        body: JSON.stringify({ content: '更新されたコンテンツ' }),
      })

      const response = await PUT(request, {
        params: Promise.resolve({ id: validPageId, sectionId: validSectionId }),
      })
      const data = await response.json()

      expect(response.status).toBe(500)
      expect(data.error).toBe('セクションの更新に失敗しました')
    })

    it('編集履歴の記録が失敗してもセクション更新は成功する', async () => {
      const mockCurrentSection = {
        id: validSectionId,
        page_id: validPageId,
        section_type: 'overview',
        content: '古いコンテンツ',
      }

      const mockUpdatedSection = {
        id: validSectionId,
        page_id: validPageId,
        section_type: 'overview',
        content: '更新されたコンテンツ',
        order: 1,
        updated_at: '2025-01-02T00:00:00.000Z',
      }

      let callCount = 0
      mockSupabaseClient.from.mockImplementation((table: string) => {
        callCount++

        if (table === 'page_sections' && callCount === 1) {
          return {
            select: jest.fn().mockReturnValue({
              eq: jest.fn().mockReturnValue({
                eq: jest.fn().mockReturnValue({
                  maybeSingle: jest.fn().mockResolvedValue({
                    data: mockCurrentSection,
                    error: null,
                  }),
                }),
              }),
            }),
          }
        } else if (table === 'page_sections' && callCount === 2) {
          return {
            update: jest.fn().mockReturnValue({
              eq: jest.fn().mockResolvedValue({
                error: null,
              }),
            }),
          }
        } else if (table === 'edit_history') {
          return {
            insert: jest.fn().mockResolvedValue({
              error: { message: 'History insert error' },
            }),
          }
        } else if (table === 'page_sections' && callCount === 4) {
          return {
            select: jest.fn().mockReturnValue({
              eq: jest.fn().mockReturnValue({
                single: jest.fn().mockResolvedValue({
                  data: mockUpdatedSection,
                  error: null,
                }),
              }),
            }),
          }
        }

        return { select: jest.fn() }
      })

      const request = new Request('http://localhost:3000/api/pages/1/sections/1', {
        method: 'PUT',
        body: JSON.stringify({ content: '更新されたコンテンツ' }),
      })

      const response = await PUT(request, {
        params: Promise.resolve({ id: validPageId, sectionId: validSectionId }),
      })
      const data = await response.json()

      // 編集履歴の失敗に関わらず成功する
      expect(response.status).toBe(200)
      expect(data.success).toBe(true)
    })
  })
})
