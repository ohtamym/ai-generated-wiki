import {
  createWikiPagePrompt,
  parseGeneratedContent,
  createSampleContent,
} from '../prompts'

describe('prompts.ts', () => {
  describe('createWikiPagePrompt', () => {
    it('キーワードを含むプロンプトを生成する', () => {
      const keyword = '富士山'
      const prompt = createWikiPagePrompt(keyword)

      expect(prompt).toContain(keyword)
      expect(prompt).toContain('Wikipedia風')
      expect(prompt).toContain('概要（overview）')
      expect(prompt).toContain('略歴（biography）')
      expect(prompt).toContain('詳細説明（detail）')
      expect(prompt).toContain('関連項目（related）')
      expect(prompt).toContain('参考文献（references）')
    })

    it('JSON形式の出力を要求する', () => {
      const keyword = 'テスト'
      const prompt = createWikiPagePrompt(keyword)

      expect(prompt).toContain('```json')
      expect(prompt).toContain('title')
      expect(prompt).toContain('sections')
    })
  })

  describe('parseGeneratedContent', () => {
    it('JSONブロック内のコンテンツを正しくパースする', () => {
      const text = `
\`\`\`json
{
  "title": "富士山",
  "sections": {
    "overview": "富士山は日本最高峰の山である。",
    "biography": "富士山の歴史は古く...",
    "detail": "富士山の標高は3776メートルである。",
    "related": "- 日本アルプス\\n- 火山",
    "references": "- 富士山の研究\\n- 地質学"
  }
}
\`\`\`
      `

      const result = parseGeneratedContent(text)

      expect(result).not.toBeNull()
      expect(result?.title).toBe('富士山')
      expect(result?.sections.overview).toContain('富士山は日本最高峰')
      expect(result?.sections.biography).toContain('富士山の歴史')
      expect(result?.sections.detail).toContain('3776メートル')
      expect(result?.sections.related).toContain('日本アルプス')
      expect(result?.sections.references).toContain('富士山の研究')
    })

    it('JSONブロックなしでもパースできる', () => {
      const text = `{
  "title": "人工知能",
  "sections": {
    "overview": "人工知能とは...",
    "biography": "人工知能の歴史は...",
    "detail": "人工知能の技術...",
    "related": "- 機械学習",
    "references": "- AI研究"
  }
}`

      const result = parseGeneratedContent(text)

      expect(result).not.toBeNull()
      expect(result?.title).toBe('人工知能')
    })

    it('不正なJSONの場合はnullを返す', () => {
      const text = 'これはJSONではありません'

      const result = parseGeneratedContent(text)

      expect(result).toBeNull()
    })

    it('必須フィールドが欠けている場合はnullを返す', () => {
      const text = `{
  "title": "テスト"
}`

      const result = parseGeneratedContent(text)

      expect(result).toBeNull()
    })

    it('セクションの一部が欠けている場合はnullを返す', () => {
      const text = `\`\`\`json
{
  "title": "テスト",
  "sections": {
    "overview": "概要",
    "biography": "略歴"
  }
}
\`\`\``

      const result = parseGeneratedContent(text)

      expect(result).toBeNull()
    })
  })

  describe('createSampleContent', () => {
    it('指定されたキーワードでサンプルコンテンツを生成する', () => {
      const keyword = 'テストキーワード'
      const content = createSampleContent(keyword)

      expect(content.title).toBe(keyword)
      expect(content.sections.overview).toContain(keyword)
      expect(content.sections.biography).toContain(keyword)
      expect(content.sections.detail).toContain(keyword)
    })

    it('すべての必須セクションが含まれる', () => {
      const keyword = 'サンプル'
      const content = createSampleContent(keyword)

      expect(content.sections.overview).toBeDefined()
      expect(content.sections.biography).toBeDefined()
      expect(content.sections.detail).toBeDefined()
      expect(content.sections.related).toBeDefined()
      expect(content.sections.references).toBeDefined()
    })

    it('関連項目と参考文献が箇条書き形式である', () => {
      const keyword = 'テスト'
      const content = createSampleContent(keyword)

      expect(content.sections.related).toContain('- 関連項目')
      expect(content.sections.references).toContain('- 参考文献')
    })
  })
})
