-- user_profilesテーブルにINSERTポリシーを追加

-- 既存のINSERTポリシーを削除（存在する場合）
DROP POLICY IF EXISTS "Users can insert own profile" ON user_profiles;

-- 認証済みユーザーが自分のプロフィールを作成できるようにするポリシー
CREATE POLICY "Users can insert own profile"
ON user_profiles FOR INSERT
WITH CHECK (auth.uid() = id);
