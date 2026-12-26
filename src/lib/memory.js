import { db, getLocalSettings } from "@/api/base44Client";
import { cleanQuery, researchRelatedTopics } from "@/lib/researcher";

export const MEMORY_EVENT = "loxai:memory-updated";
export const MEMORY_STATUS_EVENT = "loxai:memory-status";

const STOPWORDS = new Set([
  // Turkish
  "ve", "ile", "bir", "bu", "şu", "o", "ne", "nedir", "kimdir", "nasıl", "neden",
  "için", "gibi", "daha", "çok", "en", "mi", "mı", "mu", "mü", "de", "da", "ki",
  "ama", "fakat", "veya", "ya", "hem", "ise", "olan", "olarak", "kadar", "sonra",
  "önce", "bana", "sana", "biz", "siz", "ben", "sen", "lütfen", "acaba", "hakkında",
  "bilgi", "ver", "anlat", "açıkla", "araştır", "yapar", "demek", "var", "yok",
  // English
  "the", "a", "an", "and", "or", "but", "in", "on", "at", "to", "for", "of",
  "with", "by", "from", "is", "are", "was", "were", "be", "been", "what", "who",
  "how", "why", "when", "where", "tell", "me", "about", "explain", "please",
  "search", "research", "can", "you", "this", "that", "these", "those", "it",
]);

function normalizeText(str = "") {
  return String(str)
    .toLocaleLowerCase("tr")
    .replace(/[^\p{L}\p{N}\s]+/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function topicKey(topic = "") {
  return normalizeText(topic).slice(0, 80) || `topic_${Date.now()}`;
}

export function extractKeywords(text = "", max = 8) {
  const words = normalizeText(text).split(" ");
  const seen = new Set();
  const out = [];
  for (const w of words) {
    if (w.length < 3 || STOPWORDS.has(w) || seen.has(w)) continue;
    seen.add(w);
    out.push(w);
    if (out.length >= max) break;
  }
  return out;
}

export function deriveTopic(query = "", sources = []) {
  if (sources?.length && sources[0]?.title) {
    return String(sources[0].title).trim();
  }
  const cleaned = cleanQuery(query);
  if (cleaned.length <= 60) return cleaned;
  return cleaned.slice(0, 60).trim();
}

/**
 * Detects whether a chat prompt is asking LoxAI to generate an image.
 * Returns { prompt } if matched, otherwise null.
 */
export function detectImageIntent(raw = "") {
  const text = String(raw).trim();
  if (!text) return null;

  // Explicit slash command: /gorsel ... or /image ... or /img ... or /resim ...
  const slashMatch = text.match(/^\/(?:img|image|gorsel|görsel|resim|draw)\s+(.+)/i);
  if (slashMatch?.[1]) {
    return { prompt: slashMatch[1].trim() };
  }

  // Turkish natural language patterns
  const trPatterns = [
    /^(?:bana\s+)?(?:bir\s+)?(.+?)\s+(?:görselini|görseli|görsel|resmini|resmi|resim|fotoğrafını|fotoğrafı|fotoğraf|çizimini|çizimi|illüstrasyonunu|illüstrasyonu|illüstrasyon|logosunu|logosu|logo|kapağını|kapağı)\s+(?:oluştur|üret|çiz|tasarla|yap|hazırla)(?:\s+lütfen)?[!.\s]*$/i,
    /^(?:görsel|resim|fotoğraf|logo)\s+(?:oluştur|üret|çiz|tasarla)\s*[:\-]\s*(.+)$/i,
  ];
  for (const pattern of trPatterns) {
    const m = text.match(pattern);
    if (m?.[1] && m[1].trim().length >= 3) {
      return { prompt: m[1].trim() };
    }
  }

  // English natural language patterns
  const enPatterns = [
    /^(?:please\s+)?(?:generate|create|draw|paint|design|make)\s+(?:me\s+)?(?:an?\s+)?(?:image|picture|photo|illustration|artwork|logo)\s+(?:of|about|for)\s+(.+)$/i,
    /^(?:image|draw)\s*[:\-]\s*(.+)$/i,
  ];
  for (const pattern of enPatterns) {
    const m = text.match(pattern);
    if (m?.[1] && m[1].trim().length >= 3) {
      return { prompt: m[1].trim() };
    }
  }

  return null;
}

function emitMemoryUpdate() {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent(MEMORY_EVENT));
  }
}

function emitMemoryStatus(detail) {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent(MEMORY_STATUS_EVENT, { detail }));
  }
}

export async function listMemories({ sourceType = "all", search = "", limit = 300 } = {}) {
  try {
    const query = sourceType && sourceType !== "all" ? { source_type: sourceType } : {};
    const page = await db.entities.LearningMemory.filter(query, {
      sort: "-updated_date",
      limit,
    });
    let items = page?.items ?? [];
    const q = normalizeText(search);
    if (q) {
      items = items.filter((item) => {
        const hay = normalizeText(
          `${item.topic || ""} ${item.summary || ""} ${item.content || ""} ${item.related_to || ""} ${(item.tags || []).join(" ")}`
        );
        return hay.includes(q);
      });
    }
    return items;
  } catch {
    return [];
  }
}

