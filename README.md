# LoxAI (Birleştirilmiş Sürüm — Base44 Temelli)

`LoxAI Versions` altındaki üç sürümün (`base44`, `figma`, `lovable`) **Base44** mimarisi temel alınarak birleştirilmiş halidir.

## Neler Birleştirildi?

### Base44 (Temel Mimari)
- `base44/config.jsonc` ve `base44/entities/` (`Conversation`, `Message`, `TokenUsage`, `User`)
- Tam **kimlik doğrulama bileşenleri** (`src/components/auth/*` — giriş, kayıt + OTP, şifre sıfırlama, MFA, OAuth consent)
- Çekirdek sohbet bileşenleri (`ChatPanel`, `ChatSidebar`, `Composer`, `EmptyChat`)
- Günlük token kota takibi (`TokenMeter` + `TokenUsage`, `Europe/Istanbul`)
- Çoklu dil (`TR` / `EN` — `src/lib/i18n.jsx`)
- **Base44 uyumlu istemci**: `src/api/base44Client.js`, Base44 ortamında `globalThis.__B44_DB__` kullanır; yerel ortamda ise `localStorage` tabanlı tam çalışan adaptöre düşer.

### Figma Sürümünden Eklenenler
- **Sıfır ayar yapay zeka bağlantısı**: Pollinations API (`text.pollinations.ai/openai` sohbet/kodlama ve `image.pollinations.ai/prompt/...` görsel üretimi)
- **Obsidian Lime** koyu tema estetiği (`#b7ff2a` vurgu rengi, `#050605` arka plan)
- Kenar çubuğunda **sohbet arama** ve **`Ctrl+K`** yeni sohbet kısayolu
- Gelişmiş **mod seçici** (`Sohbet arkadaşı`, `Kodlama yardımcısı`, `Görsel üretici`)
- **Misafir modu** (giriş yapmadan hemen kullanabilme)

### Lovable Sürümünden Eklenenler
- Özel geometrik L+X **LoxAI logosu / favicon** (`public/favicon.png`)
- **Adını değiştir** ve **silme onay penceresi** (`Dialog` + `DropdownMenu`)
- Kod blokları için **kopyalama butonlu Markdown** işleyici (`MarkdownContent.jsx`)
- **"Son mesaja git"** otomatik kaydırma butonu
- **Warm Editorial** açık tema seçeneği (Ayarlar'dan koyu/açık geçişi)
- Opsiyonel Postgres/Supabase şeması (`docs/supabase-schema.sql`)

## Çalıştırma

```bash
npm install
npm run dev
```

Üretim derlemesi:

```bash
npm run build
npm run preview
```

## Yerel Demo Notları
- Giriş/kayıt akışları yerel `localStorage` üzerinde çalışır. Kayıt sırasında OTP demo kodu ekranda bildirim olarak gösterilir (`123456`).
- Ayarlar (`/settings`) ekranından isterseniz kendi **OpenAI uyumlu API adresinizi ve anahtarınızı** girebilir, temayı, dili ve günlük token limitini yönetebilirsiniz.
