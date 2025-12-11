import { GeneratedPageContent } from '@/types'

/**
 * Wikiページ生成用のプロンプトを作成
 *
 * @param keyword ユーザーが入力したキーワード
 * @returns プロンプト文字列
 */
export function createWikiPagePrompt(keyword: string): string {
  return `あなたはWikipedia風の百科事典記事を作成する専門家です。

以下のキーワードについて、Wikipedia風の詳細な記事を日本語で作成してください。

キーワード: ${keyword}

記事は以下の5つのセクションで構成してください：

1. **概要（overview）**: キーワードの基本的な説明（200-300文字程度）
   - 簡潔な定義から始める
   - 2-3段落に分けて記述
   - 重要なキーワードは**太字**で強調

2. **略歴（biography）**: 人物の場合は生涯や経歴、事物の場合は歴史や成り立ち（300-500文字程度）
   - **人物の場合**: 箇条書きまたは表形式で年表を含める
     例: - 1990年: 〜が起こる
         - 2000年: 〜を達成
   - **事物・概念の場合**: 時系列の箇条書きまたは発展段階ごとの小見出し（### を使用）で構成
   - 読みやすさを重視し、長い文章は避ける

3. **詳細説明（detail）**: より詳しい情報、特徴、影響など（500-800文字程度）
   - **必ず小見出し（### を使用）で3-5つのサブセクションに分割**
   - 各サブセクションは200-300文字程度
   - 可能であれば箇条書きや表を活用
   - 例: ### 主な特徴
         ### 技術的な仕組み
         ### 社会への影響

4. **関連項目（related）**: 関連するトピックやキーワードのリスト
   - 箇条書き（-）で5-10項目
   - 各項目は簡潔に（1-3語程度）

5. **参考文献（references）**: 架空でも構わないので、それらしい参考文献のリスト
   - 箇条書き（-）で3-5項目
   - 書籍、論文、ウェブサイトなど多様な形式

**重要な指示：**
- 各セクションの内容は正確で信頼性の高い情報を基に作成してください
- 文体はWikipedia風の客観的で中立的なトーンを保ってください
- **文章が長くならないよう、小見出し（###）、箇条書き（-）、表（|）を積極的に活用してください**
- マークダウン形式で記述してください（セクション見出しには##、サブセクション見出しには###を使用）
- 長い段落は避け、2-3文ごとに改行して読みやすくしてください
- 必ず以下のJSON形式で出力してください

**出力形式：**
\`\`\`json
{
  "title": "記事のタイトル（キーワードそのまま、または適切な表記）",
  "sections": {
    "overview": "概要の内容（マークダウン形式）",
    "biography": "略歴の内容（マークダウン形式）",
    "detail": "詳細説明の内容（マークダウン形式）",
    "related": "関連項目のリスト（マークダウン箇条書き）",
    "references": "参考文献のリスト（マークダウン箇条書き）"
  }
}
\`\`\`

上記のJSON形式で回答してください。JSON以外の説明文は不要です。`
}

/**
 * 生成されたテキストからJSONを抽出してパース
 *
 * @param text Gemini APIからのレスポンステキスト
 * @returns パースされたGeneratedPageContent
 */
export function parseGeneratedContent(text: string): GeneratedPageContent | null {
  try {
    // JSONブロックを抽出（```json...```の部分）
    const jsonMatch = text.match(/```json\s*([\s\S]*?)\s*```/)

    if (jsonMatch && jsonMatch[1]) {
      const jsonText = jsonMatch[1].trim()
      const parsed = JSON.parse(jsonText) as GeneratedPageContent

      // バリデーション
      if (!parsed.title || !parsed.sections) {
        throw new Error('Invalid content structure')
      }

      const { overview, biography, detail, related, references } = parsed.sections

      if (!overview || !biography || !detail || !related || !references) {
        throw new Error('Missing required sections')
      }

      return parsed
    }

    // JSONブロックがない場合、テキスト全体をJSONとしてパース
    const parsed = JSON.parse(text) as GeneratedPageContent

    // バリデーション
    if (!parsed.title || !parsed.sections) {
      throw new Error('Invalid content structure')
    }

    return parsed
  } catch (error) {
    console.error('コンテンツのパースエラー:', error)
    console.error('=== Gemini APIレスポンステキスト（最初の1000文字） ===')
    console.error(text.substring(0, 1000))
    console.error('=== Gemini APIレスポンステキスト（最後の1000文字） ===')
    console.error(text.substring(Math.max(0, text.length - 1000)))
    console.error('=== レスポンス全体の長さ ===')
    console.error(`${text.length} 文字`)
    return null
  }
}

/**
 * サンプルコンテンツの生成（テスト用）
 *
 * @param keyword キーワード
 * @returns サンプルのGeneratedPageContent
 */
export function createSampleContent(keyword: string): GeneratedPageContent {
  return {
    title: keyword,
    sections: {
      overview: `${keyword}は、〜〜〜である。（サンプルテキスト）`,
      biography: `${keyword}の歴史は〜〜〜から始まる。（サンプルテキスト）`,
      detail: `${keyword}の特徴として、〜〜〜が挙げられる。（サンプルテキスト）`,
      related: `- 関連項目1\n- 関連項目2\n- 関連項目3`,
      references: `- 参考文献1\n- 参考文献2\n- 参考文献3`,
    },
  }
}
