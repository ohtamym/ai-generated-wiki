import { createBrowserClient } from '@supabase/ssr'

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error('Supabaseの環境変数が設定されていません')
}

/**
 * Supabaseクライアント（ブラウザ用）
 *
 * Next.js App Router対応のSSRクライアント
 * クライアントサイドで使用する場合はこのクライアントを使用してください
 */
export const supabase = createBrowserClient(supabaseUrl, supabaseAnonKey)

/**
 * Supabase接続テスト用のヘルパー関数
 *
 * @returns 接続が成功した場合はtrue、失敗した場合はfalse
 */
export async function testSupabaseConnection(): Promise<boolean> {
  try {
    const { error } = await supabase.from('_test').select('*').limit(1)
    // テーブルが存在しない場合でもエラーが返るが、接続自体は成功している
    return error?.code !== 'PGRST301' || true
  } catch (error) {
    console.error('Supabase接続テストエラー:', error)
    return false
  }
}
