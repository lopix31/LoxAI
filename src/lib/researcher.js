import { addTokenUsage, estimateTokens } from "@/lib/usage";
import { getIdentityReply, isIdentityQuestion } from "@/lib/ai-contract";

const SUPPORTED_WIKI_LANGS = new Set([
  "tr", "en", "de", "fr", "es", "it", "pt", "ru", "ar", "ja",
]);

function wikiLang(lang) {
  return SUPPORTED_WIKI_LANGS.has(lang) ? lang : "en";
}

function stripHtml(html = "") {
  return String(html)
    .replace(/<[^>]+>/g, " ")
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/\s+/g, " ")
    .trim();
}

const QUERY_STOPWORDS = new Set([
  "bana", "bize", "bir", "bu", "şu", "o", "ve", "ile", "için", "gibi", "daha", "çok",
  "lütfen", "acaba", "çalışan", "olan", "yap", "yapar", "yaz", "kodla", "oluştur", "üret",
  "hazırla", "geliştir", "tasarla", "göster", "ver", "anlat", "açıkla", "araştır", "nedir",
  "kimdir", "nasıl", "ne", "demek", "hakkında", "bilgi", "the", "a", "an", "me", "for",
  "with", "that", "works", "build", "create", "make", "write", "code", "develop", "please",
  "what", "is", "are", "how", "does", "explain", "tell", "about",
]);

function significantTokens(text = "", langCode = "tr") {
  const words = String(text)
    .toLocaleLowerCase(langCode)
    .replace(/[^\p{L}\p{N}\s]+/gu, " ")
    .split(/\s+/)
    .filter((w) => w.length >= 2 && !QUERY_STOPWORDS.has(w));
  return Array.from(new Set(words));
}

function isRelevantWikiResult(query, item, langCode = "tr") {
  const tokens = significantTokens(query, langCode);
  if (!tokens.length) return false;
  const titleLow = String(item?.title || "").toLocaleLowerCase(langCode);
  const bodyLow = `${titleLow} ${String(item?.extract || item?.snippet || "").toLocaleLowerCase(langCode)}`;

  const titleMatches = tokens.filter((tok) => titleLow.includes(tok)).length;
  if (titleMatches >= 1 && tokens.length <= 2) return true;
  if (titleMatches >= 2) return true;

  const bodyMatches = tokens.filter((tok) => bodyLow.includes(tok)).length;
  const required = Math.max(2, Math.ceil(tokens.length * 0.6));
  return tokens.length === 1 ? bodyMatches >= 1 : bodyMatches >= required;
}

