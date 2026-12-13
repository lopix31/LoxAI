# LoxAI

Birleştirilmiş LoxAI web yapay zekâ arayüzü. React + TypeScript + Vite kullanır.

## Windows'ta yerel çalıştırma

1. Node.js 22 veya üzerini kur.
2. Proje klasöründe `start-local.bat` dosyasına çift tıkla.
3. İlk çalıştırmada bağımlılıklar `npm ci` ile kurulur; ardından tarayıcıda `http://localhost:5173` açılır.

`index.html` dosyasına doğrudan çift tıklamak React/Vite uygulamasını çalıştırmaz. Bu nedenle yerel kullanımda `start-local.bat` kullan.

## Elle çalıştırma

```bash
npm ci
npm run dev
```

## Derleme

```bash
npm run build
```

Derleme çıktısı `dist/` klasörüne yazılır. GitHub Pages dağıtımı `.github/workflows/deploy.yml` tarafından `dist/` klasöründen yapılır. GitHub deposunda Pages kaynağı **GitHub Actions** olmalıdır.

**Önemli:** Aynı depoda `main` dalından kök klasörü/Jekyll yayınlayan ikinci bir Pages workflow'u bırakma. İki workflow birbirinin dağıtımını ezebilir. Yalnızca `.github/workflows/deploy.yml` kullanılmalı.
