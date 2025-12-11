import { NextResponse } from 'next/server'
import { createServerClient } from '@supabase/ssr'
import { cookies } from 'next/headers'

/**
 * ページ一覧取得APIエンドポイント
 *
 * GET /api/pages?limit=10&offset=0
 *
 * 機能:
 * - 最近作成されたページ一覧を取得
 * - ページネーション対応（limit, offset）
 * - 作成者情報を含む
 */
export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url)
    const limit = parseInt(searchParams.get('limit') || '10', 10)
    const offset = parseInt(searchParams.get('offset') || '0', 10)

    // バリデーション
    if (limit < 1 || limit > 100) {
      return NextResponse.json(
        { error: 'limitは1から100の範囲で指定してください' },
        { status: 400 }
      )
    }

    if (offset < 0) {
      return NextResponse.json(
        { error: 'offsetは0以上で指定してください' },
        { status: 400 }
      )
    }

    // Supabase クライアントを作成（SSR対応）
    const cookieStore = await cookies()
    const supabase = createServerClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
      {
        cookies: {
          getAll() {
            return cookieStore.getAll()
          },
          setAll(cookiesToSet) {
            try {
              cookiesToSet.forEach(({ name, value, options }) =>
                cookieStore.set(name, value, options)
              )
            } catch {
              // Server Component内では set できないので無視
            }
          },
        },
      }
    )

    // ページ一覧を取得（削除されていないページのみ、作成日時降順）
    const { data: pages, error: pagesError } = await supabase
      .from('pages')
      .select('id, keyword, title, created_at, updated_at, view_count, creator_id')
      .eq('is_deleted', false)
      .order('created_at', { ascending: false })
      .range(offset, offset + limit - 1)

    if (pagesError) {
      console.error('ページ一覧取得エラー:', pagesError)
      return NextResponse.json(
        { error: 'ページ一覧の取得に失敗しました' },
        { status: 500 }
      )
    }

    // 各ページの作成者情報を取得
    const pagesWithCreators = await Promise.all(
      (pages || []).map(async (page) => {
        const { data: creator } = await supabase
          .from('user_profiles')
          .select('id, username, avatar_url')
          .eq('id', page.creator_id)
          .maybeSingle()

        return {
          id: page.id,
          keyword: page.keyword,
          title: page.title,
          created_at: page.created_at,
          updated_at: page.updated_at,
          view_count: page.view_count,
          creator: creator || {
            id: page.creator_id,
            username: '不明なユーザー',
            avatar_url: null,
          },
        }
      })
    )

    // 総ページ数を取得
    const { count, error: countError } = await supabase
      .from('pages')
      .select('*', { count: 'exact', head: true })
      .eq('is_deleted', false)

    if (countError) {
      console.error('ページ数取得エラー:', countError)
    }

    return NextResponse.json({
      pages: pagesWithCreators,
      total: count || 0,
      limit,
      offset,
      hasMore: (offset + limit) < (count || 0),
    })
  } catch (error) {
    console.error('ページ一覧取得APIエラー:', error)
    return NextResponse.json(
      { error: error instanceof Error ? error.message : '予期しないエラーが発生しました' },
      { status: 500 }
    )
  }
}
