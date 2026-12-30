/**
 * Code-safe translation bridge for LoxAI's local in-browser LLM.
 *
 * Small local models (0.5B / 1.5B) are dramatically smarter, faster, and more
 * coherent in English than in morphologically rich Turkish. Translating
 * TR -> EN -> Local LLM -> EN -> TR (while keeping code blocks untouched!)
 * turns a tiny offline model into a sharp, fluent assistant.
 */

const translationCache = new Map();

function makeCacheKey(text, from, to) {
  return `${from}|${to}|${text}`;
}

/**
 * Protects fenced code blocks (```...```) and inline code (`...`)
 * so variable names, syntax, and indentation are NEVER corrupted by translation.
 */
function maskCodeSegments(text = "") {
  const placeholders = [];
  const mask = (match) => {
    const token = `[[LOXCODE_${placeholders.length}]]`;
    placeholders.push(match);
    return token;
  };
  let masked = String(text).replace(/```[\s\S]*?```/g, mask);
  masked = masked.replace(/`[^`\n]+`/g, mask);
  return { masked, placeholders };
}

function unmaskCodeSegments(text = "", placeholders = []) {
  let out = String(text);
  for (let i = 0; i < placeholders.length; i++) {
    // Allow minor whitespace/case quirks that translators occasionally introduce
    const re = new RegExp(`\\[\\[\\s*LOXCODE_\\s*${i}\\s*\\]\\]`, "gi");
    out = out.replace(re, placeholders[i]);
  }
  return out;
}

function splitIntoChunks(text = "", maxLen = 450) {
  if (text.length <= maxLen) return [text];
  const parts = [];
  const paragraphs = text.split(/(\n{2,})/);
  let current = "";

  for (const part of paragraphs) {
    if ((current + part).length <= maxLen) {
      current += part;
      continue;
    }
    if (current) {
      parts.push(current);
      current = "";
    }
    if (part.length <= maxLen) {
      current = part;
      continue;
    }
    // Split oversized paragraph by sentence/line boundaries
    const lines = part.split(/(\n)/);
    for (const line of lines) {
      if ((current + line).length <= maxLen) {
        current += line;
      } else {
        if (current) parts.push(current);
        if (line.length <= maxLen) {
          current = line;
        } else {
          // Last resort: hard word wrap
          const words = line.split(" ");
          current = "";
          for (const w of words) {
            if ((current + (current ? " " : "") + w).length <= maxLen) {
              current += (current ? " " : "") + w;
            } else {
              if (current) parts.push(current);
              current = w;
            }
          }
        }
      }
    }
  }
  if (current) parts.push(current);
  return parts;
}

async function translateViaGoogleGtx(chunk, from, to) {
  const url = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=${encodeURIComponent(
    from
  )}&tl=${encodeURIComponent(to)}&dt=t&q=${encodeURIComponent(chunk)}`;
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Google GTX HTTP ${res.status}`);
  const data = await res.json();
  if (!Array.isArray(data?.[0])) throw new Error("Unexpected GTX format");
  return data[0].map((seg) => seg?.[0] || "").join("");
}

async function translateViaMyMemory(chunk, from, to) {
  const url = `https://api.mymemory.translated.net/get?q=${encodeURIComponent(
    chunk
  )}&langpair=${encodeURIComponent(`${from}|${to}`)}`;
  const res = await fetch(url);
  if (!res.ok) throw new Error(`MyMemory HTTP ${res.status}`);
  const data = await res.json();
  const translated = data?.responseData?.translatedText;
  if (!translated || typeof translated !== "string") {
    throw new Error("Unexpected MyMemory format");
  }
  return translated;
}

async function translatePlainChunk(chunk, from, to) {
  if (!chunk || !chunk.trim()) return chunk;
  // Preserve leading/trailing newlines precisely
  const leadMatch = chunk.match(/^\s*/);
  const trailMatch = chunk.match(/\s*$/);
  const lead = leadMatch ? leadMatch[0] : "";
  const trail = trailMatch ? trailMatch[0] : "";
  const core = chunk.trim();
  if (!core) return chunk;

  // Skip chunks that are pure placeholders or punctuation
  if (/^(?:\[\[LOXCODE_\d+\]\]|[\s.,;:!?()[\]{}\-_*#]+)+$/.test(core)) {
    return chunk;
  }

  const key = makeCacheKey(core, from, to);
  if (translationCache.has(key)) {
    return `${lead}${translationCache.get(key)}${trail}`;
  }

  let translated = null;
  try {
    translated = await translateViaGoogleGtx(core, from, to);
  } catch {
    try {
      translated = await translateViaMyMemory(core, from, to);
    } catch {
      return chunk; // Graceful offline fallback: keep original text
    }
  }

  const clean = translated || core;
  if (translationCache.size > 400) {
    const firstKey = translationCache.keys().next().value;
    translationCache.delete(firstKey);
  }
  translationCache.set(key, clean);
  return `${lead}${clean}${trail}`;
}

/**
 * Translates text between `from` and `to` while preserving Markdown code blocks.
 * If offline or translation APIs fail, safely returns the original text unchanged.
 */
export async function translateText(text, { from = "tr", to = "en" } = {}) {
  const raw = String(text || "");
  if (!raw.trim() || from === to) return raw;

  const { masked, placeholders } = maskCodeSegments(raw);
  const chunks = splitIntoChunks(masked, 450);

  const translatedChunks = [];
  for (const chunk of chunks) {
    translatedChunks.push(await translatePlainChunk(chunk, from, to));
  }

  return unmaskCodeSegments(translatedChunks.join(""), placeholders);
}

/**
 * Translates only the natural-language prose segments outside fenced code blocks
 * for cleanest Markdown formatting on assistant replies.
 */
export async function translateMarkdownPreservingCode(markdown, { from = "en", to = "tr" } = {}) {
  const raw = String(markdown || "");
  if (!raw.trim() || from === to) return raw;

  const segments = [];
  const fenceRegex = /```[\s\S]*?```/g;
  let lastIndex = 0;
  let match;

  while ((match = fenceRegex.exec(raw)) !== null) {
    if (match.index > lastIndex) {
      segments.push({ type: "text", value: raw.slice(lastIndex, match.index) });
    }
    segments.push({ type: "code", value: match[0] });
    lastIndex = fenceRegex.lastIndex;
  }
  if (lastIndex < raw.length) {
    segments.push({ type: "text", value: raw.slice(lastIndex) });
  }

  const out = [];
  for (const seg of segments) {
    if (seg.type === "code") {
      out.push(seg.value);
    } else {
      out.push(await translateText(seg.value, { from, to }));
    }
  }
  return out.join("");
}
