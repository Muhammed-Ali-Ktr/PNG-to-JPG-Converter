import { useEffect, useState } from 'react'
import { FileImage, Film, Music, FileText } from 'lucide-react'
import type { FileInfo } from '../types'
import { isPreviewableImage } from '../utils/fileHelpers'

interface FilePreviewProps {
  fileInfo: FileInfo
}

export function FilePreview({ fileInfo }: FilePreviewProps) {
  const [previewUrl, setPreviewUrl] = useState<string | null>(null)

  useEffect(() => {
    if (!isPreviewableImage(fileInfo)) return

    const url = URL.createObjectURL(fileInfo.file)
    setPreviewUrl(url)
    return () => URL.revokeObjectURL(url)
  }, [fileInfo])

  if (previewUrl) {
    return (
      <div className="overflow-hidden rounded-xl border border-white/10">
        <img
          src={previewUrl}
          alt={fileInfo.file.name}
          className="max-h-48 w-full object-contain bg-black/5 dark:bg-black/20"
        />
      </div>
    )
  }

  const icons = {
    image: FileImage,
    video: Film,
    audio: Music,
    pdf: FileText,
    unknown: FileText,
  }

  const colors = {
    image: 'from-emerald-500/20 to-teal-500/10 text-emerald-500',
    video: 'from-blue-500/20 to-cyan-500/10 text-blue-500',
    audio: 'from-purple-500/20 to-pink-500/10 text-purple-500',
    pdf: 'from-orange-500/20 to-amber-500/10 text-orange-500',
    unknown: 'from-gray-500/20 to-gray-500/10 text-gray-500',
  }

  const Icon = icons[fileInfo.category]
  const color = colors[fileInfo.category]

  return (
    <div
      className={`flex h-36 items-center justify-center rounded-xl bg-gradient-to-br ${color}`}
    >
      <Icon className="h-16 w-16 opacity-60" />
    </div>
  )
}
