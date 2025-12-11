import { NextResponse } from 'next/server'
import { createServerClient } from '@supabase/ssr'
import { cookies } from 'next/headers'

/**
 * 画像アップロードAPIエンドポイント
 *
 * POST /api/pages/:id/images
 *
 * 機能:
 * - ページに画像をアップロード
 * - Supabase Storageに保存
 * - page_imagesテーブルにメタデータを保存
 * - 対応形式: JPEG, PNG, GIF
 * - 最大サイズ: 5MB
 */

const ALLOWED_MIME_TYPES = ['image/jpeg', 'image/png', 'image/gif']
const MAX_FILE_SIZE = 5 * 1024 * 1024 // 5MB

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: pageId } = await params
    const formData = await request.formData()
    const file = formData.get('file') as File
    const caption = formData.get('caption') as string

    // バリデーション: ファイルが存在するか
    if (!file) {
      return NextResponse.json(
        { error: 'ファイルが選択されていません' },
        { status: 400 }
      )
    }

    // バリデーション: ファイル形式
    if (!ALLOWED_MIME_TYPES.includes(file.type)) {
      return NextResponse.json(
        { error: '対応している形式はJPEG、PNG、GIFのみです' },
        { status: 400 }
      )
    }

    // バリデーション: ファイルサイズ
    if (file.size > MAX_FILE_SIZE) {
      return NextResponse.json(
        { error: 'ファイルサイズは5MB以下にしてください' },
        { status: 400 }
      )
    }

    // Supabase クライアントを作成（SSR対応）
    const cookieStore = await cookies()
    const supabase = createServerClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
      {
        cookies: {
          getAll() {
            return cookieStore.getAll()
          },
          setAll(cookiesToSet) {
            try {
              cookiesToSet.forEach(({ name, value, options }) =>
                cookieStore.set(name, value, options)
              )
            } catch {
              // Server Component内では set できないので無視
            }
          },
        },
      }
    )

    // 認証チェック
    const {
      data: { user },
    } = await supabase.auth.getUser()

    if (!user) {
      return NextResponse.json(
        { error: '認証が必要です' },
        { status: 401 }
      )
    }

    // ページの存在確認
    const { data: page, error: pageError } = await supabase
      .from('pages')
      .select('id')
      .eq('id', pageId)
      .eq('is_deleted', false)
      .maybeSingle()

    if (pageError) {
      console.error('ページ取得エラー:', pageError)
      return NextResponse.json(
        { error: 'ページの取得に失敗しました' },
        { status: 500 }
      )
    }

    if (!page) {
      return NextResponse.json(
        { error: 'ページが見つかりません' },
        { status: 404 }
      )
    }

    // ファイル名を生成（ユニークにするためタイムスタンプを使用）
    const timestamp = Date.now()
    const extension = file.name.split('.').pop()
    const fileName = `${user.id}/${pageId}/${timestamp}.${extension}`

    // Supabase Storageにアップロード
    const { error: uploadError } = await supabase.storage
      .from('page-images')
      .upload(fileName, file, {
        cacheControl: '3600',
        upsert: false,
      })

    if (uploadError) {
      console.error('画像アップロードエラー:', uploadError)
      return NextResponse.json(
        { error: '画像のアップロードに失敗しました' },
        { status: 500 }
      )
    }

    // 公開URLを取得
    const { data: urlData } = supabase.storage
      .from('page-images')
      .getPublicUrl(fileName)

    // page_imagesテーブルにメタデータを保存
    const { data: imageData, error: insertError } = await supabase
      .from('page_images')
      .insert({
        page_id: pageId,
        image_url: urlData.publicUrl,
        caption: caption || null,
        uploaded_by: user.id,
        file_size: file.size,
        mime_type: file.type,
      })
      .select()
      .single()

    if (insertError) {
      console.error('画像メタデータ保存エラー:', insertError)
      // アップロードしたファイルを削除
      await supabase.storage.from('page-images').remove([fileName])
      return NextResponse.json(
        { error: '画像情報の保存に失敗しました' },
        { status: 500 }
      )
    }

    return NextResponse.json({
      success: true,
      image: imageData,
    })
  } catch (error) {
    console.error('画像アップロードAPIエラー:', error)
    return NextResponse.json(
      { error: error instanceof Error ? error.message : '予期しないエラーが発生しました' },
      { status: 500 }
    )
  }
}

/**
 * 画像削除APIエンドポイント
 *
 * DELETE /api/pages/:id/images?imageId=xxx
 */
export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: pageId } = await params
    const { searchParams } = new URL(request.url)
    const imageId = searchParams.get('imageId')

    if (!imageId) {
      return NextResponse.json(
        { error: '画像IDが指定されていません' },
        { status: 400 }
      )
    }

    // Supabase クライアントを作成
    const cookieStore = await cookies()
    const supabase = createServerClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
      {
        cookies: {
          getAll() {
            return cookieStore.getAll()
          },
          setAll(cookiesToSet) {
            try {
              cookiesToSet.forEach(({ name, value, options }) =>
                cookieStore.set(name, value, options)
              )
            } catch {
              // Server Component内では set できないので無視
            }
          },
        },
      }
    )

    // 認証チェック
    const {
      data: { user },
    } = await supabase.auth.getUser()

    if (!user) {
      return NextResponse.json(
        { error: '認証が必要です' },
        { status: 401 }
      )
    }

    // 画像情報を取得
    const { data: image, error: imageError } = await supabase
      .from('page_images')
      .select('*')
      .eq('id', imageId)
      .eq('page_id', pageId)
      .maybeSingle()

    if (imageError) {
      console.error('画像取得エラー:', imageError)
      return NextResponse.json(
        { error: '画像の取得に失敗しました' },
        { status: 500 }
      )
    }

    if (!image) {
      return NextResponse.json(
        { error: '画像が見つかりません' },
        { status: 404 }
      )
    }

    // アップロード者のみ削除可能
    if (image.uploaded_by !== user.id) {
      return NextResponse.json(
        { error: '削除権限がありません' },
        { status: 403 }
      )
    }

    // Storageから画像を削除
    const urlPath = new URL(image.image_url).pathname
    const fileName = urlPath.split('/page-images/')[1]

    if (fileName) {
      await supabase.storage.from('page-images').remove([fileName])
    }

    // データベースから削除
    const { error: deleteError } = await supabase
      .from('page_images')
      .delete()
      .eq('id', imageId)

    if (deleteError) {
      console.error('画像削除エラー:', deleteError)
      return NextResponse.json(
        { error: '画像の削除に失敗しました' },
        { status: 500 }
      )
    }

    return NextResponse.json({
      success: true,
    })
  } catch (error) {
    console.error('画像削除APIエラー:', error)
    return NextResponse.json(
      { error: error instanceof Error ? error.message : '予期しないエラーが発生しました' },
      { status: 500 }
    )
  }
}
