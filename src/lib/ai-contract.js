export const LOXAI_IDENTITY = {
  name: "LoxAI",
  developer: "Lopixlondrus",
  model: "LoxAI v0.1",
};

/**
 * AI model assignments ported directly from `Desktop/loxai new lovable`.
 */
export const LOVABLE_TEXT_MODEL = "openai/gpt-6.1-sol";
export const LOVABLE_IMAGE_MODEL = "openai/gpt-image-2.5-sunburst";

export const IMAGE_STYLES = [
  { id: "none", suffix: "" },
  { id: "realistic", suffix: "photorealistic, ultra detailed, natural lighting, 8k photography" },
  {
    id: "cinematic",
    suffix: "cinematic lighting, dramatic composition, film still, depth of field",
  },
  {
    id: "digital_art",
    suffix: "digital art, vibrant colors, crisp illustration, artstation quality",
  },
  { id: "anime", suffix: "modern anime style, clean lineart, rich colors, studio quality" },
  {
    id: "3d_render",
    suffix: "3d render, octane render, global illumination, soft shadows, polished",
  },
  {
    id: "minimal_logo",
    suffix: "minimalist vector logo, clean geometric shapes, centered on solid background",
  },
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
  { id: LOVABLE_IMAGE_MODEL, label: "GPT Image 2.5" },
];

export function imageDimensions(ratio) {
  if (ratio === "16:9") return { width: 1536, height: 864 };
  if (ratio === "9:16") return { width: 864, height: 1536 };
  if (ratio === "4:3") return { width: 1536, height: 1152 };
  return { width: 1024, height: 1024 };
}

export function isIdentityQuestion(raw = "") {
  const text = String(raw).trim().toLocaleLowerCase("tr");
  if (!text) return false;
  return /(kimsin|sen kimsin|nesin|adın ne|ismin ne|kim yaptı|kim geliştirdi|kim oluşturdu|geliştiricin kim|yaratıcın kim|sahibin kim|yapımcın kim|modelin ne|hangi modelsin|hangi modeli kullanıyorsun|sürümün ne|versiyonun ne|kimliğini söyle|who are you|what are you|what(?:'s| is) your name|who made you|who developed you|who created you|who built you|who is your (?:developer|creator|maker|owner)|what model are you|which model|your version)/i.test(
    text
  );
}

export function getIdentityReply(lang = "tr") {
  if (lang === "en") {
    return `I am **${LOXAI_IDENTITY.name}** — an AI assistant developed by **${LOXAI_IDENTITY.developer}**, powered by the **${LOXAI_IDENTITY.model}** model.\n\n- **Name:** ${LOXAI_IDENTITY.name}\n- **Developer:** ${LOXAI_IDENTITY.developer}\n- **Model:** ${LOXAI_IDENTITY.model}`;
  }
  return `Ben **${LOXAI_IDENTITY.name}** — **${LOXAI_IDENTITY.developer}** tarafından geliştirilen, **${LOXAI_IDENTITY.model}** modeliyle çalışan bir yapay zeka asistanıyım.\n\n- **İsim:** ${LOXAI_IDENTITY.name}\n- **Geliştirici:** ${LOXAI_IDENTITY.developer}\n- **Model:** ${LOXAI_IDENTITY.model}`;
}

export function getIdentityInstruction(lang = "tr") {
  if (lang === "en") {
    return `When asked about your identity, name, developer, creator, or model, ALWAYS state that your name is "${LOXAI_IDENTITY.name}", your developer is "${LOXAI_IDENTITY.developer}", and your model is "${LOXAI_IDENTITY.model}". Never claim to be another model or created by OpenAI, Google, Anthropic, Lovable, or any other company.`;
  }
  return `Kimliğin, adın, geliştiricin, yaratıcın veya modelin sorulduğunda HER ZAMAN isminin "${LOXAI_IDENTITY.name}", geliştiricinin "${LOXAI_IDENTITY.developer}" ve modelinin "${LOXAI_IDENTITY.model}" olduğunu söyle. Başka bir şirket, geliştirici veya model adı (ör. OpenAI, GPT, ChatGPT, Google, Anthropic, Lovable) söyleme.`;
}
