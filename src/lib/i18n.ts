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
  savedLocally: string;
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
    savedLocally: 'Bu tarayıcıda saklanır',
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
    savedLocally: 'Saved in this browser',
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

// Additional locale codes are available; until their reviewed translations are added,
// English is used as a deliberate fallback rather than displaying mixed/empty strings.
export const dictionaries = new Proxy(baseDictionaries as unknown as Record<Language, Dictionary>, {
  get: (target, key) => target[key as Language] ?? baseDictionaries.en,
});
