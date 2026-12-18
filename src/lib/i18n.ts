import type { ChatMode, Language } from '@/types/loxai';

export const DAILY_TOKEN_LIMIT = 50_000;

interface ModeCopy {
  name: string;
  shortDesc: string;
  placeholder: string;
  lead: string;
  accent: string;
  copy: string;
  suggestions: string[];
}

export interface Dictionary {
  appTagline: string;
  newChat: string;
  searchPlaceholder: string;
  pinned: string;
  chats: string;
  guestBadge: string;
  guestHint: string;
  emptyChats: string;
  noSearchResults: string;
  pin: string;
  unpin: string;
  rename: string;
  deleteChat: string;
  settings: string;
  account: string;
  guestUser: string;
  notSaved: string;
  online: string;
  thinking: string;
  generatingImage: string;
  imageReady: string;
  imageLoadFailed: string;
  downloadImage: string;
  copy: string;
  copied: string;
  regenerate: string;
  stop: string;
  send: string;
  attachFile: string;
  scrollToBottom: string;
  disclaimer: string;
  shiftEnterHint: string;
  renameTitle: string;
  renameLabel: string;
  cancel: string;
  save: string;
  deleteConfirmTitle: string;
  deleteConfirmDesc: string;
  deleteAction: string;
  settingsTitle: string;
  settingsDesc: string;
  profileSection: string;
  displayName: string;
  guestModeLabel: string;
  guestModeDesc: string;
  languageLabel: string;
  themeLabel: string;
  themeLight: string;
  themeDark: string;
  toggleToLight: string;
  toggleToDark: string;
  aiSection: string;
  providerLabel: string;
  modelLabel: string;
  apiKeyLabel: string;
  apiKeyPlaceholder: string;
  apiKeyHint: string;
  customEndpointLabel: string;
  imageEngineLabel: string;
  geminiImageKeyLabel: string;
  pollinationsKeyLabel: string;
  imageKeyHint: string;
  systemPromptLabel: string;
  systemPromptPlaceholder: string;
  dataSection: string;
  exportChats: string;
  importChats: string;
  clearAllChats: string;
  clearConfirm: string;
  importSuccess: string;
  importInvalid: string;
  tokensToday: string;
  modes: Record<ChatMode, ModeCopy>;
  googleSignIn?: string;
  signOut?: string;
  cloudSaved?: string;
  cloudSetupRequired?: string;
  signedInAs?: string;
}

