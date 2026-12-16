import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import {
  ArrowUp,
  Check,
  ChevronDown,
  Code2,
  FileText,
  Image as ImageIcon,
  MessageSquare,
  Paperclip,
  Square,
  X,
} from 'lucide-react';
import type { Dictionary } from '@/lib/i18n';
import type { Attachment, ChatMode } from '@/types/loxai';

interface ComposerProps {
  value: string;
  onChange: (value: string) => void;
  mode: ChatMode;
  onModeChange: (mode: ChatMode) => void;
  attachments: Attachment[];
  onAddAttachments: (files: Attachment[]) => void;
  onRemoveAttachment: (id: string) => void;
  onSubmit: () => void;
  onStop: () => void;
  isGenerating: boolean;
  t: Dictionary;
}

const MODES: ChatMode[] = ['companion', 'coding', 'image'];
const ACCEPTED_TYPES =
  '.txt,.md,.markdown,.json,.csv,.js,.jsx,.ts,.tsx,.py,.html,.css,.scss,.sql,.xml,.yaml,.yml,.env,.log';

function getModeIcon(mode: ChatMode) {
  if (mode === 'coding') return <Code2 className="size-3.5" />;
  if (mode === 'image') return <ImageIcon className="size-3.5" />;
  return <MessageSquare className="size-3.5" />;
}

