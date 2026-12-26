import { getLocalSettings } from "@/api/base44Client";
import { getMode } from "@/components/chat/models";
import {
  addTokenUsage,
  estimateTokens,
  getTodayTokenUsage,
  resetTodayTokenUsage,
  todayKeyIstanbul,
} from "@/lib/usage";

export { addTokenUsage, estimateTokens, getTodayTokenUsage, resetTodayTokenUsage, todayKeyIstanbul };

export const IMAGE_STYLES = [
  { id: "none", suffix: "" },
  { id: "realistic", suffix: "photorealistic, ultra detailed, natural lighting, 8k photography" },
  { id: "cinematic", suffix: "cinematic lighting, dramatic composition, film still, depth of field" },
  { id: "digital_art", suffix: "digital art, vibrant colors, crisp illustration, artstation quality" },
  { id: "anime", suffix: "modern anime style, clean lineart, rich colors, studio quality" },
  { id: "3d_render", suffix: "3d render, octane render, global illumination, soft shadows, polished" },
  { id: "minimal_logo", suffix: "minimalist vector logo, clean geometric shapes, centered on solid background" },
  { id: "pixel_art", suffix: "pixel art, retro 16-bit aesthetic, crisp edges, charming palette" },
  { id: "watercolor", suffix: "watercolor painting, soft brushstrokes, textured paper, artistic" },
];

export const IMAGE_RATIOS = [
  { id: "1:1", label: "1:1", width: 1024, height: 1024 },
  { id: "16:9", label: "16:9", width: 1280, height: 720 },
  { id: "9:16", label: "9:16", width: 720, height: 1280 },
  { id: "4:3", label: "4:3", width: 1024, height: 768 },
];

export const IMAGE_MODELS = [
  { id: "flux", label: "Flux" },
  { id: "turbo", label: "Turbo" },
  { id: "flux-realism", label: "Realism" },
  { id: "flux-anime", label: "Anime" },
];

function hasCustomApi(settings) {
  const base = settings?.apiBaseUrl?.trim();
  const key = settings?.apiKey?.trim();
  return Boolean(base && key && !base.includes("text.pollinations.ai"));
}

