import type { ConversionResult, FileInfo, OutputFormat, ConversionSettings } from '../types'
import { convertImage, isCanvasSupportedFormat } from './canvasConverter'
import { convertWithFFmpeg } from './ffmpegConverter'
import {
  convertPdfToImage,
  convertImageToPdf,
  isPdfOutputFormat,
} from './pdfConverter'
import { needsCanvas, needsFFmpeg, needsPdfEngine } from '../utils/fileHelpers'

export async function convertFile(
  fileInfo: FileInfo,
  targetFormat: OutputFormat,
  onProgress?: (progress: number, message?: string) => void,
  settings?: ConversionSettings,
): Promise<ConversionResult> {
  const { file, category, extension } = fileInfo

  if (category === 'unknown') {
    throw new Error('Desteklenmeyen dosya türü')
  }

  if (needsPdfEngine(category, targetFormat)) {
    if (targetFormat === 'pdf') {
      return convertImageToPdf(file, (p) => onProgress?.(p, 'PDF oluşturuluyor...'))
    }
    if (isPdfOutputFormat(targetFormat)) {
      return convertPdfToImage(file, targetFormat, (p) => onProgress?.(p, 'PDF işleniyor...'))
    }
  }

  if (needsCanvas(category, extension, targetFormat) && isCanvasSupportedFormat(targetFormat)) {
    return convertImage(file, targetFormat, (p) => onProgress?.(p, 'Görsel dönüştürülüyor...'), settings?.jpegQuality)
  }

  if (needsFFmpeg(category, extension, targetFormat)) {
    return convertWithFFmpeg(file, targetFormat, onProgress)
  }

  if (category === 'image' && isCanvasSupportedFormat(targetFormat)) {
    return convertImage(file, targetFormat, (p) => onProgress?.(p, 'Görsel dönüştürülüyor...'), settings?.jpegQuality)
  }

  throw new Error(`"${targetFormat.toUpperCase()}" formatına dönüştürme desteklenmiyor`)
}
