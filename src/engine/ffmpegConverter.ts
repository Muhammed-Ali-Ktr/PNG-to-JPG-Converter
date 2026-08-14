import type { ConversionResult, WorkerResponse } from '../types'

let worker: Worker | null = null
let workerReady = false
let readyPromise: Promise<void> | null = null

function getWorker(): Worker {
  if (!worker) {
    worker = new Worker(new URL('../workers/ffmpeg.worker.ts', import.meta.url), {
      type: 'module',
    })
  }
  return worker
}

function ensureWorkerReady(onProgress?: (progress: number, message?: string) => void): Promise<void> {
  if (workerReady) return Promise.resolve()
  if (readyPromise) return readyPromise

  readyPromise = new Promise((resolve, reject) => {
    const w = getWorker()

    const handleMessage = (event: MessageEvent<WorkerResponse>) => {
      const { type, progress, message, error } = event.data

      if (type === 'progress' && progress !== undefined) {
        onProgress?.(progress, message)
      }

      if (type === 'loaded') {
        workerReady = true
        w.removeEventListener('message', handleMessage)
        resolve()
      }

      if (type === 'error') {
        w.removeEventListener('message', handleMessage)
        reject(new Error(error ?? 'FFmpeg yüklenemedi'))
      }
    }

    w.addEventListener('message', handleMessage)
    w.postMessage({ type: 'load' })
  })

  return readyPromise
}

export async function convertWithFFmpeg(
  file: File,
  targetFormat: string,
  onProgress?: (progress: number, message?: string) => void,
): Promise<ConversionResult> {
  await ensureWorkerReady(onProgress)

  const fileBuffer = await file.arrayBuffer()
  const extension = file.name.split('.').pop()?.toLowerCase() ?? ''

  return new Promise((resolve, reject) => {
    const w = getWorker()

    const handleMessage = (event: MessageEvent<WorkerResponse>) => {
      const { type, progress, message, result, error } = event.data

      if (type === 'progress' && progress !== undefined) {
        onProgress?.(progress, message)
      }

      if (type === 'complete' && result) {
        w.removeEventListener('message', handleMessage)
        resolve({
          blob: new Blob([result.buffer], { type: result.mimeType }),
          filename: result.filename,
          mimeType: result.mimeType,
        })
      }

      if (type === 'error') {
        w.removeEventListener('message', handleMessage)
        reject(new Error(error ?? 'Dönüştürme başarısız oldu'))
      }
    }

    w.addEventListener('message', handleMessage)
    w.postMessage(
      {
        type: 'convert',
        payload: {
          fileBuffer,
          fileName: file.name,
          inputExt: extension,
          targetFormat,
        },
      },
      [fileBuffer],
    )
  })
}

export function terminateFFmpegWorker(): void {
  worker?.terminate()
  worker = null
  workerReady = false
  readyPromise = null
}
