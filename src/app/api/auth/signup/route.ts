import { NextResponse } from 'next/server'
import { supabaseAdmin } from '@/lib/supabase-admin'

/**
 * ユーザー登録APIエンドポイント
 *
 * POST /api/auth/signup
 * Body: { email: string, password: string, username: string }
 *
 * 機能:
 * 1. Supabase Authでユーザー登録
 * 2. Service Role Keyを使用してuser_profilesテーブルにプロフィールを作成
 *    （RLSポリシーのINSERT権限がない問題の回避策）
 */
export async function POST(request: Request) {
  try {
    const body = await request.json()
    const { email, password, username } = body

    // バリデーション
    if (!email || typeof email !== 'string') {
      return NextResponse.json(
        { error: 'メールアドレスが必要です' },
        { status: 400 }
      )
    }

    if (!password || typeof password !== 'string' || password.length < 8) {
      return NextResponse.json(
        { error: 'パスワードは8文字以上である必要があります' },
        { status: 400 }
      )
    }

    if (!username || typeof username !== 'string' || username.length < 3 || username.length > 20) {
      return NextResponse.json(
        { error: 'ユーザー名は3〜20文字である必要があります' },
        { status: 400 }
      )
    }

    // ユーザー名の重複チェック
    const { data: existingProfile } = await supabaseAdmin
      .from('user_profiles')
      .select('username')
      .eq('username', username)
      .maybeSingle()

    if (existingProfile) {
      return NextResponse.json(
        { error: 'このユーザー名は既に使用されています' },
        { status: 409 }
      )
    }

    // Supabase Authでユーザー登録
    const { data: authData, error: signUpError } = await supabaseAdmin.auth.admin.createUser({
      email,
      password,
      email_confirm: true, // 自動的にメール確認済みにする
    })

    if (signUpError) {
      console.error('ユーザー登録エラー:', signUpError)
      return NextResponse.json(
        { error: signUpError.message || 'ユーザー登録に失敗しました' },
        { status: 400 }
      )
    }

    if (!authData.user) {
      return NextResponse.json(
        { error: 'ユーザー登録に失敗しました' },
        { status: 500 }
      )
    }

    // Service Role Keyを使用してuser_profilesテーブルにプロフィールを作成
    // RLSポリシーをバイパスするため、管理者クライアントを使用
    const { error: profileError } = await supabaseAdmin
      .from('user_profiles')
      .insert({
        id: authData.user.id,
        username,
        avatar_url: null,
        bio: null,
      })

    if (profileError) {
      console.error('プロフィール作成エラー:', {
        message: profileError.message,
        details: profileError.details,
        hint: profileError.hint,
        code: profileError.code,
      })

      // プロフィール作成に失敗した場合は、作成したユーザーを削除
      await supabaseAdmin.auth.admin.deleteUser(authData.user.id)

      return NextResponse.json(
        { error: `プロフィールの作成に失敗しました: ${profileError.message}` },
        { status: 500 }
      )
    }

    return NextResponse.json({
      success: true,
      user: {
        id: authData.user.id,
        email: authData.user.email,
      },
    })
  } catch (error) {
    console.error('登録APIエラー:', error)
    return NextResponse.json(
      { error: error instanceof Error ? error.message : '予期しないエラーが発生しました' },
      { status: 500 }
    )
  }
}
