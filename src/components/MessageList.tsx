import { useEffect, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUpRight,
  Check,
  Copy,
  Download,
  FileText,
  Maximize2,
  RotateCcw,
} from 'lucide-react';
import { MarkdownRenderer } from '@/components/MarkdownRenderer';
import type { Dictionary } from '@/lib/i18n';
import type { ChatMessage, ChatMode } from '@/types/loxai';

interface MessageListProps {
  messages: ChatMessage[];
  mode: ChatMode;
  isGenerating: boolean;
  onSelectPrompt: (prompt: string) => void;
  onRegenerate: (messageId: string) => void;
  onZoomImage: (imageUrl: string, prompt?: string) => void;
  t: Dictionary;
}

export function MessageList({
  messages,
  mode,
  isGenerating,
  onSelectPrompt,
  onRegenerate,
  onZoomImage,
  t,
}: MessageListProps) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const [atBottom, setAtBottom] = useState(true);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [imgErrors, setImgErrors] = useState<Record<string, boolean>>({});

  const modeCopy = t.modes[mode];

  useEffect(() => {
    if (atBottom && scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, isGenerating, atBottom]);

  function handleScroll() {
    const el = scrollRef.current;
    if (!el) return;
    const distance = el.scrollHeight - el.scrollTop - el.clientHeight;
    setAtBottom(distance < 80);
  }

  function scrollToBottom() {
    if (!scrollRef.current) return;
    scrollRef.current.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' });
    setAtBottom(true);
  }

  async function copyMessage(id: string, text: string) {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      window.setTimeout(() => setCopiedId((curr) => (curr === id ? null : curr)), 1800);
    } catch {
      // Ignore clipboard failure
    }
  }

  if (messages.length === 0) {
    return (
      <div className="lox-scroll flex flex-1 overflow-y-auto px-4 py-8 sm:px-8">
        <div className="m-auto w-full max-w-3xl py-6">
          <div className="inline-flex items-center gap-2 rounded-full border border-border bg-card px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.14em] text-foreground shadow-2xs">
            <span className="size-2 rounded-full bg-primary animate-pulse" />
            <span>{modeCopy.name}</span>
          </div>

          <h1 className="mt-5 font-display text-4xl leading-[1.06] tracking-tight text-foreground sm:text-6xl">
            {modeCopy.lead}
            <br />
            <span className="italic text-primary">{modeCopy.accent}</span>
          </h1>

          <p className="mt-4 max-w-xl text-[14.5px] leading-relaxed text-muted-foreground">
            {modeCopy.copy}
          </p>

          <div className="mt-8 grid gap-3 sm:grid-cols-3">
            {modeCopy.suggestions.map((suggestion, index) => (
              <button
                key={suggestion}
                type="button"
                onClick={() => onSelectPrompt(suggestion)}
                className="group flex min-h-[104px] flex-col justify-between rounded-2xl border border-border bg-card p-4 text-left shadow-2xs transition-all hover:-translate-y-0.5 hover:border-primary/45 hover:shadow-sm"
              >
                <div className="flex w-full items-center justify-between text-[11px] font-mono text-muted-foreground">
                  <span>0{index + 1}</span>
                  <ArrowUpRight className="size-3.5 text-muted-foreground/70 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-primary" />
                </div>
                <span className="mt-3 text-[13px] font-medium leading-snug text-foreground/85 group-hover:text-foreground">
                  {suggestion}
                </span>
              </button>
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="relative flex min-h-0 flex-1 flex-col">
      <div
        ref={scrollRef}
        onScroll={handleScroll}
        className="lox-scroll flex-1 overflow-y-auto px-4 py-6 sm:px-8"
      >
        <div className="mx-auto flex w-full max-w-3xl flex-col gap-6 pb-4">
          {messages.map((message, index) => {
            const isLast = index === messages.length - 1;
            const isUser = message.role === 'user';

            if (isUser) {
              return (
                <div key={message.id} className="flex flex-col items-end gap-1.5">
                  {message.attachments && message.attachments.length > 0 && (
                    <div className="flex flex-wrap justify-end gap-1.5">
                      {message.attachments.map((file) => (
                        <span
                          key={file.id}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-card px-2.5 py-1 text-[11.5px] font-medium text-foreground shadow-2xs"
                        >
                          <FileText className="size-3.5 text-primary" />
                          <span>{file.name}</span>
                        </span>
                      ))}
                    </div>
                  )}
                  <div className="min-w-0 max-w-[85%] rounded-2xl rounded-br-sm bg-primary px-4 py-2.5 text-[14.5px] leading-relaxed text-primary-foreground shadow-xs sm:max-w-[75%]">
                    <p className="whitespace-pre-wrap break-words [overflow-wrap:anywhere]">{message.text}</p>
                  </div>
                </div>
              );
            }

            const showThinking = isGenerating && isLast && !message.text && !message.imageUrl;
            const imageFailed = imgErrors[message.id];

            return (
              <div key={message.id} className="group flex items-start gap-3">
                <img
                  src={`${import.meta.env.BASE_URL}favicon.png`}
                  alt="LoxAI"
                  className="mt-0.5 size-7 shrink-0 rounded-lg border border-border bg-card p-0.5 object-contain shadow-2xs"
                />
                <div className="min-w-0 max-w-full flex-1 overflow-hidden">
                  {showThinking ? (
                    <p className="shimmer-text py-1 text-sm font-medium">
                      {mode === 'image' ? t.generatingImage : t.thinking}
                    </p>
                  ) : (
                    <>
                      {message.imageUrl && (
                        <div className="mb-3 overflow-hidden rounded-2xl border border-border bg-card p-2 shadow-xs max-w-md">
                          {imageFailed ? (
                            <p className="p-4 text-sm text-destructive">{t.imageLoadFailed}</p>
                          ) : (
                            <div className="relative group/img">
                              <img
                                src={message.imageUrl}
                                alt={message.imagePrompt || 'LoxAI görseli'}
                                onError={() =>
                                  setImgErrors((prev) => ({ ...prev, [message.id]: true }))
                                }
                                className="w-full rounded-xl object-cover cursor-zoom-in"
                                onClick={() => onZoomImage(message.imageUrl!, message.imagePrompt)}
                              />
                              <div className="mt-2 flex items-center justify-between px-1">
                                <span className="truncate text-[11.5px] text-muted-foreground">
                                  {message.imagePrompt}
                                </span>
                                <div className="flex items-center gap-1">
                                  <button
                                    type="button"
                                    onClick={() => onZoomImage(message.imageUrl!, message.imagePrompt)}
                                    className="rounded-lg p-1.5 text-muted-foreground hover:bg-secondary hover:text-foreground"
                                    title="Büyüt"
                                  >
                                    <Maximize2 className="size-3.5" />
                                  </button>
                                  <a
                                    href={message.imageUrl}
                                    download={`loxai-${message.id}.png`}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="rounded-lg p-1.5 text-muted-foreground hover:bg-secondary hover:text-foreground"
                                    title={t.downloadImage}
                                  >
                                    <Download className="size-3.5" />
                                  </a>
                                </div>
                              </div>
                            </div>
                          )}
                        </div>
                      )}

                      {message.error ? (
                        <div className="rounded-xl border border-destructive/30 bg-destructive/8 px-4 py-3 text-sm text-destructive">
                          {message.text}
                        </div>
                      ) : (
                        message.text && (
                          <MarkdownRenderer
                            content={message.text}
                            copyLabel={t.copy}
                            copiedLabel={t.copied}
                          />
                        )
                      )}

                      {(!isGenerating || !isLast) && (message.text || message.error) && (
                        <div className="mt-2 flex items-center gap-1 opacity-75 transition-opacity group-hover:opacity-100">
                          {message.text && (
                            <button
                              type="button"
                              onClick={() => void copyMessage(message.id, message.text)}
                              className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11.5px] text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
                            >
                              {copiedId === message.id ? (
                                <Check className="size-3 text-emerald-600" />
                              ) : (
                                <Copy className="size-3" />
                              )}
                              <span>{copiedId === message.id ? t.copied : t.copy}</span>
                            </button>
                          )}
                          {isLast && (
                            <button
                              type="button"
                              onClick={() => onRegenerate(message.id)}
                              className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11.5px] text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
                            >
                              <RotateCcw className="size-3" />
                              <span>{t.regenerate}</span>
                            </button>
                          )}
                          {message.modelLabel && (
                            <span className="ml-1 font-mono text-[10.5px] text-muted-foreground/70">
                              {message.modelLabel}
                            </span>
                          )}
                        </div>
                      )}
                    </>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {!atBottom && (
        <button
          type="button"
          onClick={scrollToBottom}
          aria-label={t.scrollToBottom}
          title={t.scrollToBottom}
          className="absolute bottom-3 left-1/2 -translate-x-1/2 rounded-full border border-border bg-card p-2 text-foreground shadow-md transition-transform hover:scale-105 hover:bg-secondary"
        >
          <ArrowDown className="size-4" />
        </button>
      )}
    </div>
  );
}
