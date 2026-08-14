# FileFlow — Client-Side File Converter

**FileFlow**, tamamen tarayıcı içinde çalışan, sunucu maliyeti olmayan ve gizlilik odaklı bir dosya dönüştürme web uygulamasıdır. Kullanıcı dosyaları hiçbir backend servisine yüklenmez; tüm dönüşüm işlemleri kullanıcının cihazında gerçekleşir.

---

## İçindekiler

- [Teknoloji Yığını](#teknoloji-yığını)
- [Proje Yapısı](#proje-yapısı)
- [Uygulama Mantığı](#uygulama-mantığı)
- [Dönüştürme Motorları](#dönüştürme-motorları)
- [Kurulum](#kurulum)
- [Yayına Alma (Deploy)](#yayına-alma-deploy)
- [Önemli Notlar](#önemli-notlar)

---

## Teknoloji Yığını

| Katman | Teknoloji |
|--------|-----------|
| UI | React 19 + TypeScript |
| Build | Vite 8 |
| Stil | Tailwind CSS 4 |
| İkonlar | Lucide React |
| Bildirimler | Sonner |
| Resim dönüşümü | HTML5 Canvas API |
| Video/Ses dönüşümü | FFmpeg.wasm (`@ffmpeg/ffmpeg`) |
| PDF okuma | pdfjs-dist |
| PDF oluşturma | jsPDF |

---

## Proje Yapısı

```
PNG TO JPG CHANGER/
├── public/
│   ├── favicon.svg          # Site ikonu
│   └── _headers             # Cloudflare Pages HTTP başlıkları
├── src/
│   ├── components/          # React UI bileşenleri
│   │   ├── BackgroundDecor.tsx   # Arka plan gradient efektleri
│   │   ├── ConverterCard.tsx     # Format seçici, progress, indirme
│   │   ├── Dropzone.tsx          # Sürükle-bırak dosya alanı
│   │   ├── FilePreview.tsx       # Dosya önizlemesi
│   │   ├── Footer.tsx
│   │   ├── Header.tsx            # Logo, tema değiştirici
│   │   ├── HowItWorks.tsx        # 3 adımlı kullanım rehberi
│   │   ├── Progress.tsx          # İlerleme çubuğu (linear / dairesel)
│   │   └── SupportedFormats.tsx  # Desteklenen format tablosu
│   ├── engine/              # Dönüştürme motorları
│   │   ├── canvasConverter.ts  # Resim dönüşümleri (Canvas)
│   │   ├── ffmpegConverter.ts  # Worker ile FFmpeg iletişimi
│   │   ├── pdfConverter.ts     # PDF ↔ Görsel dönüşümleri
│   │   └── index.ts            # Merkezi orkestratör (hangi motor?)
│   ├── workers/
│   │   └── ffmpeg.worker.ts   # FFmpeg.wasm Web Worker (UI donmaz)
│   ├── hooks/
│   │   └── useTheme.ts        # Dark / Light tema yönetimi
│   ├── utils/
│   │   └── fileHelpers.ts     # Dosya algılama, format listesi, indirme
│   ├── types/
│   │   └── index.ts           # TypeScript arayüzleri
│   ├── App.tsx                # Ana uygulama akışı
│   ├── main.tsx               # React giriş noktası
│   └── index.css              # Tailwind + glassmorphism stilleri
├── vercel.json                # Vercel COOP/COEP başlıkları
├── vite.config.ts             # Vite + dev/preview HTTP başlıkları
├── index.html
└── package.json
```

---

## Uygulama Mantığı

### Genel Akış

```
Kullanıcı dosya yükler
        ↓
Dosya kategorisi algılanır (resim / video / ses / pdf)
        ↓
Hedef format seçenekleri filtrelenir
        ↓
Kullanıcı "Dönüştür"e tıklar
        ↓
engine/index.ts → uygun motoru seçer
        ↓
Dönüşüm tamamlanır → Blob indirilir
```

### Adım Adım

1. **Dosya yükleme** (`Dropzone.tsx`)
   - Kullanıcı dosyayı sürükler veya tıklayarak seçer.
   - `fileHelpers.ts` dosya uzantısı ve MIME tipine göre kategoriyi belirler.
   - Desteklenmeyen türler veya 500 MB üzeri dosyalar toast ile reddedilir.

2. **Format seçimi** (`ConverterCard.tsx`)
   - Kategori bazlı hedef formatlar `getFormatOptions()` ile listelenir.
   - Kaynak format dışındaki ilk seçenek otomatik seçilir (`getDefaultFormat()`).
   - JPG/WEBP seçildiğinde kalite slider'ı görünür.

3. **Dönüştürme yönlendirme** (`engine/index.ts`)
   - Orkestratör, dosya türü ve hedef formata göre doğru motoru çağırır:

   ```
   PDF hedefi veya PDF kaynağı  → pdfConverter.ts
   Resim → Resim (PNG/JPG/WEBP/BMP) → canvasConverter.ts
   Video / Ses / GIF / animasyon  → ffmpegConverter.ts → ffmpeg.worker.ts
   ```

4. **İlerleme takibi**
   - Her motor `onProgress(0–100, mesaj)` callback'i ile UI'ı günceller.
   - `Progress.tsx` dairesel veya yatay bar olarak gösterir.

5. **İndirme**
   - Sonuç bir `Blob` olarak döner.
   - `downloadBlob()` geçici bir `<a>` elementi oluşturarak tarayıcı indirmesini tetikler.

### UI Durum Makinesi

`ConversionState` aşağıdaki aşamaları takip eder:

| Aşama | Açıklama |
|-------|----------|
| `idle` | Dosya seçildi, dönüşüm bekleniyor |
| `loading` | Motor hazırlanıyor (FFmpeg ilk yükleme) |
| `converting` | Aktif dönüşüm (%0–100) |
| `complete` | Başarılı — İndir butonu aktif |
| `error` | Hata — Tekrar Dene butonu gösterilir |

---

## Dönüştürme Motorları

### 1. Canvas Converter (`canvasConverter.ts`)

**Kullanım:** Statik resimler arası dönüşüm (PNG, JPG, WEBP, BMP)

- `createImageBitmap()` ile dosya belleğe alınır.
- `HTMLCanvasElement` üzerine çizilir.
- `canvas.toBlob()` ile hedef formata export edilir.
- **BMP** için özel encoder (Canvas BMP desteklemediği için).
- **JPG/BMP:** Şeffaf arka plan otomatik beyaza boyanır.

### 2. FFmpeg Worker (`ffmpeg.worker.ts` + `ffmpegConverter.ts`)

**Kullanım:** Video, ses ve animasyonlu GIF dönüşümleri

- FFmpeg.wasm ayrı bir **Web Worker** içinde çalışır → ana thread donmaz.
- İlk kullanımda `@ffmpeg/core` WASM paketi CDN'den indirilir (~30 MB).
- Worker, ana thread ile `postMessage` üzerinden iletişim kurar.
- Desteklenen dönüşümler: MP4, WEBM, GIF, MP3, WAV.

### 3. PDF Converter (`pdfConverter.ts`)

**PDF → Görsel:**
- `pdfjs-dist` ile sayfalar render edilir.
- Tek sayfa → doğrudan PNG/JPG.
- Çok sayfa → dikey birleştirilmiş tek görsel.

**Görsel → PDF:**
- `jsPDF` ile resim tek sayfalık PDF'e dönüştürülür.

---

## Kurulum

### Gereksinimler

- Node.js 18+
- npm veya yarn

### Adımlar

```powershell
# Bağımlılıkları yükle
npm install

# Geliştirme sunucusu (http://localhost:5173)
npm run dev

# Production build
npm run build

# Build önizleme
npm run preview
```

---

## Yayına Alma (Deploy)

Uygulama statik bir SPA olduğu için herhangi bir statik hosting servisine deploy edilebilir. Build çıktısı `dist/` klasöründedir.

> **Önemli:** FFmpeg.wasm'ın düzgün çalışması için `Cross-Origin-Opener-Policy` ve `Cross-Origin-Embedder-Policy` HTTP başlıkları zorunludur. Bu başlıklar projede önceden yapılandırılmıştır.

---

### Vercel (Önerilen)

1. [vercel.com](https://vercel.com) hesabı oluşturun.
2. GitHub reposunu bağlayın veya CLI kullanın:

```powershell
npm i -g vercel
vercel
```

3. Proje kökündeki `vercel.json` COOP/COEP başlıklarını otomatik uygular:

```json
{
  "headers": [
    {
      "source": "/(.*)",
      "headers": [
        { "key": "Cross-Origin-Opener-Policy", "value": "same-origin" },
        { "key": "Cross-Origin-Embedder-Policy", "value": "require-corp" }
      ]
    }
  ]
}
```

4. Vercel ayarları:
   - **Framework Preset:** Vite
   - **Build Command:** `npm run build`
   - **Output Directory:** `dist`

---

### Cloudflare Pages

1. [dash.cloudflare.com](https://dash.cloudflare.com) → Pages → Create a project.
2. GitHub reposunu bağlayın.
3. Build ayarları:
   - **Build command:** `npm run build`
   - **Build output directory:** `dist`
4. `public/_headers` dosyası deploy sırasında otomatik uygulanır:

```
/*
  Cross-Origin-Opener-Policy: same-origin
  Cross-Origin-Embedder-Policy: require-corp
```

---

### Netlify

1. [netlify.com](https://netlify.com) → Add new site → Import from Git.
2. Build ayarları:
   - **Build command:** `npm run build`
   - **Publish directory:** `dist`
3. `netlify.toml` oluşturun (proje köküne):

```toml
[[headers]]
  for = "/*"
  [headers.values]
    Cross-Origin-Opener-Policy = "same-origin"
    Cross-Origin-Embedder-Policy = "require-corp"
```

---

### GitHub Pages

```powershell
# package.json'a base path ekleyin (repo adınıza göre)
# vite.config.ts → base: '/repo-adi/'

npm run build
# dist/ içeriğini gh-pages branch'ine push edin
```

GitHub Pages için `_headers` desteklenmez; `404.html` redirect veya Actions workflow gerekebilir. COOP/COEP başlıkları GitHub Pages'te **desteklenmez** — FFmpeg video dönüşümü bu ortamda çalışmayabilir. Vercel veya Cloudflare Pages tercih edilmelidir.

---

### Manuel Deploy (FTP / Static Host)

```powershell
npm run build
# dist/ klasörünün tüm içeriğini sunucuya yükleyin
```

Sunucunuz `.htaccess` destekliyorsa:

```apache
Header set Cross-Origin-Opener-Policy "same-origin"
Header set Cross-Origin-Embedder-Policy "require-corp"
```

---

## Önemli Notlar

### Gizlilik
Tüm dosya işlemleri kullanıcının tarayıcısında gerçekleşir. Hiçbir dosya sunucuya yüklenmez, API çağrısı yapılmaz, veritabanı kullanılmaz.

### FFmpeg İlk Yükleme
Video/ses dönüşümü ilk kez kullanıldığında FFmpeg WASM çekirdeği (~30 MB) CDN'den indirilir. Sonraki dönüşümler tarayıcı önbelleğinden hızlı başlar.

### Dosya Boyutu Limiti
Uygulama 500 MB üst sınır koyar. Büyük video dosyalarında tarayıcı bellek sınırına dikkat edin.

### Desteklenen Formatlar

| Kaynak | Hedef Formatlar |
|--------|-----------------|
| PNG, JPG, WEBP, BMP | PNG, JPG, WEBP, BMP, PDF |
| GIF | MP4, WEBM, GIF, PNG, JPG |
| MP4, WEBM, MOV, AVI… | MP4, WEBM, GIF, MP3, WAV |
| MP3, WAV, OGG, AAC… | MP3, WAV, MP4, WEBM |
| PDF | PNG, JPG |

### Geliştirme Ortamı Başlıkları
`vite.config.ts` dev ve preview sunucularına COOP/COEP başlıklarını ekler. Bu sayede local geliştirmede de FFmpeg tam kapasiteyle çalışır.

---

## Lisans

Bu proje kişisel ve ticari kullanım için özgürce kullanılabilir.
