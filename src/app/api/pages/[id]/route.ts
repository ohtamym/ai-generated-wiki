import { NextResponse } from 'next/server'
import { createServerClient } from '@supabase/ssr'
import { cookies } from 'next/headers'
import { PageDetailResponse, GeneratedPageContent } from '@/types'

/**
 * ページ詳細取得APIエンドポイント
 *
 * GET /api/pages/:id
 *
 * 機能:
 * 1. ページ情報を取得（pages, page_sections, page_images, user_profiles）
 * 2. 閲覧数をインクリメント
 * 3. エラーハンドリング（404、削除済み）
 */
export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params

    // バリデーション: UUIDフォーマットチェック
    const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
    if (!uuidRegex.test(id)) {
      return NextResponse.json(
        { error: '無効なページIDです' },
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

    // 1. ページ基本情報を取得
    const { data: pageData, error: pageError } = await supabase
      .from('pages')
      .select('id, keyword, title, created_at, updated_at, view_count, is_deleted, creator_id')
      .eq('id', id)
      .maybeSingle()

    // エラーハンドリング: ページが存在しない
    if (pageError) {
      console.error('ページ取得エラー:', pageError)
      return NextResponse.json(
        { error: 'ページの取得に失敗しました' },
        { status: 500 }
      )
    }

    if (!pageData) {
      return NextResponse.json(
        { error: 'ページが見つかりません' },
        { status: 404 }
      )
    }

    // エラーハンドリング: 削除済みページ
    if (pageData.is_deleted) {
      return NextResponse.json(
        { error: 'このページは削除されています' },
        { status: 404 }
      )
    }

    // 2. 作成者情報を取得
    const { data: creatorData, error: creatorError } = await supabase
      .from('user_profiles')
      .select('id, username, avatar_url')
      .eq('id', pageData.creator_id)
      .maybeSingle()

    if (creatorError || !creatorData) {
      console.error('作成者情報取得エラー:', creatorError)
      // 作成者情報が取得できなくてもページは表示する（デフォルト値を使用）
    }

    // 2. セクション情報を取得（orderでソート）
    const { data: sections, error: sectionsError } = await supabase
      .from('page_sections')
      .select('*')
      .eq('page_id', id)
      .order('order', { ascending: true })

    if (sectionsError) {
      console.error('セクション取得エラー:', sectionsError)
      return NextResponse.json(
        { error: 'セクションの取得に失敗しました' },
        { status: 500 }
      )
    }

    // 3. 画像情報を取得
    const { data: images, error: imagesError } = await supabase
      .from('page_images')
      .select('*')
      .eq('page_id', id)
      .order('uploaded_at', { ascending: true })

    if (imagesError) {
      console.error('画像取得エラー:', imagesError)
      return NextResponse.json(
        { error: '画像の取得に失敗しました' },
        { status: 500 }
      )
    }

    // 4. 閲覧数をインクリメント（RPC関数を呼び出し）
    const { error: incrementError } = await supabase.rpc('increment_view_count', {
      page_uuid: id,
    })

    if (incrementError) {
      // 閲覧数のインクリメントに失敗しても、ページ情報は返す（エラーログのみ出力）
      console.error('閲覧数インクリメントエラー:', incrementError)
    }

    // レスポンスを構築
    const response: PageDetailResponse = {
      page: {
        id: pageData.id,
        keyword: pageData.keyword,
        title: pageData.title,
        created_at: pageData.created_at,
        updated_at: pageData.updated_at,
        view_count: pageData.view_count,
        creator: creatorData || {
          id: pageData.creator_id,
          username: '不明なユーザー',
          avatar_url: null,
        },
      },
      sections: sections || [],
      images: images || [],
    }

    return NextResponse.json(response)
  } catch (error) {
    console.error('ページ詳細取得APIエラー:', error)
    return NextResponse.json(
      { error: error instanceof Error ? error.message : '予期しないエラーが発生しました' },
      { status: 500 }
    )
  }
}

/**
 * ページ削除APIエンドポイント
 *
 * DELETE /api/pages/:id
 *
 * 機能:
 * 1. 認証チェック（作成者のみ削除可能）
 * 2. 論理削除（is_deletedフラグをtrueに設定）
 * 3. deleted_atに現在日時を設定
 */
