/**
 * ページ詳細・削除・更新APIエンドポイントのテスト
 */

import { GET, DELETE, PUT } from '../route'

// Next.jsのモジュールをモック
jest.mock('next/headers', () => ({
  cookies: jest.fn(() => Promise.resolve({
    getAll: jest.fn(() => []),
    set: jest.fn(),
    get: jest.fn((name: string) => ({ value: 'mock-cookie' })),
  })),
}))

jest.mock('@supabase/ssr', () => ({
  createServerClient: jest.fn(),
}))

// モックされた関数をインポート（モックの後に実行される）
import { createServerClient } from '@supabase/ssr'

describe('GET /api/pages/:id', () => {
  let mockSupabaseClient: any
  const validId = '123e4567-e89b-12d3-a456-426614174000'

  beforeEach(() => {
    jest.clearAllMocks()

    mockSupabaseClient = {
      from: jest.fn(),
      rpc: jest.fn(),
    }

    createServerClient.mockReturnValue(mockSupabaseClient)
  })

  describe('バリデーション', () => {
    it('無効なUUID形式の場合、400エラーを返す', async () => {
      const request = new Request('http://localhost:3000/api/pages/invalid-id')

      const response = await GET(request, { params: Promise.resolve({ id: 'invalid-id' }) })
      const data = await response.json()

      expect(response.status).toBe(400)
      expect(data.error).toBe('無効なページIDです')
    })
  })

  describe('ページ取得', () => {
    it('正常にページ詳細を取得する', async () => {
      const mockPage = {
        id: validId,
        keyword: 'テスト',
        title: 'テストページ',
        created_at: '2025-01-01T00:00:00.000Z',
        updated_at: '2025-01-01T00:00:00.000Z',
        view_count: 10,
        is_deleted: false,
        creator_id: 'user-1',
      }

      const mockCreator = {
        id: 'user-1',
        username: 'テストユーザー',
        avatar_url: null,
      }

      const mockSections = [
        {
          id: 'section-1',
          page_id: validId,
          section_type: 'overview',
          content: '概要',
          order: 1,
          updated_at: '2025-01-01T00:00:00.000Z',
        },
      ]

      const mockImages = [
        {
          id: 'image-1',
          page_id: validId,
          image_url: 'http://example.com/image.jpg',
          caption: 'テスト画像',
          uploaded_at: '2025-01-01T00:00:00.000Z',
        },
      ]

      mockSupabaseClient.from.mockImplementation((table: string) => {
        if (table === 'pages') {
          return {
            select: jest.fn().mockReturnValue({
              eq: jest.fn().mockReturnValue({
                maybeSingle: jest.fn().mockResolvedValue({
                  data: mockPage,
                  error: null,
                }),
              }),
            }),
          }
        }
        if (table === 'user_profiles') {
          return {
            select: jest.fn().mockReturnValue({
              eq: jest.fn().mockReturnValue({
                maybeSingle: jest.fn().mockResolvedValue({
                  data: mockCreator,
                  error: null,
                }),
              }),
            }),
          }
        }
        if (table === 'page_sections') {
          return {
            select: jest.fn().mockReturnValue({
              eq: jest.fn().mockReturnValue({
                order: jest.fn().mockResolvedValue({
                  data: mockSections,
                  error: null,
                }),
              }),
            }),
          }
        }
        if (table === 'page_images') {
          return {
            select: jest.fn().mockReturnValue({
              eq: jest.fn().mockReturnValue({
                order: jest.fn().mockResolvedValue({
                  data: mockImages,
                  error: null,
                }),
              }),
            }),
          }
        }
        return { select: jest.fn() }
      })

      mockSupabaseClient.rpc.mockResolvedValue({ error: null })

      const request = new Request(`http://localhost:3000/api/pages/${validId}`)

      const response = await GET(request, { params: Promise.resolve({ id: validId }) })
      const data = await response.json()

      expect(response.status).toBe(200)
      expect(data.page.id).toBe(validId)
      expect(data.page.title).toBe('テストページ')
      expect(data.sections).toHaveLength(1)
      expect(data.images).toHaveLength(1)
      expect(mockSupabaseClient.rpc).toHaveBeenCalledWith('increment_view_count', {
        page_uuid: validId,
      })
    })

    it('ページが存在しない場合、404エラーを返す', async () => {
      mockSupabaseClient.from.mockReturnValue({
        select: jest.fn().mockReturnValue({
          eq: jest.fn().mockReturnValue({
            maybeSingle: jest.fn().mockResolvedValue({
              data: null,
              error: null,
            }),
          }),
        }),
      })

      const request = new Request(`http://localhost:3000/api/pages/${validId}`)

      const response = await GET(request, { params: Promise.resolve({ id: validId }) })
      const data = await response.json()

      expect(response.status).toBe(404)
      expect(data.error).toBe('ページが見つかりません')
    })

    it('削除済みページの場合、404エラーを返す', async () => {
      const mockPage = {
        id: validId,
        keyword: 'テスト',
        title: 'テストページ',
        created_at: '2025-01-01T00:00:00.000Z',
        updated_at: '2025-01-01T00:00:00.000Z',
        view_count: 10,
        is_deleted: true,
        creator_id: 'user-1',
      }

      mockSupabaseClient.from.mockReturnValue({
        select: jest.fn().mockReturnValue({
          eq: jest.fn().mockReturnValue({
            maybeSingle: jest.fn().mockResolvedValue({
              data: mockPage,
              error: null,
            }),
          }),
        }),
      })

      const request = new Request(`http://localhost:3000/api/pages/${validId}`)

      const response = await GET(request, { params: Promise.resolve({ id: validId }) })
      const data = await response.json()

      expect(response.status).toBe(404)
      expect(data.error).toBe('このページは削除されています')
    })

    it('作成者情報が取得できなくてもページは表示する', async () => {
      const mockPage = {
        id: validId,
        keyword: 'テスト',
        title: 'テストページ',
        created_at: '2025-01-01T00:00:00.000Z',
        updated_at: '2025-01-01T00:00:00.000Z',
        view_count: 10,
        is_deleted: false,
        creator_id: 'user-1',
      }

      mockSupabaseClient.from.mockImplementation((table: string) => {
        if (table === 'pages') {
          return {
            select: jest.fn().mockReturnValue({
              eq: jest.fn().mockReturnValue({
                maybeSingle: jest.fn().mockResolvedValue({
                  data: mockPage,
                  error: null,
                }),
              }),
            }),
          }
        }
        if (table === 'user_profiles') {
          return {
            select: jest.fn().mockReturnValue({
              eq: jest.fn().mockReturnValue({
                maybeSingle: jest.fn().mockResolvedValue({
                  data: null,
                  error: { message: 'User not found' },
                }),
              }),
            }),
          }
        }
        if (table === 'page_sections') {
          return {
            select: jest.fn().mockReturnValue({
              eq: jest.fn().mockReturnValue({
                order: jest.fn().mockResolvedValue({
                  data: [],
                  error: null,
                }),
              }),
            }),
          }
        }
        if (table === 'page_images') {
          return {
            select: jest.fn().mockReturnValue({
              eq: jest.fn().mockReturnValue({
                order: jest.fn().mockResolvedValue({
                  data: [],
                  error: null,
                }),
              }),
            }),
          }
        }
        return { select: jest.fn() }
      })

      mockSupabaseClient.rpc.mockResolvedValue({ error: null })

      const request = new Request(`http://localhost:3000/api/pages/${validId}`)

      const response = await GET(request, { params: Promise.resolve({ id: validId }) })
      const data = await response.json()

      expect(response.status).toBe(200)
      expect(data.page.creator.username).toBe('不明なユーザー')
    })
  })
})

