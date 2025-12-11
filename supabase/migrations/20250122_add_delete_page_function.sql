-- ページ削除用のRPC関数
-- この関数はSECURITY DEFINERで実行されるため、RLSポリシーをバイパスできます
CREATE OR REPLACE FUNCTION delete_page(page_uuid UUID, user_uuid UUID)
RETURNS JSON AS $$
DECLARE
    result JSON;
    page_record RECORD;
BEGIN
    -- ページの存在確認
    SELECT id, creator_id, is_deleted
    INTO page_record
    FROM pages
    WHERE id = page_uuid;

    -- ページが存在しない
    IF NOT FOUND THEN
        RETURN json_build_object(
            'success', false,
            'error', 'ページが見つかりません',
            'code', 'NOT_FOUND'
        );
    END IF;

    -- 既に削除済み
    IF page_record.is_deleted THEN
        RETURN json_build_object(
            'success', false,
            'error', 'このページは既に削除されています',
            'code', 'ALREADY_DELETED'
        );
    END IF;

    -- 作成者チェック
    IF page_record.creator_id != user_uuid THEN
        RETURN json_build_object(
            'success', false,
            'error', 'このページを削除する権限がありません',
            'code', 'FORBIDDEN'
        );
    END IF;

    -- 論理削除を実行
    UPDATE pages
    SET is_deleted = true
    WHERE id = page_uuid;

    -- 成功レスポンス
    RETURN json_build_object(
        'success', true,
        'message', 'ページを削除しました'
    );
EXCEPTION
    WHEN OTHERS THEN
        RETURN json_build_object(
            'success', false,
            'error', SQLERRM,
            'code', 'INTERNAL_ERROR'
        );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- この関数は認証済みユーザーのみが実行可能
REVOKE ALL ON FUNCTION delete_page(UUID, UUID) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION delete_page(UUID, UUID) TO authenticated;