export function Composer({
  value,
  onChange,
  mode,
  onModeChange,
  attachments,
  onAddAttachments,
  onRemoveAttachment,
  onSubmit,
  onStop,
  isGenerating,
  t,
}: ComposerProps) {
  const areaRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [modeMenuOpen, setModeMenuOpen] = useState(false);

  useEffect(() => {
    const el = areaRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight, 180)}px`;
  }, [value]);

  async function handleFileSelect(event: ChangeEvent<HTMLInputElement>) {
    const fileList = event.target.files;
    if (!fileList || fileList.length === 0) return;

    const loaded: Attachment[] = [];
    for (const file of Array.from(fileList).slice(0, 4)) {
      if (file.size > 512 * 1024) continue;
      const content = await file.text();
      loaded.push({
        id: crypto.randomUUID(),
        name: file.name,
        type: file.type || 'text/plain',
        size: file.size,
        content,
      });
    }

    if (loaded.length > 0) {
      onAddAttachments(loaded);
    }
    event.target.value = '';
  }

  function handleFormSubmit(event: FormEvent) {
    event.preventDefault();
    if (!value.trim() && attachments.length === 0) return;
    if (isGenerating) return;
    onSubmit();
  }

  const canSend = (value.trim().length > 0 || attachments.length > 0) && !isGenerating;

  return (
    <div className="mx-auto w-full max-w-3xl shrink-0 px-4 pb-4 pt-2 sm:px-8 sm:pb-6">
      <form
        onSubmit={handleFormSubmit}
        className="rounded-2xl border border-border bg-card p-2.5 shadow-sm transition-colors focus-within:border-primary/50"
      >
        {attachments.length > 0 && (
          <div className="mb-2 flex flex-wrap gap-1.5 px-1.5 pt-1">
            {attachments.map((file) => (
              <span
                key={file.id}
                className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-secondary px-2.5 py-1 text-[11.5px] font-medium text-foreground"
              >
                <FileText className="size-3.5 text-primary" />
                <span className="max-w-[160px] truncate">{file.name}</span>
                <button
                  type="button"
                  onClick={() => onRemoveAttachment(file.id)}
                  aria-label={`Kaldır: ${file.name}`}
                  className="rounded-full p-0.5 text-muted-foreground hover:bg-card hover:text-foreground"
                >
                  <X className="size-3" />
                </button>
              </span>
            ))}
          </div>
        )}

        <textarea
          ref={areaRef}
          rows={1}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
              e.preventDefault();
              if (canSend) onSubmit();
            }
          }}
          placeholder={t.modes[mode].placeholder}
          aria-label={t.modes[mode].placeholder}
          className="min-h-[44px] max-h-[180px] w-full resize-none bg-transparent px-2 py-1.5 text-[14.5px] leading-relaxed text-foreground placeholder:text-muted-foreground/65 focus:outline-none"
        />

        <div className="mt-1.5 flex items-center justify-between gap-2 px-1">
          <div className="flex items-center gap-1.5">
            <input
              ref={fileInputRef}
              type="file"
              accept={ACCEPTED_TYPES}
              multiple
              onChange={(e) => void handleFileSelect(e)}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              title={t.attachFile}
              aria-label={t.attachFile}
              disabled={mode === 'image'}
              className="grid size-8 place-items-center rounded-xl border border-border bg-background text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground disabled:opacity-40"
            >
              <Paperclip className="size-3.5" />
            </button>

            <div className="relative">
              <button
                type="button"
                onClick={() => setModeMenuOpen((open) => !open)}
                aria-expanded={modeMenuOpen}
                aria-haspopup="listbox"
                className="inline-flex h-8 items-center gap-1.5 rounded-xl border border-border bg-background px-2.5 text-[12px] font-medium text-foreground transition-colors hover:bg-secondary"
              >
                <span className="text-primary">{getModeIcon(mode)}</span>
                <span className="max-w-[130px] truncate">{t.modes[mode].name}</span>
                <ChevronDown
                  className={`size-3.5 text-muted-foreground transition-transform ${
                    modeMenuOpen ? 'rotate-180' : ''
                  }`}
                />
              </button>

              {modeMenuOpen && (
                <>
                  <button
                    type="button"
                    aria-label="Menüyü kapat"
                    onClick={() => setModeMenuOpen(false)}
                    className="fixed inset-0 z-20 cursor-default"
                  />
                  <div
                    role="listbox"
                    className="absolute bottom-[calc(100%+8px)] left-0 z-30 w-72 rounded-2xl border border-border bg-popover p-1.5 shadow-lg"
                  >
                    {MODES.map((item) => {
                      const active = item === mode;
                      return (
                        <button
                          key={item}
                          type="button"
                          role="option"
                          aria-selected={active}
                          onClick={() => {
                            onModeChange(item);
                            setModeMenuOpen(false);
                          }}
                          className={`flex w-full items-center gap-2.5 rounded-xl p-2.5 text-left transition-colors ${
                            active ? 'bg-primary/10' : 'hover:bg-secondary'
                          }`}
                        >
                          <span
                            className={`grid size-8 shrink-0 place-items-center rounded-lg border ${
                              active
                                ? 'border-primary/30 bg-primary/15 text-primary'
                                : 'border-border bg-background text-muted-foreground'
                            }`}
                          >
                            {getModeIcon(item)}
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className="block text-[12.5px] font-semibold text-foreground">
                              {t.modes[item].name}
                            </span>
                            <span className="block truncate text-[11px] text-muted-foreground">
                              {t.modes[item].shortDesc}
                            </span>
                          </span>
                          {active && <Check className="size-4 shrink-0 text-primary" />}
                        </button>
                      );
                    })}
                  </div>
                </>
              )}
            </div>

            <span className="hidden text-[11px] text-muted-foreground/75 sm:inline">
              {t.shiftEnterHint}
            </span>
          </div>

          {isGenerating ? (
            <button
              type="button"
              onClick={onStop}
              aria-label={t.stop}
              title={t.stop}
              className="grid size-9 place-items-center rounded-full bg-foreground text-background transition-transform hover:scale-105"
            >
              <Square className="size-3.5 fill-current" />
            </button>
          ) : (
            <button
              type="submit"
              disabled={!canSend}
              aria-label={t.send}
              title={t.send}
              className="grid size-9 place-items-center rounded-full bg-primary text-primary-foreground shadow-xs transition-all hover:brightness-105 disabled:bg-secondary disabled:text-muted-foreground/45"
            >
              <ArrowUp className="size-4" />
            </button>
          )}
        </div>
      </form>

      <p className="mt-2 text-center text-[11px] text-muted-foreground">{t.disclaimer}</p>
    </div>
  );
}