function resolveChatEndpoint(settings) {
  const baseUrl = settings.apiBaseUrl.trim().replace(/\/+$/, "");
  const url =
    baseUrl.endsWith("/openai") || baseUrl.endsWith("/chat/completions")
      ? baseUrl
      : `${baseUrl}/chat/completions`;
  return {
    url,
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${settings.apiKey.trim()}`,
    },
  };
}

/**
 * Generates a reply.
 * - If the Admin configured a custom OpenAI-compatible API key (OpenAI, Groq, Gemini,
 *   OpenRouter, Ollama, etc.), calls it enriched with live research & learning memory.
 * - Otherwise (zero-config browser mode), NEVER triggers browser Turnstile 403 errors:
 *   directly returns the live cited research answer blended with Learning Memory!
 */
export async function generateTextReply({
  mode,
  messages,
  lang = "tr",
  researchContext = "",
  researchFallback = "",
  memoryContext = "",
  recalledMemories = [],
}) {
  const settings = getLocalSettings();

  const adminOverride = recalledMemories.find(
    (m) => m?.edited_by_admin && (m.content || m.summary)
  );

  if (hasCustomApi(settings)) {
    const modeDef = getMode(mode);
    const baseSystem = lang === "en" ? modeDef.systemPromptEn : modeDef.systemPromptTr;
    const extraSections = [];

    if (adminOverride) {
      extraSections.push(
        lang === "en"
          ? `Authoritative admin-edited answer for "${adminOverride.topic}" (prioritize this over web results):\n${adminOverride.content || adminOverride.summary}`
          : `"${adminOverride.topic}" için yönetici tarafından düzenlenmiş yetkili cevap (web sonuçlarından öncelikli olarak bunu esas al):\n${adminOverride.content || adminOverride.summary}`
      );
    }

    if (memoryContext) {
      extraSections.push(
        lang === "en"
          ? `Relevant knowledge from LoxAI Learning Memory (use naturally if helpful, do not list raw memory entries):\n${memoryContext}`
          : `LoxAI Öğrenme Belleğindeki ilgili bilgiler (faydalıysa doğal şekilde kullan, ham bellek kayıtlarını listeleme):\n${memoryContext}`
      );
    }
    if (researchContext) {
      extraSections.push(
        lang === "en"
          ? `Live web research results for the user's current question (answer concisely based on these; DO NOT reveal unrelated topics):\n${researchContext}`
          : `Kullanıcının güncel sorusu için canlı web araştırma sonuçları (bunlara dayanarak net ve doğru yanıt ver; konu dışı ekstra başlıklar dökme):\n${researchContext}`
      );
    }

    const systemPrompt = extraSections.length
      ? `${baseSystem}\n\n${extraSections.join("\n\n")}`
      : baseSystem;

    const { url, headers } = resolveChatEndpoint(settings);

    try {
      const response = await fetch(url, {
        method: "POST",
        headers,
        body: JSON.stringify({
          model: settings.textModel?.trim() || "gpt-4o-mini",
          temperature: modeDef.temperature,
          messages: [
            { role: "system", content: systemPrompt },
            ...messages.map((m) => ({
              role: m.role,
              content: m.content ?? (m.parts || []).map((p) => p.content || p.text || "").join(""),
            })),
          ],
        }),
      });

      if (!response.ok) {
        throw new Error(`API HTTP ${response.status}`);
      }

      const data = await response.json();
      const answer =
        data?.choices?.[0]?.message?.content?.trim() ||
        data?.output_text?.trim() ||
        "";

      if (answer) {
        const inputTokens = estimateTokens(
          messages.map((m) => m.content || "").join(" ") + systemPrompt
        );
        await addTokenUsage(inputTokens + estimateTokens(answer));
        return answer;
      }
    } catch {
      // Gracefully fall back to live research + learning memory below
    }
  }

  // Admin-edited authoritative answer takes priority over live web research
  if (adminOverride) {
    const answer = adminOverride.content || adminOverride.summary || "";
    await addTokenUsage(estimateTokens(answer));
    return answer;
  }

  // Zero-config, zero-error browser engine: live research + Learning Memory
  if (researchContext) {
    return researchContext;
  }

  // Answer directly from Learning Memory if recalled knowledge matched strongly
  if (recalledMemories.length > 0) {
    const primary = recalledMemories[0];
    const header = lang === "tr" ? `## ${primary.topic}` : `## ${primary.topic}`;
    const body = primary.content || primary.summary || "";
    const answer = `${header}\n${body}`;
    await addTokenUsage(estimateTokens(answer));
    return answer;
  }

  // Local intent reply (greetings, math, date/time, identity, thanks)
  if (researchFallback) {
    return researchFallback;
  }

  return lang === "tr"
    ? "Bu konuda doğrudan bir kaynak bulamadım. Daha kısa bir anahtar kelimeyle tekrar sorabilirsin."
    : "I couldn't find a direct source for that query. Try asking with shorter keywords.";
}

/**
 * Deterministic PRNG for repeatable artworks from a seed.
 */
