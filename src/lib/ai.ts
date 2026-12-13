import type { AiProvider, Attachment, ChatMessage, ChatMode, Language, UserSettings } from '@/types/loxai';

export const PROVIDER_DEFAULTS: Record<AiProvider, { label: string; endpoint: string; defaultModel: string; models: string[] }> = {
  pollinations: {
    label: 'Pollinations AI (Ücretsiz / Anahtarsız)',
    endpoint: 'https://text.pollinations.ai/openai',
    defaultModel: 'openai-fast',
    models: ['openai-fast', 'openai', 'mistral', 'searchgpt'],
  },
  openai: {
    label: 'OpenAI',
    endpoint: 'https://api.openai.com/v1/chat/completions',
    defaultModel: 'gpt-4o-mini',
    models: ['gpt-4o-mini', 'gpt-4o', 'o3-mini'],
  },
  gemini: {
    label: 'Google Gemini',
    endpoint: 'https://generativelanguage.googleapis.com/v1beta/openai/chat/completions',
    defaultModel: 'gemini-2.5-flash',
    models: ['gemini-2.5-flash', 'gemini-2.5-pro'],
  },
  openrouter: {
    label: 'OpenRouter',
    endpoint: 'https://openrouter.ai/api/v1/chat/completions',
    defaultModel: 'openai/gpt-4o-mini',
    models: ['openai/gpt-4o-mini', 'anthropic/claude-3.5-sonnet', 'google/gemini-2.5-flash'],
  },
  custom: {
    label: 'Özel OpenAI Uyumlu',
    endpoint: '',
    defaultModel: 'gpt-4o-mini',
    models: [],
  },
};

function buildSystemPrompt(mode: ChatMode, language: Language, customPrompt: string): string {
  const base =
    mode === 'coding'
      ? language === 'tr'
        ? 'Sen LoxAI adlı uzman bir yazılım mühendisi ve kodlama asistanısın. Net, doğru, güvenli ve uygulanabilir çözümler üret. Kod bloklarını uygun dil etiketiyle Markdown formatında yaz.'
        : 'You are LoxAI, an expert software engineer and coding assistant. Provide clear, accurate, and practical solutions using properly tagged Markdown code blocks.'
      : language === 'tr'
        ? 'Sen LoxAI adında yardımsever, zeki ve samimi bir yapay zeka asistanısın. Kullanıcının dilinde (varsayılan Türkçe), düzenli ve anlaşılır yanıtlar ver. Gerektiğinde Markdown başlıklar ve listeler kullan.'
        : 'You are LoxAI, a helpful, thoughtful, and articulate AI assistant. Respond in the user’s language using clear structure and Markdown when helpful.';

  return customPrompt.trim() ? `${base}\n\nEk kullanıcı talimatı:\n${customPrompt.trim()}` : base;
}

export function formatMessageWithAttachments(text: string, attachments?: Attachment[]): string {
  if (!attachments || attachments.length === 0) return text;
  const filesBlock = attachments
    .map((file) => `\n\n--- Dosya: ${file.name} (${Math.max(1, Math.round(file.size / 1024))} KB) ---\n${file.content.slice(0, 24000)}`)
    .join('');
  return `${text}${filesBlock}`;
}

export function buildImageUrl(prompt: string): string {
  const enhancedPrompt = `${prompt.trim()}, high quality, rich editorial lighting, detailed composition`;
  return `https://image.pollinations.ai/prompt/${encodeURIComponent(enhancedPrompt)}?width=1024&height=1024&nologo=true&seed=${Date.now()}`;
}

export interface StreamCallbacks {
  onDelta: (accumulatedText: string) => void;
}

export interface StreamResult {
  text: string;
  tokensUsed: number;
  modelLabel: string;
}

export async function streamChatCompletion(
  history: ChatMessage[],
  mode: ChatMode,
  settings: UserSettings,
  signal: AbortSignal,
  callbacks: StreamCallbacks,
): Promise<StreamResult> {
  const providerMeta = PROVIDER_DEFAULTS[settings.provider];
  const endpoint =
    settings.provider === 'custom'
      ? settings.customEndpoint.trim()
      : providerMeta.endpoint;

  if (!endpoint) {
    throw new Error('Özel sağlayıcı için API uç noktası tanımlanmamış.');
  }

  if (settings.provider !== 'pollinations' && !settings.apiKey.trim()) {
    throw new Error(`${providerMeta.label} için Ayarlar bölümünden API anahtarı girmelisin.`);
  }

  const model = settings.model.trim() || providerMeta.defaultModel;
  const systemPrompt = buildSystemPrompt(mode, settings.language, settings.customSystemPrompt);

  const apiMessages = [
    { role: 'system', content: systemPrompt },
    ...history.map((m) => ({
      role: m.role,
      content: m.role === 'user' ? formatMessageWithAttachments(m.text, m.attachments) : m.text,
    })),
  ];

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };
  if (settings.provider !== 'pollinations' && settings.apiKey.trim()) {
    headers['Authorization'] = `Bearer ${settings.apiKey.trim()}`;
  }

  const response = await fetch(endpoint, {
    method: 'POST',
    headers,
    signal,
    body: JSON.stringify({
      model,
      stream: true,
      temperature: mode === 'coding' ? 0.35 : 0.72,
      messages: apiMessages,
    }),
  });

  if (!response.ok) {
    const errText = await response.text().catch(() => '');
    throw new Error(errText ? `API (${response.status}): ${errText.slice(0, 160)}` : `API hatası (${response.status})`);
  }

  const contentType = response.headers.get('content-type') || '';

  // Fallback if provider returned standard JSON instead of SSE
  if (contentType.includes('application/json') || !response.body) {
    const json = await response.json();
    const content: string = json?.choices?.[0]?.message?.content?.trim() || '';
    if (!content) throw new Error('Model boş yanıt döndürdü.');
    callbacks.onDelta(content);
    const total = json?.usage?.total_tokens || estimateTokens(apiMessages.map((m) => m.content).join('') + content);
    return { text: content, tokensUsed: total, modelLabel: json?.model || model };
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';
  let accumulated = '';
  let reportedTokens = 0;
  let resolvedModel = model;

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;

    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split(/\r?\n/);
    buffer = lines.pop() ?? '';

    for (const rawLine of lines) {
      const line = rawLine.trim();
      if (!line || !line.startsWith('data:')) continue;
      const dataStr = line.slice(5).trim();
      if (dataStr === '[DONE]') continue;

      try {
        const parsed = JSON.parse(dataStr);
        if (parsed?.model) resolvedModel = parsed.model;
        if (parsed?.usage?.total_tokens) reportedTokens = parsed.usage.total_tokens;
        const delta = parsed?.choices?.[0]?.delta?.content;
        if (typeof delta === 'string' && delta.length > 0) {
          accumulated += delta;
          callbacks.onDelta(accumulated);
        }
      } catch {
        // Ignore partial JSON lines
      }
    }
  }

  if (!accumulated.trim()) {
    throw new Error('Modelden yanıt alınamadı.');
  }

  const tokensUsed =
    reportedTokens > 0
      ? reportedTokens
      : estimateTokens(apiMessages.map((m) => m.content).join('') + accumulated);

  return { text: accumulated, tokensUsed, modelLabel: resolvedModel };
}

function estimateTokens(text: string): number {
  return Math.max(12, Math.ceil(text.length / 4));
}
