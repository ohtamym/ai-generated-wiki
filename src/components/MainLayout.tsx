'use client' // クライアントコンポーネント: usePathname フックを使用してパスベースの条件付きレンダリング

import { usePathname } from 'next/navigation'
import Header from './Header'
import Footer from './Footer'

interface MainLayoutProps {
  children: React.ReactNode
}

/**
 * メインレイアウトコンポーネント
 *
 * クライアントコンポーネントである理由:
 * - usePathnameフックを使用して現在のパスを取得
 * - パスに基づいてヘッダー/フッターの表示を切り替え
 */

export default function MainLayout({ children }: MainLayoutProps) {
  const pathname = usePathname()

  // ヘッダー/フッターを表示しないページ
  const noLayoutPages = ['/login', '/signup']
  const showLayout = !noLayoutPages.includes(pathname)

  if (!showLayout) {
    return <>{children}</>
  }

  return (
    <div className="min-h-screen flex flex-col">
      <Header />
      <main className="flex-1 bg-gray-50">
        {children}
      </main>
      <Footer />
    </div>
  )
}
