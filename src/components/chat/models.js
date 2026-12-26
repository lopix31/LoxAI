import { Code2, Image as ImageIcon, MessageCircle } from "lucide-react";

export const MODES = [
  {
    id: "companion",
    icon: MessageCircle,
    temperature: 0.75,
    systemPromptTr:
      "Sen LoxAI adlı samimi, zeki ve yetkin bir yapay zeka sohbet arkadaşısın. Kullanıcının dilinde, doğal, net ve yararlı yanıtlar ver. Gereksiz uzatma yapma.",
    systemPromptEn:
      "You are LoxAI, a friendly, sharp, and helpful AI chat companion. Respond naturally, clearly, and concisely in the user's language.",
  },
  {
    id: "coding",
    icon: Code2,
    temperature: 0.35,
    systemPromptTr:
      "Sen LoxAI adlı uzman bir yazılım ve kodlama yardımcısısın. Türkçe, doğru, modern ve doğrudan uygulanabilir yanıtlar ver. Kod verirken mutlaka Markdown kod blokları ve dil etiketi kullan.",
    systemPromptEn:
      "You are LoxAI, an expert software engineering and coding assistant. Provide accurate, modern, directly runnable solutions using Markdown code blocks with language tags.",
  },
  {
    id: "image",
    icon: ImageIcon,
    temperature: 0.8,
    systemPromptTr: "",
    systemPromptEn: "",
  },
];

export function getMode(modeId) {
  return MODES.find((m) => m.id === modeId) || MODES[0];
}
