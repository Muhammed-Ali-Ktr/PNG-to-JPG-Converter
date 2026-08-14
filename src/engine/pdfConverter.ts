import * as pdfjsLib from 'pdfjs-dist'
import { jsPDF } from 'jspdf'
import type { ConversionResult, ImageFormat, PdfOutputFormat } from '../types'
import { replaceExtension } from '../utils/fileHelpers'

pdfjsLib.GlobalWorkerOptions.workerSrc = new URL(
  'pdfjs-dist/build/pdf.worker.min.mjs',
  import.meta.url,
).toString()

async function renderPageToCanvas(
  page: pdfjsLib.PDFPageProxy,
  scale = 2,
): Promise<HTMLCanvasElement> {
  const viewport = page.getViewport({ scale })
  const canvas = document.createElement('canvas')
  canvas.width = viewport.width
  canvas.height = viewport.height

  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('Canvas bağlamı oluşturulamadı')

  await page.render({ canvasContext: ctx, viewport, canvas }).promise
  return canvas
}

async function canvasToBlob(canvas: HTMLCanvasElement, format: ImageFormat): Promise<Blob> {
  const mimeType = format === 'jpg' ? 'image/jpeg' : 'image/png'
  const quality = format === 'jpg' ? 0.92 : undefined

  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) resolve(blob)
        else reject(new Error('PDF sayfası görsele dönüştürülemedi'))
      },
      mimeType,
      quality,
    )
  })
}

export async function convertPdfToImage(
  file: File,
  targetFormat: PdfOutputFormat,
  onProgress?: (progress: number) => void,
): Promise<ConversionResult> {
  onProgress?.(5)

  const arrayBuffer = await file.arrayBuffer()
  const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise
  const pageCount = pdf.numPages

  onProgress?.(15)

  const canvases: HTMLCanvasElement[] = []
  for (let i = 1; i <= pageCount; i++) {
    const page = await pdf.getPage(i)
    canvases.push(await renderPageToCanvas(page))
    onProgress?.(15 + Math.round((i / pageCount) * 60))
  }

  if (pageCount === 1) {
    const blob = await canvasToBlob(canvases[0], targetFormat)
    onProgress?.(100)
    return {
      blob,
      filename: replaceExtension(file.name, targetFormat),
      mimeType: targetFormat === 'jpg' ? 'image/jpeg' : 'image/png',
    }
  }

  const totalHeight = canvases.reduce((sum, c) => sum + c.height, 0)
  const maxWidth = Math.max(...canvases.map((c) => c.width))

  const merged = document.createElement('canvas')
  merged.width = maxWidth
  merged.height = totalHeight

  const ctx = merged.getContext('2d')!
  if (targetFormat === 'jpg') {
    ctx.fillStyle = '#FFFFFF'
    ctx.fillRect(0, 0, maxWidth, totalHeight)
  }

  let y = 0
  for (const canvas of canvases) {
    ctx.drawImage(canvas, 0, y)
    y += canvas.height
  }

  onProgress?.(90)
  const blob = await canvasToBlob(merged, targetFormat)
  onProgress?.(100)

  return {
    blob,
    filename: replaceExtension(file.name, targetFormat),
    mimeType: targetFormat === 'jpg' ? 'image/jpeg' : 'image/png',
  }
}

export async function convertImageToPdf(
  file: File,
  onProgress?: (progress: number) => void,
): Promise<ConversionResult> {
  onProgress?.(10)

  const bitmap = await createImageBitmap(file)
  const { width, height } = bitmap
  const orientation = width > height ? 'landscape' : 'portrait'

  const pdf = new jsPDF({ orientation, unit: 'px', format: [width, height] })

  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')!
  ctx.fillStyle = '#FFFFFF'
  ctx.fillRect(0, 0, width, height)
  ctx.drawImage(bitmap, 0, 0)
  bitmap.close()

  onProgress?.(55)
  const dataUrl = canvas.toDataURL('image/jpeg', 0.92)
  pdf.addImage(dataUrl, 'JPEG', 0, 0, width, height)

  onProgress?.(95)
  const blob = pdf.output('blob')
  onProgress?.(100)

  return {
    blob,
    filename: replaceExtension(file.name, 'pdf'),
    mimeType: 'application/pdf',
  }
}

export async function convertImagesToPdf(
  files: File[],
  onProgress?: (progress: number) => void,
): Promise<ConversionResult> {
  onProgress?.(10)

  const pdf = new jsPDF({ orientation: 'portrait', unit: 'px' })
  let isFirst = true

  for (let i = 0; i < files.length; i++) {
    const file = files[i]
    const bitmap = await createImageBitmap(file)
    const { width, height } = bitmap

    if (!isFirst) pdf.addPage([width, height], width > height ? 'landscape' : 'portrait')
    else pdf.internal.pageSize.width = width

    pdf.internal.pageSize.height = height

    const canvas = document.createElement('canvas')
    canvas.width = width
    canvas.height = height
    const ctx = canvas.getContext('2d')!
    ctx.drawImage(bitmap, 0, 0)
    bitmap.close()

    const dataUrl = canvas.toDataURL('image/jpeg', 0.92)
    pdf.addImage(dataUrl, 'JPEG', 0, 0, width, height)
    isFirst = false

    onProgress?.(10 + Math.round(((i + 1) / files.length) * 85))
  }

  onProgress?.(98)
  const blob = pdf.output('blob')
  onProgress?.(100)

  return {
    blob,
    filename: 'converted.pdf',
    mimeType: 'application/pdf',
  }
}

export function isPdfOutputFormat(format: string): format is PdfOutputFormat {
  return format === 'png' || format === 'jpg'
}
