# Moodify 🎵

Moodify, ruh halinizi analiz ederek size en uygun Spotify şarkılarını ve çalma listelerini öneren yapay zeka destekli bir web uygulamasıdır.

## 🚀 Özellikler

- **Yapay Zeka Destekli Öneriler:** Google Gemini AI kullanarak ruh halinizi analiz eder.
- **Spotify Entegrasyonu:** Gerçek zamanlı Spotify verileriyle şarkı arama ve öneri alma.
- **Kişiselleştirilmiş Deneyim:** Kullanıcı profilinize göre özelleştirilmiş müzik keşfi.
- **Modern Arayüz:** Karanlık mod odaklı, şık ve kullanıcı dostu tasarım.
- **Geçmiş Takibi:** Aradığınız ruh hallerini ve önerilen şarkıları kolayca takip edin.

## 🛠️ Teknoloji Yığını

- **Frontend:** Next.js 15 (App Router), React 19, Tailwind CSS 4
- **Backend:** Node.js, Express
- **Yapay Zeka:** Google Generative AI (Gemini Pro)
- **API:** Spotify Web API
- **Diller:** TypeScript, JavaScript

## 📦 Kurulum

Projeyi yerelinizde çalıştırmak için aşağıdaki adımları takip edin:

1. **Depoyu klonlayın:**
   ```bash
   git clone https://github.com/kullaniciadi/moodify.git
   cd moodify
   ```

2. **Bağımlılıkları yükleyin:**
   ```bash
   npm install
   ```

3. **Çevresel değişkenleri ayarlayın:**
   `.env.example` dosyasını `.env.local` olarak kopyalayın ve gerekli API anahtarlarını doldurun:
   - `SPOTIFY_CLIENT_ID`: Spotify Developer Dashboard'dan alın.
   - `SPOTIFY_CLIENT_SECRET`: Spotify Developer Dashboard'dan alın.
   - `GEMINI_API_KEY`: Google AI Studio'dan alın.

4. **SSL sertifikalarını oluşturun (Yerel geliştirme için):**
   ```bash
   npm run cert
   ```

5. **Uygulamayı başlatın:**

   Aynı anda iki terminalde çalıştırmanız gerekir:

   **Terminal 1 (Backend):**
   ```bash
   npm run server
   ```

   **Terminal 2 (Frontend):**
   ```bash
   npm run dev
   ```

## 🔑 Spotify Yapılandırması

Spotify Developer Dashboard'da uygulamanızın **Redirect URI** kısmına şu adresi eklediğinizden emin olun:
`http://127.0.0.1:3000/auth/spotify/callback`


---
Moodify ile ruh halini müziğe dönüştür! ✨