const baseDictionaries: Record<'tr' | 'en', Dictionary> = {
  tr: {
    appTagline: 'Sadece bir yapay zekâ değil. Senin zekâ ortağın.',
    newChat: 'Yeni sohbet',
    searchPlaceholder: 'Sohbetlerde ara',
    pinned: 'Sabitlenenler',
    chats: 'Sohbetler',
    guestBadge: 'Geçici mod',
    guestHint: 'Geçici modda sohbetler yalnızca bu sekmede tutulur.',
    emptyChats: 'Henüz sohbet yok. İlk mesajını göndererek başla.',
    noSearchResults: 'Aramana uygun sohbet bulunamadı.',
    pin: 'Sabitle',
    unpin: 'Sabitlemeyi kaldır',
    rename: 'Adını değiştir',
    deleteChat: 'Sil',
    settings: 'Ayarlar ve Model',
    account: 'LoxAI Kullanıcısı',
    guestUser: 'Misafir Kullanıcı',
    googleSignIn: 'Google ile giriş yap',
    signOut: 'Çıkış yap',
    cloudSaved: 'Google bulutuna kaydediliyor',
    cloudSetupRequired: 'Bulut girişi yapılandırılmamış',
    signedInAs: 'Google hesabı',
    notSaved: 'Geçmiş kaydedilmiyor',
    online: 'LoxAI çevrimiçi',
    thinking: 'Düşünüyor…',
    generatingImage: 'Görsel oluşturuluyor…',
    imageReady: 'Görselin hazır.',
    imageLoadFailed: 'Görsel şu anda yüklenemedi. Tekrar deneyebilirsin.',
    downloadImage: 'Görseli indir',
    copy: 'Kopyala',
    copied: 'Kopyalandı',
    regenerate: 'Yeniden üret',
    stop: 'Durdur',
    send: 'Gönder',
    attachFile: 'Metin veya kod dosyası ekle',
    scrollToBottom: 'Son mesaja git',
    disclaimer: 'LoxAI hata yapabilir. Önemli bilgileri kontrol et.',
    shiftEnterHint: 'Shift + Enter ile yeni satır',
    renameTitle: 'Sohbetin adını değiştir',
    renameLabel: 'Yeni sohbet başlığı',
    cancel: 'Vazgeç',
    save: 'Kaydet',
    deleteConfirmTitle: 'Sohbet silinsin mi?',
    deleteConfirmDesc: 'Bu sohbet ve içindeki tüm mesajlar kalıcı olarak silinecek.',
    deleteAction: 'Sil',
    settingsTitle: 'Ayarlar ve Yapay Zeka',
    settingsDesc: 'Görünüm, gizlilik ve model sağlayıcı tercihlerini buradan yönet.',
    profileSection: 'Profil ve Gizlilik',
    displayName: 'Görünen ad',
    guestModeLabel: 'Geçici sohbet modu (Misafir)',
    guestModeDesc: 'Açıkken yeni sohbetler tarayıcı belleğine kaydedilmez.',
    languageLabel: 'Arayüz dili',
    themeLabel: 'Görünüm modu',
    themeLight: 'Açık (Neon Lime)',
    themeDark: 'Koyu (Obsidian Lime)',
    toggleToLight: 'Açık moda geç',
    toggleToDark: 'Koyu moda geç',
    aiSection: 'Model ve Sağlayıcı',
    providerLabel: 'Yapay zeka sağlayıcısı',
    modelLabel: 'Model adı',
    apiKeyLabel: 'API Anahtarı (İsteğe bağlı)',
    apiKeyPlaceholder: 'sk-... veya AIza...',
    apiKeyHint: 'Yalnızca kendi tarayıcının localStorage alanında saklanır. Pollinations anahtar gerektirmez.',
    customEndpointLabel: 'Özel OpenAI uyumlu URL',
    imageEngineLabel: 'Görsel motoru (Nano Banana / Pollinations)',
    geminiImageKeyLabel: 'Google Gemini API Anahtarı (Nano Banana için)',
    pollinationsKeyLabel: 'Pollinations API Anahtarı (İsteğe bağlı)',
    imageKeyHint: 'Nano Banana için Google AI Studio veya enter.pollinations.ai anahtarı girebilirsin. Ücretsiz Pollinations modunda Türkçe istemler otomatik İngilizceye çevrilir.',
    systemPromptLabel: 'Ek sistem talimatı',
    systemPromptPlaceholder: 'Örn: Yanıtlarını kısa maddeler halinde yaz...',
    dataSection: 'Sohbet Yedeği',
    exportChats: 'JSON Olarak Dışa Aktar',
    importChats: 'JSON İçe Aktar',
    clearAllChats: 'Tüm Sohbetleri Temizle',
    clearConfirm: 'Tüm kayıtlı sohbetler silinsin mi?',
    importSuccess: 'Sohbetler başarıyla içe aktarıldı.',
    importInvalid: 'Geçersiz yedek dosyası.',
    tokensToday: 'Bugünkü kullanım',
    modes: {
      companion: {
        name: 'Sohbet arkadaşı',
        shortDesc: 'Fikirler, yazılar ve günlük sohbet',
        placeholder: 'LoxAI’ya bir şey sor…',
        lead: 'Merak ettiğin her şey,',
        accent: 'tek bir soruda.',
        copy: 'Soru sor, fikir üret, yazılarını geliştir. LoxAI her an yanında.',
        suggestions: [
          'Bana hafta sonu için 3 yaratıcı gezi fikri ver',
          'Bir e-postayı daha kibar ve profesyonel hale getir',
          'Kuantum bilgisayarı 5 yaşındaki birine anlat',
        ],
      },
      coding: {
        name: 'Kodlama yardımcısı',
        shortDesc: 'Kod yaz, hata ayıkla ve optimize et',
        placeholder: 'Kod sorunu veya fikrini paylaş…',
        lead: 'Daha temiz ve hızlı kod,',
        accent: 'birlikte yazalım.',
        copy: 'React bileşenlerinden algoritma optimizasyonuna kadar teknik desteğin hazır.',
        suggestions: [
          'React ile yeniden kullanılabilir bir modal bileşeni yaz',
          'TypeScript’te async/await hata yönetimini örneklerle anlat',
          'Bir dizideki tekrar eden elemanları O(n) sürede temizle',
        ],
      },
      image: {
        name: 'Görsel üretici',
        shortDesc: 'Hayalindeki sahneyi metinden çiz',
        placeholder: 'Oluşturmak istediğin görseli tarif et…',
        lead: 'Aklındaki sahneyi,',
        accent: 'saniyeler içinde çiz.',
        copy: 'Tarifini yaz; LoxAI senin için yüksek çözünürlüklü bir görsel oluştursun.',
        suggestions: [
          'Sıcak güneş ışığı alan minimalist bir seramik atölyesi',
          'Kısa film afişi gibi sinematik İstanbul Boğazı manzarası',
          'Editoryal dergi kapağı tarzında modern tipografik illüstrasyon',
        ],
      },
    },
  },
  en: {
    appTagline: 'Your AI Assistant',
    newChat: 'New chat',
    searchPlaceholder: 'Search conversations',
    pinned: 'Pinned',
    chats: 'Conversations',
    guestBadge: 'Ephemeral',
    guestHint: 'In guest mode, chats stay only in this tab and are not saved.',
    emptyChats: 'No conversations yet. Send your first message to begin.',
    noSearchResults: 'No matching conversations found.',
    pin: 'Pin',
    unpin: 'Unpin',
    rename: 'Rename',
    deleteChat: 'Delete',
    settings: 'Settings & Model',
    account: 'LoxAI User',
    guestUser: 'Guest User',
    googleSignIn: 'Continue with Google',
    signOut: 'Sign out',
    cloudSaved: 'Syncing to Google cloud',
    cloudSetupRequired: 'Cloud sign-in is not configured',
    signedInAs: 'Google account',
    notSaved: 'History is not saved',
    online: 'LoxAI online',
    thinking: 'Thinking…',
    generatingImage: 'Generating image…',
    imageReady: 'Your image is ready.',
    imageLoadFailed: 'Could not load the image right now. Please try again.',
    downloadImage: 'Download image',
    copy: 'Copy',
    copied: 'Copied',
    regenerate: 'Regenerate',
    stop: 'Stop',
    send: 'Send',
    attachFile: 'Attach text or code file',
    scrollToBottom: 'Scroll to bottom',
    disclaimer: 'LoxAI can make mistakes. Verify important information.',
    shiftEnterHint: 'Shift + Enter for new line',
    renameTitle: 'Rename conversation',
    renameLabel: 'New conversation title',
    cancel: 'Cancel',
    save: 'Save',
    deleteConfirmTitle: 'Delete conversation?',
    deleteConfirmDesc: 'This conversation and all its messages will be permanently deleted.',
    deleteAction: 'Delete',
    settingsTitle: 'Settings & AI Provider',
    settingsDesc: 'Manage language, privacy, and AI model preferences.',
    profileSection: 'Profile & Privacy',
    displayName: 'Display name',
    guestModeLabel: 'Guest mode (Do not save)',
    guestModeDesc: 'When enabled, conversations are not persisted to browser storage.',
    languageLabel: 'Interface language',
    themeLabel: 'Appearance',
    themeLight: 'Light (Neon Lime)',
    themeDark: 'Dark (Obsidian Lime)',
    toggleToLight: 'Switch to light mode',
    toggleToDark: 'Switch to dark mode',
    aiSection: 'Model & Provider',
    providerLabel: 'AI Provider',
    modelLabel: 'Model ID',
    apiKeyLabel: 'API Key (Optional)',
    apiKeyPlaceholder: 'sk-... or AIza...',
    apiKeyHint: 'Stored strictly in your browser localStorage. Pollinations requires no key.',
    customEndpointLabel: 'Custom OpenAI-compatible URL',
    imageEngineLabel: 'Image engine (Nano Banana / Pollinations)',
    geminiImageKeyLabel: 'Google Gemini API Key (for Nano Banana)',
    pollinationsKeyLabel: 'Pollinations API Key (Optional)',
    imageKeyHint: 'Enter a Google AI Studio key or enter.pollinations.ai key for Nano Banana. Free Pollinations mode auto-translates prompts to English.',
    systemPromptLabel: 'Custom system instruction',
    systemPromptPlaceholder: 'e.g. Keep answers concise with bullet points...',
    dataSection: 'Chat Backup',
    exportChats: 'Export JSON',
    importChats: 'Import JSON',
    clearAllChats: 'Clear All Chats',
    clearConfirm: 'Delete all saved conversations?',
    importSuccess: 'Conversations imported successfully.',
    importInvalid: 'Invalid backup file.',
    tokensToday: 'Today’s usage',
    modes: {
      companion: {
        name: 'Chat companion',
        shortDesc: 'Ideas, writing, and everyday chat',
        placeholder: 'Ask LoxAI anything…',
        lead: 'Everything you wonder,',
        accent: 'one question away.',
        copy: 'Ask questions, brainstorm ideas, refine your writing. LoxAI is right beside you.',
        suggestions: [
          'Give me 3 creative weekend trip ideas',
          'Make an email sound warmer and more professional',
          'Explain quantum computing to a 5-year-old',
        ],
      },
      coding: {
        name: 'Coding assistant',
        shortDesc: 'Write, debug, and optimize code',
        placeholder: 'Share your code or question…',
        lead: 'Cleaner, faster code,',
        accent: 'built together.',
        copy: 'From React components to algorithm optimization, technical help on demand.',
        suggestions: [
          'Write a reusable accessible modal component in React',
          'Explain async/await error handling patterns in TypeScript',
          'Deduplicate an array in O(n) time with examples',
        ],
      },
      image: {
        name: 'Image studio',
        shortDesc: 'Create visuals from a text prompt',
        placeholder: 'Describe the image you want to create…',
        lead: 'Turn your imagination,',
        accent: 'into visual art.',
        copy: 'Describe a scene and LoxAI will render a high-resolution image for you.',
        suggestions: [
          'A sunlit minimalist ceramic studio with warm clay tones',
          'Cinematic editorial poster of the Bosphorus at golden hour',
          'Modern typographic magazine cover illustration on ivory paper',
        ],
      },
    },
  },
};

