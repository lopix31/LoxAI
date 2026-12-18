export type ChatMode = 'companion' | 'coding' | 'image';

export type Language = 'tr' | 'en' | 'ar' | 'de' | 'fr' | 'es' | 'it' | 'pt' | 'ru' | 'zh' | 'ja' | 'ko' | 'nl' | 'pl' | 'uk' | 'sv' | 'no' | 'da' | 'fi' | 'el' | 'he' | 'hi' | 'id' | 'ms' | 'th' | 'vi' | 'cs' | 'hu' | 'ro' | 'bg' | 'hr' | 'sk';

export type ThemeMode = 'light' | 'dark';

export type AiProvider = 'pollinations' | 'openai' | 'openrouter' | 'gemini' | 'custom';

export type ImageEngine =
  | 'pollinations-free'
  | 'gemini-nano-banana'
  | 'gemini-nano-banana-pro'
  | 'pollinations-nano-banana-3'
  | 'pollinations-nano-banana-2.1';

export interface Attachment {
  id: string;
  name: string;
  type: string;
  size: number;
  content: string;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  imageUrl?: string;
  imagePrompt?: string;
  attachments?: Attachment[];
  error?: boolean;
  createdAt: string;
  mode?: ChatMode;
  modelLabel?: string;
}

export interface Conversation {
  id: string;
  title: string;
  mode: ChatMode;
  pinned: boolean;
  preview: string;
  createdAt: string;
  updatedAt: string;
  messages: ChatMessage[];
}

export interface UserSettings {
  language: Language;
  theme: ThemeMode;
  provider: AiProvider;
  apiKey: string;
  customEndpoint: string;
  model: string;
  imageEngine: ImageEngine;
  geminiImageKey: string;
  pollinationsKey: string;
  customSystemPrompt: string;
  guestMode: boolean;
  userName: string;
}

export interface TokenUsage {
  day: string;
  tokens: number;
  limit: number;
}
