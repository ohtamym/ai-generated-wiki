import { NextResponse } from 'next/server'
import { supabase } from '@/lib/supabase'

/**
 * ヘルスチェックAPI
 *
 * Supabaseとの接続状態を確認するためのエンドポイント
 *
 * @returns 接続状態とプロジェクト情報
 */
export async function GET() {
  try {
    // Supabaseとの接続テスト
    const { error } = await supabase
      .from('_health_check')
      .select('*')
      .limit(1)

    // テーブルが存在しない場合でも接続は成功
    // PGRST116: テーブルが見つからない（Postgrestエラー）
    // PGRST205: スキーマキャッシュにテーブルが見つからない
    // 42P01: PostgreSQLのテーブル未定義エラー
    const isConnected = !error || error.code === 'PGRST116' || error.code === 'PGRST205' || error.code === '42P01'

    return NextResponse.json({
      status: 'ok',
      timestamp: new Date().toISOString(),
      supabase: {
        connected: isConnected,
        url: process.env.NEXT_PUBLIC_SUPABASE_URL,
        // エラー情報（デバッグ用）
        error: error ? {
          message: error.message,
          code: error.code,
          hint: error.hint,
        } : null,
      },
    })
  } catch (error) {
    console.error('ヘルスチェックエラー:', error)

    return NextResponse.json(
      {
        status: 'error',
        timestamp: new Date().toISOString(),
        supabase: {
          connected: false,
          error: error instanceof Error ? error.message : '不明なエラー',
        },
      },
      { status: 500 }
    )
  }
}
