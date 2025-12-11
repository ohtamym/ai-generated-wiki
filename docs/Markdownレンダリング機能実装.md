# Markdownレンダリング機能の実装

## 概要

Gemini APIから返されるMarkdown形式のテキストを、適切にフォーマットされたHTMLとして表示する機能を実装しました。これにより、生テキストとして表示されていたMarkdownが、見出し、太字、箇条書き、リンクなどの装飾付きで表示されるようになります。

## 実施日

2025-10-24

## 背景

### 問題点

Gemini APIは、プロンプトの指示に従ってMarkdown形式でコンテンツを生成していましたが、フロントエンド側でMarkdownをパースしていなかったため、以下のような問題がありました:

- `## 見出し` → そのまま表示
- `**太字**` → そのまま表示
- `- 箇条書き` → そのまま表示
- `[リンク](URL)` → そのまま表示

### 解決策

Markdownパーサー（react-markdown）を導入し、Markdown形式のテキストを適切にレンダリングするコンポーネントを実装しました。

## 実施内容

### 1. ライブラリのインストール

以下のライブラリをインストールしました:

```bash
npm install react-markdown remark-gfm
```

| ライブラリ | 役割 |
|-----------|------|
| `react-markdown` | Markdownパーサー（ReactコンポーネントとしてMarkdownをレンダリング） |
| `remark-gfm` | GitHub Flavored Markdown対応（テーブル、打ち消し線などの拡張機能） |

### 2. MarkdownContentコンポーネントの作成

**ファイル**: `src/components/MarkdownContent.tsx`

再利用可能なMarkdownレンダリングコンポーネントを作成しました。

#### 主な機能

- **見出し（H1-H4）**: 適切なサイズとスペーシング
- **段落**: 読みやすい行間とマージン
- **リスト**: 箇条書き（ul）と番号付きリスト（ol）
- **リンク**: 外部リンクは新しいタブで開く（`target="_blank"`）
- **強調**: 太字（`**text**`）と斜体（`*text*`）
- **コード**: インラインコードとコードブロック
- **引用**: 左ボーダー付き斜体
- **水平線**: セクション区切り
- **テーブル**: ヘッダーとボーダー付き

#### デザイン

すべてのスタイルをTailwind CSSで実装し、Wikipedia風のシンプルで読みやすいデザインに統一しました。

### 3. ページへの適用

#### 3-1. 公開ページ（SC-06: ページ詳細画面）

**ファイル**: `src/app/pages/[id]/page.tsx`

**変更内容**:
- `MarkdownContent`コンポーネントをインポート
- セクション表示部分を`<div className="whitespace-pre-wrap">{section.content}</div>`から`<MarkdownContent content={section.content} />`に変更
- 関連項目セクションは従来の`renderRelatedContent`を維持（クリック可能な検索リンク機能を保持）

**適用セクション**:
- 概要（overview）
- 略歴（biography）
- 詳細説明（detail）

#### 3-2. プレビューページ（SC-05: 生成プレビュー画面）

**ファイル**: `src/app/pages/preview/page.tsx`

**変更内容**:
- `MarkdownContent`コンポーネントをインポート
- 5つのセクションすべてで`<div className="whitespace-pre-wrap">`から`<MarkdownContent content={...} />`に変更

**適用セクション**:
- 概要（overview）
- 略歴（biography）
- 詳細説明（detail）
- 関連項目（related）
- 参考文献（references）

### 4. エラー修正

実装中に発生した2つのエラーを修正しました。

#### エラー1: `className` prop エラー

**エラーメッセージ**:
```
Unexpected `className` prop, remove it
(see https://github.com/remarkjs/react-markdown/blob/main/changelog.md#remove-classname for more info)
```

**原因**: react-markdown v9以降では、`ReactMarkdown`コンポーネントに直接`className`を渡せなくなった

**修正**:
```tsx
// 修正前
<ReactMarkdown className="markdown-content" {...}>
  {content}
</ReactMarkdown>

// 修正後
<div className="markdown-content">
  <ReactMarkdown {...}>
    {content}
  </ReactMarkdown>
</div>
```

#### エラー2: `children` prop 型エラー

**エラーメッセージ**:
```
Unexpected value `自然言語処理 (NLP),機械学習,深層学習,...` for `children` prop, expected `string`
```

**原因**: react-markdownの`code`コンポーネントが`children`を配列として渡す場合があり、`<code>`要素は文字列のみを期待する

**修正**:
```tsx
code: ({ children, className, ...props }) => {
  // childrenを文字列に変換（配列の場合も考慮）
  const content = Array.isArray(children) ? children.join('') : String(children || '')

  return <code {...props}>{content}</code>
}
```

## 成果物

### 新規作成ファイル

1. `src/components/MarkdownContent.tsx` - Markdownレンダリングコンポーネント

### 更新ファイル

1. `src/app/pages/[id]/page.tsx` - 公開ページでMarkdownレンダリングを適用
2. `src/app/pages/preview/page.tsx` - プレビューページでMarkdownレンダリングを適用
3. `package.json` - `react-markdown`, `remark-gfm`を追加

### ドキュメント

1. `docs/Markdownレンダリング機能実装.md` - 本ドキュメント

## 対応しているMarkdown記法

