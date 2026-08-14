import { Image, Film, Music, FileText } from 'lucide-react'

const categories = [
  {
    icon: Image,
    title: 'Resim',
    color: 'text-emerald-500 bg-emerald-500/10',
    formats: ['PNG', 'JPG', 'WEBP', 'BMP', 'PDF'],
  },
  {
    icon: Film,
    title: 'Video',
    color: 'text-blue-500 bg-blue-500/10',
    formats: ['MP4', 'WEBM', 'GIF', 'MP3', 'WAV'],
  },
  {
    icon: Music,
    title: 'Ses',
    color: 'text-purple-500 bg-purple-500/10',
    formats: ['MP3', 'WAV', 'MP4', 'WEBM'],
  },
  {
    icon: FileText,
    title: 'PDF',
    color: 'text-orange-500 bg-orange-500/10',
    formats: ['PNG', 'JPG'],
  },
]

export function SupportedFormats() {
  return (
    <section className="mt-12">
      <h3 className="mb-6 text-center text-lg font-semibold">Desteklenen Dönüşümler</h3>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        {categories.map((cat) => (
          <div key={cat.title} className="glass rounded-xl p-5">
            <div className="mb-3 flex items-center gap-3">
              <div className={`flex h-9 w-9 items-center justify-center rounded-lg ${cat.color}`}>
                <cat.icon className="h-4 w-4" />
              </div>
              <span className="font-semibold">{cat.title}</span>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {cat.formats.map((fmt) => (
                <span
                  key={fmt}
                  className="rounded-md bg-white/10 px-2 py-0.5 text-xs font-medium dark:bg-white/5"
                >
                  {fmt}
                </span>
              ))}
            </div>
          </div>
        ))}
      </div>
    </section>
  )
}
