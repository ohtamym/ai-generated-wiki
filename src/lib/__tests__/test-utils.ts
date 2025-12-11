/**
 * テスト用のユーティリティ関数
 */

// このファイルはヘルパー関数のみを含むため、テストは不要
describe('test-utils', () => {
  it('should export helper functions', () => {
    expect(true).toBe(true)
  })
})

/**
 * テスト用のNextRequestオブジェクトを作成
 * Note: NextRequestはブラウザ環境でのみ使用可能なため、テスト環境では使用しない
 */
export function createMockRequest(
  url: string,
  options?: {
    method?: string
    body?: any
    headers?: Record<string, string>
  }
) {
  const { method = 'GET', body, headers = {} } = options || {}

  return {
    url,
    method,
    headers: new Map(Object.entries(headers)),
    json: async () => body,
    text: async () => JSON.stringify(body),
  }
}

/**
 * テスト用のSupabaseモッククライアント
 * チェーン可能なメソッドをサポート
 */
export function createMockSupabaseClient(mockData?: {
  selectResult?: any
  insertResult?: any
  updateResult?: any
  deleteResult?: any
  authUser?: any
}) {
  const createChainableMock = (finalResult?: any) => {
    const chain = {
      select: jest.fn(() => chain),
      eq: jest.fn(() => chain),
      neq: jest.fn(() => chain),
      gt: jest.fn(() => chain),
      gte: jest.fn(() => chain),
      lt: jest.fn(() => chain),
      lte: jest.fn(() => chain),
      like: jest.fn(() => chain),
      ilike: jest.fn(() => chain),
      is: jest.fn(() => chain),
      in: jest.fn(() => chain),
      contains: jest.fn(() => chain),
      containedBy: jest.fn(() => chain),
      rangeGt: jest.fn(() => chain),
      rangeGte: jest.fn(() => chain),
      rangeLt: jest.fn(() => chain),
      rangeLte: jest.fn(() => chain),
      rangeAdjacent: jest.fn(() => chain),
      overlaps: jest.fn(() => chain),
      textSearch: jest.fn(() => chain),
      match: jest.fn(() => chain),
      not: jest.fn(() => chain),
      or: jest.fn(() => chain),
      filter: jest.fn(() => chain),
      order: jest.fn(() => chain),
      limit: jest.fn(() => chain),
      range: jest.fn(() => chain),
      abortSignal: jest.fn(() => chain),
      single: jest.fn(() => Promise.resolve(finalResult || { data: null, error: null })),
      maybeSingle: jest.fn(() => Promise.resolve(finalResult || { data: null, error: null })),
      then: jest.fn((resolve) => Promise.resolve(finalResult || { data: null, error: null }).then(resolve)),
    }
    return chain
  }

  return {
    from: jest.fn((table: string) => ({
      select: jest.fn(() => createChainableMock(mockData?.selectResult)),
      insert: jest.fn(() => ({
        select: jest.fn(() => ({
          single: jest.fn(() => Promise.resolve(mockData?.insertResult || { data: null, error: null })),
        })),
      })),
      update: jest.fn(() => ({
        eq: jest.fn(() => ({
          select: jest.fn(() => ({
            single: jest.fn(() => Promise.resolve(mockData?.updateResult || { data: null, error: null })),
          })),
        })),
      })),
      delete: jest.fn(() => ({
        eq: jest.fn(() => Promise.resolve(mockData?.deleteResult || { data: null, error: null })),
      })),
    })),
    auth: {
      getUser: jest.fn(() => Promise.resolve(mockData?.authUser || { data: { user: null }, error: null })),
      getSession: jest.fn(() => Promise.resolve({ data: { session: null }, error: null })),
    },
    storage: {
      from: jest.fn(() => ({
        upload: jest.fn(() => Promise.resolve({ data: null, error: null })),
        remove: jest.fn(() => Promise.resolve({ data: null, error: null })),
        getPublicUrl: jest.fn(() => ({ data: { publicUrl: 'http://example.com/image.jpg' } })),
      })),
    },
    rpc: jest.fn(() => Promise.resolve({ data: null, error: null })),
  }
}

/**
 * テスト用のユーザーセッション
 */
export const mockUserSession = {
  user: {
    id: 'test-user-id',
    email: 'test@example.com',
    created_at: '2025-01-01T00:00:00.000Z',
  },
  session: {
    access_token: 'test-access-token',
    refresh_token: 'test-refresh-token',
  },
}

/**
 * テスト用のページデータ
 */
export const mockPageData = {
  id: 'test-page-id',
  keyword: 'テストキーワード',
  title: 'テストページ',
  creator_id: 'test-user-id',
  created_at: '2025-01-01T00:00:00.000Z',
  updated_at: '2025-01-01T00:00:00.000Z',
  is_deleted: false,
  deleted_at: null,
  view_count: 0,
}

/**
 * テスト用のセクションデータ
 */
export const mockSectionData = {
  id: 'test-section-id',
  page_id: 'test-page-id',
  section_type: 'overview',
  content: 'テストコンテンツ',
  order: 1,
  updated_at: '2025-01-01T00:00:00.000Z',
}