export async function getMemoryStats() {
  const all = await listMemories({ limit: 500 });
  const background = all.filter((m) => m.source_type === "background").length;
  const conversation = all.filter((m) => m.source_type === "conversation").length;
  const manual = all.filter((m) => m.source_type === "manual").length;
  const totalHits = all.reduce((sum, m) => sum + Number(m.hit_count || 0), 0);
  return {
    total: all.length,
    background,
    conversation,
    manual,
    totalHits,
  };
}

/**
 * Saves or merges a knowledge entry into LoxAI's Learning Memory.
 */
export async function saveMemory({
  topic,
  query = "",
  relatedTo = "",
  summary = "",
  content = "",
  tags = [],
  sources = [],
  sourceType = "conversation",
  lang = "tr",
  editedByAdmin = false,
}) {
  const cleanTopic = String(topic || "").trim();
  const cleanContent = String(content || summary || "").trim();
  if (!cleanTopic || (!editedByAdmin && cleanContent.length < 15) || !cleanContent) return null;

  const key = topicKey(cleanTopic);
  const mergedTags = Array.from(
    new Set([
      ...tags.map((t) => String(t).toLocaleLowerCase("tr").trim()),
      ...extractKeywords(`${cleanTopic} ${query} ${relatedTo}`, 6),
    ])
  )
    .filter(Boolean)
    .slice(0, 12);

  const safeSummary = (summary || cleanContent).replace(/\s+/g, " ").slice(0, 260);
  const safeContent = cleanContent.slice(0, editedByAdmin ? 4000 : 2200);
  const safeSources = Array.isArray(sources)
    ? sources.slice(0, 6).map((s) => ({
        title: s.title || "",
        url: s.url || "",
        type: s.type || "web",
      }))
    : [];

  try {
    const existingPage = await db.entities.LearningMemory.filter(
      { topic_key: key },
      { limit: 1 }
    );
    const existing = existingPage?.items?.[0];

    if (existing?.id) {
      // Never let automatic learning overwrite an admin-edited answer
      if (existing.edited_by_admin && !editedByAdmin) {
        return existing;
      }
      const nextTags = Array.from(new Set([...(existing.tags || []), ...mergedTags])).slice(0, 14);
      const nextContent =
        editedByAdmin || safeContent.length > String(existing.content || "").length
          ? safeContent
          : existing.content;
      const nextSummary =
        editedByAdmin || safeSummary.length > String(existing.summary || "").length
          ? safeSummary
          : existing.summary;
      const nextSources = Array.from(
        new Map([...(existing.sources || []), ...safeSources].map((s) => [s.url || s.title, s])).values()
      ).slice(0, 8);
      const updated = await db.entities.LearningMemory.update(existing.id, {
        summary: nextSummary,
        content: nextContent,
        tags: nextTags,
        sources: nextSources,
        related_to: existing.related_to || relatedTo,
        query: existing.query || query,
        edited_by_admin: Boolean(existing.edited_by_admin || editedByAdmin),
      });
      emitMemoryUpdate();
      return updated;
    }

    const created = await db.entities.LearningMemory.create({
      topic: cleanTopic,
      topic_key: key,
      query,
      related_to: relatedTo,
      summary: safeSummary,
      content: safeContent,
      tags: mergedTags,
      source_type: sourceType,
      sources: safeSources,
      lang,
      hit_count: 0,
      edited_by_admin: Boolean(editedByAdmin),
    });
    emitMemoryUpdate();
    return created;
  } catch {
    return null;
  }
}

/**
 * Recalls relevant entries from Learning Memory (both conversation & silent background knowledge).
 * Increments hit_count on used memories so LoxAI tracks what knowledge is useful.
 */
export async function recallMemory(query, { limit = 4 } = {}) {
  const settings = getLocalSettings();
  if (settings.learningEnabled === false) return [];

  const qNorm = normalizeText(query);
  const qKeywords = extractKeywords(query, 8);
  if (!qNorm || (!qKeywords.length && qNorm.length < 3)) return [];

  const all = await listMemories({ limit: 400 });
  if (!all.length) return [];

  const scored = [];
  for (const item of all) {
    const topicNorm = normalizeText(item.topic || "");
    const contentNorm = normalizeText(`${item.summary || ""} ${item.related_to || ""}`);
    const tags = new Set((item.tags || []).map((t) => normalizeText(t)));

    let score = 0;
    if (topicNorm && (qNorm.includes(topicNorm) || topicNorm.includes(qNorm))) {
      score += 6;
    }
    for (const kw of qKeywords) {
      if (topicNorm.includes(kw)) score += 3;
      if (tags.has(kw)) score += 2.5;
      if (contentNorm.includes(kw)) score += 1;
    }

    if (score >= 2.5) {
      scored.push({ item, score });
    }
  }

  scored.sort((a, b) => b.score - a.score);
  const top = scored.slice(0, limit).map((s) => s.item);

  // Asynchronously bump hit counters
  for (const mem of top) {
    db.entities.LearningMemory.update(mem.id, {
      hit_count: Number(mem.hit_count || 0) + 1,
    }).catch(() => {});
  }

  return top;
}

