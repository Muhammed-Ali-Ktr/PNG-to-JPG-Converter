import { useCallback, useRef, useState } from 'react'
import { Upload, FileIcon } from 'lucide-react'
import { toast } from 'sonner'
import { createFileInfo } from '../utils/fileHelpers'
import type { FileInfo } from '../types'

interface DropzoneProps {
  onFileSelect: (fileInfo: FileInfo) => void
  disabled?: boolean
}

export function Dropzone({ onFileSelect, disabled }: DropzoneProps) {
  const [isDragging, setIsDragging] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)

  const handleFile = useCallback(
    (file: File) => {
      const fileInfo = createFileInfo(file)

      if (fileInfo.category === 'unknown') {
        toast.error('Desteklenmeyen dosya türü', {
          description: 'Lütfen resim, video, ses veya PDF dosyası yükleyin.',
        })
        return
      }

      if (file.size > 500 * 1024 * 1024) {
        toast.error('Dosya çok büyük', {
          description: 'Maksimum dosya boyutu 500 MB.',
        })
        return
      }

      onFileSelect(fileInfo)
    },
    [onFileSelect],
  )

  const onDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault()
      setIsDragging(false)
      if (disabled) return

      const file = e.dataTransfer.files[0]
      if (file) handleFile(file)
    },
    [disabled, handleFile],
  )

  const onDragOver = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault()
      if (!disabled) setIsDragging(true)
    },
    [disabled],
  )

  const onDragLeave = useCallback(() => setIsDragging(false), [])

  const onInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) handleFile(file)
    e.target.value = ''
  }

  return (
    <div
      onDrop={onDrop}
      onDragOver={onDragOver}
      onDragLeave={onDragLeave}
      onClick={() => !disabled && inputRef.current?.click()}
      className={`
        glass-strong group relative cursor-pointer rounded-2xl p-10 text-center
        transition-all duration-300
        ${isDragging ? 'scale-[1.02] border-indigo-500/50 bg-indigo-500/10' : 'hover:border-indigo-500/30'}
        ${disabled ? 'pointer-events-none opacity-50' : ''}
      `}
    >
      <input
        ref={inputRef}
        type="file"
        className="hidden"
        accept="image/*,video/*,audio/*,.pdf"
        onChange={onInputChange}
        disabled={disabled}
      />

      <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-indigo-500/10 transition group-hover:scale-110">
        {isDragging ? (
          <FileIcon className="h-8 w-8 text-indigo-500 animate-pulse-ring" />
        ) : (
          <Upload className="h-8 w-8 text-indigo-500" />
        )}
      </div>

      <h3 className="mb-2 text-lg font-semibold">
        {isDragging ? 'Dosyayı bırakın' : 'Dosya sürükleyin veya tıklayın'}
      </h3>
      <p className="text-sm text-[var(--text-secondary)]">
        PNG, JPG, WEBP, BMP, MP4, WEBM, GIF, MP3, WAV, PDF
      </p>
      <p className="mt-2 text-xs text-[var(--text-secondary)] opacity-70">
        Maks. 500 MB · Sunucuya yükleme yok
      </p>
    </div>
  )
}
