# LoxAI

Birleştirilmiş LoxAI web yapay zeka arayüzü — sıcak editoryal tasarım, çoklu mod (*Sohbet arkadaşı*, *Kodlama yardımcısı*, *Görsel üretici*), akış (streaming) yanıtlar, Markdown/kod blokları, dosya bağlamı ve tam tarayıcı kalıcılığı ile GitHub Pages uyumlu statik uygulama.

## Geliştirme

```bash
npm install
npm run dev
```

## Derleme

```bash
npm run build
```

`main` dalına push edildiğinde `.github/workflows/deploy.yml` üzerinden GitHub Pages'e otomatik yayınlanır.