export async function updateMemory(id, patch = {}) {
  if (!id) throw new Error("Kayıt ID bulunamadı.");
  const next = {};

  if (patch.topic !== undefined) {
    const cleanTopic = String(patch.topic || "").trim();
    if (!cleanTopic) throw new Error("Konu başlığı boş olamaz.");
    next.topic = cleanTopic;
    next.topic_key = topicKey(cleanTopic);
  }
  if (patch.content !== undefined) {
    const cleanContent = String(patch.content || "").trim();
    if (!cleanContent) throw new Error("İçerik boş olamaz.");
    next.content = cleanContent.slice(0, 4000);
  }
  if (patch.summary !== undefined) {
    const cleanSummary = String(patch.summary || "").trim();
    next.summary = cleanSummary
      ? cleanSummary.slice(0, 320)
      : (next.content || "").replace(/[#*`>]/g, "").replace(/\s+/g, " ").slice(0, 260);
  } else if (next.content) {
    next.summary = next.content.replace(/[#*`>]/g, "").replace(/\s+/g, " ").slice(0, 260);
  }
  if (patch.tags !== undefined) {
    const list = Array.isArray(patch.tags)
      ? patch.tags
      : String(patch.tags || "")
          .split(",")
          .map((t) => t.trim())
          .filter(Boolean);
    next.tags = Array.from(new Set(list.map((t) => t.toLocaleLowerCase("tr")))).slice(0, 14);
  }
  if (patch.related_to !== undefined) {
    next.related_to = String(patch.related_to || "").trim();
  }
  if (patch.query !== undefined) {
    next.query = String(patch.query || "").trim();
  }
  next.edited_by_admin = true;

  const updated = await db.entities.LearningMemory.update(id, next);
  emitMemoryUpdate();
  return updated;
}

/**
 * Step 5 in LoxAI's exact learning pipeline:
 * After answering the user's question and saving the primary Q&A to memory,
 * silently research OTHER sub-topics related to that subject and save them ONLY
 * to the Learning Memory (never displayed in the chat response!).
 */
export async function runSilentBackgroundLearning({
  query,
  topic,
  primarySources = [],
  mode = "companion",
  lang = "tr",
}) {
  const settings = getLocalSettings();
  if (settings.learningEnabled === false || settings.backgroundResearchEnabled === false) {
    return { learnedCount: 0, topics: [] };
  }

  const targetTopic = topic || deriveTopic(query, primarySources);
  const limit = Math.max(1, Math.min(6, Number(settings.backgroundResearchCount) || 3));
  const excludeTitles = [
    targetTopic,
    cleanQuery(query),
    ...(primarySources || []).map((s) => s.title).filter(Boolean),
  ];

  emitMemoryStatus({ phase: "learning", topic: targetTopic });

  try {
    const discoveries = await researchRelatedTopics({
      topic: targetTopic,
      excludeTitles,
      mode,
      lang,
      limit,
    });

    const learnedTopics = [];
    for (const item of discoveries) {
      const saved = await saveMemory({
        topic: item.title,
        query: "",
        relatedTo: targetTopic,
        summary: (item.snippet || item.extract || "").slice(0, 260),
        content: item.extract || item.snippet || "",
        tags: extractKeywords(`${targetTopic} ${item.title} ${item.snippet || ""}`, 8),
        sources: [{ title: item.title, url: item.url, type: item.type }],
        sourceType: "background",
        lang: item.lang || lang,
      });
      if (saved) learnedTopics.push(item.title);
    }

    emitMemoryStatus({
      phase: "done",
      topic: targetTopic,
      learnedCount: learnedTopics.length,
    });

    return { learnedCount: learnedTopics.length, topics: learnedTopics };
  } catch {
    emitMemoryStatus({ phase: "idle" });
    return { learnedCount: 0, topics: [] };
  }
}

export function formatMemoryForPrompt(memories = []) {
  if (!memories.length) return "";
  return memories
    .map((m, idx) => {
      const origin = m.source_type === "background" ? "arka plan öğrenimi" : "önceki bilgi";
      const snippet = (m.content || m.summary || "").slice(0, 450);
      return `${idx + 1}. [${m.topic}] (${origin}): ${snippet}`;
    })
    .join("\n");
}
