import Link from 'next/link'

export default function Footer() {
  const currentYear = new Date().getFullYear()

  return (
    <footer className="bg-white border-t border-gray-200 mt-auto">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <div className="flex flex-col md:flex-row justify-between items-center space-y-4 md:space-y-0">
          {/* コピーライト */}
          <div className="text-sm text-gray-500">
            © {currentYear} Wiki Generator. All rights reserved.
          </div>

          {/* リンク */}
          <div className="flex space-x-6 text-sm">
            <Link
              href="/terms"
              className="text-gray-500 hover:text-gray-900 transition-colors"
            >
              利用規約
            </Link>
            <Link
              href="/privacy"
              className="text-gray-500 hover:text-gray-900 transition-colors"
            >
              プライバシーポリシー
            </Link>
          </div>
        </div>
      </div>
    </footer>
  )
}