function toCodeSearchQuery(query = "") {
  let q = cleanQuery(query).toLocaleLowerCase("tr");
  const dict = [
    [/yapay\s+zeka/gi, "ai"],
    [/çevrimdışı|cevrimdisi/gi, "offline"],
    [/yerel/gi, "local"],
    [/sohbet\s+botu/gi, "chatbot"],
    [/hesap\s+makinesi/gi, "calculator"],
    [/yılan\s+oyunu/gi, "snake game"],
    [/web\s+sitesi/gi, "website"],
    [/veritabanı/gi, "database"],
    [/şifre/gi, "password"],
    [/uygulaması|uygulama/gi, "app"],
    [/oyunu|oyun/gi, "game"],
    [/görsel|resim/gi, "image"],
    [/sesli/gi, "voice"],
  ];
  for (const [pattern, replacement] of dict) {
    q = q.replace(pattern, replacement);
  }
  q = q
    .replace(/[^\p{L}\p{N}\s+#.-]+/gu, " ")
    .split(/\s+/)
    .filter((w) => w && !QUERY_STOPWORDS.has(w))
    .join(" ");
  return q.trim() || cleanQuery(query);
}

function isBuildOrCodeRequest(raw = "") {
  const words = String(raw)
    .toLocaleLowerCase("tr")
    .replace(/[^\p{L}\p{N}\s]+/gu, " ")
    .split(/\s+/);
  const verbs = new Set([
    "yap", "yaz", "kodla", "oluştur", "olustur", "hazırla", "hazirla",
    "geliştir", "gelistir", "tasarla", "build", "create", "make", "write",
    "code", "develop",
  ]);
  return words.some((w) => verbs.has(w));
}

export function cleanQuery(raw = "") {
  let q = String(raw).trim();
  // Remove trailing punctuation
  q = q.replace(/[?!.,;:]+$/g, "").trim();
  // Strip common question suffixes/prefixes across TR/EN
  const stripPatterns = [
    /\s+(nedir|kimdir|ne demek|ne işe yarar|nasıl çalışır|hakkında bilgi ver|hakkında bilgi|araştır|anlat|açıkla|yap|yaz|kodla|oluştur|hazırla|geliştir|tasarla)$/i,
    /^(bana|bize|lütfen|acaba)\s+/i,
    /^(what is|what are|who is|who was|tell me about|explain|search for|research|how does|build me|create me|make me|write me|code me)\s+/i,
  ];
  for (let pass = 0; pass < 3; pass++) {
    for (const pattern of stripPatterns) {
      q = q.replace(pattern, "").trim();
    }
  }
  return q || String(raw).trim();
}

/**
 * Safe arithmetic expression evaluator (no eval / Function constructor).
 * Supports +, -, *, /, %, ^, parentheses, and decimals.
 */
function safeCalculate(input) {
  const normalized = input.replace(/×/g, "*").replace(/÷/g, "/").replace(/,/g, ".").trim();
  if (!/^[0-9+\-*/%^().\s]+$/.test(normalized)) return null;
  if (!/[+\-*/%^]/.test(normalized)) return null;

  const tokens = normalized.match(/\d+(?:\.\d+)?|[+\-*/%^()]/g);
  if (!tokens || tokens.length < 3) return null;

  let pos = 0;
  const peek = () => tokens[pos];
  const consume = () => tokens[pos++];

  function parseExpr() {
    let val = parseTerm();
    while (peek() === "+" || peek() === "-") {
      const op = consume();
      const rhs = parseTerm();
      val = op === "+" ? val + rhs : val - rhs;
    }
    return val;
  }

  function parseTerm() {
    let val = parsePower();
    while (peek() === "*" || peek() === "/" || peek() === "%") {
      const op = consume();
      const rhs = parsePower();
      if (op === "/") val = rhs === 0 ? NaN : val / rhs;
      else if (op === "%") val = val % rhs;
      else val = val * rhs;
    }
    return val;
  }

  function parsePower() {
    let val = parseFactor();
    if (peek() === "^") {
      consume();
      val = Math.pow(val, parsePower());
    }
    return val;
  }

  function parseFactor() {
    const tok = peek();
    if (tok === "+") {
      consume();
      return parseFactor();
    }
    if (tok === "-") {
      consume();
      return -parseFactor();
    }
    if (tok === "(") {
      consume();
      const val = parseExpr();
      if (peek() !== ")") throw new Error("Paren mismatch");
      consume();
      return val;
    }
    if (tok && /^\d+(?:\.\d+)?$/.test(tok)) {
      consume();
      return Number(tok);
    }
    throw new Error("Invalid token");
  }

  try {
    const result = parseExpr();
    if (pos !== tokens.length || !Number.isFinite(result)) return null;
    return Number(result.toFixed(8));
  } catch {
    return null;
  }
}

function tryLocalIntent(text, lang) {
  const trimmed = text.trim();
  const lower = trimmed.toLocaleLowerCase(lang || "tr");

  // Calculator
  const calcExpr = trimmed.replace(/^(hesapla|calculate)\s+/i, "").replace(/=\s*$/, "");
  const calcResult = safeCalculate(calcExpr);
  if (calcResult !== null) {
    return {
      text: lang === "tr"
        ? `**Sonuç:** \`${calcExpr}\` = **${calcResult}**`
        : `**Result:** \`${calcExpr}\` = **${calcResult}**`,
      sources: [],
    };
  }

  // Greetings
  const isGreeting = /^(merhaba|selam|slm|hey|günaydın|iyi günler|iyi akşamlar|iyi geceler|hi|hello|hallo|bonjour|hola|ciao|olá|привет|مرحبا|こんにちは)[!.\s]*$/i.test(lower);
  if (isGreeting) {
    const replies = {
      tr: "Merhaba! Ben **LoxAI**. Herhangi bir konu sorabilirsin; **Wikipedia**, **Wikidata**, **Stack Overflow** ve **GitHub** üzerinden canlı araştırma yapıp kaynaklı özet hazırlarım ve konuları arka planda öğrenme belleğime kaydederim.\n\n- **Sohbet / Araştırma** modunda konular hakkında özet ve kaynaklar bulurum.\n- **Kodlama yardımcısı** modunda Stack Overflow çözümlerini ve GitHub projelerini tararım.\n- **Görsel üretici** modunda görsel stüdyosunda sanat eseri oluştururum (sohbette `/gorsel ...` yazabilirsin).",
      en: "Hello! I'm **LoxAI**. Ask me about any topic and I'll research **Wikipedia**, **Wikidata**, **Stack Overflow**, and **GitHub** live to prepare a cited summary while saving knowledge to my learning memory.\n\n- **Chat / Research** mode finds summaries and sources.\n- **Coding assistant** mode searches Stack Overflow Q&As and GitHub repos.\n- **Image generator** mode creates artwork in the visual studio (or type `/image ...` in chat).",
    };
    return { text: replies[lang] || replies.en, sources: [], isLocal: true };
  }

  // Small talk: how are you
  const isHowAreYou = /(nasılsın|nasilsin|naber|ne haber|iyi misin|how are you|how's it going)/i.test(lower);
  if (isHowAreYou) {
    return {
      text:
        lang === "tr"
          ? "İyiyim, teşekkürler! Araştırma ve öğrenme motorlarım hazır. Bugün ne araştırmak, kodlamak veya oluşturmak istersin?"
          : "I'm doing great, thanks! Ready to research, code, or create visuals. What would you like to work on today?",
      sources: [],
      isLocal: true,
    };
  }

  // Thanks / Farewell
  const isThanks = /^(teşekkürler|teşekkür ederim|tesekkurler|sağ ol|sagol|eyvallah|thanks|thank you)[!.\s]*$/i.test(lower);
  if (isThanks) {
    return {
      text:
        lang === "tr"
          ? "Rica ederim! Başka bir soru veya araştırma konusu olursa her zaman buradayım."
          : "You're welcome! Let me know anytime you want to explore another topic.",
      sources: [],
      isLocal: true,
    };
  }

  const isBye = /^(görüşürüz|hoşça kal|bye|goodbye|bb|iyi uykular)[!.\s]*$/i.test(lower);
  if (isBye) {
    return {
      text: lang === "tr" ? "Görüşürüz! İyi günler dilerim." : "Goodbye! Have a great day.",
      sources: [],
      isLocal: true,
    };
  }

  // Time / Date
  const asksDate = /(saat kaç|bugün günlerden ne|tarih nedir|what time|what date|today's date)/i.test(lower);
  if (asksDate) {
    const now = new Date();
    const formatted = now.toLocaleString(lang || "tr", {
      dateStyle: "full",
      timeStyle: "short",
    });
    return {
      text: lang === "tr" ? `Şu anki yerel tarih ve saat: **${formatted}**` : `Current local date & time: **${formatted}**`,
      sources: [],
      isLocal: true,
    };
  }

  // Identity / Developer / Model
  if (isIdentityQuestion(lower)) {
    return {
      text: getIdentityReply(lang),
      sources: [],
      isLocal: true,
    };
  }

  // Capabilities / Help
  const asksHelp = /(neler yapabilirsin|ne yapabilirsin|yardım|what can you do|help)/i.test(lower);
  if (asksHelp) {
    return {
      text: lang === "tr"
        ? "Ben **LoxAI** (**Lopixlondrus** tarafından geliştirilen **LoxAI v0.1** modeli) — canlı web araştırması yapabilen, öğrendiklerini belleğe kaydeden ve görsel üretebilen bir yapay zeka asistanıyım.\n\n1. **Wikipedia & Wikidata** üzerinden çok dilli bilgi araştırırım.\n2. **Stack Overflow & GitHub** üzerinden kod çözümleri ve açık kaynak projeler bulurum.\n3. **Öğrenme belleğim** sayesinde her sorudan sonra bağlantılı alt başlıkları sessizce öğrenirim.\n4. **Görsel Üretici** moduyla veya sohbette `/gorsel ...` yazarak görsel oluştururum.\n5. Matematik işlemlerini (`125 * 8 / 4`) anında hesaplarım."
        : "I'm **LoxAI** (the **LoxAI v0.1** model developed by **Lopixlondrus**) — an AI assistant with live web research, background learning memory, and an image generator.\n\n1. Research topics across **Wikipedia & Wikidata**.\n2. Search **Stack Overflow & GitHub** for code solutions and repos.\n3. Silently learn related sub-topics into my **learning memory**.\n4. Create visuals in **Image generator** mode or with `/image ...` in chat.\n5. Evaluate quick math expressions (`125 * 8 / 4`) instantly.",
      sources: [],
      isLocal: true,
    };
  }

  return null;
}

async function searchWikipedia(query, langCode, limit = 4) {
  const code = wikiLang(langCode);
  const searchUrl = `https://${code}.wikipedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(
    query
  )}&srlimit=${limit}&utf8=1&format=json&origin=*`;

  const res = await fetch(searchUrl);
  if (!res.ok) throw new Error(`Wikipedia (${code}) yanıt vermedi`);
  const data = await res.json();
  const hits = data?.query?.search || [];
  if (!hits.length) return [];

  const titles = hits.map((h) => h.title).join("|");
  const extractUrl = `https://${code}.wikipedia.org/w/api.php?action=query&prop=extracts|pageimages|info&exintro=1&explaintext=1&exsentences=5&inprop=url&pithumbsize=480&titles=${encodeURIComponent(
    titles
  )}&format=json&origin=*`;

  const detailRes = await fetch(extractUrl);
  const detailData = detailRes.ok ? await detailRes.json() : null;
  const pagesByTitle = new Map();
  if (detailData?.query?.pages) {
    Object.values(detailData.query.pages).forEach((page) => {
      pagesByTitle.set(page.title, page);
    });
  }

  const results = hits.map((hit) => {
    const page = pagesByTitle.get(hit.title);
    const extract = page?.extract?.trim() || stripHtml(hit.snippet);
    const url =
      page?.fullurl ||
      `https://${code}.wikipedia.org/wiki/${encodeURIComponent(hit.title.replace(/ /g, "_"))}`;
    return {
      title: hit.title,
      url,
      extract,
      snippet: stripHtml(hit.snippet),
      thumbnail: page?.thumbnail?.source || null,
      type: "wikipedia",
      lang: code,
    };
  });

  // Strictly drop irrelevant matches (e.g. "Bill Gates" for "offline çalışan yapay zeka")
  return results.filter((item) => isRelevantWikiResult(query, item, code));
}

async function searchWikidata(query, langCode) {
  const code = wikiLang(langCode);
  const url = `https://www.wikidata.org/w/api.php?action=wbsearchentities&search=${encodeURIComponent(
    query
  )}&language=${code}&uselang=${code}&limit=4&format=json&origin=*`;
  const res = await fetch(url);
  if (!res.ok) return [];
  const data = await res.json();
  return (data?.search || []).map((item) => ({
    title: item.label || item.id,
    url: item.concepturi || `https://www.wikidata.org/wiki/${item.id}`,
    extract: item.description || "",
    snippet: item.description || "",
    thumbnail: null,
    type: "wikidata",
    lang: code,
  }));
}

async function searchStackOverflow(query, limit = 4) {
  const url = `https://api.stackexchange.com/2.3/search/excerpts?order=desc&sort=relevance&q=${encodeURIComponent(
    query
  )}&site=stackoverflow&pagesize=${limit}`;
  const res = await fetch(url);
  if (!res.ok) return [];
  const data = await res.json();
  return (data?.items || []).map((item) => ({
    title: stripHtml(item.title || "Stack Overflow"),
    url: item.question_id
      ? `https://stackoverflow.com/questions/${item.question_id}`
      : "https://stackoverflow.com",
    snippet: stripHtml(item.excerpt || item.body || "").slice(0, 220),
    score: item.score ?? 0,
    answered: Boolean(item.is_answered),
    tags: item.tags || [],
    type: "stackoverflow",
  }));
}

async function searchGitHubRepos(query, limit = 4) {
  const url = `https://api.github.com/search/repositories?q=${encodeURIComponent(
    query
  )}&sort=stars&order=desc&per_page=${limit}`;
  const res = await fetch(url);
  if (!res.ok) return [];
  const data = await res.json();
  return (data?.items || []).map((repo) => ({
    title: repo.full_name,
    url: repo.html_url,
    snippet: repo.description || "",
    stars: repo.stargazers_count ?? 0,
    language: repo.language || "",
    type: "github",
  }));
}

const RESEARCH_LABELS = {
  tr: {
    summary: "Araştırma Özeti",
    related: "İlgili Konular ve Bulgular",
    sources: "Kaynaklar",
    soTitle: "Stack Overflow Çözümleri",
    ghTitle: "Öne Çıkan GitHub Projeleri",
    wikiConcept: "Kavram Özeti",
    noResults: "Bu konuda doğrudan sonuç bulunamadı. Daha kısa veya farklı anahtar kelimelerle tekrar deneyebilirsin.",
    fallbackNote: "*(Seçili dilde sonuç bulunamadığı için İngilizce kaynaklardan araştırıldı.)*",
    stars: "yıldız",
    answered: "çözüldü",
  },
  en: {
    summary: "Research Summary",
    related: "Related Topics & Findings",
    sources: "Sources",
    soTitle: "Stack Overflow Discussions",
    ghTitle: "Top GitHub Repositories",
    wikiConcept: "Concept Overview",
    noResults: "No direct results were found for this query. Try shorter or different keywords.",
    fallbackNote: "*(No results in selected language — fetched from English sources.)*",
    stars: "stars",
    answered: "answered",
  },
  de: {
    summary: "Recherche-Zusammenfassung",
    related: "Verwandte Themen",
    sources: "Quellen",
    soTitle: "Stack Overflow Lösungen",
    ghTitle: "Top GitHub-Projekte",
    wikiConcept: "Überblick",
    noResults: "Keine direkten Ergebnisse gefunden. Bitte versuche kürzere Begriffe.",
    fallbackNote: "*(Aus englischen Quellen abgerufen.)*",
    stars: "Sterne",
    answered: "gelöst",
  },
  fr: {
    summary: "Résumé de recherche",
    related: "Sujets associés",
    sources: "Sources",
    soTitle: "Solutions Stack Overflow",
    ghTitle: "Projets GitHub populaires",
    wikiConcept: "Aperçu du concept",
    noResults: "Aucun résultat direct trouvé. Essayez des mots-clés plus courts.",
    fallbackNote: "*(Résultats récupérés en anglais.)*",
    stars: "étoiles",
    answered: "résolu",
  },
  es: {
    summary: "Resumen de investigación",
    related: "Temas relacionados",
    sources: "Fuentes",
    soTitle: "Soluciones en Stack Overflow",
    ghTitle: "Repositorios destacados de GitHub",
    wikiConcept: "Resumen del concepto",
    noResults: "No se encontraron resultados directos. Prueba con palabras clave más cortas.",
    fallbackNote: "*(Resultados obtenidos de fuentes en inglés.)*",
    stars: "estrellas",
    answered: "resuelto",
  },
};

function labelsFor(lang) {
  return RESEARCH_LABELS[lang] || RESEARCH_LABELS.en;
}

/**
 * Main zero-API internet research function.
 * Returns { text, sources, thumbnail }
 */
export async function researchTopic({ mode = "companion", query, lang = "tr" }) {
  const local = tryLocalIntent(query, lang);
  if (local) {
    await addTokenUsage(estimateTokens(query + local.text));
    return local;
  }

  const L = labelsFor(lang);
  const cleaned = cleanQuery(query);
  const code = wikiLang(lang);

  if (mode === "coding") {
    const codeQuery = toCodeSearchQuery(query);
    const skipWiki = isBuildOrCodeRequest(query);
    const [wikiRes, soRes, ghRes] = await Promise.allSettled([
      skipWiki
        ? Promise.resolve([])
        : searchWikipedia(cleaned, code, 4).then(async (rows) => {
            if (rows.length || code === "en") return rows;
            return searchWikipedia(codeQuery, "en", 4);
          }),
      searchStackOverflow(codeQuery, 4),
      searchGitHubRepos(codeQuery, 4),
    ]);

    const wiki = wikiRes.status === "fulfilled" ? wikiRes.value : [];
    const so = soRes.status === "fulfilled" ? soRes.value : [];
    const gh = ghRes.status === "fulfilled" ? ghRes.value : [];

    const sections = [];
    const sources = [];

    if (skipWiki) {
      sections.push(
        lang === "tr"
          ? "> **Bilgi:** Şu an canlı bir LLM sunucusuna bağlı olmadığım için sıfırdan özel kod üretmek yerine bu konuyla ilgili en alakalı açık kaynak projeleri ve tartışmaları getirdim. *(Yönetici Paneli → Motor & API üzerinden Lovable Backend URL veya bir API anahtarı bağlandığında doğrudan özel kod yazabilirim.)*"
          : "> **Note:** No live LLM backend is connected right now, so I fetched relevant open-source repos and discussions instead of generating custom code. *(Connect a backend URL or API key in Admin Panel → Engine & API for direct code generation.)*"
      );
    }

    if (wiki.length) {
      sections.push(`### ${L.wikiConcept}: ${wiki[0].title}\n${wiki[0].extract}`);
      wiki.forEach((w) => sources.push({ title: w.title, url: w.url, snippet: w.snippet, type: "wikipedia" }));
    }

    if (so.length) {
      const lines = so.map(
        (item) =>
          `- [${item.title}](${item.url})${item.answered ? ` · **${L.answered}**` : ""}\n  > ${item.snippet}`
      );
      sections.push(`### ${L.soTitle}\n${lines.join("\n")}`);
      so.forEach((s) => sources.push({ title: s.title, url: s.url, snippet: s.snippet, type: "stackoverflow" }));
    }

    if (gh.length) {
      const lines = gh.map(
        (repo) =>
          `- [${repo.title}](${repo.url}) (${repo.stars.toLocaleString()} ${L.stars}${repo.language ? ` · \`${repo.language}\`` : ""})${repo.snippet ? ` — ${repo.snippet}` : ""}`
      );
      sections.push(`### ${L.ghTitle}\n${lines.join("\n")}`);
      gh.forEach((g) => sources.push({ title: g.title, url: g.url, snippet: g.snippet, type: "github" }));
    }

    if (!sources.length) {
      return {
        text: skipWiki ? sections[0] + "\n\n" + L.noResults : L.noResults,
        sources: [],
        thumbnail: null,
      };
    }

    const text = sections.join("\n\n");
    await addTokenUsage(estimateTokens(query + text));
    return { text, sources: sources.slice(0, 8), thumbnail: wiki[0]?.thumbnail || null };
  }

  // Companion / General Internet Researcher mode
  let wikiResults = await searchWikipedia(cleaned, code, 4).catch(() => []);
  let usedFallback = false;

  if (!wikiResults.length && code !== "en") {
    wikiResults = await searchWikipedia(cleaned, "en", 4).catch(() => []);
    usedFallback = wikiResults.length > 0;
  }

  let wikidataResults = [];
  if (!wikiResults.length) {
    wikidataResults = await searchWikidata(cleaned, code).catch(() => []);
  }

  const allResults = wikiResults.length ? wikiResults : wikidataResults;
  if (!allResults.length) {
    return { text: L.noResults, sources: [], thumbnail: null };
  }

  const primary = allResults[0];
  const related = allResults.slice(1);
  const parts = [];

  if (usedFallback) parts.push(L.fallbackNote);

  parts.push(`## ${primary.title}\n${primary.extract || primary.snippet}`);

  if (related.length) {
    const bulletLines = related.map((item) => {
      const short = (item.extract || item.snippet || "").slice(0, 170);
      return `- **[${item.title}](${item.url})**: ${short}${short.length >= 170 ? "…" : ""}`;
    });
    parts.push(`### ${L.related}\n${bulletLines.join("\n")}`);
  }

  const sources = allResults.map((r) => ({
    title: r.title,
    url: r.url,
    snippet: (r.snippet || r.extract || "").slice(0, 160),
    type: r.type,
    thumbnail: r.thumbnail,
  }));

  const text = parts.join("\n\n");
  await addTokenUsage(estimateTokens(query + text));
  return {
    text,
    sources,
    thumbnail: primary.thumbnail || null,
    skippedLocal: false,
  };
}

/**
 * Fetches Wikipedia internal outgoing links for a given title so LoxAI can
 * discover genuinely related sub-topics to silently learn in the background.
 */
async function fetchWikipediaRelatedTitles(title, langCode, limit = 8) {
  const code = wikiLang(langCode);
  const url = `https://${code}.wikipedia.org/w/api.php?action=query&prop=links&plnamespace=0&pllimit=${Math.max(
    10,
    limit * 3
  )}&titles=${encodeURIComponent(title)}&format=json&origin=*`;
  const res = await fetch(url);
  if (!res.ok) return [];
  const data = await res.json();
  const pages = Object.values(data?.query?.pages || {});
  const links = pages[0]?.links || [];
  const ignorePattern = /^(liste|list of|kategori|category|dizin|index|sayfa|disambiguation|\d{4}|\d+)$/i;
  return links
    .map((l) => l.title)
    .filter((t) => t && t.length >= 3 && t.length <= 60 && !ignorePattern.test(t))
    .slice(0, limit * 2);
}

/**
 * Fetches short extracts for specific Wikipedia titles.
 */
async function fetchWikipediaExtractsByTitles(titles = [], langCode = "tr") {
  if (!titles.length) return [];
  const code = wikiLang(langCode);
  const url = `https://${code}.wikipedia.org/w/api.php?action=query&prop=extracts|info&exintro=1&explaintext=1&exsentences=4&inprop=url&titles=${encodeURIComponent(
    titles.join("|")
  )}&format=json&origin=*`;
  const res = await fetch(url);
  if (!res.ok) return [];
  const data = await res.json();
  const pages = Object.values(data?.query?.pages || {});
  return pages
    .filter((p) => !p.missing && p.extract && p.extract.trim().length > 40)
    .map((p) => ({
      title: p.title,
      url:
        p.fullurl ||
        `https://${code}.wikipedia.org/wiki/${encodeURIComponent(p.title.replace(/ /g, "_"))}`,
      extract: p.extract.trim(),
      snippet: p.extract.trim().slice(0, 200),
      type: "wikipedia",
      lang: code,
    }));
}

/**
 * Silent deep-research helper: discovers OTHER facts/sub-topics about `topic`
 * (strictly excluding `excludeTitles`) to save into LoxAI's Learning Memory.
 */
export async function researchRelatedTopics({
  topic,
  excludeTitles = [],
  mode = "companion",
  lang = "tr",
  limit = 3,
}) {
  const cleaned = cleanQuery(topic);
  if (!cleaned || cleaned.length < 2) return [];
  const code = wikiLang(lang);
  const excludeSet = new Set(excludeTitles.map((t) => String(t).toLocaleLowerCase(code).trim()));
  excludeSet.add(cleaned.toLocaleLowerCase(code).trim());

  const discoveries = [];

  try {
    // 1. Discover outgoing Wikipedia links from the primary title if available
    const seedTitle = excludeTitles[0] || cleaned;
    const candidateLinks = await fetchWikipediaRelatedTitles(seedTitle, code, limit + 3).catch(
      () => []
    );
    const filteredLinks = candidateLinks
      .filter((t) => !excludeSet.has(t.toLocaleLowerCase(code).trim()))
      .slice(0, limit + 2);

    if (filteredLinks.length) {
      const linkExtracts = await fetchWikipediaExtractsByTitles(filteredLinks, code).catch(
        () => []
      );
      for (const item of linkExtracts) {
        if (discoveries.length >= limit) break;
        const key = item.title.toLocaleLowerCase(code).trim();
        if (excludeSet.has(key)) continue;
        excludeSet.add(key);
        discoveries.push(item);
      }
    }

    // 2. Supplement with broader search results for related angles
    if (discoveries.length < limit) {
      const extraQuery =
        mode === "coding"
          ? `${cleaned} best practices architecture`
          : lang === "tr"
            ? `${cleaned} tarihçe kullanım alanları`
            : `${cleaned} history applications`;
      let wikiExtra = await searchWikipedia(extraQuery, code, 4).catch(() => []);
      if (!wikiExtra.length && code !== "en") {
        wikiExtra = await searchWikipedia(`${cleaned} applications`, "en", 4).catch(() => []);
      }
      for (const item of wikiExtra) {
        if (discoveries.length >= limit) break;
        const key = item.title.toLocaleLowerCase(code).trim();
        if (excludeSet.has(key) || !item.extract) continue;
        excludeSet.add(key);
        discoveries.push(item);
      }
    }

    // 3. In coding mode, also discover related GitHub repositories / SO insights silently
    if (mode === "coding" && discoveries.length < limit) {
      const [soRes, ghRes] = await Promise.allSettled([
        searchStackOverflow(`${cleaned} advanced`, 2),
        searchGitHubRepos(cleaned, 2),
      ]);
      const soItems = soRes.status === "fulfilled" ? soRes.value : [];
      const ghItems = ghRes.status === "fulfilled" ? ghRes.value : [];
      for (const s of soItems) {
        if (discoveries.length >= limit) break;
        const key = s.title.toLocaleLowerCase(code).trim();
        if (excludeSet.has(key) || !s.snippet) continue;
        excludeSet.add(key);
        discoveries.push({
          title: s.title,
          url: s.url,
          extract: s.snippet,
          snippet: s.snippet,
          type: "stackoverflow",
          lang: "en",
        });
      }
      for (const g of ghItems) {
        if (discoveries.length >= limit) break;
        const key = g.title.toLocaleLowerCase(code).trim();
        if (excludeSet.has(key) || !g.snippet) continue;
        excludeSet.add(key);
        discoveries.push({
          title: g.title,
          url: g.url,
          extract: `${g.title} (${g.language || "repo"}, ${g.stars} stars): ${g.snippet}`,
          snippet: g.snippet,
          type: "github",
          lang: "en",
        });
      }
    }
  } catch {
    // Silent background research should never throw to UI
  }

  return discoveries;
}
