import Link from 'next/link'

/**
 * SC-10: 404エラー画面
 *
 * 機能:
 * - 存在しないページへアクセスした際に表示
 * - シンプルで分かりやすいエラーメッセージ
 * - トップページへ戻るリンク
 */
export default function NotFound() {
  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      {/* ヘッダー部分は layout.tsx で表示されます */}

      <main className="flex-1 flex items-center justify-center px-4 sm:px-6 lg:px-8">
        <div className="max-w-md w-full text-center">
          {/* 404 大きく表示 */}
          <h1 className="text-9xl font-bold text-gray-300 mb-4">404</h1>

          {/* エラーメッセージ */}
          <h2 className="text-3xl font-bold text-gray-900 mb-4">
            ページが見つかりません
          </h2>

          <p className="text-gray-600 mb-8 leading-relaxed">
            お探しのページは存在しないか、
            <br />
            削除された可能性があります。
          </p>

          {/* トップページへ戻るボタン */}
          <Link
            href="/"
            className="inline-block px-8 py-3 bg-blue-500 text-white font-semibold rounded-lg hover:bg-blue-600 transition-colors shadow-md"
          >
            トップページへ戻る
          </Link>
        </div>
      </main>
    </div>
  )
}
