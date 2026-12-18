import { DAILY_TOKEN_LIMIT } from '@/lib/i18n';
import type { Conversation, TokenUsage, UserSettings } from '@/types/loxai';

const CHATS_KEY = 'loxai_conversations_v1';
const SETTINGS_KEY = 'loxai_settings_v1';
const TOKENS_KEY = 'loxai_token_usage_v1';

export const DEFAULT_SETTINGS: UserSettings = {
  language: 'tr',
  theme: 'light',
  provider: 'pollinations',
  apiKey: '',
  customEndpoint: '',
  model: 'openai-fast',
  imageEngine: 'pollinations-free',
  geminiImageKey: '',
  pollinationsKey: '',
  customSystemPrompt: '',
  guestMode: false,
  userName: 'LoxAI Kullanıcısı',
};

export function todayKey(): string {
  try {
    return new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Europe/Istanbul',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(new Date());
  } catch {
    return new Date().toISOString().slice(0, 10);
  }
}

export function loadSettings(): UserSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    const saved = JSON.parse(raw) as Partial<UserSettings>;
    return {
      ...DEFAULT_SETTINGS,
      ...saved,
      // The public Pages build uses the existing keyless provider only.
      // Never restore a user-supplied secret or arbitrary endpoint in the browser.
      provider: 'pollinations',
      apiKey: '',
      customEndpoint: '',
      model: 'openai-fast',
      imageEngine: 'pollinations-free',
      geminiImageKey: '',
      pollinationsKey: '',
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function saveSettings(settings: UserSettings): void {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadConversations(): Conversation[] {
  try {
    const raw = localStorage.getItem(CHATS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveConversations(conversations: Conversation[], guestMode: boolean): void {
  if (guestMode) return;
  try {
    localStorage.setItem(CHATS_KEY, JSON.stringify(conversations));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadTokenUsage(): TokenUsage {
  const day = todayKey();
  try {
    const raw = localStorage.getItem(TOKENS_KEY);
    if (!raw) return { day, tokens: 0, limit: DAILY_TOKEN_LIMIT };
    const parsed = JSON.parse(raw) as Partial<TokenUsage>;
    if (parsed.day !== day) {
      return { day, tokens: 0, limit: DAILY_TOKEN_LIMIT };
    }
    return {
      day,
      tokens: typeof parsed.tokens === 'number' ? parsed.tokens : 0,
      limit: DAILY_TOKEN_LIMIT,
    };
  } catch {
    return { day, tokens: 0, limit: DAILY_TOKEN_LIMIT };
  }
}

export function addTokenUsage(delta: number): TokenUsage {
  const current = loadTokenUsage();
  const next: TokenUsage = {
    day: todayKey(),
    tokens: Math.max(0, current.tokens + Math.max(0, Math.round(delta))),
    limit: DAILY_TOKEN_LIMIT,
  };
  try {
    localStorage.setItem(TOKENS_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage quota errors
  }
  return next;
}

export function sortConversations(list: Conversation[]): Conversation[] {
  return [...list].sort(
    (a, b) => Number(b.pinned) - Number(a.pinned) || b.updatedAt.localeCompare(a.updatedAt),
  );
}
