import { useEffect, useRef, useState } from "react";
import { ArrowUp, Image as ImageIcon, Loader2, Paperclip, X } from "lucide-react";
import { toast } from "sonner";
import { useI18n } from "@/lib/i18n";
import TokenMeter from "@/components/chat/TokenMeter";
import { ModePicker } from "@/components/chat/ModePicker";
import { db } from "@/api/base44Client";

export default function Composer({ onSend, busy, placeholder, tokens, mode, onModeChange }) {
  const { t } = useI18n();
  const [value, setValue] = useState("");
  const [attachment, setAttachment] = useState(null);
  const areaRef = useRef(null);
  const fileInputRef = useRef(null);

  useEffect(() => {
    const el = areaRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 180)}px`;
  }, [value]);

  const submit = () => {
    const text = value.trim();
    if ((!text && !attachment) || busy) return;
    const composed = attachment
      ? `${text ? `${text}\n\n` : ""}[Ek dosya: ${attachment.name}]`
      : text;
    onSend(composed, { attachment });
    setValue("");
    setAttachment(null);
  };

  const handleKeyDown = (event) => {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      submit();
    }
  };

  const handleFileChange = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    try {
      const uploaded = await db.integrations.Core.UploadFile({ file });
      setAttachment({ name: file.name, type: file.type, url: uploaded.file_url });
    } catch {
      toast.error("Dosya eklenemedi.");
    } finally {
      event.target.value = "";
    }
  };

  return (
    <div className="relative z-10 mx-auto w-full max-w-3xl px-4 pb-4 pt-2 sm:px-6 sm:pb-5">
      <div className="rounded-2xl border border-primary/20 bg-panel/90 p-2.5 pl-3.5 shadow-[0_18px_60px_-20px_rgba(0,0,0,0.45)] backdrop-blur-xl transition-colors focus-within:border-primary/45">
        {attachment && (
          <div className="mb-2 flex w-fit items-center gap-2 rounded-lg border border-border bg-muted px-2.5 py-1 text-xs">
            <Paperclip className="h-3.5 w-3.5 text-primary" />
            <span className="max-w-[200px] truncate">{attachment.name}</span>
            <button
              type="button"
              onClick={() => setAttachment(null)}
              className="text-muted-foreground hover:text-foreground"
              aria-label="Remove attachment"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        )}

        <textarea
          ref={areaRef}
          rows={1}
          value={value}
          onChange={(event) => setValue(event.target.value)}
          onKeyDown={handleKeyDown}
          placeholder={placeholder}
          className="max-h-[180px] min-h-[38px] w-full resize-none bg-transparent py-1.5 text-[14px] leading-relaxed text-foreground placeholder:text-muted-foreground focus:outline-none"
        />

        <div className="mt-1.5 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <input
              ref={fileInputRef}
              type="file"
              className="hidden"
              onChange={handleFileChange}
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              title={t("chat.attach")}
              aria-label={t("chat.attach")}
              className="flex h-8 w-8 items-center justify-center rounded-lg border border-border text-muted-foreground transition-colors hover:border-primary/30 hover:bg-accent hover:text-foreground"
            >
              <Paperclip className="h-3.5 w-3.5" />
            </button>
            {onModeChange && mode !== "image" && (
              <button
                type="button"
                onClick={() => onModeChange("image")}
                title={t("chat.imageQuickAction")}
                aria-label={t("chat.imageQuickAction")}
                className="flex h-8 w-8 items-center justify-center rounded-lg border border-border text-muted-foreground transition-colors hover:border-primary/40 hover:bg-primary/10 hover:text-primary"
              >
                <ImageIcon className="h-3.5 w-3.5" />
              </button>
            )}
            {onModeChange && <ModePicker mode={mode} onChange={onModeChange} align="up" />}
            <span className="hidden text-[10.5px] text-muted-foreground/70 md:inline">
              {t("common.shortcutHint")}
            </span>
          </div>

          <div className="flex items-center gap-2">
            {tokens && <TokenMeter remaining={tokens.remaining} limit={tokens.limit} />}
            <button
              type="button"
              onClick={submit}
              disabled={(!value.trim() && !attachment) || busy}
              aria-label={t("chat.send")}
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-[0_0_20px_rgba(183,255,42,0.18)] transition-all hover:brightness-110 disabled:opacity-35 disabled:shadow-none"
            >
              {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <ArrowUp className="h-4 w-4" />}
            </button>
          </div>
        </div>
      </div>
      <p className="mt-2.5 text-center text-[10.5px] text-muted-foreground/70">{t("chat.disclaimer")}</p>
    </div>
  );
}
