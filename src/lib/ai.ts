import type {
  AiProvider,
  Attachment,
  ChatMessage,
  ChatMode,
  ImageEngine,
  Language,
  UserSettings,
} from '@/types/loxai';

export const PROVIDER_DEFAULTS: Record<
  AiProvider,
  { label: string; endpoint: string; defaultModel: string; models: string[] }
> = {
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

export const IMAGE_ENGINES: Record<
  ImageEngine,
  { label: string; modelId: string; kind: 'pollinations-free' | 'gemini' | 'pollinations-gen' }
> = {
  'pollinations-free': {
    label: 'Pollinations Ücretsiz (Otomatik Çeviri)',
    modelId: 'sana',
    kind: 'pollinations-free',
  },
  'gemini-nano-banana': {
    label: 'Nano Banana (Google Gemini Flash Image)',
    modelId: 'gemini-2.5-flash-image',
    kind: 'gemini',
  },
  'gemini-nano-banana-pro': {
    label: 'Nano Banana Pro (Google Gemini 3 Pro Image)',
    modelId: 'gemini-3-pro-image-preview',
    kind: 'gemini',
  },
  'pollinations-nano-banana-3': {
    label: 'Nano Banana 3 (Pollinations API Key)',
    modelId: 'google/gemini-nano-banana-3',
    kind: 'pollinations-gen',
  },
  'pollinations-nano-banana-2.1': {
    label: 'Nano Banana 2.1 (Pollinations API Key)',
    modelId: 'google/gemini-nano-banana-2.1',
    kind: 'pollinations-gen',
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
    .map(
      (file) =>
        `\n\n--- Dosya: ${file.name} (${Math.max(1, Math.round(file.size / 1024))} KB) ---\n${file.content.slice(0, 24000)}`,
    )
    .join('');
  return `${text}${filesBlock}`;
}

async function translateImagePromptToEnglish(
  prompt: string,
  signal: AbortSignal,
): Promise<string> {
  try {
    const res = await fetch('https://text.pollinations.ai/openai', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal,
      body: JSON.stringify({
        model: 'openai-fast',
        temperature: 0.3,
        messages: [
          {
            role: 'system',
            content:
              'Convert the user image request into a concise, vivid English image-generation prompt (under 30 words). Output ONLY the English prompt, no quotes or extra text.',
          },
          { role: 'user', content: prompt },
        ],
      }),
    });
    if (!res.ok) return prompt;
    const data = await res.json();
    const translated = data?.choices?.[0]?.message?.content?.trim().replace(/^["']|["']\.?$/g, '');
    return translated || prompt;
  } catch {
    return prompt;
  }
}

function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Görsel okunamadı.'));
    reader.readAsDataURL(blob);
  });
}

export interface GeneratedImageResult {
  imageUrl: string;
  translatedPrompt: string;
  modelLabel: string;
  caption?: string;
}

