import { Upload, Sliders, Download } from 'lucide-react'

const steps = [
  {
    icon: Upload,
    title: 'Dosya Yükle',
    desc: 'Sürükle-bırak veya tıklayarak dosyanızı seçin. Sunucuya yüklenmez.',
  },
  {
    icon: Sliders,
    title: 'Format Seç',
    desc: 'Dosya türünüze göre filtrelenen hedef formatlardan birini seçin.',
  },
  {
    icon: Download,
    title: 'İndir',
    desc: 'Dönüştürme tarayıcınızda tamamlanır, dosyayı anında indirin.',
  },
]

export function HowItWorks() {
  return (
    <section className="mt-12">
      <h3 className="mb-6 text-center text-lg font-semibold">Nasıl Çalışır?</h3>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        {steps.map((step, i) => (
          <div key={step.title} className="glass relative rounded-xl p-5 text-center">
            <span className="absolute -top-3 left-1/2 flex h-6 w-6 -translate-x-1/2 items-center justify-center rounded-full bg-indigo-500 text-xs font-bold text-white">
              {i + 1}
            </span>
            <div className="mx-auto mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-500/10">
              <step.icon className="h-5 w-5 text-indigo-500" />
            </div>
            <p className="font-semibold">{step.title}</p>
            <p className="mt-1 text-xs text-[var(--text-secondary)]">{step.desc}</p>
          </div>
        ))}
      </div>
    </section>
  )
}
