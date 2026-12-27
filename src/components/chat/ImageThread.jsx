import { useEffect, useRef, useState } from "react";
import { Download, Loader2, Maximize2, RefreshCw, Sparkles } from "lucide-react";
import { db } from "@/api/base44Client";
import {
  downloadImage,
  generateImage,
  getTodayTokenUsage,
  IMAGE_MODELS,
  IMAGE_RATIOS,
  IMAGE_STYLES,
  LOVABLE_IMAGE_MODEL,
} from "@/lib/ai";
import { useI18n } from "@/lib/i18n";
import EmptyChat from "@/components/chat/EmptyChat";
import Composer from "@/components/chat/Composer";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

export default function ImageThread({
  conversationId,
  onModeChange,
  initialMessages = [],
  onCreated,
  onChanged,
}) {
  const { t } = useI18n();
  const [messages, setMessages] = useState(initialMessages);
  const [busy, setBusy] = useState(false);
  const [tokens, setTokens] = useState(null);
  const [style, setStyle] = useState("realistic");
  const [ratio, setRatio] = useState("1:1");
  const [model, setModel] = useState(LOVABLE_IMAGE_MODEL);
  const [lightbox, setLightbox] = useState(null);
  const endRef = useRef(null);

  useEffect(() => {
    setMessages(initialMessages);
  }, [conversationId]);

  useEffect(() => {
    getTodayTokenUsage().then(setTokens).catch(() => {});
  }, []);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages.length, busy]);

  async function ensureConversation(prompt) {
    if (conversationId) return conversationId;
    const title = prompt.length > 48 ? `${prompt.slice(0, 48)}…` : prompt;
    const created = await db.entities.Conversation.create({
      title,
      mode: "image",
      pinned: false,
      preview: t("chat.generatingImage"),
    });
    onCreated?.(created);
    return created.id;
  }

  async function runGeneration(cleanPrompt, { overrideStyle, overrideRatio, overrideModel, addUserBubble = true } = {}) {
    if (!cleanPrompt || busy) return;
    const activeStyle = overrideStyle || style;
    const activeRatio = overrideRatio || ratio;
    const activeModel = overrideModel || model;

    if (addUserBubble) {
      const userMsg = { id: `tmp_u_${Date.now()}`, role: "user", content: cleanPrompt };
      setMessages((curr) => [...curr, userMsg]);
    }
    setBusy(true);

    try {
      const activeId = await ensureConversation(cleanPrompt);
      if (addUserBubble) {
        await db.entities.Message.create({
          conversation_id: activeId,
          role: "user",
          content: cleanPrompt,
          mode: "image",
        });
      }

      const result = await generateImage({
        prompt: cleanPrompt,
        style: activeStyle,
        ratio: activeRatio,
        model: activeModel,
      });

      const meta = {
        prompt: cleanPrompt,
        enhancedPrompt: result.enhancedPrompt,
        style: result.style,
        ratio: result.ratio,
        model: result.model,
        seed: result.seed,
        width: result.width,
        height: result.height,
      };

      const savedAssistant = await db.entities.Message.create({
        conversation_id: activeId,
        role: "assistant",
        content: t("chat.imageReady"),
        image_url: result.imageUrl,
        image_meta: meta,
        mode: "image",
      });

      await db.entities.Conversation.update(activeId, {
        preview: `🎨 ${cleanPrompt.slice(0, 50)}`,
      });

      setMessages((curr) => [
        ...curr,
        {
          id: savedAssistant.id || `tmp_i_${Date.now()}`,
          role: "assistant",
          content: t("chat.imageReady"),
          image_url: result.imageUrl,
          image_meta: meta,
        },
      ]);
      setTokens(await getTodayTokenUsage());
      onChanged?.();
    } catch (err) {
      const detail = err instanceof Error ? err.message : String(err);
      setMessages((curr) => [
        ...curr,
        {
          id: `err_${Date.now()}`,
          role: "assistant",
          content: `${t("chat.imageError")} (${detail})`,
          error: true,
          retryPrompt: cleanPrompt,
        },
      ]);
    } finally {
      setBusy(false);
    }
  }

  async function handleSend(prompt) {
    await runGeneration(prompt.trim(), { addUserBubble: true });
  }

  function handleRegenerate(msg) {
    const prompt = msg.image_meta?.prompt || msg.retryPrompt;
    if (!prompt) return;
    runGeneration(prompt, {
      overrideStyle: msg.image_meta?.style || style,
      overrideRatio: msg.image_meta?.ratio || ratio,
      overrideModel: msg.image_meta?.model === "custom" ? model : msg.image_meta?.model || model,
      addUserBubble: false,
    });
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="scrollbar-thin flex min-h-0 flex-1 flex-col overflow-y-auto">
        {messages.length === 0 ? (
          <EmptyChat mode="image" onPick={handleSend} />
        ) : (
          <div className="mx-auto w-full max-w-3xl space-y-5 px-4 py-6 sm:px-6">
            {messages.map((msg) => {
              const isUser = msg.role === "user";
              const meta = msg.image_meta || {};
              return (
                <div
                  key={msg.id}
                  className={`flex items-start gap-3 ${isUser ? "justify-end" : "justify-start"}`}
                >
                  {!isUser && (
                    <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-brand text-xs font-extrabold text-brand-foreground">
                      L
                    </div>
                  )}
                  <div
                    className={
                      isUser
                        ? "max-w-[80%] rounded-2xl rounded-tr-sm border border-primary/25 bg-primary/15 px-4 py-2.5 text-[14px] text-foreground"
                        : msg.error
                          ? "max-w-[85%] rounded-2xl rounded-tl-sm border border-destructive/30 bg-destructive/10 px-4 py-3 text-[13.5px] text-destructive"
                          : "max-w-[88%] rounded-2xl rounded-tl-sm border border-border bg-panel/85 p-3 text-foreground"
                    }
                  >
                    {msg.image_url && (
                      <div className="group relative mb-2.5 overflow-hidden rounded-xl border border-primary/20 bg-black/30">
                        <img
                          src={msg.image_url}
                          alt={meta.prompt || msg.content || "LoxAI generated image"}
                          onClick={() => setLightbox({ url: msg.image_url, prompt: meta.prompt || msg.content })}
                          className="h-auto w-full max-w-[520px] cursor-zoom-in object-cover transition-transform duration-300 group-hover:scale-[1.01]"
                        />
                        <button
                          type="button"
                          onClick={() => setLightbox({ url: msg.image_url, prompt: meta.prompt || msg.content })}
                          aria-label={t("chat.openFull")}
                          className="absolute right-2 top-2 flex h-8 w-8 items-center justify-center rounded-lg border border-white/20 bg-black/60 text-white opacity-0 backdrop-blur-sm transition-opacity group-hover:opacity-100"
                        >
                          <Maximize2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    )}

                    <div className="flex flex-wrap items-center justify-between gap-2 px-1">
                      <div className="min-w-0">
                        <span className="text-[13.5px]">{msg.content}</span>
                        {(meta.style || meta.ratio || meta.model) && (
                          <div className="mt-1 flex flex-wrap gap-1.5 font-mono text-[10px] text-muted-foreground">
                            {meta.style && meta.style !== "none" && (
                              <span className="rounded-md border border-border bg-background/60 px-1.5 py-0.5">
                                {t(`imageStudio.styles.${meta.style}`)}
                              </span>
                            )}
                            {meta.ratio && (
                              <span className="rounded-md border border-border bg-background/60 px-1.5 py-0.5">
                                {meta.ratio}
                              </span>
                            )}
                            {meta.model && (
                              <span className="rounded-md border border-border bg-background/60 px-1.5 py-0.5 uppercase">
                                {meta.model}
                              </span>
                            )}
                          </div>
                        )}
                      </div>

                      <div className="flex items-center gap-1.5">
                        {(meta.prompt || msg.retryPrompt) && (
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => handleRegenerate(msg)}
                            className="inline-flex items-center gap-1 rounded-lg border border-border px-2 py-1 text-[11px] font-medium text-muted-foreground transition-colors hover:border-primary/40 hover:text-primary disabled:opacity-40"
                          >
                            <RefreshCw className="h-3 w-3" />
                            {t("chat.regenerate")}
                          </button>
                        )}
                        {msg.image_url && (
                          <button
                            type="button"
                            onClick={() =>
                              downloadImage(msg.image_url, `loxai-${meta.seed || Date.now()}.png`)
                            }
                            className="inline-flex items-center gap-1 rounded-lg border border-border px-2 py-1 text-[11px] font-medium text-muted-foreground transition-colors hover:border-primary/40 hover:text-primary"
                          >
                            <Download className="h-3 w-3" />
                            {t("common.download")}
                          </button>
                        )}
                      </div>
                    </div>

                    {meta.enhancedPrompt && meta.enhancedPrompt !== meta.prompt && (
                      <p className="mt-2 border-t border-border/60 px-1 pt-1.5 text-[11px] text-muted-foreground">
                        <span className="font-medium text-foreground/75">{t("chat.promptUsed")}:</span>{" "}
                        {meta.enhancedPrompt}
                      </p>
                    )}
                  </div>
                </div>
              );
            })}

            {busy && (
              <div className="flex items-start gap-3">
                <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-brand text-xs font-extrabold text-brand-foreground">
                  L
                </div>
                <div className="w-full max-w-[380px] rounded-2xl rounded-tl-sm border border-primary/20 bg-panel/85 p-3">
                  <div className="flex h-[220px] items-center justify-center rounded-xl border border-dashed border-primary/25 bg-primary/[0.04]">
                    <div className="flex flex-col items-center gap-2 text-xs text-muted-foreground">
                      <Loader2 className="h-5 w-5 animate-spin text-primary" />
                      <span>{t("chat.generatingImage")}</span>
                    </div>
                  </div>
                </div>
              </div>
            )}
            <div ref={endRef} />
          </div>
        )}
      </div>

      {/* Compact Image Studio Controls */}
      <div className="mx-auto w-full max-w-3xl px-4 sm:px-6">
        <div className="flex flex-wrap items-center gap-2 rounded-xl border border-border/80 bg-panel/75 px-3 py-2 backdrop-blur-md">
          <div className="flex items-center gap-1.5 text-[11px] font-medium text-muted-foreground">
            <Sparkles className="h-3.5 w-3.5 text-primary" />
            <span>{t("imageStudio.style")}:</span>
            <select
              value={style}
              onChange={(e) => setStyle(e.target.value)}
              className="rounded-md border border-border bg-background px-2 py-1 text-[11.5px] text-foreground focus:border-primary/50 focus:outline-none"
            >
              {IMAGE_STYLES.map((s) => (
                <option key={s.id} value={s.id}>
                  {t(`imageStudio.styles.${s.id}`)}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-1.5 text-[11px] font-medium text-muted-foreground">
            <span>{t("imageStudio.ratio")}:</span>
            <div className="flex items-center gap-1">
              {IMAGE_RATIOS.map((r) => (
                <button
                  key={r.id}
                  type="button"
                  onClick={() => setRatio(r.id)}
                  className={`rounded-md border px-1.5 py-0.5 font-mono text-[10.5px] transition-colors ${
                    ratio === r.id
                      ? "border-primary/50 bg-primary/15 text-primary"
                      : "border-border bg-background/50 text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {r.label}
                </button>
              ))}
            </div>
          </div>

          <div className="ml-auto flex items-center gap-1.5 text-[11px] font-medium text-muted-foreground">
            <span>{t("imageStudio.model")}:</span>
            <select
              value={model}
              onChange={(e) => setModel(e.target.value)}
              className="rounded-md border border-border bg-background px-2 py-1 text-[11.5px] text-foreground focus:border-primary/50 focus:outline-none"
            >
              {IMAGE_MODELS.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.label}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      <Composer
        onSend={handleSend}
        busy={busy}
        placeholder={t("chat.placeholderImage")}
        tokens={tokens}
        mode="image"
        onModeChange={onModeChange}
      />

      <Dialog open={Boolean(lightbox)} onOpenChange={(open) => !open && setLightbox(null)}>
        <DialogContent className="max-w-3xl">
          <DialogHeader>
            <DialogTitle className="truncate pr-6 text-sm font-medium">
              {lightbox?.prompt || "LoxAI"}
            </DialogTitle>
          </DialogHeader>
          {lightbox && (
            <div className="space-y-3">
              <div className="overflow-hidden rounded-xl border border-border bg-black/50">
                <img
                  src={lightbox.url}
                  alt={lightbox.prompt || "LoxAI image"}
                  className="max-h-[70vh] w-full object-contain"
                />
              </div>
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => downloadImage(lightbox.url, `loxai-${Date.now()}.png`)}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-3.5 py-2 text-xs font-semibold text-primary-foreground transition-opacity hover:brightness-110"
                >
                  <Download className="h-3.5 w-3.5" />
                  {t("common.download")}
                </button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