export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params

    // バリデーション: UUIDフォーマットチェック
    const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
    if (!uuidRegex.test(id)) {
      return NextResponse.json(
        { error: '無効なページIDです' },
        { status: 400 }
      )
    }

    // Supabase クライアントを作成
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
      return NextResponse.json(
        { error: '認証が必要です' },
        { status: 401 }
      )
    }

    // RPC関数を使って削除を実行（SECURITY DEFINERでRLSをバイパス）
    // RPC関数内でページの存在確認、削除済みチェック、作成者チェックを行う
    const { data: deleteResult, error: deleteError } = await supabase.rpc('delete_page', {
      page_uuid: id,
      user_uuid: user.id,
    })

    if (deleteError) {
      console.error('ページ削除エラー:', deleteError)
      return NextResponse.json(
        { error: 'ページの削除に失敗しました' },
        { status: 500 }
      )
    }

    // RPC関数からのレスポンスをチェック
    if (!deleteResult.success) {
      const statusMap: Record<string, number> = {
        NOT_FOUND: 404,
        ALREADY_DELETED: 400,
        FORBIDDEN: 403,
        INTERNAL_ERROR: 500,
      }
      return NextResponse.json(
        { error: deleteResult.error },
        { status: statusMap[deleteResult.code] || 500 }
      )
    }

    return NextResponse.json({
      success: true,
      message: deleteResult.message,
    })
  } catch (error) {
    console.error('ページ削除APIエラー:', error)
    return NextResponse.json(
      { error: error instanceof Error ? error.message : '予期しないエラーが発生しました' },
      { status: 500 }
    )
  }
}

/**
 * ページ更新APIエンドポイント
 *
 * PUT /api/pages/:id
 *
 * 機能:
 * 1. 認証チェック（作成者のみ）
 * 2. ページタイトルとセクション内容を更新
 * 3. 編集履歴を記録（edit_type='regenerate'）
 * 4. updated_atは自動更新（トリガー）
 */
export async function PUT(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const body = await request.json()

    // バリデーション: UUIDフォーマットチェック
    const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
    if (!uuidRegex.test(id)) {
      return NextResponse.json(
        { error: '無効なページIDです' },
        { status: 400 }
      )
    }

    // リクエストボディのバリデーション
    const { title, sections } = body as {
      title?: string
      sections?: GeneratedPageContent['sections']
    }

    if (!title || !sections) {
      return NextResponse.json(
        { error: 'タイトルとセクション情報が必要です' },
        { status: 400 }
      )
    }

    // Supabase クライアントを作成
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
      return NextResponse.json(
        { error: '認証が必要です' },
        { status: 401 }
      )
    }

    // ページの存在確認と作成者チェック
    const { data: page, error: pageError } = await supabase
      .from('pages')
      .select('id, creator_id, is_deleted')
      .eq('id', id)
      .maybeSingle()

    if (pageError) {
      console.error('ページ取得エラー:', pageError)
      return NextResponse.json(
        { error: 'ページの取得に失敗しました' },
        { status: 500 }
      )
    }

    if (!page) {
      return NextResponse.json(
        { error: 'ページが見つかりません' },
        { status: 404 }
      )
    }

    if (page.is_deleted) {
      return NextResponse.json(
        { error: 'このページは削除されています' },
        { status: 404 }
      )
    }

    // 作成者チェック
    if (page.creator_id !== user.id) {
      return NextResponse.json(
        { error: 'このページを更新する権限がありません' },
        { status: 403 }
      )
    }

    // トランザクション開始: pagesテーブルのタイトルを更新
    const { error: updatePageError } = await supabase
      .from('pages')
      .update({ title })
      .eq('id', id)

    if (updatePageError) {
      console.error('ページ更新エラー:', updatePageError)
      return NextResponse.json(
        { error: 'ページの更新に失敗しました' },
        { status: 500 }
      )
    }

    // 各セクションを更新
    const sectionTypes = ['overview', 'biography', 'detail', 'related', 'references'] as const

    for (const sectionType of sectionTypes) {
      const content = sections[sectionType]
      if (!content) continue

      // 既存セクションを更新
      const { error: updateSectionError } = await supabase
        .from('page_sections')
        .update({ content })
        .eq('page_id', id)
        .eq('section_type', sectionType)

      if (updateSectionError) {
        console.error(`セクション更新エラー (${sectionType}):`, updateSectionError)
        return NextResponse.json(
          { error: `セクション「${sectionType}」の更新に失敗しました` },
          { status: 500 }
        )
      }
    }

    // 編集履歴を記録（edit_type='regenerate'）
    const { error: historyError } = await supabase.from('edit_history').insert({
      page_id: id,
      section_id: null, // ページ全体の再生成
      editor_id: user.id,
      edit_type: 'regenerate',
      previous_content: null,
      new_content: { title, sections },
    })

    if (historyError) {
      // 編集履歴の記録失敗はログのみ（非クリティカル）
      console.error('編集履歴記録エラー:', historyError)
    }

    return NextResponse.json({
      success: true,
      message: 'ページを更新しました',
      pageId: id,
    })
  } catch (error) {
    console.error('ページ更新APIエラー:', error)
    return NextResponse.json(
      { error: error instanceof Error ? error.message : '予期しないエラーが発生しました' },
      { status: 500 }
    )
  }
}
