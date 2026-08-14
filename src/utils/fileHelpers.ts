import type { FileCategory, FileInfo, FormatOption, OutputFormat } from '../types'

const IMAGE_EXTENSIONS = new Set(['png', 'jpg', 'jpeg', 'webp', 'bmp', 'gif'])
const VIDEO_EXTENSIONS = new Set(['mp4', 'webm', 'mov', 'avi', 'mkv', 'flv', 'm4v'])
const AUDIO_EXTENSIONS = new Set(['mp3', 'wav', 'ogg', 'aac', 'flac', 'm4a', 'wma'])
const PDF_EXTENSIONS = new Set(['pdf'])

const EXT_ALIASES: Record<string, string> = {
  jpeg: 'jpg',
}

export function normalizeExtension(ext: string): string {
  const lower = ext.toLowerCase()
  return EXT_ALIASES[lower] ?? lower
}

export function getExtension(filename: string): string {
  const parts = filename.split('.')
  return parts.length > 1 ? parts.pop()!.toLowerCase() : ''
}

export function formatFileSize(bytes: number): string {
  if (bytes === 0) return '0 B'
  const units = ['B', 'KB', 'MB', 'GB']
  const i = Math.floor(Math.log(bytes) / Math.log(1024))
  const size = bytes / Math.pow(1024, i)
  return `${size.toFixed(i > 0 ? 1 : 0)} ${units[i]}`
}

export function detectCategory(extension: string, mimeType: string): FileCategory {
  const ext = extension.toLowerCase()

  if (PDF_EXTENSIONS.has(ext) || mimeType === 'application/pdf') return 'pdf'
  if (VIDEO_EXTENSIONS.has(ext) || mimeType.startsWith('video/')) return 'video'
  if (AUDIO_EXTENSIONS.has(ext) || mimeType.startsWith('audio/')) return 'audio'
  if (IMAGE_EXTENSIONS.has(ext) || mimeType.startsWith('image/')) return 'image'

  return 'unknown'
}

export function createFileInfo(file: File): FileInfo {
  const extension = getExtension(file.name)
  return {
    file,
    category: detectCategory(extension, file.type),
    sizeLabel: formatFileSize(file.size),
    extension,
    mimeType: file.type,
  }
}

export function getFormatOptions(category: FileCategory, extension: string): FormatOption[] {
  switch (category) {
    case 'image':
      if (extension === 'gif') {
        return [
          { value: 'mp4', label: 'MP4' },
          { value: 'webm', label: 'WEBM' },
          { value: 'gif', label: 'GIF' },
          { value: 'png', label: 'PNG' },
          { value: 'jpg', label: 'JPG' },
        ]
      }
      return [
        { value: 'png', label: 'PNG' },
        { value: 'jpg', label: 'JPG' },
        { value: 'webp', label: 'WEBP' },
        { value: 'bmp', label: 'BMP' },
        { value: 'pdf', label: 'PDF' },
      ]

    case 'video':
      return [
        { value: 'mp4', label: 'MP4' },
        { value: 'webm', label: 'WEBM' },
        { value: 'gif', label: 'GIF' },
        { value: 'mp3', label: 'MP3 (Ses)' },
        { value: 'wav', label: 'WAV (Ses)' },
      ]

    case 'audio':
      return [
        { value: 'mp3', label: 'MP3' },
        { value: 'wav', label: 'WAV' },
        { value: 'mp4', label: 'MP4 (Video)' },
        { value: 'webm', label: 'WEBM (Video)' },
      ]

    case 'pdf':
      return [
        { value: 'png', label: 'PNG (Görsel)' },
        { value: 'jpg', label: 'JPG (Görsel)' },
      ]

    default:
      return []
  }
}

export function getDefaultFormat(category: FileCategory, extension: string): OutputFormat | null {
  const options = getFormatOptions(category, extension)
  if (options.length === 0) return null

  const normalized = normalizeExtension(extension)
  const different = options.find((o) => normalizeExtension(o.value) !== normalized)
  return different?.value ?? options[0].value
}

export function needsFFmpeg(category: FileCategory, extension: string, target: OutputFormat): boolean {
  if (category === 'video' || category === 'audio') return true
  if (category === 'image') {
    if (extension === 'gif') return ['mp4', 'webm', 'gif'].includes(target)
    if (target === 'gif') return true
  }
  return false
}

export function needsCanvas(category: FileCategory, _extension: string, target: OutputFormat): boolean {
  if (category === 'image' && target !== 'pdf') {
    return ['png', 'jpg', 'webp', 'bmp'].includes(target)
  }
  return false
}

export function needsPdfEngine(category: FileCategory, target: OutputFormat): boolean {
  if (category === 'pdf') return target === 'png' || target === 'jpg'
  if (category === 'image' && target === 'pdf') return true
  return false
}

export function getCategoryLabel(category: FileCategory): string {
  const labels: Record<FileCategory, string> = {
    image: 'Resim',
    video: 'Video',
    audio: 'Ses',
    pdf: 'PDF',
    unknown: 'Bilinmeyen',
  }
  return labels[category]
}

export function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob)
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = filename
  document.body.appendChild(anchor)
  anchor.click()
  document.body.removeChild(anchor)
  URL.revokeObjectURL(url)
}

export function replaceExtension(filename: string, newExt: string): string {
  const base = filename.replace(/\.[^.]+$/, '')
  return `${base}.${newExt}`
}

export function isPreviewableImage(fileInfo: FileInfo): boolean {
  return (
    fileInfo.category === 'image' &&
    fileInfo.mimeType.startsWith('image/') &&
    fileInfo.extension !== 'gif'
  )
}

export function isSharedArrayBufferSupported(): boolean {
  return typeof crossOriginIsolated !== 'undefined' && crossOriginIsolated
}
