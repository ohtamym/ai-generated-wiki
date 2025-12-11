import { createClient } from '@supabase/supabase-js'

/**
 * Supabase Admin クライアント
 *
 * Service Role Key を使用して、RLS ポリシーをバイパスする管理者クライアント。
 * セキュリティ上の理由から、サーバーサイドでのみ使用してください。
 */

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
const supabaseServiceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY

if (!supabaseUrl) {
  throw new Error('NEXT_PUBLIC_SUPABASE_URL 環境変数が設定されていません')
}

if (!supabaseServiceRoleKey) {
  throw new Error('SUPABASE_SERVICE_ROLE_KEY 環境変数が設定されていません')
}

export const supabaseAdmin = createClient(supabaseUrl, supabaseServiceRoleKey, {
  auth: {
    autoRefreshToken: false,
    persistSession: false,
  },
})