const localeCore: Partial<Record<Language, Partial<Dictionary>>> = {
  ar: { newChat: 'محادثة جديدة', searchPlaceholder: 'البحث في المحادثات', pinned: 'المثبتة', chats: 'المحادثات', settings: 'الإعدادات', send: 'إرسال', copy: 'نسخ', copied: 'تم النسخ', stop: 'إيقاف', rename: 'إعادة تسمية', deleteChat: 'حذف', cancel: 'إلغاء', save: 'حفظ', languageLabel: 'لغة الواجهة', themeLabel: 'المظهر', googleSignIn: 'المتابعة باستخدام Google', signOut: 'تسجيل الخروج' },
  de: { newChat: 'Neuer Chat', searchPlaceholder: 'Unterhaltungen suchen', pinned: 'Angeheftet', chats: 'Unterhaltungen', settings: 'Einstellungen', send: 'Senden', copy: 'Kopieren', copied: 'Kopiert', stop: 'Stopp', rename: 'Umbenennen', deleteChat: 'Löschen', cancel: 'Abbrechen', save: 'Speichern', languageLabel: 'Oberflächensprache', themeLabel: 'Darstellung', googleSignIn: 'Mit Google anmelden', signOut: 'Abmelden' },
  fr: { newChat: 'Nouvelle discussion', searchPlaceholder: 'Rechercher des discussions', pinned: 'Épinglés', chats: 'Discussions', settings: 'Paramètres', send: 'Envoyer', copy: 'Copier', copied: 'Copié', stop: 'Arrêter', rename: 'Renommer', deleteChat: 'Supprimer', cancel: 'Annuler', save: 'Enregistrer', languageLabel: 'Langue de l’interface', themeLabel: 'Apparence', googleSignIn: 'Continuer avec Google', signOut: 'Se déconnecter' },
  es: { newChat: 'Nuevo chat', searchPlaceholder: 'Buscar conversaciones', pinned: 'Fijados', chats: 'Conversaciones', settings: 'Configuración', send: 'Enviar', copy: 'Copiar', copied: 'Copiado', stop: 'Detener', rename: 'Renombrar', deleteChat: 'Eliminar', cancel: 'Cancelar', save: 'Guardar', languageLabel: 'Idioma de la interfaz', themeLabel: 'Apariencia', googleSignIn: 'Continuar con Google', signOut: 'Cerrar sesión' },
  it: { newChat: 'Nuova chat', searchPlaceholder: 'Cerca conversazioni', pinned: 'Fissate', chats: 'Conversazioni', settings: 'Impostazioni', send: 'Invia', copy: 'Copia', copied: 'Copiato', stop: 'Ferma', rename: 'Rinomina', deleteChat: 'Elimina', cancel: 'Annulla', save: 'Salva', languageLabel: 'Lingua interfaccia', themeLabel: 'Aspetto', googleSignIn: 'Continua con Google', signOut: 'Esci' },
  pt: { newChat: 'Nova conversa', searchPlaceholder: 'Pesquisar conversas', pinned: 'Fixadas', chats: 'Conversas', settings: 'Configurações', send: 'Enviar', copy: 'Copiar', copied: 'Copiado', stop: 'Parar', rename: 'Renomear', deleteChat: 'Excluir', cancel: 'Cancelar', save: 'Salvar', languageLabel: 'Idioma da interface', themeLabel: 'Aparência', googleSignIn: 'Continuar com Google', signOut: 'Sair' },
  ru: { newChat: 'Новый чат', searchPlaceholder: 'Поиск бесед', pinned: 'Закреплённые', chats: 'Беседы', settings: 'Настройки', send: 'Отправить', copy: 'Копировать', copied: 'Скопировано', stop: 'Остановить', rename: 'Переименовать', deleteChat: 'Удалить', cancel: 'Отмена', save: 'Сохранить', languageLabel: 'Язык интерфейса', themeLabel: 'Внешний вид', googleSignIn: 'Войти через Google', signOut: 'Выйти' },
  zh: { newChat: '新对话', searchPlaceholder: '搜索对话', pinned: '已置顶', chats: '对话', settings: '设置', send: '发送', copy: '复制', copied: '已复制', stop: '停止', rename: '重命名', deleteChat: '删除', cancel: '取消', save: '保存', languageLabel: '界面语言', themeLabel: '外观', googleSignIn: '使用 Google 继续', signOut: '退出登录' },
  ja: { newChat: '新しいチャット', searchPlaceholder: '会話を検索', pinned: 'ピン留め', chats: '会話', settings: '設定', send: '送信', copy: 'コピー', copied: 'コピーしました', stop: '停止', rename: '名前を変更', deleteChat: '削除', cancel: 'キャンセル', save: '保存', languageLabel: '表示言語', themeLabel: '外観', googleSignIn: 'Google で続行', signOut: 'ログアウト' },
  ko: { newChat: '새 채팅', searchPlaceholder: '대화 검색', pinned: '고정됨', chats: '대화', settings: '설정', send: '보내기', copy: '복사', copied: '복사됨', stop: '중지', rename: '이름 변경', deleteChat: '삭제', cancel: '취소', save: '저장', languageLabel: '인터페이스 언어', themeLabel: '모양', googleSignIn: 'Google로 계속', signOut: '로그아웃' },
  nl: { newChat: 'Nieuw gesprek', searchPlaceholder: 'Gesprekken zoeken', pinned: 'Vastgezet', chats: 'Gesprekken', settings: 'Instellingen', send: 'Verzenden', copy: 'Kopiëren', copied: 'Gekopieerd', stop: 'Stoppen', rename: 'Hernoemen', deleteChat: 'Verwijderen', cancel: 'Annuleren', save: 'Opslaan', languageLabel: 'Interfacetaal', themeLabel: 'Weergave', googleSignIn: 'Doorgaan met Google', signOut: 'Uitloggen' },
  pl: { newChat: 'Nowy czat', searchPlaceholder: 'Szukaj rozmów', pinned: 'Przypięte', chats: 'Rozmowy', settings: 'Ustawienia', send: 'Wyślij', copy: 'Kopiuj', copied: 'Skopiowano', stop: 'Zatrzymaj', rename: 'Zmień nazwę', deleteChat: 'Usuń', cancel: 'Anuluj', save: 'Zapisz', languageLabel: 'Język interfejsu', themeLabel: 'Wygląd', googleSignIn: 'Kontynuuj z Google', signOut: 'Wyloguj' },
  uk: { newChat: 'Новий чат', searchPlaceholder: 'Пошук розмов', pinned: 'Закріплені', chats: 'Розмови', settings: 'Налаштування', send: 'Надіслати', copy: 'Копіювати', copied: 'Скопійовано', stop: 'Зупинити', rename: 'Перейменувати', deleteChat: 'Видалити', cancel: 'Скасувати', save: 'Зберегти', languageLabel: 'Мова інтерфейсу', themeLabel: 'Вигляд', googleSignIn: 'Увійти через Google', signOut: 'Вийти' },
  sv: { newChat: 'Ny chatt', searchPlaceholder: 'Sök konversationer', pinned: 'Fästa', chats: 'Konversationer', settings: 'Inställningar', send: 'Skicka', copy: 'Kopiera', copied: 'Kopierat', stop: 'Stoppa', rename: 'Byt namn', deleteChat: 'Ta bort', cancel: 'Avbryt', save: 'Spara', languageLabel: 'Gränssnittsspråk', themeLabel: 'Utseende', googleSignIn: 'Fortsätt med Google', signOut: 'Logga ut' },
  no: { newChat: 'Ny chat', searchPlaceholder: 'Søk i samtaler', pinned: 'Festet', chats: 'Samtaler', settings: 'Innstillinger', send: 'Send', copy: 'Kopier', copied: 'Kopiert', stop: 'Stopp', rename: 'Gi nytt navn', deleteChat: 'Slett', cancel: 'Avbryt', save: 'Lagre', languageLabel: 'Grensesnittspråk', themeLabel: 'Utseende', googleSignIn: 'Fortsett med Google', signOut: 'Logg ut' },
  da: { newChat: 'Ny chat', searchPlaceholder: 'Søg i samtaler', pinned: 'Fastgjort', chats: 'Samtaler', settings: 'Indstillinger', send: 'Send', copy: 'Kopiér', copied: 'Kopieret', stop: 'Stop', rename: 'Omdøb', deleteChat: 'Slet', cancel: 'Annuller', save: 'Gem', languageLabel: 'Grænsefladesprog', themeLabel: 'Udseende', googleSignIn: 'Fortsæt med Google', signOut: 'Log ud' },
  fi: { newChat: 'Uusi keskustelu', searchPlaceholder: 'Hae keskusteluja', pinned: 'Kiinnitetyt', chats: 'Keskustelut', settings: 'Asetukset', send: 'Lähetä', copy: 'Kopioi', copied: 'Kopioitu', stop: 'Pysäytä', rename: 'Nimeä uudelleen', deleteChat: 'Poista', cancel: 'Peruuta', save: 'Tallenna', languageLabel: 'Käyttöliittymän kieli', themeLabel: 'Ulkoasu', googleSignIn: 'Jatka Googlella', signOut: 'Kirjaudu ulos' },
  el: { newChat: 'Νέα συνομιλία', searchPlaceholder: 'Αναζήτηση συνομιλιών', pinned: 'Καρφιτσωμένα', chats: 'Συνομιλίες', settings: 'Ρυθμίσεις', send: 'Αποστολή', copy: 'Αντιγραφή', copied: 'Αντιγράφηκε', stop: 'Διακοπή', rename: 'Μετονομασία', deleteChat: 'Διαγραφή', cancel: 'Ακύρωση', save: 'Αποθήκευση', languageLabel: 'Γλώσσα διεπαφής', themeLabel: 'Εμφάνιση', googleSignIn: 'Συνέχεια με Google', signOut: 'Αποσύνδεση' },
  he: { newChat: 'צ׳אט חדש', searchPlaceholder: 'חיפוש שיחות', pinned: 'מוצמדים', chats: 'שיחות', settings: 'הגדרות', send: 'שליחה', copy: 'העתקה', copied: 'הועתק', stop: 'עצירה', rename: 'שינוי שם', deleteChat: 'מחיקה', cancel: 'ביטול', save: 'שמירה', languageLabel: 'שפת הממשק', themeLabel: 'מראה', googleSignIn: 'המשך עם Google', signOut: 'התנתקות' },
  hi: { newChat: 'नई चैट', searchPlaceholder: 'बातचीत खोजें', pinned: 'पिन किए गए', chats: 'बातचीत', settings: 'सेटिंग्स', send: 'भेजें', copy: 'कॉपी करें', copied: 'कॉपी हो गया', stop: 'रोकें', rename: 'नाम बदलें', deleteChat: 'हटाएं', cancel: 'रद्द करें', save: 'सहेजें', languageLabel: 'इंटरफ़ेस भाषा', themeLabel: 'दिखावट', googleSignIn: 'Google से जारी रखें', signOut: 'साइन आउट' },
  id: { newChat: 'Obrolan baru', searchPlaceholder: 'Cari percakapan', pinned: 'Disematkan', chats: 'Percakapan', settings: 'Pengaturan', send: 'Kirim', copy: 'Salin', copied: 'Disalin', stop: 'Hentikan', rename: 'Ubah nama', deleteChat: 'Hapus', cancel: 'Batal', save: 'Simpan', languageLabel: 'Bahasa antarmuka', themeLabel: 'Tampilan', googleSignIn: 'Lanjutkan dengan Google', signOut: 'Keluar' },
  ms: { newChat: 'Sembang baharu', searchPlaceholder: 'Cari perbualan', pinned: 'Disematkan', chats: 'Perbualan', settings: 'Tetapan', send: 'Hantar', copy: 'Salin', copied: 'Disalin', stop: 'Henti', rename: 'Namakan semula', deleteChat: 'Padam', cancel: 'Batal', save: 'Simpan', languageLabel: 'Bahasa antara muka', themeLabel: 'Penampilan', googleSignIn: 'Teruskan dengan Google', signOut: 'Log keluar' },
  th: { newChat: 'แชตใหม่', searchPlaceholder: 'ค้นหาการสนทนา', pinned: 'ปักหมุด', chats: 'การสนทนา', settings: 'การตั้งค่า', send: 'ส่ง', copy: 'คัดลอก', copied: 'คัดลอกแล้ว', stop: 'หยุด', rename: 'เปลี่ยนชื่อ', deleteChat: 'ลบ', cancel: 'ยกเลิก', save: 'บันทึก', languageLabel: 'ภาษาของส่วนติดต่อ', themeLabel: 'รูปลักษณ์', googleSignIn: 'ดำเนินการต่อด้วย Google', signOut: 'ออกจากระบบ' },
  vi: { newChat: 'Cuộc trò chuyện mới', searchPlaceholder: 'Tìm cuộc trò chuyện', pinned: 'Đã ghim', chats: 'Cuộc trò chuyện', settings: 'Cài đặt', send: 'Gửi', copy: 'Sao chép', copied: 'Đã sao chép', stop: 'Dừng', rename: 'Đổi tên', deleteChat: 'Xóa', cancel: 'Hủy', save: 'Lưu', languageLabel: 'Ngôn ngữ giao diện', themeLabel: 'Giao diện', googleSignIn: 'Tiếp tục với Google', signOut: 'Đăng xuất' },
  cs: { newChat: 'Nový chat', searchPlaceholder: 'Hledat konverzace', pinned: 'Připnuté', chats: 'Konverzace', settings: 'Nastavení', send: 'Odeslat', copy: 'Kopírovat', copied: 'Zkopírováno', stop: 'Zastavit', rename: 'Přejmenovat', deleteChat: 'Smazat', cancel: 'Zrušit', save: 'Uložit', languageLabel: 'Jazyk rozhraní', themeLabel: 'Vzhled', googleSignIn: 'Pokračovat přes Google', signOut: 'Odhlásit se' },
  hu: { newChat: 'Új csevegés', searchPlaceholder: 'Beszélgetések keresése', pinned: 'Rögzítve', chats: 'Beszélgetések', settings: 'Beállítások', send: 'Küldés', copy: 'Másolás', copied: 'Másolva', stop: 'Leállítás', rename: 'Átnevezés', deleteChat: 'Törlés', cancel: 'Mégse', save: 'Mentés', languageLabel: 'Felület nyelve', themeLabel: 'Megjelenés', googleSignIn: 'Folytatás Google-fiókkal', signOut: 'Kijelentkezés' },
  ro: { newChat: 'Chat nou', searchPlaceholder: 'Caută conversații', pinned: 'Fixate', chats: 'Conversații', settings: 'Setări', send: 'Trimite', copy: 'Copiază', copied: 'Copiat', stop: 'Oprește', rename: 'Redenumește', deleteChat: 'Șterge', cancel: 'Anulează', save: 'Salvează', languageLabel: 'Limba interfeței', themeLabel: 'Aspect', googleSignIn: 'Continuă cu Google', signOut: 'Deconectare' },
  bg: { newChat: 'Нов чат', searchPlaceholder: 'Търсене на разговори', pinned: 'Закачени', chats: 'Разговори', settings: 'Настройки', send: 'Изпрати', copy: 'Копирай', copied: 'Копирано', stop: 'Спри', rename: 'Преименувай', deleteChat: 'Изтрий', cancel: 'Отказ', save: 'Запази', languageLabel: 'Език на интерфейса', themeLabel: 'Външен вид', googleSignIn: 'Продължи с Google', signOut: 'Изход' },
  hr: { newChat: 'Novi razgovor', searchPlaceholder: 'Pretraži razgovore', pinned: 'Prikvačeno', chats: 'Razgovori', settings: 'Postavke', send: 'Pošalji', copy: 'Kopiraj', copied: 'Kopirano', stop: 'Zaustavi', rename: 'Preimenuj', deleteChat: 'Izbriši', cancel: 'Odustani', save: 'Spremi', languageLabel: 'Jezik sučelja', themeLabel: 'Izgled', googleSignIn: 'Nastavi s Googleom', signOut: 'Odjava' },
  sk: { newChat: 'Nový chat', searchPlaceholder: 'Hľadať konverzácie', pinned: 'Pripnuté', chats: 'Konverzácie', settings: 'Nastavenia', send: 'Odoslať', copy: 'Kopírovať', copied: 'Skopírované', stop: 'Zastaviť', rename: 'Premenovať', deleteChat: 'Odstrániť', cancel: 'Zrušiť', save: 'Uložiť', languageLabel: 'Jazyk rozhrania', themeLabel: 'Vzhľad', googleSignIn: 'Pokračovať cez Google', signOut: 'Odhlásiť sa' },
};

export const dictionaries = new Proxy(baseDictionaries as unknown as Record<Language, Dictionary>, {
  get: (target, key) => {
    const language = key as Language;
    if (language === 'tr' || language === 'en') return target[language];
    return { ...baseDictionaries.en, ...(localeCore[language] ?? {}) } as Dictionary;
  },
});