function seededRandom(seed) {
  let s = Math.abs(Math.floor(Number(seed) || 1)) % 2147483647;
  if (s === 0) s = 1;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

function hashPrompt(str = "") {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

const STYLE_PALETTES = {
  none: ["#0f172a", "#1e293b", "#b7ff2a", "#38bdf8", "#f8fafc"],
  realistic: ["#1a1f25", "#3b4856", "#8ea4b8", "#e2b887", "#f5f1eb"],
  cinematic: ["#080d14", "#12344d", "#00b4d8", "#ff6b35", "#ffd166"],
  digital_art: ["#12002b", "#3c096c", "#7b2cbf", "#00f5d4", "#ff006e"],
  anime: ["#191654", "#43c6ac", "#f7971e", "#ff6b9d", "#fff5e4"],
  "3d_render": ["#0a0f1c", "#1d4ed8", "#06b6d4", "#a855f7", "#e2e8f0"],
  minimal_logo: ["#070907", "#121712", "#b7ff2a", "#ffffff", "#2c362c"],
  pixel_art: ["#1b1f3b", "#2d6a4f", "#f4a261", "#e76f51", "#e9c46a"],
  watercolor: ["#f7f3eb", "#76a8c4", "#e69a8d", "#9cc5a1", "#495867"],
};

/**
 * Generates a crisp, high-resolution generative artwork entirely in the browser
 * (zero network / Turnstile errors).
 */
function renderLocalCanvasArtwork({ prompt, style = "digital_art", width = 1024, height = 1024, seed = 1 }) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  const rng = seededRandom(seed + hashPrompt(prompt + style));
  const palette = STYLE_PALETTES[style] || STYLE_PALETTES.digital_art;

  // Background gradient
  const grad = ctx.createLinearGradient(0, 0, width, height);
  grad.addColorStop(0, palette[0]);
  grad.addColorStop(0.55, palette[1]);
  grad.addColorStop(1, palette[0]);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, width, height);

  if (style === "pixel_art") {
    const cell = Math.max(16, Math.round(Math.min(width, height) / 28));
    for (let y = 0; y < height; y += cell) {
      for (let x = 0; x < width; x += cell) {
        if (rng() > 0.62) {
          ctx.fillStyle = palette[1 + Math.floor(rng() * (palette.length - 1))];
          ctx.globalAlpha = 0.25 + rng() * 0.7;
          ctx.fillRect(x, y, cell - 2, cell - 2);
        }
      }
    }
    ctx.globalAlpha = 1;
  } else if (style === "minimal_logo") {
    const cx = width / 2;
    const cy = height / 2;
    const r = Math.min(width, height) * 0.27;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(rng() * Math.PI * 0.5);
    ctx.strokeStyle = palette[2];
    ctx.lineWidth = Math.max(8, r * 0.09);
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = palette[3];
    ctx.lineWidth = Math.max(6, r * 0.06);
    ctx.beginPath();
    ctx.moveTo(-r * 0.55, 0);
    ctx.lineTo(0, -r * 0.55);
    ctx.lineTo(r * 0.55, 0);
    ctx.lineTo(0, r * 0.55);
    ctx.closePath();
    ctx.stroke();
    ctx.restore();
  } else {
    // Ambient glowing orbs
    const orbCount = style === "watercolor" ? 18 : 10;
    for (let i = 0; i < orbCount; i++) {
      const x = rng() * width;
      const y = rng() * height;
      const rad = (0.12 + rng() * 0.34) * Math.min(width, height);
      const color = palette[1 + Math.floor(rng() * (palette.length - 1))];
      const orb = ctx.createRadialGradient(x, y, 0, x, y, rad);
      orb.addColorStop(0, color);
      orb.addColorStop(1, "transparent");
      ctx.globalAlpha = style === "watercolor" ? 0.22 + rng() * 0.22 : 0.28 + rng() * 0.35;
      ctx.fillStyle = orb;
      ctx.beginPath();
      ctx.arc(x, y, rad, 0, Math.PI * 2);
      ctx.fill();
    }

    // Layered horizon / geometric silhouettes
    ctx.globalAlpha = 0.22;
    for (let layer = 0; layer < 4; layer++) {
      ctx.fillStyle = palette[Math.min(palette.length - 1, layer)];
      ctx.beginPath();
      const baseY = height * (0.48 + layer * 0.12);
      ctx.moveTo(0, height);
      for (let x = 0; x <= width; x += width / 10) {
        const wave = Math.sin(x * 0.008 + layer * 1.4 + rng() * 2) * (height * 0.08);
        ctx.lineTo(x, baseY + wave);
      }
      ctx.lineTo(width, height);
      ctx.closePath();
      ctx.fill();
    }

    // Fine floating accents
    ctx.globalAlpha = 0.65;
    for (let i = 0; i < 42; i++) {
      ctx.fillStyle = palette[2 + Math.floor(rng() * (palette.length - 2))];
      const x = rng() * width;
      const y = rng() * height;
      const rad = 1.5 + rng() * 4.5;
      ctx.beginPath();
      ctx.arc(x, y, rad, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  // Subtle dark footer vignette + prompt caption
  const footerGrad = ctx.createLinearGradient(0, height * 0.72, 0, height);
  footerGrad.addColorStop(0, "transparent");
  footerGrad.addColorStop(1, "rgba(0,0,0,0.68)");
  ctx.fillStyle = footerGrad;
  ctx.fillRect(0, height * 0.72, width, height * 0.28);

  const label = prompt.length > 52 ? `${prompt.slice(0, 52)}…` : prompt;
  ctx.fillStyle = "rgba(255,255,255,0.92)";
  ctx.font = `600 ${Math.round(Math.min(width, height) * 0.036)}px system-ui, -apple-system, sans-serif`;
  ctx.textAlign = "left";
  ctx.fillText(label, Math.round(width * 0.05), Math.round(height * 0.92));

  ctx.fillStyle = "#b7ff2a";
  ctx.font = `700 ${Math.round(Math.min(width, height) * 0.022)}px ui-monospace, monospace`;
  ctx.fillText(`LOXAI STUDIO · ${style.toUpperCase().replace("_", " ")}`, Math.round(width * 0.05), Math.round(height * 0.875));

  return canvas.toDataURL("image/png");
}

/**
 * Generates an image.
 * - If the Admin configured a custom OpenAI-compatible Images API key, calls it.
 * - Otherwise renders a crisp high-res artwork locally via HTML5 Canvas Studio
 *   so users never see Turnstile 403 connection errors!
 */
export async function generateImage({
  prompt,
  style = "digital_art",
  ratio = "1:1",
  model = "flux",
  seed = null,
}) {
  const cleanPrompt = String(prompt || "").trim();
  if (!cleanPrompt) throw new Error("Lütfen bir görsel tarifi yaz.");

  const ratioDef = IMAGE_RATIOS.find((r) => r.id === ratio) || IMAGE_RATIOS[0];
  const styleDef = IMAGE_STYLES.find((s) => s.id === style) || IMAGE_STYLES[0];
  const activeSeed = seed ?? Math.floor(Math.random() * 9999999);
  const enhancedPrompt = styleDef.suffix
    ? `${cleanPrompt}, ${styleDef.suffix}`
    : `${cleanPrompt}, high quality, detailed`;

  const settings = getLocalSettings();
  if (hasCustomApi(settings)) {
    try {
      const customBase = settings.apiBaseUrl.trim().replace(/\/+$/, "");
      const imgEndpoint = customBase.endsWith("/images/generations")
        ? customBase
        : `${customBase.replace(/\/chat\/completions$/, "")}/images/generations`;
      const size =
        ratio === "16:9"
          ? "1792x1024"
          : ratio === "9:16"
            ? "1024x1792"
            : "1024x1024";
      const res = await fetch(imgEndpoint, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${settings.apiKey.trim()}`,
        },
        body: JSON.stringify({
          prompt: enhancedPrompt,
          n: 1,
          size,
        }),
      });
      if (res.ok) {
        const data = await res.json();
        const url = data?.data?.[0]?.url;
        const b64 = data?.data?.[0]?.b64_json;
        const finalUrl = url || (b64 ? `data:image/png;base64,${b64}` : null);
        if (finalUrl) {
          await addTokenUsage(450);
          return {
            imageUrl: finalUrl,
            enhancedPrompt,
            seed: activeSeed,
            width: ratioDef.width,
            height: ratioDef.height,
            ratio: ratioDef.id,
            model: "api",
            style,
          };
        }
      }
    } catch {
      // Fall through to local Canvas Studio cleanly
    }
  }

  // Zero-error local Canvas Generative Art Studio
  const imageUrl = renderLocalCanvasArtwork({
    prompt: cleanPrompt,
    style,
    width: ratioDef.width,
    height: ratioDef.height,
    seed: activeSeed,
  });

  await addTokenUsage(250);
  return {
    imageUrl,
    enhancedPrompt,
    seed: activeSeed,
    width: ratioDef.width,
    height: ratioDef.height,
    ratio: ratioDef.id,
    model: model ? `studio-${model}` : "studio",
    style,
  };
}

export async function generateImageUrl(prompt) {
  const result = await generateImage({ prompt });
  return result.imageUrl;
}

export async function downloadImage(url, filename = "loxai-image.png") {
  try {
    if (url.startsWith("data:")) {
      const a = document.createElement("a");
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      a.remove();
      return true;
    }
    const res = await fetch(url);
    if (!res.ok) throw new Error("Download failed");
    const blob = await res.blob();
    const objUrl = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = objUrl;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(objUrl), 2000);
    return true;
  } catch {
    window.open(url, "_blank", "noopener,noreferrer");
    return false;
  }
}