| Markdown記法 | 表示例 | 説明 |
|------------|--------|------|
| `# 見出し1` | <h1>見出し1</h1> | 最大見出し（下線付き） |
| `## 見出し2` | <h2>見出し2</h2> | セクション見出し |
| `### 見出し3` | <h3>見出し3</h3> | サブセクション見出し |
| `**太字**` | **太字** | 強調表示 |
| `*斜体*` | *斜体* | イタリック |
| `- 項目` | • 項目 | 箇条書きリスト |
| `1. 項目` | 1. 項目 | 番号付きリスト |
| `[テキスト](URL)` | リンク | クリック可能なリンク（新しいタブで開く） |
| `` `code` `` | `code` | インラインコード（グレー背景） |
| ` ```code``` ` | コードブロック | コードブロック（グレー背景） |
| `> 引用` | 引用文 | 左ボーダー付き引用 |
| `---` | ─────── | 水平線 |
| テーブル記法 | 表 | ヘッダーとボーダー付きテーブル |

## 技術的な詳細

### コンポーネント構造

```tsx
interface MarkdownContentProps {
  content: string      // Markdown形式のテキスト
  className?: string   // 追加のCSSクラス（オプション）
}

export default function MarkdownContent({ content, className = '' }: MarkdownContentProps) {
  return (
    <div className={`markdown-content ${className}`}>
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          // 各HTML要素のカスタムレンダラー
          h1: ({ children, ...props }) => <h1 className="..." {...props}>{children}</h1>,
          // ... 他の要素
        }}
      >
        {content}
      </ReactMarkdown>
    </div>
  )
}
```

### カスタムレンダラー

react-markdownの`components`プロップを使用して、各HTML要素のレンダリングをカスタマイズしています:

- **見出し（h1-h4）**: フォントサイズ、マージン、色を調整
- **段落（p）**: 行間とマージンを設定
- **リスト（ul, ol, li）**: インデントとスペーシング
- **リンク（a）**: 青色、ホバー時下線、`target="_blank"`と`rel="noopener noreferrer"`を設定
- **コード（code）**: インラインとブロックを判別し、適切なスタイルを適用
- **テーブル（table, thead, th, td）**: ボーダー、パディング、ヘッダー背景色

### スタイリングの方針

1. **Wikipedia風デザイン**: シンプルで読みやすいデザインを維持
2. **Tailwind CSSの活用**: すべてのスタイルをTailwind CSSで実装
3. **レスポンシブ対応**: モバイルでも読みやすい行間とサイズ
4. **アクセシビリティ**: セマンティックHTMLとARIA属性を適切に使用

## ユーザーへの影響

### Before（実装前）

```
## 概要

AIによる文書生成とは、**人工知能（AI）**技術を用いて、人間が執筆したかのような文章を自動的に作成する技術です。

- 自然言語処理
- 機械学習
- 深層学習
```

上記のMarkdownがそのまま表示され、装飾なし。

### After（実装後）

**概要**（大きな見出し）

AIによる文書生成とは、**人工知能（AI）**技術を用いて、人間が執筆したかのような文章を自動的に作成する技術です。

- 自然言語処理
- 機械学習
- 深層学習

見出しが大きく表示され、太字が強調され、箇条書きが整形されて表示される。

## パフォーマンスへの影響

- **バンドルサイズ**: react-markdown (約96パッケージ) を追加
- **レンダリング速度**: クライアントサイドでのMarkdownパース処理が追加されるが、ページサイズが小さいため影響は軽微
- **初回読み込み**: 追加されたライブラリのダウンロード時間が若干増加（約100-200KB）

## 今後の拡張可能性

### Phase 2以降で検討すべき機能

1. **シンタックスハイライト**
   - コードブロックに言語別のシンタックスハイライトを追加
   - `react-syntax-highlighter`などのライブラリを使用

2. **数式対応**
   - LaTeX形式の数式をレンダリング
   - `remark-math`と`rehype-katex`を使用

3. **絵文字対応**
   - `:smile:`などの絵文字記法をサポート
   - `remark-emoji`を使用

4. **目次の自動生成**
   - 見出しから目次を自動生成
   - ページ内リンクで該当セクションにジャンプ

5. **Mermaid図対応**
   - Mermaid記法でフローチャートやシーケンス図を表示
   - `remark-mermaid`を使用

## テスト

### 手動テスト

以下のキーワードでページを生成してテストしました:

1. **AIによる文書生成** - 関連項目がカンマ区切りで生成され、エラーが発生 → 修正完了
2. **量子コンピュータ** - 複雑なMarkdown（見出し、リスト、太字、リンク）が正しく表示されることを確認

### 今後の自動テスト

MarkdownContentコンポーネントの単体テストを追加することを推奨:

```typescript
// src/components/__tests__/MarkdownContent.test.tsx
describe('MarkdownContent', () => {
  it('見出しを正しくレンダリングする', () => {
    render(<MarkdownContent content="## テスト見出し" />)
    expect(screen.getByText('テスト見出し')).toHaveClass('text-2xl')
  })

  it('太字を正しくレンダリングする', () => {
    render(<MarkdownContent content="**太字テキスト**" />)
    expect(screen.getByText('太字テキスト')).toHaveClass('font-bold')
  })

  // ... 他のテスト
})
```

## 備考

- プロンプト（`src/lib/prompts.ts`）では既にMarkdown形式での生成を指示していたため、バックエンド側の変更は不要
- 関連項目セクションの`renderRelatedContent`関数は、クリック可能な検索リンク機能を維持するため、Markdownレンダリングを適用せず
- セクション編集モーダル（`SectionEditModal`）はプレーンテキストエディタのまま（WYSIWYG化はPhase 2以降で検討）

## まとめ

Markdownレンダリング機能の実装により、Gemini APIが生成するコンテンツが視覚的に読みやすく、Wikipedia風の整った形式で表示されるようになりました。これにより、ユーザーエクスペリエンスが大幅に向上し、プロジェクトの目標である「Wikipedia風のページ自動生成サービス」により近づきました。

---

**ステータス**: ✅ 完了
**実装日**: 2025-10-24
**影響範囲**: プレビューページ、公開ページ