describe('DELETE /api/pages/:id', () => {
  let mockSupabaseClient: any
  const validId = '123e4567-e89b-12d3-a456-426614174000'

  beforeEach(() => {
    jest.clearAllMocks()

    mockSupabaseClient = {
      auth: {
        getUser: jest.fn(),
      },
      rpc: jest.fn(),
    }

    createServerClient.mockReturnValue(mockSupabaseClient)
  })

  describe('バリデーション', () => {
    it('無効なUUID形式の場合、400エラーを返す', async () => {
      const request = new Request('http://localhost:3000/api/pages/invalid-id', {
        method: 'DELETE',
      })

      const response = await DELETE(request, { params: Promise.resolve({ id: 'invalid-id' }) })
      const data = await response.json()

      expect(response.status).toBe(400)
      expect(data.error).toBe('無効なページIDです')
    })
  })

  describe('認証', () => {
    it('ログインしていない場合、401エラーを返す', async () => {
      mockSupabaseClient.auth.getUser.mockResolvedValue({
        data: { user: null },
        error: null,
      })

      const request = new Request(`http://localhost:3000/api/pages/${validId}`, {
        method: 'DELETE',
      })

      const response = await DELETE(request, { params: Promise.resolve({ id: validId }) })
      const data = await response.json()

      expect(response.status).toBe(401)
      expect(data.error).toBe('認証が必要です')
    })
  })

  describe('ページ削除', () => {
    beforeEach(() => {
      mockSupabaseClient.auth.getUser.mockResolvedValue({
        data: {
          user: { id: 'user-1' },
        },
        error: null,
      })
    })

    it('正常にページを削除する', async () => {
      mockSupabaseClient.rpc.mockResolvedValue({
        data: {
          success: true,
          message: 'ページを削除しました',
        },
        error: null,
      })

      const request = new Request(`http://localhost:3000/api/pages/${validId}`, {
        method: 'DELETE',
      })

      const response = await DELETE(request, { params: Promise.resolve({ id: validId }) })
      const data = await response.json()

      expect(response.status).toBe(200)
      expect(data.success).toBe(true)
      expect(mockSupabaseClient.rpc).toHaveBeenCalledWith('delete_page', {
        page_uuid: validId,
        user_uuid: 'user-1',
      })
    })

    it('ページが見つからない場合、404エラーを返す', async () => {
      mockSupabaseClient.rpc.mockResolvedValue({
        data: {
          success: false,
          code: 'NOT_FOUND',
          error: 'ページが見つかりません',
        },
        error: null,
      })

      const request = new Request(`http://localhost:3000/api/pages/${validId}`, {
        method: 'DELETE',
      })

      const response = await DELETE(request, { params: Promise.resolve({ id: validId }) })
      const data = await response.json()

      expect(response.status).toBe(404)
      expect(data.error).toBe('ページが見つかりません')
    })

    it('作成者でない場合、403エラーを返す', async () => {
      mockSupabaseClient.rpc.mockResolvedValue({
        data: {
          success: false,
          code: 'FORBIDDEN',
          error: 'このページを削除する権限がありません',
        },
        error: null,
      })

      const request = new Request(`http://localhost:3000/api/pages/${validId}`, {
        method: 'DELETE',
      })

      const response = await DELETE(request, { params: Promise.resolve({ id: validId }) })
      const data = await response.json()

      expect(response.status).toBe(403)
      expect(data.error).toBe('このページを削除する権限がありません')
    })
  })
})

