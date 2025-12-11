import { GoogleGenerativeAI } from '@google/generative-ai'
import { GeneratedPageContent } from '@/types'
import { createWikiPagePrompt, parseGeneratedContent } from './prompts'

// Gemini API Keyの取得
const apiKey = process.env.GEMINI_API_KEY

if (!apiKey) {
  throw new Error('GEMINI_API_KEY環境変数が設定されていません')
}

// GoogleGenerativeAIインスタンスの作成
const genAI = new GoogleGenerativeAI(apiKey)

/**
 * Gemini 2.5 Flashモデルを取得
 */
export function getGeminiModel() {
  return genAI.getGenerativeModel({
    model: 'gemini-2.5-flash',
    generationConfig: {
      temperature: 0.7,
      topP: 0.95,
      topK: 40,
      maxOutputTokens: 8192,
    },
  })
}

/**
 * テキスト生成のレスポンス型
 */
export interface GenerateTextResponse {
  text: string
  error?: string
}

/**
 * 指数バックオフでリトライを実行
 */
async function retryWithBackoff<T>(
  fn: () => Promise<T>,
  maxRetries: number = 3,
  initialDelay: number = 1000
): Promise<T> {
  let lastError: Error | undefined

  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      return await fn()
    } catch (error) {
      lastError = error as Error
      const errorMessage = lastError.message || ''

      // リトライ可能なエラーかチェック（503, 429, タイムアウトなど）
      const isRetryable =
        errorMessage.includes('503') ||
        errorMessage.includes('overloaded') ||
        errorMessage.includes('429') ||
        errorMessage.includes('quota') ||
        errorMessage.includes('timeout')

      if (!isRetryable || attempt === maxRetries) {
        throw lastError
      }

      // 指数バックオフで待機
      const delay = initialDelay * Math.pow(2, attempt)
      console.log(`Gemini API リトライ ${attempt + 1}/${maxRetries}、${delay}ms後に再試行...`)
      await new Promise(resolve => setTimeout(resolve, delay))
    }
  }

  throw lastError
}

/**
 * シンプルなテキスト生成
 *
 * @param prompt プロンプト文字列
 * @returns 生成されたテキスト
 */
export async function generateText(prompt: string): Promise<GenerateTextResponse> {
  try {
    const model = getGeminiModel()

    // リトライロジックを適用してAPI呼び出し
    const result = await retryWithBackoff(async () => {
      return await model.generateContent(prompt)
    })

    const response = result.response
    const text = response.text()

    return { text }
  } catch (error) {
    console.error('Gemini API エラー:', error)

    if (error instanceof Error) {
      return {
        text: '',
        error: error.message,
      }
    }

    return {
      text: '',
      error: '予期しないエラーが発生しました',
    }
  }
}

/**
 * ストリーミングでテキスト生成（将来的な実装用）
 *
 * @param prompt プロンプト文字列
 * @param onChunk チャンクを受け取るコールバック
 */
export async function generateTextStream(
  prompt: string,
  onChunk: (chunk: string) => void
): Promise<GenerateTextResponse> {
  try {
    const model = getGeminiModel()
    const result = await model.generateContentStream(prompt)

    let fullText = ''

    for await (const chunk of result.stream) {
      const chunkText = chunk.text()
      fullText += chunkText
      onChunk(chunkText)
    }

    return { text: fullText }
  } catch (error) {
    console.error('Gemini API ストリーミングエラー:', error)

    if (error instanceof Error) {
      return {
        text: '',
        error: error.message,
      }
    }

    return {
      text: '',
      error: '予期しないエラーが発生しました',
    }
  }
}

/**
 * APIの動作確認用テスト関数
 */
export async function testGeminiConnection(): Promise<boolean> {
  try {
    const result = await generateText('こんにちは。簡単な挨拶を返してください。')
    return !result.error && result.text.length > 0
  } catch (error) {
    console.error('Gemini接続テストエラー:', error)
    return false
  }
}

/**
 * Wikiページコンテンツを生成
 *
 * @param keyword ユーザーが入力したキーワード
 * @returns 生成されたページコンテンツ
 */
export async function generateWikiPage(
  keyword: string
): Promise<{ content: GeneratedPageContent | null; error?: string }> {
  try {
    // プロンプト生成
    const prompt = createWikiPagePrompt(keyword)

    // Gemini APIでテキスト生成
    const result = await generateText(prompt)

    if (result.error) {
      return {
        content: null,
        error: result.error,
      }
    }

    // デバッグ用：レスポンステキストの情報をログ出力
    console.log('=== Gemini API レスポンス受信 ===')
    console.log(`キーワード: ${keyword}`)
    console.log(`レスポンス長: ${result.text.length} 文字`)
    console.log(`レスポンス開始: ${result.text.substring(0, 100)}...`)

    // JSONをパース
    const parsedContent = parseGeneratedContent(result.text)

    if (!parsedContent) {
      return {
        content: null,
        error: '生成されたコンテンツのパースに失敗しました',
      }
    }

    return {
      content: parsedContent,
    }
  } catch (error) {
    console.error('Wikiページ生成エラー:', error)

    return {
      content: null,
      error: error instanceof Error ? error.message : '予期しないエラーが発生しました',
    }
  }
}
