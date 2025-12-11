/**
 * Markdownコンテンツをレンダリングするコンポーネント
 *
 * Gemini APIから返されたMarkdown形式のテキストを、
 * 適切にフォーマットされたHTMLとして表示します。
 */

import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import { ComponentPropsWithoutRef } from 'react'

interface MarkdownContentProps {
  content: string
  className?: string
}

/**
 * MarkdownContentコンポーネント
 *
 * @param content - Markdown形式のテキスト
 * @param className - 追加のCSSクラス
 */
export default function MarkdownContent({ content, className = '' }: MarkdownContentProps) {
  return (
    <div className={`markdown-content ${className}`}>
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
        // 見出し
        h1: ({ children, ...props }: ComponentPropsWithoutRef<'h1'>) => (
          <h1 className="text-3xl font-bold mt-6 mb-4 text-gray-900 border-b-2 border-gray-200 pb-2" {...props}>
            {children}
          </h1>
        ),
        h2: ({ children, ...props }: ComponentPropsWithoutRef<'h2'>) => (
          <h2 className="text-2xl font-semibold mt-5 mb-3 text-gray-900" {...props}>
            {children}
          </h2>
        ),
        h3: ({ children, ...props }: ComponentPropsWithoutRef<'h3'>) => (
          <h3 className="text-xl font-semibold mt-4 mb-2 text-gray-800" {...props}>
            {children}
          </h3>
        ),
        h4: ({ children, ...props }: ComponentPropsWithoutRef<'h4'>) => (
          <h4 className="text-lg font-semibold mt-3 mb-2 text-gray-800" {...props}>
            {children}
          </h4>
        ),

        // 段落
        p: ({ children, ...props }: ComponentPropsWithoutRef<'p'>) => (
          <p className="mb-4 leading-relaxed text-gray-700" {...props}>
            {children}
          </p>
        ),

        // リスト
        ul: ({ children, ...props }: ComponentPropsWithoutRef<'ul'>) => (
          <ul className="list-disc list-inside mb-4 space-y-2 text-gray-700" {...props}>
            {children}
          </ul>
        ),
        ol: ({ children, ...props }: ComponentPropsWithoutRef<'ol'>) => (
          <ol className="list-decimal list-inside mb-4 space-y-2 text-gray-700" {...props}>
            {children}
          </ol>
        ),
        li: ({ children, ...props }: ComponentPropsWithoutRef<'li'>) => (
          <li className="ml-4" {...props}>
            {children}
          </li>
        ),

        // リンク
        a: ({ children, href, ...props }: ComponentPropsWithoutRef<'a'>) => (
          <a
            href={href}
            className="text-blue-600 hover:text-blue-800 hover:underline"
            target="_blank"
            rel="noopener noreferrer"
            {...props}
          >
            {children}
          </a>
        ),

        // 強調
        strong: ({ children, ...props }: ComponentPropsWithoutRef<'strong'>) => (
          <strong className="font-bold text-gray-900" {...props}>
            {children}
          </strong>
        ),
        em: ({ children, ...props }: ComponentPropsWithoutRef<'em'>) => (
          <em className="italic text-gray-800" {...props}>
            {children}
          </em>
        ),

        // コード
        code: ({ children, className, ...props }: ComponentPropsWithoutRef<'code'>) => {
          const isInline = !className
          // childrenを文字列に変換（配列の場合も考慮）
          const content = Array.isArray(children) ? children.join('') : String(children || '')

          if (isInline) {
            return (
              <code
                className="bg-gray-100 text-red-600 px-1.5 py-0.5 rounded text-sm font-mono"
                {...props}
              >
                {content}
              </code>
            )
          }
          return (
            <code className={`${className} block bg-gray-100 p-4 rounded overflow-x-auto font-mono text-sm`} {...props}>
              {content}
            </code>
          )
        },
        pre: ({ children, ...props }: ComponentPropsWithoutRef<'pre'>) => (
          <pre className="bg-gray-100 p-4 rounded overflow-x-auto mb-4" {...props}>
            {children}
          </pre>
        ),

        // ブロック引用
        blockquote: ({ children, ...props }: ComponentPropsWithoutRef<'blockquote'>) => (
          <blockquote
            className="border-l-4 border-gray-300 pl-4 py-2 mb-4 italic text-gray-600"
            {...props}
          >
            {children}
          </blockquote>
        ),

        // 水平線
        hr: ({ ...props }: ComponentPropsWithoutRef<'hr'>) => (
          <hr className="my-6 border-t-2 border-gray-200" {...props} />
        ),

        // テーブル
        table: ({ children, ...props }: ComponentPropsWithoutRef<'table'>) => (
          <div className="overflow-x-auto mb-4">
            <table className="min-w-full border-collapse border border-gray-300" {...props}>
              {children}
            </table>
          </div>
        ),
        thead: ({ children, ...props }: ComponentPropsWithoutRef<'thead'>) => (
          <thead className="bg-gray-100" {...props}>
            {children}
          </thead>
        ),
        th: ({ children, ...props }: ComponentPropsWithoutRef<'th'>) => (
          <th className="border border-gray-300 px-4 py-2 text-left font-semibold" {...props}>
            {children}
          </th>
        ),
        td: ({ children, ...props }: ComponentPropsWithoutRef<'td'>) => (
          <td className="border border-gray-300 px-4 py-2" {...props}>
            {children}
          </td>
        ),
        }}
      >
        {content}
      </ReactMarkdown>
    </div>
  )
}
