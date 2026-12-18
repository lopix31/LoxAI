# LoxAI Firebase kurulumu

LoxAI statik GitHub Pages üzerinde çalışmaya devam eder. Google ile giriş ve bulut sohbet senkronizasyonu Firebase Authentication + Cloud Firestore kullanır.

## 1. Firebase projesi

1. https://console.firebase.google.com/ adresinden bir proje oluştur.
2. Project settings > General > Your apps bölümünden bir **Web app** ekle.
3. Firebase web yapılandırmasındaki şu değerleri al: `apiKey`, `authDomain`, `projectId`, `storageBucket`, `messagingSenderId`, `appId`.

## 2. Google girişi

1. Firebase Console > Authentication > Get started > Sign-in method bölümüne gir.
2. Google sağlayıcısını etkinleştir ve destek e-posta adresini seç.
3. Authentication > Settings > Authorized domains bölümünde `lopix31.github.io` alan adının bulunduğunu doğrula.

## 3. Firestore

1. Firebase Console > Firestore Database > Create database bölümünden veritabanı oluştur.
2. Rules bölümüne bu projedeki `firestore.rules` içeriğini yayımla.
3. Kurallar her kullanıcının yalnızca `users/{uid}/conversations` altındaki kendi kayıtlarını okuyup yazmasına izin verir.

## 4. GitHub Pages yapılandırması

GitHub deposunda Settings > Secrets and variables > Actions > Variables bölümünde aşağıdaki Repository variables değerlerini oluştur:

- `VITE_FIREBASE_API_KEY`
- `VITE_FIREBASE_AUTH_DOMAIN`
- `VITE_FIREBASE_PROJECT_ID`
- `VITE_FIREBASE_STORAGE_BUCKET`
- `VITE_FIREBASE_MESSAGING_SENDER_ID`
- `VITE_FIREBASE_APP_ID`

Bunlar Firebase web uygulamasının istemci yapılandırma değerleridir; Firestore güvenliği API anahtarını gizlemeye değil, Authentication ve Security Rules'a dayanır.

Ardından GitHub Actions'tan `Deploy LoxAI to GitHub Pages` iş akışını yeniden çalıştır. Yerel geliştirme için aynı değerleri `.env.local` dosyasına yazabilirsin (`.env.local` Git'e gönderilmez).

## Veri akışı

- Google ile giriş yapılınca Firebase Authentication kullanıcı kimliğini (UID) verir.
- Sohbetler `users/{uid}/conversations/{conversationId}` yoluna kaydedilir.
- Oturum açılınca yalnızca o Google hesabına ait bulut sohbetleri yüklenir. Paylaşılan cihazlarda hesaplar arasında veri karışmasını önlemek için misafir geçmişi otomatik birleştirilmez.
- Oturum kapalıyken mevcut misafir/yerel kullanım devam eder.

## Kullanıcı başına AI API anahtarı hakkında

Firebase UID her kullanıcı için benzersiz hesap kimliğidir; bu bir OpenAI/Gemini/Pollinations sağlayıcı API anahtarı değildir. Gerçek, kullanıcıya özel LoxAI API anahtarı üretmek ve AI isteklerini bu anahtarla güvenli biçimde geçirmek için ayrıca sunucu tarafında Cloud Functions/Cloud Run API katmanı gerekir. Statik GitHub Pages kodunda sağlayıcı anahtarı üretmek veya saklamak güvenli değildir; bu nedenle sahte bir API anahtarı üretildiği izlenimi verilmez.
