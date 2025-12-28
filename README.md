# DocuChat - AI-Powered PDF Chat Application

Modern, karanlık temalı, siberpunk estetiğinde bir PDF analiz ve sohbet uygulaması. Google Gemini AI ile güçlendirilmiştir.

## 🚀 Özellikler

- ✨ Modern, karanlık temalı UI/UX
- 🤖 Google Gemini AI entegrasyonu
- 💬 Gerçek zamanlı chat arayüzü
- 🎨 Framer Motion animasyonları
- 📱 Tamamen responsive tasarım
- ⚡ Next.js 16 App Router
- 🎯 TypeScript desteği

## 🛠️ Kurulum

### 1. Depoyu Klonlayın

```bash
git clone <repository-url>
cd ilk-vibe-projem
```

### 2. Bağımlılıkları Yükleyin

```bash
npm install
```

### 3. Google AI API Key Alın

1. [Google AI Studio](https://aistudio.google.com/app/apikey) adresine gidin
2. Ücretsiz bir API key oluşturun
3. API key'i kopyalayın

### 4. Environment Variables Ayarlayın

Proje kök dizininde `.env.local` dosyası oluşturun:

```bash
# .env.local
GOOGLE_API_KEY=your_google_api_key_here
```

**ÖNEMLİ:** `.env.local` dosyası `.gitignore` tarafından otomatik olarak gizlenir. API key'inizi asla GitHub'a yüklemeyin!

### 5. Geliştirme Sunucusunu Başlatın

```bash
npm run dev
```

Tarayıcınızda [http://localhost:3000](http://localhost:3000) adresini açın.

## 📁 Proje Yapısı

```
ilk-vibe-projem/
├── app/
│   ├── api/
│   │   └── chat/
│   │       └── route.ts          # Google Gemini AI endpoint
│   ├── dashboard/
│   │   └── page.tsx              # Dashboard sayfası
│   ├── layout.tsx                # Ana layout
│   ├── page.tsx                  # Landing page
│   └── globals.css               # Global stiller
├── components/
│   ├── ChatInterface.tsx         # Chat arayüzü komponenti
│   ├── HeroSection.tsx           # Hero section komponenti
│   └── Navbar.tsx                # Navbar komponenti
└── package.json
```

## 🎯 Kullanım

### Ana Sayfa
- Modern landing page
- "Hemen Dene" butonu ile dashboard'a yönlendirme
- Özellikler grid'i

### Dashboard
- ChatGPT tarzı sohbet arayüzü
- Sol sidebar ile geçmiş sohbetler
- Gerçek zamanlı AI yanıtları
- "Yazıyor..." göstergesi
- Otomatik scroll

### API Endpoint

```typescript
// POST /api/chat
{
  "message": "Merhaba, nasılsın?"
}

// Response
{
  "reply": "İyiyim, teşekkürler! Size nasıl yardımcı olabilirim?",
  "timestamp": "2025-12-28T12:34:56.789Z"
}
```

## 🔧 Teknolojiler

- **Framework:** Next.js 16 (App Router)
- **Language:** TypeScript
- **Styling:** Tailwind CSS
- **Animations:** Framer Motion
- **Icons:** Lucide React
- **AI:** Google Gemini (gemini-1.5-flash)

## 🎨 Tasarım

- **Tema:** Deep Dark (#0a0a0a)
- **Accent Colors:** Elektrik mavisi ve neon mor gradient'ler
- **Typography:** Modern, cesur ve okunaklı
- **Animations:** Smooth fade-in ve slide-up efektleri

## 🐛 Sorun Giderme

### API Key Hatası
Eğer "API anahtarı yapılandırılmamış" hatası alıyorsanız:
1. `.env.local` dosyasının proje kök dizininde olduğundan emin olun
2. Dosya içinde `GOOGLE_API_KEY=` satırının doğru olduğunu kontrol edin
3. Geliştirme sunucusunu yeniden başlatın (`Ctrl+C` sonra `npm run dev`)

### API Limiti
Google AI Studio ücretsiz tier'da dakikada 15 istek limiti vardır. Limiti aştıysanız 1 dakika bekleyin.

## 📝 Lisans

Bu proje eğitim amaçlıdır.

## 🤝 Katkıda Bulunma

Pull request'ler memnuniyetle karşılanır!

## 🔗 Faydalı Linkler

- [Next.js Dokümantasyonu](https://nextjs.org/docs)
- [Google AI Studio](https://aistudio.google.com/)
- [Tailwind CSS](https://tailwindcss.com/)
- [Framer Motion](https://www.framer.com/motion/)

---

**Not:** Bu uygulama Vibe Coding ile geliştirilmiştir 🚀
