import {
  FileImage,
  Film,
  Music,
  FileText,
  Download,
  RefreshCw,
  ArrowRight,
  CheckCircle2,
  AlertCircle,
  X,
} from 'lucide-react'
import type { ConversionResult, ConversionState, FileInfo, OutputFormat } from '../types'
import { formatFileSize, getCategoryLabel, getFormatOptions } from '../utils/fileHelpers'
import { FilePreview } from './FilePreview'
import { ProgressBar } from './Progress'

interface ConverterCardProps {
  fileInfo: FileInfo
  conversionState: ConversionState
  result: ConversionResult | null
  selectedFormat: OutputFormat | null
  jpegQuality: number
  onFormatChange: (format: OutputFormat) => void
  onQualityChange: (quality: number) => void
  onConvert: () => void
  onDownload: () => void
  onReset: () => void
  onChangeFile: () => void
}

const categoryIcons = {
  image: FileImage,
  video: Film,
  audio: Music,
  pdf: FileText,
  unknown: FileText,
}

const categoryColors = {
  image: 'text-emerald-500 bg-emerald-500/10',
  video: 'text-blue-500 bg-blue-500/10',
  audio: 'text-purple-500 bg-purple-500/10',
  pdf: 'text-orange-500 bg-orange-500/10',
  unknown: 'text-gray-500 bg-gray-500/10',
}

export function ConverterCard({
  fileInfo,
  conversionState,
  result,
  selectedFormat,
  jpegQuality,
  onFormatChange,
  onQualityChange,
  onConvert,
  onDownload,
  onReset,
  onChangeFile,
}: ConverterCardProps) {
  const formatOptions = getFormatOptions(fileInfo.category, fileInfo.extension)
  const Icon = categoryIcons[fileInfo.category]
  const colorClass = categoryColors[fileInfo.category]

  const isConverting =
    conversionState.stage === 'loading' || conversionState.stage === 'converting'
  const isComplete = conversionState.stage === 'complete' && result
  const isError = conversionState.stage === 'error'
  const showQuality = selectedFormat === 'jpg' || selectedFormat === 'webp'

  return (
    <div className="glass-strong space-y-6 rounded-2xl p-6">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-4 min-w-0 flex-1">
          <div
            className={`flex h-14 w-14 shrink-0 items-center justify-center rounded-xl ${colorClass}`}
          >
            <Icon className="h-7 w-7" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate font-semibold" title={fileInfo.file.name}>
              {fileInfo.file.name}
            </p>
            <div className="mt-1 flex flex-wrap items-center gap-2 text-sm text-[var(--text-secondary)]">
              <span className="rounded-md bg-white/10 px-2 py-0.5 text-xs uppercase dark:bg-white/5">
                {fileInfo.extension}
              </span>
              <span>{fileInfo.sizeLabel}</span>
              <span>·</span>
              <span>{getCategoryLabel(fileInfo.category)}</span>
            </div>
          </div>
        </div>

        {!isConverting && (
          <button
            type="button"
            onClick={onChangeFile}
            className="shrink-0 rounded-lg p-2 text-[var(--text-secondary)] transition hover:bg-white/10 dark:hover:bg-white/5"
            aria-label="Dosyayı değiştir"
          >
            <X className="h-5 w-5" />
          </button>
        )}

        {isComplete && <CheckCircle2 className="h-6 w-6 shrink-0 text-emerald-500" />}
      </div>

      <FilePreview fileInfo={fileInfo} />

      {isError && (
        <div className="flex items-start gap-3 rounded-xl bg-red-500/10 p-4 text-red-600 dark:text-red-400">
          <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" />
          <div>
            <p className="font-semibold">Dönüştürme başarısız</p>
            <p className="mt-1 text-sm opacity-90">{conversionState.message}</p>
          </div>
        </div>
      )}

      {!isComplete && (
        <div className="space-y-3">
          <label className="text-sm font-medium text-[var(--text-secondary)]">Hedef Format</label>
          <div className="flex flex-wrap gap-2">
            {formatOptions.map((option) => (
              <button
                key={option.value}
                type="button"
                disabled={isConverting}
                onClick={() => onFormatChange(option.value)}
                className={`
                  rounded-xl px-4 py-2 text-sm font-medium transition-all
                  ${
                    selectedFormat === option.value
                      ? 'bg-indigo-500 text-white shadow-lg shadow-indigo-500/25'
                      : 'glass hover:bg-white/10 dark:hover:bg-white/5'
                  }
                  ${isConverting ? 'opacity-50' : ''}
                `}
              >
                {option.label}
              </button>
            ))}
          </div>
        </div>
      )}

      {showQuality && !isComplete && (
        <div className="space-y-2">
          <div className="flex items-center justify-between text-sm">
            <label className="font-medium text-[var(--text-secondary)]">
              {selectedFormat === 'jpg' ? 'JPG' : 'WEBP'} Kalitesi
            </label>
            <span className="tabular-nums text-indigo-500">{Math.round(jpegQuality * 100)}%</span>
          </div>
          <input
            type="range"
            min={50}
            max={100}
            value={Math.round(jpegQuality * 100)}
            disabled={isConverting}
            onChange={(e) => onQualityChange(Number(e.target.value) / 100)}
            className="h-2 w-full cursor-pointer appearance-none rounded-full bg-indigo-500/20 accent-indigo-500 disabled:opacity-50"
          />
        </div>
      )}

      {isConverting && (
        <div className="py-4">
          <ProgressBar
            progress={conversionState.progress}
            message={conversionState.message}
            variant="circular"
          />
        </div>
      )}

      {isComplete && result && (
        <div className="space-y-2 rounded-xl bg-emerald-500/10 p-4 text-center">
          <CheckCircle2 className="mx-auto h-10 w-10 text-emerald-500" />
          <p className="font-semibold text-emerald-600 dark:text-emerald-400">
            Dönüştürme tamamlandı!
          </p>
          <p className="text-sm text-[var(--text-secondary)]">{result.filename}</p>
          <p className="text-xs text-[var(--text-secondary)] opacity-80">
            Çıktı boyutu: {formatFileSize(result.blob.size)}
          </p>
        </div>
      )}

      <div className="flex flex-col gap-3 sm:flex-row">
        {!isComplete ? (
          <button
            type="button"
            onClick={onConvert}
            disabled={!selectedFormat || isConverting}
            className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-indigo-500 px-6 py-3 font-semibold text-white transition hover:bg-indigo-600 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {isConverting ? (
              <>
                <RefreshCw className="h-4 w-4 animate-spin-slow" />
                Dönüştürülüyor...
              </>
            ) : isError ? (
              <>
                <RefreshCw className="h-4 w-4" />
                Tekrar Dene
              </>
            ) : (
              <>
                Dönüştür
                <ArrowRight className="h-4 w-4" />
              </>
            )}
          </button>
        ) : (
          <>
            <button
              type="button"
              onClick={onDownload}
              className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-emerald-500 px-6 py-3 font-semibold text-white transition hover:bg-emerald-600"
            >
              <Download className="h-4 w-4" />
              İndir
            </button>
            <button
              type="button"
              onClick={onReset}
              className="flex flex-1 items-center justify-center gap-2 rounded-xl glass px-6 py-3 font-semibold transition hover:bg-white/10 dark:hover:bg-white/5"
            >
              <RefreshCw className="h-4 w-4" />
              Yeni Dosya
            </button>
          </>
        )}
      </div>
    </div>
  )
}
