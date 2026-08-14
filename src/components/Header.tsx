import { Zap, Shield, Cpu, Sun, Moon } from 'lucide-react'
import { useTheme } from '../hooks/useTheme'
import { isSharedArrayBufferSupported } from '../utils/fileHelpers'

export function Header() {
  const { theme, toggleTheme } = useTheme()
  const wasmReady = isSharedArrayBufferSupported()

  return (
    <header className="relative z-10 w-full">
      <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-6">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-500/20 text-indigo-500 dark:text-indigo-400">
            <Zap className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-xl font-bold tracking-tight">FileFlow</h1>
            <p className="text-xs text-[var(--text-secondary)]">Client-Side Converter</p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <div className="hidden items-center gap-4 text-xs text-[var(--text-secondary)] md:flex">
            <span className="flex items-center gap-1">
              <Shield className="h-3.5 w-3.5" />
              Gizlilik
            </span>
            <span className="flex items-center gap-1">
              <Cpu className="h-3.5 w-3.5" />
              {wasmReady ? 'WASM Aktif' : 'WASM'}
            </span>
          </div>

          <button
            type="button"
            onClick={toggleTheme}
            className="glass flex h-10 w-10 items-center justify-center rounded-xl transition hover:bg-white/10 dark:hover:bg-white/5"
            aria-label="Tema değiştir"
          >
            {theme === 'dark' ? (
              <Sun className="h-4 w-4 text-amber-400" />
            ) : (
              <Moon className="h-4 w-4 text-indigo-500" />
            )}
          </button>
        </div>
      </div>
    </header>
  )
}