describe('PUT /api/pages/:id', () => {
  let mockSupabaseClient: any
  const validId = '123e4567-e89b-12d3-a456-426614174000'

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
    it('無効なUUID形式の場合、400エラーを返す', async () => {
      const request = new Request('http://localhost:3000/api/pages/invalid-id', {
        method: 'PUT',
        body: JSON.stringify({ title: 'テスト', sections: {} }),
      })

      const response = await PUT(request, { params: Promise.resolve({ id: 'invalid-id' }) })
      const data = await response.json()

      expect(response.status).toBe(400)
      expect(data.error).toBe('無効なページIDです')
    })

    it('タイトルが指定されていない場合、400エラーを返す', async () => {
      const request = new Request(`http://localhost:3000/api/pages/${validId}`, {
        method: 'PUT',
        body: JSON.stringify({ sections: {} }),
      })

      const response = await PUT(request, { params: Promise.resolve({ id: validId }) })
      const data = await response.json()

      expect(response.status).toBe(400)
      expect(data.error).toBe('タイトルとセクション情報が必要です')
    })

    it('セクション情報が指定されていない場合、400エラーを返す', async () => {
      const request = new Request(`http://localhost:3000/api/pages/${validId}`, {
        method: 'PUT',
        body: JSON.stringify({ title: 'テスト' }),
      })

      const response = await PUT(request, { params: Promise.resolve({ id: validId }) })
      const data = await response.json()

      expect(response.status).toBe(400)
      expect(data.error).toBe('タイトルとセクション情報が必要です')
    })
  })

  describe('認証と権限チェック', () => {
    it('ログインしていない場合、401エラーを返す', async () => {
      mockSupabaseClient.auth.getUser.mockResolvedValue({
        data: { user: null },
        error: null,
      })

      const request = new Request(`http://localhost:3000/api/pages/${validId}`, {
        method: 'PUT',
        body: JSON.stringify({
          title: 'テスト',
          sections: {
            overview: '概要',
            biography: '略歴',
            detail: '詳細',
            related: '関連項目',
            references: '参考文献',
          },
        }),
      })

      const response = await PUT(request, { params: Promise.resolve({ id: validId }) })
      const data = await response.json()

      expect(response.status).toBe(401)
      expect(data.error).toBe('認証が必要です')
    })

    it('作成者でない場合、403エラーを返す', async () => {
      mockSupabaseClient.auth.getUser.mockResolvedValue({
        data: {
          user: { id: 'user-2' },
        },
        error: null,
      })

      const mockPage = {
        id: validId,
        creator_id: 'user-1',
        is_deleted: false,
      }

      mockSupabaseClient.from.mockReturnValue({
        select: jest.fn().mockReturnValue({
          eq: jest.fn().mockReturnValue({
            maybeSingle: jest.fn().mockResolvedValue({
              data: mockPage,
              error: null,
            }),
          }),
        }),
      })

      const request = new Request(`http://localhost:3000/api/pages/${validId}`, {
        method: 'PUT',
        body: JSON.stringify({
          title: 'テスト',
          sections: {
            overview: '概要',
            biography: '略歴',
            detail: '詳細',
            related: '関連項目',
            references: '参考文献',
          },
        }),
      })

      const response = await PUT(request, { params: Promise.resolve({ id: validId }) })
      const data = await response.json()

      expect(response.status).toBe(403)
      expect(data.error).toBe('このページを更新する権限がありません')
    })
  })

  describe('ページ更新', () => {
    beforeEach(() => {
      mockSupabaseClient.auth.getUser.mockResolvedValue({
        data: {
          user: { id: 'user-1' },
        },
        error: null,
      })

      const mockPage = {
        id: validId,
        creator_id: 'user-1',
        is_deleted: false,
      }

      let callCount = 0
      mockSupabaseClient.from.mockImplementation((table: string) => {
        callCount++

        if (table === 'pages' && callCount === 1) {
          // 最初のfromはページ存在確認
          return {
            select: jest.fn().mockReturnValue({
              eq: jest.fn().mockReturnValue({
                maybeSingle: jest.fn().mockResolvedValue({
                  data: mockPage,
                  error: null,
                }),
              }),
            }),
          }
        } else if (table === 'pages') {
          // 2番目以降のfromはページ更新
          return {
            update: jest.fn().mockReturnValue({
              eq: jest.fn().mockResolvedValue({
                error: null,
              }),
            }),
          }
        } else if (table === 'page_sections') {
          return {
            update: jest.fn().mockReturnValue({
              eq: jest.fn().mockReturnValue({
                eq: jest.fn().mockResolvedValue({
                  error: null,
                }),
              }),
            }),
          }
        } else if (table === 'edit_history') {
          return {
            insert: jest.fn().mockResolvedValue({
              error: null,
            }),
          }
        }
        return { select: jest.fn() }
      })
    })

    it('正常にページを更新する', async () => {
      const request = new Request(`http://localhost:3000/api/pages/${validId}`, {
        method: 'PUT',
        body: JSON.stringify({
          title: '更新されたタイトル',
          sections: {
            overview: '更新された概要',
            biography: '更新された略歴',
            detail: '更新された詳細',
            related: '更新された関連項目',
            references: '更新された参考文献',
          },
        }),
      })

      const response = await PUT(request, { params: Promise.resolve({ id: validId }) })
      const data = await response.json()

      expect(response.status).toBe(200)
      expect(data.success).toBe(true)
      expect(data.message).toBe('ページを更新しました')
      expect(data.pageId).toBe(validId)
    })
  })
})
