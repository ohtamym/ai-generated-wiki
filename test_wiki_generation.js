const { generateWikiPage } = require('./src/lib/gemini.ts')

async function testWikiGeneration() {
  console.log('Wikiページ生成テスト開始...\n')

  const keyword = '富士山'
  console.log(`キーワード: ${keyword}\n`)

  try {
    const result = await generateWikiPage(keyword)

    if (result.error) {
      console.error('エラー:', result.error)
      return
    }

    if (!result.content) {
      console.error('コンテンツが生成されませんでした')
      return
    }

    console.log('✅ 生成成功！\n')
    console.log('タイトル:', result.content.title)
    console.log('\n概要:')
    console.log(result.content.sections.overview.substring(0, 200) + '...')
    console.log('\n略歴:')
    console.log(result.content.sections.biography.substring(0, 200) + '...')
    console.log('\n詳細説明:')
    console.log(result.content.sections.detail.substring(0, 200) + '...')
    console.log('\n関連項目:')
    console.log(result.content.sections.related)
    console.log('\n参考文献:')
    console.log(result.content.sections.references)
  } catch (error) {
    console.error('テスト実行エラー:', error)
  }
}

testWikiGeneration()
