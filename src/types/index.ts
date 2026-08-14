export type FileCategory = 'image' | 'video' | 'audio' | 'pdf' | 'unknown'

export type ImageFormat = 'png' | 'jpg' | 'webp' | 'bmp'
export type VideoFormat = 'mp4' | 'webm' | 'gif'
export type AudioFormat = 'mp3' | 'wav'
export type PdfOutputFormat = 'png' | 'jpg'
export type DocumentFormat = 'pdf'

export type OutputFormat =
  | ImageFormat
  | VideoFormat
  | AudioFormat
  | PdfOutputFormat
  | DocumentFormat

export interface ConversionResult {
  blob: Blob
  filename: string
  mimeType: string
}

export type ConversionStage = 'idle' | 'loading' | 'converting' | 'complete' | 'error'

export interface ConversionState {
  stage: ConversionStage
  progress: number
  message?: string
}

export interface FileInfo {
  file: File
  category: FileCategory
  sizeLabel: string
  extension: string
  mimeType: string
}

export interface FormatOption {
  value: OutputFormat
  label: string
}

export interface WorkerMessage {
  type: 'convert' | 'load'
  payload?: {
    fileBuffer: ArrayBuffer
    fileName: string
    inputExt: string
    targetFormat: string
  }
}

export interface WorkerResponse {
  type: 'progress' | 'complete' | 'error' | 'loaded'
  progress?: number
  message?: string
  result?: {
    buffer: ArrayBuffer
    filename: string
    mimeType: string
  }
  error?: string
}

export interface ConversionSettings {
  jpegQuality: number
}
