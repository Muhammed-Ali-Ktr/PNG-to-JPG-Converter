import { useCallback, useState } from 'react'
import { Toaster, toast } from 'sonner'
import { Header } from './components/Header'
import { Footer } from './components/Footer'
import { Dropzone } from './components/Dropzone'
import { ConverterCard } from './components/ConverterCard'
import { SupportedFormats } from './components/SupportedFormats'
import { HowItWorks } from './components/HowItWorks'
import { BackgroundDecor } from './components/BackgroundDecor'
import { convertFile } from './engine'
import { downloadBlob, getDefaultFormat } from './utils/fileHelpers'
import type { ConversionResult, ConversionState, FileInfo, OutputFormat } from './types'

const initialState: ConversionState = {
  stage: 'idle',
  progress: 0,
}

function App() {
  const [fileInfo, setFileInfo] = useState<FileInfo | null>(null)
  const [selectedFormat, setSelectedFormat] = useState<OutputFormat | null>(null)
  const [jpegQuality, setJpegQuality] = useState(0.92)
  const [conversionState, setConversionState] = useState<ConversionState>(initialState)
  const [result, setResult] = useState<ConversionResult | null>(null)

  const handleFileSelect = useCallback((info: FileInfo) => {
    setFileInfo(info)
    setSelectedFormat(getDefaultFormat(info.category, info.extension))
    setResult(null)
    setConversionState(initialState)
  }, [])

  const handleReset = useCallback(() => {
    setFileInfo(null)
    setSelectedFormat(null)
    setResult(null)
    setConversionState(initialState)
  }, [])

  const handleChangeFile = useCallback(() => {
    setFileInfo(null)
    setSelectedFormat(null)
    setResult(null)
    setConversionState(initialState)
  }, [])

  const handleConvert = useCallback(async () => {
    if (!fileInfo || !selectedFormat) return

    setConversionState({ stage: 'loading', progress: 0, message: 'Hazırlanıyor...' })
    setResult(null)

    try {
      setConversionState({ stage: 'converting', progress: 5, message: 'Dönüştürme başlıyor...' })

      const conversionResult = await convertFile(
        fileInfo,
        selectedFormat,
        (progress, message) => {
          setConversionState({
            stage: 'converting',
            progress,
            message: message ?? 'Dönüştürülüyor...',
          })
        },
        { jpegQuality },
      )

      setResult(conversionResult)
      setConversionState({ stage: 'complete', progress: 100, message: 'Tamamlandı!' })
      toast.success('Dönüştürme başarılı!', {
        description: conversionResult.filename,
      })
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Bilinmeyen bir hata oluştu'
      setConversionState({ stage: 'error', progress: 0, message })
      toast.error('Dönüştürme başarısız', { description: message })
    }
  }, [fileInfo, selectedFormat, jpegQuality])

  const handleDownload = useCallback(() => {
    if (result) {
      downloadBlob(result.blob, result.filename)
      toast.success('İndirme başlatıldı')
    }
  }, [result])

  return (
    <div className="relative flex min-h-screen flex-col">
      <BackgroundDecor />

      <Toaster
        position="top-right"
        richColors
        closeButton
        toastOptions={{ className: 'glass-strong' }}
      />

      <Header />

      <main className="relative z-10 mx-auto w-full max-w-3xl flex-1 px-4 pb-12">
        <div className="mb-8 text-center">
          <h2 className="mb-2 text-3xl font-bold tracking-tight sm:text-4xl">
            Dosya Dönüştürücü
          </h2>
          <p className="mx-auto max-w-lg text-[var(--text-secondary)]">
            Hızlı, ücretsiz ve gizlilik odaklı — dosyalarınız cihazınızda kalır, sunucuya
            yüklenmez
          </p>
        </div>

        {!fileInfo ? (
          <>
            <Dropzone onFileSelect={handleFileSelect} />

            <div className="mt-8 grid grid-cols-1 gap-3 sm:grid-cols-3">
              {[
                { icon: '🔒', title: 'Gizlilik', desc: 'Dosya sunucuya gitmez' },
                { icon: '⚡', title: 'Hızlı', desc: 'WASM & Web Worker' },
                { icon: '💰', title: 'Ücretsiz', desc: '0 TL sunucu maliyeti' },
              ].map((feature) => (
                <div key={feature.title} className="glass rounded-xl p-4 text-center">
                  <span className="text-2xl">{feature.icon}</span>
                  <p className="mt-2 font-semibold">{feature.title}</p>
                  <p className="text-xs text-[var(--text-secondary)]">{feature.desc}</p>
                </div>
              ))}
            </div>

            <HowItWorks />
            <SupportedFormats />
          </>
        ) : (
          <ConverterCard
            fileInfo={fileInfo}
            conversionState={conversionState}
            result={result}
            selectedFormat={selectedFormat}
            jpegQuality={jpegQuality}
            onFormatChange={setSelectedFormat}
            onQualityChange={setJpegQuality}
            onConvert={handleConvert}
            onDownload={handleDownload}
            onReset={handleReset}
            onChangeFile={handleChangeFile}
          />
        )}
      </main>

      <Footer />
    </div>
  )
}

export default App