export async function generateImage(
  rawPrompt: string,
  settings: UserSettings,
  signal: AbortSignal,
): Promise<GeneratedImageResult> {
  const engine = IMAGE_ENGINES[settings.imageEngine] ?? IMAGE_ENGINES['pollinations-free'];

  if (engine.kind === 'gemini') {
    const geminiKey =
      settings.geminiImageKey.trim() ||
      (settings.provider === 'gemini' ? settings.apiKey.trim() : '');
    if (!geminiKey) {
      throw new Error(
        'Nano Banana (Google Gemini) için Ayarlar bölümünden Google Gemini API anahtarı girmelisin.',
      );
    }

    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
      engine.modelId,
    )}:generateContent?key=${encodeURIComponent(geminiKey)}`;

    const response = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal,
      body: JSON.stringify({
        contents: [{ parts: [{ text: rawPrompt.trim() }] }],
        generationConfig: {
          responseModalities: ['TEXT', 'IMAGE'],
        },
      }),
    });

    if (!response.ok) {
      const errText = await response.text().catch(() => '');
      throw new Error(`Nano Banana API (${response.status}): ${errText.slice(0, 180)}`);
    }

    const json = await response.json();
    const parts = json?.candidates?.[0]?.content?.parts;
    if (!Array.isArray(parts)) {
      throw new Error('Nano Banana görsel yanıtı döndürmedi.');
    }

    let imageDataUrl = '';
    let caption = '';
    for (const part of parts) {
      const inline = part?.inlineData || part?.inline_data;
      if (inline?.data) {
        const mime = inline.mimeType || inline.mime_type || 'image/png';
        imageDataUrl = `data:${mime};base64,${inline.data}`;
      } else if (typeof part?.text === 'string' && part.text.trim()) {
        caption = part.text.trim();
      }
    }

    if (!imageDataUrl) {
      throw new Error(caption || 'Nano Banana görsel oluşturamadı. Farklı bir tarif dene.');
    }

    return {
      imageUrl: imageDataUrl,
      translatedPrompt: rawPrompt.trim(),
      modelLabel: engine.modelId,
      caption,
    };
  }

  if (engine.kind === 'pollinations-gen') {
    const key = settings.pollinationsKey.trim();
    if (!key) {
      throw new Error(
        'Pollinations Nano Banana modeli için Ayarlar bölümünden enter.pollinations.ai API anahtarı girmelisin.',
      );
    }

    const englishPrompt = await translateImagePromptToEnglish(rawPrompt, signal);
    const url = `https://gen.pollinations.ai/image/${encodeURIComponent(
      englishPrompt,
    )}?model=${encodeURIComponent(engine.modelId)}&width=1024&height=1024&nologo=true&seed=${Math.floor(Math.random() * 1_000_000)}`;

    const res = await fetch(url, {
      headers: { Authorization: `Bearer ${key}` },
      signal,
    });

    if (!res.ok) {
      const errJson = await res.json().catch(() => null);
      const msg = errJson?.error?.message || `API hatası (${res.status})`;
      throw new Error(msg);
    }

    const blob = await res.blob();
    const imageUrl = blob.size < 900_000 ? await blobToDataUrl(blob) : URL.createObjectURL(blob);
    return {
      imageUrl,
      translatedPrompt: englishPrompt,
      modelLabel: engine.modelId,
    };
  }

  // Free Pollinations fallback: translate Turkish prompt to clean English so Sana doesn't refuse it
  const englishPrompt = await translateImagePromptToEnglish(rawPrompt, signal);
  const directUrl = `https://image.pollinations.ai/prompt/${encodeURIComponent(
    englishPrompt,
  )}?width=1024&height=1024&nologo=true&seed=${Math.floor(Math.random() * 1_000_000)}`;

  const headers: Record<string, string> = {};
  if (settings.pollinationsKey.trim()) {
    headers['Authorization'] = `Bearer ${settings.pollinationsKey.trim()}`;
  }

  const res = await fetch(directUrl, { headers, signal });
  if (!res.ok) {
    const errJson = await res.json().catch(() => null);
    const msg =
      errJson?.error?.message ||
      (res.status === 402
        ? 'Ücretsiz görsel limiti (45 saniyede 1 görsel) doldu. Biraz bekleyip tekrar dene veya Ayarlar’dan Nano Banana anahtarı ekle.'
        : `Görsel oluşturulamadı (${res.status})`);
    throw new Error(msg);
  }

  const contentType = res.headers.get('content-type') || '';
  if (!contentType.startsWith('image/')) {
    throw new Error('Görsel servisi beklenmeyen bir yanıt döndürdü.');
  }

  const blob = await res.blob();
  const dataUrl = blob.size < 900_000 ? await blobToDataUrl(blob) : directUrl;

  return {
    imageUrl: dataUrl,
    translatedPrompt: englishPrompt,
    modelLabel: 'pollinations/sana',
  };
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
    settings.provider === 'custom' ? settings.customEndpoint.trim() : providerMeta.endpoint;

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
    throw new Error(
      errText ? `API (${response.status}): ${errText.slice(0, 160)}` : `API hatası (${response.status})`,
    );
  }

  const contentType = response.headers.get('content-type') || '';

  if (contentType.includes('application/json') || !response.body) {
    const json = await response.json();
    const content: string = json?.choices?.[0]?.message?.content?.trim() || '';
    if (!content) throw new Error('Model boş yanıt döndürdü.');
    callbacks.onDelta(content);
    const total =
      json?.usage?.total_tokens ||
      estimateTokens(apiMessages.map((m) => m.content).join('') + content);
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
