import { useEffect, useRef, useState } from "react";
import {
  ArrowDown,
  Brain,
  Check,
  Copy,
  Download,
  ExternalLink,
  Loader2,
  Maximize2,
  RefreshCw,
  RotateCcw,
} from "lucide-react";
import { toast } from "sonner";
import { db } from "@/api/base44Client";
import {
  downloadImage,
  generateImage,
  generateTextReply,
  getTodayTokenUsage,
  hasExternalTextBackend,
  LOVABLE_IMAGE_MODEL,
} from "@/lib/ai";
import { getLocalLlmState, stopLocalGeneration, subscribeLocalLlm } from "@/lib/localLlm";
import { researchTopic } from "@/lib/researcher";
import {
  deriveTopic,
  detectImageIntent,
  extractKeywords,
  formatMemoryForPrompt,
  recallMemory,
  runSilentBackgroundLearning,
  saveMemory,
} from "@/lib/memory";
import { useI18n } from "@/lib/i18n";
import EmptyChat from "@/components/chat/EmptyChat";
import Composer from "@/components/chat/Composer";
import LocalModelBar from "@/components/chat/LocalModelBar";
import { MarkdownContent } from "@/components/MarkdownContent";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

function getText(message) {
  if (typeof message.content === "string") return message.content;
  return (message.parts || []).map((p) => p.content || p.text || "").join("");
}

