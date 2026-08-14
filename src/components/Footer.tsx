import { Heart, Lock } from 'lucide-react'

export function Footer() {
  const year = new Date().getFullYear()

  return (
    <footer className="relative z-10 mt-auto w-full border-t border-white/10 py-8">
      <div className="mx-auto max-w-5xl px-4">
        <div className="flex flex-col items-center gap-4 text-center sm:flex-row sm:justify-between sm:text-left">
          <div>
            <p className="flex items-center justify-center gap-1.5 text-sm font-medium sm:justify-start">
              <Lock className="h-3.5 w-3.5 text-emerald-500" />
              %100 Client-Side · Privacy-First
            </p>
            <p className="mt-1 flex items-center justify-center gap-1 text-xs text-[var(--text-secondary)] sm:justify-start">
              <Heart className="h-3 w-3 text-red-400" />
              Dosyalarınız cihazınızdan çıkmaz
            </p>
          </div>

          <div className="text-xs text-[var(--text-secondary)]">
            <p>React · Vite · Tailwind · FFmpeg.wasm</p>
            <p className="mt-1 opacity-70">© {year} FileFlow</p>
          </div>
        </div>
      </div>
    </footer>
  )
}
