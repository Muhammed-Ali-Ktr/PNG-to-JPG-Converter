import { FFmpeg } from '@ffmpeg/ffmpeg'
import { toBlobURL } from '@ffmpeg/util'
import type { WorkerMessage, WorkerResponse } from '../types'

const ffmpeg = new FFmpeg()
let loaded = false

const MIME_TYPES: Record<string, string> = {
  mp4: 'video/mp4',
  webm: 'video/webm',
  gif: 'image/gif',
  mp3: 'audio/mpeg',
  wav: 'audio/wav',
}

function postProgress(progress: number, message?: string) {
  const response: WorkerResponse = { type: 'progress', progress, message }
  self.postMessage(response)
}

function postError(error: string) {
  const response: WorkerResponse = { type: 'error', error }
  self.postMessage(response)
}

async function loadFFmpeg(): Promise<void> {
  if (loaded) return

  postProgress(5, 'FFmpeg motoru yükleniyor...')

  ffmpeg.on('progress', ({ progress }) => {
    postProgress(Math.min(95, Math.round(10 + progress * 85)))
  })

  ffmpeg.on('log', ({ message }) => {
    if (message.includes('Error') || message.includes('error')) {
      console.warn('[FFmpeg]', message)
    }
  })

  const baseURL = 'https://unpkg.com/@ffmpeg/core@0.12.6/dist/esm'
  await ffmpeg.load({
    coreURL: await toBlobURL(`${baseURL}/ffmpeg-core.js`, 'text/javascript'),
    wasmURL: await toBlobURL(`${baseURL}/ffmpeg-core.wasm`, 'application/wasm'),
  })

  loaded = true
  postProgress(100, 'FFmpeg hazır')
  self.postMessage({ type: 'loaded' } satisfies WorkerResponse)
}

function getOutputArgs(targetFormat: string): string[] {
  switch (targetFormat) {
    case 'mp4':
      return ['-c:v', 'libx264', '-preset', 'fast', '-crf', '23', '-c:a', 'aac', '-b:a', '128k']
    case 'webm':
      return ['-c:v', 'libx264', '-crf', '28', '-c:a', 'libopus']
    case 'gif':
      return ['-vf', 'fps=10,scale=480:-1:flags=lanczos', '-loop', '0']
    case 'mp3':
      return ['-vn', '-c:a', 'libmp3lame', '-b:a', '192k']
    case 'wav':
      return ['-vn', '-c:a', 'pcm_s16le']
    default:
      return []
  }
}

async function convertFile(
  fileBuffer: ArrayBuffer,
  fileName: string,
  inputExt: string,
  targetFormat: string,
): Promise<void> {
  await loadFFmpeg()

  postProgress(10, 'Dosya işleniyor...')

  const inputName = `input.${inputExt}`
  const outputName = `output.${targetFormat}`

  await ffmpeg.writeFile(inputName, new Uint8Array(fileBuffer))
  postProgress(20, 'Dönüştürme başlatılıyor...')

  const outputArgs = getOutputArgs(targetFormat)
  await ffmpeg.exec(['-i', inputName, ...outputArgs, outputName])

  postProgress(95, 'Sonuç hazırlanıyor...')

  const data = await ffmpeg.readFile(outputName)
  const buffer =
    data instanceof Uint8Array ? data.buffer.slice(data.byteOffset, data.byteOffset + data.byteLength) : data

  await ffmpeg.deleteFile(inputName)
  await ffmpeg.deleteFile(outputName)

  const baseName = fileName.replace(/\.[^.]+$/, '')
  const mimeType = MIME_TYPES[targetFormat] ?? 'application/octet-stream'

  const response: WorkerResponse = {
    type: 'complete',
    result: {
      buffer: buffer as ArrayBuffer,
      filename: `${baseName}.${targetFormat}`,
      mimeType,
    },
  }

  self.postMessage(response, { transfer: [buffer as ArrayBuffer] })
}

self.onmessage = async (event: MessageEvent<WorkerMessage>) => {
  const { type, payload } = event.data

  try {
    if (type === 'load') {
      await loadFFmpeg()
      return
    }

    if (type === 'convert' && payload) {
      await convertFile(
        payload.fileBuffer,
        payload.fileName,
        payload.inputExt,
        payload.targetFormat,
      )
    }
  } catch (err) {
    postError(err instanceof Error ? err.message : 'Bilinmeyen dönüştürme hatası')
  }
}

export {}
