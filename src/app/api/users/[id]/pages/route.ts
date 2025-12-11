import { NextRequest, NextResponse } from 'next/server'
import { createServerClient } from '@supabase/ssr'
import { cookies } from 'next/headers'

/**
 * GET /api/users/:id/pages
 *
 * 指定されたユーザーが作成したページ一覧を取得
 *
 * クエリパラメータ:
 * - limit: 取得件数（デフォルト: 10）
 * - offset: オフセット（デフォルト: 0）
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: userId } = await params
    const { searchParams } = new URL(request.url)
    const limit = parseInt(searchParams.get('limit') || '10', 10)
    const offset = parseInt(searchParams.get('offset') || '0', 10)

    // Supabaseクライアントの作成（SSR対応）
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

    // 認証チェック
    const {
      data: { user },
    } = await supabase.auth.getUser()

    if (!user) {
      return NextResponse.json({ error: '認証が必要です' }, { status: 401 })
    }

    // MVP段階: 自分のプロフィールのみ閲覧可能
    if (user.id !== userId) {
      return NextResponse.json(
        { error: '他のユーザーのプロフィールは閲覧できません' },
        { status: 403 }
      )
    }

    // ユーザーが作成したページを取得（削除されていないページのみ）
    const { data: pages, error: pagesError, count } = await supabase
      .from('pages')
      .select('id, keyword, title, created_at, view_count', { count: 'exact' })
      .eq('creator_id', userId)
      .eq('is_deleted', false)
      .order('created_at', { ascending: false })
      .range(offset, offset + limit - 1)

    if (pagesError) {
      console.error('ページ取得エラー:', pagesError)
      return NextResponse.json(
        { error: 'ページの取得に失敗しました' },
        { status: 500 }
      )
    }

    return NextResponse.json({
      pages: pages || [],
      total: count || 0,
      limit,
      offset,
      hasMore: (count || 0) > offset + limit,
    })
  } catch (error) {
    console.error('予期しないエラー:', error)
    return NextResponse.json(
      { error: '予期しないエラーが発生しました' },
      { status: 500 }
    )
  }
}
