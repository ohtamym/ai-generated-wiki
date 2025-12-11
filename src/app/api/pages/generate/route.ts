import { NextResponse } from 'next/server'
import { createServerClient } from '@supabase/ssr'
import { cookies } from 'next/headers'
import { generateWikiPage } from '@/lib/gemini'

/**
 * ページ生成APIエンドポイント
 *
 * POST /api/pages/generate
 * Body: { keyword: string }
 *
 * 機能:
 * 1. キーワードのバリデーション
 * 2. 重複チェック（pages.keyword）
 * 3. Gemini APIでコンテンツ生成
 * 4. 生成されたコンテンツを返す（保存はフロントエンド側で実行）
 */
export async function POST(request: Request) {
  try {
    // リクエストボディの取得
    const body = await request.json()
    const { keyword } = body

    // 1. キーワードのバリデーション
    if (!keyword || typeof keyword !== 'string') {
      return NextResponse.json(
        {
          success: false,
          message: 'キーワードが指定されていません',
        },
        { status: 400 }
      )
    }

    const trimmedKeyword = keyword.trim()

    if (trimmedKeyword.length === 0) {
      return NextResponse.json(
        {
          success: false,
          message: 'キーワードを入力してください',
        },
        { status: 400 }
      )
    }

    if (trimmedKeyword.length > 100) {
      return NextResponse.json(
        {
          success: false,
          message: 'キーワードは100文字以内で入力してください',
        },
        { status: 400 }
      )
    }

    // 2. Supabaseクライアントの作成
    const cookieStore = await cookies()
    const supabase = createServerClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
      {
        cookies: {
          get(name: string) {
            return cookieStore.get(name)?.value
          },
        },
      }
    )

    // 認証チェック
    const {
      data: { session },
    } = await supabase.auth.getSession()

    if (!session) {
      return NextResponse.json(
        {
          success: false,
          message: 'ログインが必要です',
        },
        { status: 401 }
      )
    }

    // 3. 重複チェック
    const { data: existingPage, error: checkError } = await supabase
      .from('pages')
      .select('id, keyword, title')
      .eq('keyword', trimmedKeyword)
      .eq('is_deleted', false)
      .maybeSingle()

    if (checkError) {
      console.error('重複チェックエラー:', checkError)
      return NextResponse.json(
        {
          success: false,
          message: 'データベースエラーが発生しました',
        },
        { status: 500 }
      )
    }

    if (existingPage) {
      return NextResponse.json(
        {
          success: false,
          message: 'このキーワードのページは既に存在します',
          existingPage: {
            id: existingPage.id,
            keyword: existingPage.keyword,
            title: existingPage.title,
          },
        },
        { status: 409 }
      )
    }

    // 4. Gemini APIでコンテンツ生成
    const result = await generateWikiPage(trimmedKeyword)

    if (result.error || !result.content) {
      return NextResponse.json(
        {
          success: false,
          message: `ページの生成に失敗しました: ${result.error || '不明なエラー'}`,
        },
        { status: 500 }
      )
    }

    // 5. 生成されたコンテンツを返す
    return NextResponse.json({
      success: true,
      keyword: trimmedKeyword,
      content: result.content,
    })
  } catch (error) {
    console.error('ページ生成APIエラー:', error)

    return NextResponse.json(
      {
        success: false,
        message: error instanceof Error ? error.message : '予期しないエラーが発生しました',
      },
      { status: 500 }
    )
  }
}
