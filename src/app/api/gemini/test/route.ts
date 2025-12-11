import { NextResponse } from 'next/server'
import { testGeminiConnection, generateText } from '@/lib/gemini'

/**
 * Gemini API接続テストエンドポイント
 *
 * GET /api/gemini/test
 */
export async function GET() {
  try {
    // 接続テスト
    const isConnected = await testGeminiConnection()

    if (!isConnected) {
      return NextResponse.json(
        {
          success: false,
          message: 'Gemini APIへの接続に失敗しました',
        },
        { status: 500 }
      )
    }

    return NextResponse.json({
      success: true,
      message: 'Gemini APIに正常に接続できました',
    })
  } catch (error) {
    console.error('Gemini接続テストエラー:', error)

    return NextResponse.json(
      {
        success: false,
        message: error instanceof Error ? error.message : '予期しないエラーが発生しました',
      },
      { status: 500 }
    )
  }
}

/**
 * テキスト生成テストエンドポイント
 *
 * POST /api/gemini/test
 * Body: { prompt: string }
 */
export async function POST(request: Request) {
  try {
    const body = await request.json()
    const { prompt } = body

    // プロンプトのバリデーション
    if (!prompt || typeof prompt !== 'string') {
      return NextResponse.json(
        {
          success: false,
          message: 'プロンプトが指定されていません',
        },
        { status: 400 }
      )
    }

    if (prompt.length > 1000) {
      return NextResponse.json(
        {
          success: false,
          message: 'プロンプトは1000文字以内で指定してください',
        },
        { status: 400 }
      )
    }

    // テキスト生成
    const result = await generateText(prompt)

    if (result.error) {
      return NextResponse.json(
        {
          success: false,
          message: `生成エラー: ${result.error}`,
        },
        { status: 500 }
      )
    }

    return NextResponse.json({
      success: true,
      text: result.text,
    })
  } catch (error) {
    console.error('テキスト生成エラー:', error)

    return NextResponse.json(
      {
        success: false,
        message: error instanceof Error ? error.message : '予期しないエラーが発生しました',
      },
      { status: 500 }
    )
  }
}
