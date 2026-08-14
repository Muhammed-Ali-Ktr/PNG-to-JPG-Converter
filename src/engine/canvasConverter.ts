import type { ConversionResult, ImageFormat } from '../types'
import { replaceExtension } from '../utils/fileHelpers'

const MIME_MAP: Record<ImageFormat, string> = {
  png: 'image/png',
  jpg: 'image/jpeg',
  webp: 'image/webp',
  bmp: 'image/bmp',
}

function encodeBmp(imageData: ImageData): Blob {
  const { width, height, data } = imageData
  const rowSize = Math.ceil((width * 3) / 4) * 4
  const pixelDataSize = rowSize * height
  const fileSize = 54 + pixelDataSize
  const buffer = new ArrayBuffer(fileSize)
  const view = new DataView(buffer)

  view.setUint8(0, 0x42)
  view.setUint8(1, 0x4d)
  view.setUint32(2, fileSize, true)
  view.setUint32(6, 0, true)
  view.setUint32(10, 54, true)
  view.setUint32(14, 40, true)
  view.setInt32(18, width, true)
  view.setInt32(22, -height, true)
  view.setUint16(26, 1, true)
  view.setUint16(28, 24, true)
  view.setUint32(30, 0, true)
  view.setUint32(34, pixelDataSize, true)

  let offset = 54
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const i = (y * width + x) * 4
      view.setUint8(offset++, data[i + 2])
      view.setUint8(offset++, data[i + 1])
      view.setUint8(offset++, data[i])
    }
    const padding = rowSize - width * 3
    for (let p = 0; p < padding; p++) {
      view.setUint8(offset++, 0)
    }
  }

  return new Blob([buffer], { type: 'image/bmp' })
}

async function loadImageToCanvas(file: File): Promise<{
  canvas: HTMLCanvasElement
  bitmap: ImageBitmap
}> {
  const bitmap = await createImageBitmap(file)
  const canvas = document.createElement('canvas')
  canvas.width = bitmap.width
  canvas.height = bitmap.height

  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('Canvas 2D bağlamı oluşturulamadı')

  return { canvas, bitmap }
}

export async function convertImage(
  file: File,
  targetFormat: ImageFormat,
  onProgress?: (progress: number) => void,
  jpegQuality = 0.92,
): Promise<ConversionResult> {
  onProgress?.(5)

  const { canvas, bitmap } = await loadImageToCanvas(file)
  onProgress?.(25)

  const ctx = canvas.getContext('2d')!
  const needsWhiteBackground = targetFormat === 'jpg' || targetFormat === 'bmp'

  if (needsWhiteBackground) {
    ctx.fillStyle = '#FFFFFF'
    ctx.fillRect(0, 0, canvas.width, canvas.height)
  }

  ctx.drawImage(bitmap, 0, 0)
  bitmap.close()
  onProgress?.(50)

  let blob: Blob

  if (targetFormat === 'bmp') {
    const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height)
    blob = encodeBmp(imageData)
  } else {
    const mimeType = MIME_MAP[targetFormat]
    const quality = targetFormat === 'jpg' || targetFormat === 'webp' ? jpegQuality : undefined

    blob = await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob(
        (result) => {
          if (result) resolve(result)
          else reject(new Error('Canvas dönüştürme başarısız oldu'))
        },
        mimeType,
        quality,
      )
    })
  }

  onProgress?.(100)

  return {
    blob,
    filename: replaceExtension(file.name, targetFormat === 'jpg' ? 'jpg' : targetFormat),
    mimeType: MIME_MAP[targetFormat],
  }
}

export function isCanvasSupportedFormat(format: string): format is ImageFormat {
  return ['png', 'jpg', 'webp', 'bmp'].includes(format)
}