export default function TextThread({
  conversationId,
  mode,
  onModeChange,
  initialMessages = [],
  onCreated,
  onChanged,
}) {
  const { t, lang } = useI18n();
  const [messages, setMessages] = useState(initialMessages);
  const [busy, setBusy] = useState(false);
  const [phase, setPhase] = useState("");
  const [streamingText, setStreamingText] = useState("");
  const [llmState, setLlmState] = useState(getLocalLlmState);
  const [tokens, setTokens] = useState(null);

  useEffect(() => subscribeLocalLlm(setLlmState), []);
  const [copiedId, setCopiedId] = useState(null);
  const [showScrollBtn, setShowScrollBtn] = useState(false);
  const [lightbox, setLightbox] = useState(null);
  const scrollRef = useRef(null);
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

  function handleScroll() {
    const el = scrollRef.current;
    if (!el) return;
    const distanceFromBottom = el.scrollHeight - el.scrollTop - el.clientHeight;
    setShowScrollBtn(distanceFromBottom > 140);
  }

  async function ensureConversation(firstText) {
    if (conversationId) return conversationId;
    const title = firstText.length > 48 ? `${firstText.slice(0, 48)}…` : firstText;
    const created = await db.entities.Conversation.create({
      title,
      mode,
      pinned: false,
      preview: "...",
    });
    onCreated?.(created);
    return created.id;
  }

  async function handleInlineImage(activeId, prompt, { addUserBubble = true } = {}) {
    setPhase(t("chat.generatingImage"));
    const result = await generateImage({
      prompt,
      style: "realistic",
      ratio: "1:1",
      model: LOVABLE_IMAGE_MODEL,
    });

    const meta = {
      prompt,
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
      content: t("chat.inlineImageReady"),
      image_url: result.imageUrl,
      image_meta: meta,
      mode,
    });

    await db.entities.Conversation.update(activeId, {
      preview: `🎨 ${prompt.slice(0, 50)}`,
    });

    setMessages((curr) => [
      ...curr,
      {
        id: savedAssistant.id || `tmp_img_${Date.now()}`,
        role: "assistant",
        content: t("chat.inlineImageReady"),
        image_url: result.imageUrl,
        image_meta: meta,
        parts: [{ type: "text", content: t("chat.inlineImageReady") }],
      },
    ]);
    setTokens(await getTodayTokenUsage());
    onChanged?.();
  }

  async function handleSend(text) {
    const clean = text.trim();
    if (!clean || busy) return;

    const tempUser = {
      id: `tmp_u_${Date.now()}`,
      role: "user",
      content: clean,
      parts: [{ type: "text", content: clean }],
    };
    const nextHistory = [...messages, tempUser];
    setMessages(nextHistory);
    setBusy(true);

    let activeId = conversationId;
    try {
      activeId = await ensureConversation(clean);
      await db.entities.Message.create({
        conversation_id: activeId,
        role: "user",
        content: clean,
        mode,
      });

      // Inline image generation directly from normal chat!
      const imageIntent = detectImageIntent(clean);
      if (imageIntent) {
        await handleInlineImage(activeId, imageIntent.prompt);
        return;
      }

      // ------------------------------------------------------------------
      // Exact LoxAI Learning Pipeline:
      // 1) Recall from Learning Memory
      // 2) Live web research on user's question
      // 3) Generate & display reply (ONLY for user's question)
      // 4) Save primary Q&A & findings to Learning Memory
      // 5) Silently research OTHER things about that topic in background
      //    and save ONLY to Learning Memory (never shown in chat!)
      // ------------------------------------------------------------------

      // Step 1: Recall memory
      setPhase(t("chat.recalling"));
      const recalledMemories = await recallMemory(clean, { limit: 4 }).catch(() => []);
      const memoryContext = formatMemoryForPrompt(recalledMemories);

      // Step 2: Live web research
      setPhase(t("chat.researching"));
      const researchResult = await researchTopic({ mode, query: clean, lang }).catch(() => ({
        text: "",
        sources: [],
      }));
      const researchContext = researchResult?.sources?.length ? researchResult.text : "";
      const researchSources = researchResult?.sources || [];

      // Step 3: Print / Respond to user (supports live token streaming from local LLM or Lovable backend)
      setPhase(t("chat.thinking"));
      setStreamingText("");
      const answer = await generateTextReply({
        mode,
        messages: nextHistory
          .filter((m) => !m.error)
          .map((m) => ({ role: m.role, content: getText(m) })),
        lang,
        researchContext,
        researchFallback: researchResult?.text || "",
        memoryContext,
        recalledMemories,
        onProgress: (partial) => setStreamingText(partial),
        onStatus: (statusMsg) => setPhase(statusMsg),
      });
      setStreamingText("");

      const savedAssistant = await db.entities.Message.create({
        conversation_id: activeId,
        role: "assistant",
        content: answer,
        sources: researchSources,
        used_memory: recalledMemories.length > 0,
        mode,
      });

      await db.entities.Conversation.update(activeId, {
        preview: answer.replace(/\s+/g, " ").slice(0, 60),
      });

      setMessages((curr) => [
        ...curr,
        {
          id: savedAssistant.id || `tmp_a_${Date.now()}`,
          role: "assistant",
          content: answer,
          sources: researchSources,
          used_memory: recalledMemories.length > 0,
          parts: [{ type: "text", content: answer }],
        },
      ]);
      setTokens(await getTodayTokenUsage());
      onChanged?.();

      // Step 4: Save primary Q&A and researched summary to Learning Memory (skip local small talk/math or empty results)
      const isNoResultNotice =
        !researchSources.length &&
        /(doğrudan bir kaynak bulamadım|doğrudan sonuç bulunamadı|no direct results|couldn't find a direct source|canlı bir llm sunucusuna bağlı olmadığım)/i.test(
          answer
        );
      if (!researchResult?.isLocal && !isNoResultNotice) {
        const mainTopic = deriveTopic(clean, researchSources);
        await saveMemory({
          topic: mainTopic,
          query: clean,
          summary: answer.replace(/[#*`>]/g, "").replace(/\s+/g, " ").slice(0, 260),
          content: answer,
          tags: extractKeywords(`${clean} ${mainTopic}`, 8),
          sources: researchSources,
          sourceType: "conversation",
          lang,
        });

        // Step 5: Silent background deep-learning (NEVER shown in chat!)
        if (researchSources.length > 0) {
          runSilentBackgroundLearning({
            query: clean,
            topic: mainTopic,
            primarySources: researchSources,
            mode,
            lang,
          })
            .then((res) => {
              if (res?.learnedCount > 0) {
                toast.success(
                  `${t("chat.backgroundLearned")} (+${res.learnedCount})`,
                  { duration: 2800 }
                );
              }
            })
            .catch(() => {});
        }
      }
    } catch (err) {
      const detail = err instanceof Error ? err.message : String(err);
      setMessages((curr) => [
        ...curr,
        {
          id: `err_${Date.now()}`,
          role: "assistant",
          content: `${t("chat.connectError")} (${detail})`,
          parts: [{ type: "text", content: `${t("chat.connectError")} (${detail})` }],
          error: true,
          retryPrompt: clean,
        },
      ]);
      if (activeId) {
        await db.entities.Conversation.update(activeId, { preview: "Bağlantı hatası" }).catch(() => {});
        onChanged?.();
      }
    } finally {
      setBusy(false);
      setPhase("");
      setStreamingText("");
    }
  }

  async function regenerateInlineImage(msg) {
    const prompt = msg.image_meta?.prompt;
    if (!prompt || busy) return;
    setBusy(true);
    try {
      const activeId = await ensureConversation(prompt);
      await handleInlineImage(activeId, prompt, { addUserBubble: false });
    } catch (err) {
      toast.error(`${t("chat.imageError")} (${err instanceof Error ? err.message : err})`);
    } finally {
      setBusy(false);
      setPhase("");
      setStreamingText("");
    }
  }

  async function copyMessage(id, text) {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 1600);
    } catch {
      // ignore
    }
  }

  const placeholder =
    mode === "coding" ? t("chat.placeholderCoding") : t("chat.placeholderCompanion");

  return (
    <div className="relative flex min-h-0 flex-1 flex-col">
      <div
        ref={scrollRef}
        onScroll={handleScroll}
        className="scrollbar-thin flex min-h-0 flex-1 flex-col overflow-y-auto"
      >
        {messages.length === 0 ? (
          <EmptyChat mode={mode} onPick={handleSend} />
        ) : (
          <div className="mx-auto w-full max-w-3xl space-y-5 px-4 py-6 sm:px-6">
            {messages.map((msg) => {
              const text = getText(msg);
              const isUser = msg.role === "user";
              const sources = Array.isArray(msg.sources) ? msg.sources : [];
              return (
                <div
                  key={msg.id}
                  className={`flex items-start gap-3 ${isUser ? "justify-end" : "justify-start"}`}
                >
                  {!isUser && (
                    <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-brand text-xs font-extrabold text-brand-foreground shadow-[0_0_16px_rgba(183,255,42,0.16)]">
                      L
                    </div>
                  )}

                  <div className={`group max-w-[85%] sm:max-w-[78%] ${isUser ? "text-right" : ""}`}>
                    <div
                      className={
                        isUser
                          ? "inline-block rounded-2xl rounded-tr-sm border border-primary/25 bg-primary/15 px-4 py-2.5 text-left text-[14px] leading-relaxed text-foreground whitespace-pre-wrap"
                          : msg.error
                            ? "rounded-2xl rounded-tl-sm border border-destructive/30 bg-destructive/10 px-4 py-3 text-[13.5px] leading-relaxed text-destructive"
                            : "rounded-2xl rounded-tl-sm border border-border bg-panel/85 px-4 py-3 text-foreground"
                      }
                    >
                      {msg.image_url ? (
                        <div>
                          <div className="group/img relative mb-2.5 overflow-hidden rounded-xl border border-primary/20 bg-black/30">
                            <img
                              src={msg.image_url}
                              alt={msg.image_meta?.prompt || text}
                              onClick={() =>
                                setLightbox({
                                  url: msg.image_url,
                                  prompt: msg.image_meta?.prompt || text,
                                })
                              }
                              className="h-auto w-full max-w-[460px] cursor-zoom-in object-cover"
                            />
                            <button
                              type="button"
                              onClick={() =>
                                setLightbox({
                                  url: msg.image_url,
                                  prompt: msg.image_meta?.prompt || text,
                                })
                              }
                              className="absolute right-2 top-2 flex h-7 w-7 items-center justify-center rounded-lg border border-white/20 bg-black/60 text-white opacity-0 transition-opacity group-hover/img:opacity-100"
                            >
                              <Maximize2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="text-[13px]">{text}</span>
                            <div className="flex items-center gap-1.5">
                              {msg.image_meta?.prompt && (
                                <button
                                  type="button"
                                  disabled={busy}
                                  onClick={() => regenerateInlineImage(msg)}
                                  className="inline-flex items-center gap-1 rounded-lg border border-border px-2 py-1 text-[11px] text-muted-foreground hover:border-primary/40 hover:text-primary"
                                >
                                  <RefreshCw className="h-3 w-3" />
                                  {t("chat.regenerate")}
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() =>
                                  downloadImage(
                                    msg.image_url,
                                    `loxai-${msg.image_meta?.seed || Date.now()}.png`
                                  )
                                }
                                className="inline-flex items-center gap-1 rounded-lg border border-border px-2 py-1 text-[11px] text-muted-foreground hover:border-primary/40 hover:text-primary"
                              >
                                <Download className="h-3 w-3" />
                                {t("common.download")}
                              </button>
                            </div>
                          </div>
                        </div>
                      ) : isUser ? (
                        text
                      ) : (
                        <>
                          {msg.used_memory && (
                            <div className="mb-2 inline-flex items-center gap-1.5 rounded-full border border-primary/25 bg-primary/10 px-2.5 py-0.5 font-mono text-[10px] font-medium text-primary">
                              <Brain className="h-3 w-3" />
                              {t("chat.usedMemory")}
                            </div>
                          )}
                          <MarkdownContent content={text} />
                          {sources.length > 0 && (
                            <div className="mt-3 flex flex-wrap items-center gap-1.5 border-t border-border/60 pt-2.5">
                              <span className="font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
                                {t("chat.sources")}:
                              </span>
                              {sources.slice(0, 4).map((src, idx) => (
                                <a
                                  key={`${src.url}-${idx}`}
                                  href={src.url}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex max-w-[180px] items-center gap-1 truncate rounded-md border border-border bg-background/50 px-2 py-0.5 text-[11px] text-muted-foreground transition-colors hover:border-primary/40 hover:text-primary"
                                >
                                  <span className="truncate">{src.title}</span>
                                  <ExternalLink className="h-2.5 w-2.5 shrink-0" />
                                </a>
                              ))}
                            </div>
                          )}
                        </>
                      )}
                    </div>

                    {!isUser && !msg.image_url && (
                      <div className="mt-1.5 flex items-center gap-2 opacity-0 transition-opacity group-hover:opacity-100">
                        <button
                          type="button"
                          onClick={() => copyMessage(msg.id, text)}
                          className="inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[11px] text-muted-foreground hover:bg-accent hover:text-foreground"
                        >
                          {copiedId === msg.id ? (
                            <Check className="h-3 w-3 text-primary" />
                          ) : (
                            <Copy className="h-3 w-3" />
                          )}
                          {copiedId === msg.id ? t("common.copied") : t("common.copy")}
                        </button>
                        {msg.retryPrompt && (
                          <button
                            type="button"
                            onClick={() => handleSend(msg.retryPrompt)}
                            className="inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[11px] text-muted-foreground hover:bg-accent hover:text-foreground"
                          >
                            <RotateCcw className="h-3 w-3" />
                            {t("common.retry")}
                          </button>
                        )}
                      </div>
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
                {streamingText ? (
                  <div className="max-w-[85%] rounded-2xl rounded-tl-sm border border-primary/25 bg-panel/90 px-4 py-3 text-foreground sm:max-w-[78%]">
                    <MarkdownContent content={streamingText} />
                    <div className="mt-2 flex items-center justify-between gap-3 border-t border-border/50 pt-1.5 text-[10.5px] text-muted-foreground">
                      <span className="inline-flex items-center gap-1.5">
                        <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-primary" />
                        LoxAI v0.1 üretiyor…
                      </span>
                      <button
                        type="button"
                        onClick={stopLocalGeneration}
                        className="rounded-md border border-border px-2 py-0.5 text-[10.5px] font-medium hover:border-destructive/40 hover:text-destructive"
                      >
                        Durdur
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="flex items-center gap-2 rounded-2xl rounded-tl-sm border border-border bg-panel/85 px-4 py-3 text-xs text-muted-foreground">
                    <Loader2 className="h-3.5 w-3.5 animate-spin text-primary" />
                    <span>
                      {llmState.status === "loading" && lang !== "en"
                        ? `İlk kullanışta tarayıcınıza LoxAI'ın modeli indirilir${llmState.progress > 0 ? ` (%${llmState.progress})` : "…"}`
                        : llmState.status === "loading"
                          ? `On first use, LoxAI's model is downloaded to your browser${llmState.progress > 0 ? ` (${llmState.progress}%)` : "…"}`
                          : phase || t("chat.thinking")}
                    </span>
                  </div>
                )}
              </div>
            )}
            <div ref={endRef} />
          </div>
        )}
      </div>

      {showScrollBtn && (
        <button
          type="button"
          onClick={() => endRef.current?.scrollIntoView({ behavior: "smooth" })}
          aria-label={t("common.scrollToBottom")}
          className="absolute bottom-28 right-6 z-20 flex h-9 w-9 items-center justify-center rounded-full border border-border bg-card text-foreground shadow-lg transition-transform hover:scale-105"
        >
          <ArrowDown className="h-4 w-4" />
        </button>
      )}

      <LocalModelBar hidden={hasExternalTextBackend()} />

      <Composer
        onSend={handleSend}
        busy={busy}
        placeholder={placeholder}
        tokens={tokens}
        mode={mode}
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
