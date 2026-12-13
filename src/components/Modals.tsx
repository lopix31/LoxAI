import { useRef, useState, type ChangeEvent } from 'react';
import { Download, Eye, EyeOff, Upload, X } from 'lucide-react';
import { IMAGE_ENGINES, PROVIDER_DEFAULTS } from '@/lib/ai';
import type { Dictionary } from '@/lib/i18n';
import type { AiProvider, Conversation, ImageEngine, Language, ThemeMode, UserSettings } from '@/types/loxai';

export function RenameModal({
  conversation,
  onClose,
  onSave,
  t,
}: {
  conversation: Conversation | null;
  onClose: () => void;
  onSave: (title: string) => void;
  t: Dictionary;
}) {
  const [title, setTitle] = useState(conversation?.title ?? '');

  if (!conversation) return null;

  return (
    <div
      className="fixed inset-0 z-50 grid place-items-center bg-black/50 p-4 backdrop-blur-xs"
      onMouseDown={onClose}
    >
      <div
        className="w-full max-w-sm rounded-2xl border border-border bg-popover p-5 shadow-xl"
        onMouseDown={(e) => e.stopPropagation()}
      >
        <h2 className="text-base font-semibold text-foreground">{t.renameTitle}</h2>
        <p className="mt-1 text-xs text-muted-foreground">{t.renameLabel}</p>
        <input
          type="text"
          autoFocus
          maxLength={120}
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && title.trim()) onSave(title.trim());
            if (e.key === 'Escape') onClose();
          }}
          className="mt-3 h-10 w-full rounded-xl border border-border bg-black/[0.03] dark:bg-white/[0.04] px-3 text-sm text-foreground focus:border-primary focus:outline-none"
        />
        <div className="mt-4 flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-border px-3.5 py-2 text-xs font-medium text-foreground hover:bg-secondary"
          >
            {t.cancel}
          </button>
          <button
            type="button"
            disabled={!title.trim()}
            onClick={() => onSave(title.trim())}
            className="rounded-xl bg-primary px-4 py-2 text-xs font-semibold text-primary-foreground hover:brightness-105 disabled:opacity-40"
          >
            {t.save}
          </button>
        </div>
      </div>
    </div>
  );
}

export function DeleteModal({
  conversation,
  onClose,
  onConfirm,
  t,
}: {
  conversation: Conversation | null;
  onClose: () => void;
  onConfirm: () => void;
  t: Dictionary;
}) {
  if (!conversation) return null;

  return (
    <div
      className="fixed inset-0 z-50 grid place-items-center bg-black/50 p-4 backdrop-blur-xs"
      onMouseDown={onClose}
    >
      <div
        className="w-full max-w-sm rounded-2xl border border-border bg-popover p-5 shadow-xl"
        onMouseDown={(e) => e.stopPropagation()}
      >
        <h2 className="text-base font-semibold text-foreground">{t.deleteConfirmTitle}</h2>
        <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">
          “{conversation.title}” — {t.deleteConfirmDesc}
        </p>
        <div className="mt-5 flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-border px-3.5 py-2 text-xs font-medium text-foreground hover:bg-secondary"
          >
            {t.cancel}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className="rounded-xl bg-destructive px-4 py-2 text-xs font-semibold text-destructive-foreground hover:brightness-105"
          >
            {t.deleteAction}
          </button>
        </div>
      </div>
    </div>
  );
}

export function SettingsModal({
  open,
  onClose,
  settings,
  onUpdateSettings,
  conversations,
  onImportConversations,
  onClearAll,
  t,
}: {
  open: boolean;
  onClose: () => void;
  settings: UserSettings;
  onUpdateSettings: (next: UserSettings) => void;
  conversations: Conversation[];
  onImportConversations: (items: Conversation[]) => void;
  onClearAll: () => void;
  t: Dictionary;
}) {
  const [showKey, setShowKey] = useState(false);
  const [notice, setNotice] = useState('');
  const importRef = useRef<HTMLInputElement>(null);

  if (!open) return null;

  const providerInfo = PROVIDER_DEFAULTS[settings.provider];

  function handleExport() {
    const blob = new Blob([JSON.stringify(conversations, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `loxai-chats-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  }

  async function handleImport(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    try {
      const parsed = JSON.parse(await file.text());
      if (!Array.isArray(parsed)) throw new Error('Invalid format');
      onImportConversations(parsed);
      setNotice(t.importSuccess);
    } catch {
      setNotice(t.importInvalid);
    }
    event.target.value = '';
  }

  return (
    <div
      className="fixed inset-0 z-50 grid place-items-center bg-black/55 p-4 backdrop-blur-xs"
      onMouseDown={onClose}
    >
      <div
        className="lox-scroll max-h-[88vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-border bg-popover p-6 shadow-2xl"
        onMouseDown={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 className="font-display text-2xl text-foreground">{t.settingsTitle}</h2>
            <p className="mt-1 text-xs text-muted-foreground">{t.settingsDesc}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Kapat"
            className="rounded-lg p-1.5 text-muted-foreground hover:bg-secondary hover:text-foreground"
          >
            <X className="size-4" />
          </button>
        </div>

        <div className="mt-6 space-y-6">
          {/* Profile & Privacy */}
          <section className="space-y-3">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              {t.profileSection}
            </h3>

            <div className="grid gap-3 sm:grid-cols-3">
              <div>
                <label className="mb-1 block text-xs font-medium text-foreground">
                  {t.displayName}
                </label>
                <input
                  type="text"
                  value={settings.userName}
                  onChange={(e) =>
                    onUpdateSettings({ ...settings, userName: e.target.value })
                  }
                  className="h-9 w-full rounded-xl border border-border bg-black/[0.03] dark:bg-white/[0.04] px-3 text-xs text-foreground focus:border-primary focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-foreground">
                  {t.themeLabel}
                </label>
                <select
                  value={settings.theme}
                  onChange={(e) =>
                    onUpdateSettings({
                      ...settings,
                      theme: e.target.value as ThemeMode,
                    })
                  }
                  className="h-9 w-full rounded-xl border border-border bg-black/[0.03] dark:bg-white/[0.04] px-3 text-xs text-foreground focus:border-primary focus:outline-none"
                >
                  <option value="light">{t.themeLight}</option>
                  <option value="dark">{t.themeDark}</option>
                </select>
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-foreground">
                  {t.languageLabel}
                </label>
                <select
                  value={settings.language}
                  onChange={(e) =>
                    onUpdateSettings({
                      ...settings,
                      language: e.target.value as Language,
                    })
                  }
                  className="h-9 w-full rounded-xl border border-border bg-black/[0.03] dark:bg-white/[0.04] px-3 text-xs text-foreground focus:border-primary focus:outline-none"
                >
                  <option value="tr">Türkçe</option>
                  <option value="en">English</option>
                </select>
              </div>
            </div>

            <label className="flex cursor-pointer items-start justify-between gap-3 rounded-xl border border-border bg-black/[0.03] dark:bg-white/[0.04] p-3">
              <div>
                <div className="text-xs font-medium text-foreground">{t.guestModeLabel}</div>
                <div className="mt-0.5 text-[11px] text-muted-foreground">{t.guestModeDesc}</div>
              </div>
              <input
                type="checkbox"
                checked={settings.guestMode}
                onChange={(e) =>
                  onUpdateSettings({ ...settings, guestMode: e.target.checked })
                }
                className="mt-0.5 size-4 accent-primary"
              />
            </label>
          </section>

          {/* AI Provider */}
          <section className="space-y-3 border-t border-border pt-5">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              {t.aiSection}
            </h3>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-medium text-foreground">
                  {t.providerLabel}
                </label>
                <select
                  value={settings.provider}
                  onChange={(e) => {
                    const nextProvider = e.target.value as AiProvider;
                    onUpdateSettings({
                      ...settings,
                      provider: nextProvider,
                      model: PROVIDER_DEFAULTS[nextProvider].defaultModel,
                    });
                  }}
                  className="h-9 w-full rounded-xl border border-border bg-black/[0.03] dark:bg-white/[0.04] px-3 text-xs text-foreground focus:border-primary focus:outline-none"
                >
                  {(Object.keys(PROVIDER_DEFAULTS) as AiProvider[]).map((key) => (
                    <option key={key} value={key}>
                      {PROVIDER_DEFAULTS[key].label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-foreground">
                  {t.modelLabel}
                </label>
                <input
                  type="text"
                  list="loxai-model-options"
                  value={settings.model}
                  onChange={(e) =>
                    onUpdateSettings({ ...settings, model: e.target.value })
                  }
                  className="h-9 w-full rounded-xl border border-border bg-black/[0.03] dark:bg-white/[0.04] px-3 font-mono text-xs text-foreground focus:border-primary focus:outline-none"
                />
                <datalist id="loxai-model-options">
                  {providerInfo.models.map((m) => (
                    <option key={m} value={m} />
                  ))}
                </datalist>
              </div>
            </div>

            {settings.provider === 'custom' && (
              <div>
                <label className="mb-1 block text-xs font-medium text-foreground">
                  {t.customEndpointLabel}
                </label>
                <input
                  type="url"
                  placeholder="https://api.example.com/v1/chat/completions"
                  value={settings.customEndpoint}
                  onChange={(e) =>
                    onUpdateSettings({ ...settings, customEndpoint: e.target.value })
                  }
                  className="h-9 w-full rounded-xl border border-border bg-black/[0.03] dark:bg-white/[0.04] px-3 font-mono text-xs text-foreground focus:border-primary focus:outline-none"
                />
              </div>
            )}

            {settings.provider !== 'pollinations' && (
              <div>
                <label className="mb-1 block text-xs font-medium text-foreground">
                  {t.apiKeyLabel}
                </label>
                <div className="relative">
                  <input
                    type={showKey ? 'text' : 'password'}
                    placeholder={t.apiKeyPlaceholder}
                    value={settings.apiKey}
                    onChange={(e) =>
                      onUpdateSettings({ ...settings, apiKey: e.target.value })
                    }
                    className="h-9 w-full rounded-xl border border-border bg-black/[0.03] dark:bg-white/[0.04] pl-3 pr-9 font-mono text-xs text-foreground focus:border-primary focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowKey((s) => !s)}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                  >
                    {showKey ? <EyeOff className="size-3.5" /> : <Eye className="size-3.5" />}
                  </button>
                </div>
                <p className="mt-1 text-[11px] text-muted-foreground">{t.apiKeyHint}</p>
              </div>
            )}

            <div>
              <label className="mb-1 block text-xs font-medium text-foreground">
                {t.imageEngineLabel}
              </label>
              <select
                value={settings.imageEngine}
                onChange={(e) =>
                  onUpdateSettings({
                    ...settings,
                    imageEngine: e.target.value as ImageEngine,
                  })
                }
                className="h-9 w-full rounded-xl border border-border bg-black/[0.03] dark:bg-white/[0.04] px-3 text-xs text-foreground focus:border-primary focus:outline-none"
              >
                {(Object.keys(IMAGE_ENGINES) as ImageEngine[]).map((key) => (
                  <option key={key} value={key}>
                    {IMAGE_ENGINES[key].label}
                  </option>
                ))}
              </select>
              <p className="mt-1 text-[11px] text-muted-foreground">{t.imageKeyHint}</p>
            </div>

            {(settings.imageEngine === 'gemini-nano-banana' ||
              settings.imageEngine === 'gemini-nano-banana-pro') && (
              <div>
                <label className="mb-1 block text-xs font-medium text-foreground">
                  {t.geminiImageKeyLabel}
                </label>
                <input
                  type="password"
                  placeholder="AIza..."
                  value={settings.geminiImageKey}
                  onChange={(e) =>
                    onUpdateSettings({ ...settings, geminiImageKey: e.target.value })
                  }
                  className="h-9 w-full rounded-xl border border-border bg-black/[0.03] dark:bg-white/[0.04] px-3 font-mono text-xs text-foreground focus:border-primary focus:outline-none"
                />
              </div>
            )}

            {(settings.imageEngine === 'pollinations-nano-banana-3' ||
              settings.imageEngine === 'pollinations-nano-banana-2.1' ||
              settings.imageEngine === 'pollinations-free') && (
              <div>
                <label className="mb-1 block text-xs font-medium text-foreground">
                  {t.pollinationsKeyLabel}
                </label>
                <input
                  type="password"
                  placeholder="pk_... / sk_..."
                  value={settings.pollinationsKey}
                  onChange={(e) =>
                    onUpdateSettings({ ...settings, pollinationsKey: e.target.value })
                  }
                  className="h-9 w-full rounded-xl border border-border bg-black/[0.03] dark:bg-white/[0.04] px-3 font-mono text-xs text-foreground focus:border-primary focus:outline-none"
                />
              </div>
            )}

            <div>
              <label className="mb-1 block text-xs font-medium text-foreground">
                {t.systemPromptLabel}
              </label>
              <textarea
                rows={2}
                placeholder={t.systemPromptPlaceholder}
                value={settings.customSystemPrompt}
                onChange={(e) =>
                  onUpdateSettings({ ...settings, customSystemPrompt: e.target.value })
                }
                className="w-full resize-none rounded-xl border border-border bg-black/[0.03] dark:bg-white/[0.04] p-2.5 text-xs text-foreground focus:border-primary focus:outline-none"
              />
            </div>
          </section>

          {/* Data Management */}
          <section className="space-y-3 border-t border-border pt-5">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              {t.dataSection}
            </h3>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={handleExport}
                disabled={conversations.length === 0}
                className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-black/[0.03] dark:bg-white/[0.04] px-3 py-2 text-xs font-medium text-foreground hover:bg-secondary disabled:opacity-40"
              >
                <Download className="size-3.5" />
                {t.exportChats}
              </button>

              <input
                ref={importRef}
                type="file"
                accept=".json,application/json"
                onChange={(e) => void handleImport(e)}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => importRef.current?.click()}
                className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-black/[0.03] dark:bg-white/[0.04] px-3 py-2 text-xs font-medium text-foreground hover:bg-secondary"
              >
                <Upload className="size-3.5" />
                {t.importChats}
              </button>

              <button
                type="button"
                onClick={() => {
                  if (window.confirm(t.clearConfirm)) {
                    onClearAll();
                  }
                }}
                disabled={conversations.length === 0}
                className="ml-auto inline-flex items-center gap-1.5 rounded-xl border border-destructive/30 px-3 py-2 text-xs font-medium text-destructive hover:bg-destructive/10 disabled:opacity-40"
              >
                {t.clearAllChats}
              </button>
            </div>

            {notice && <p className="text-xs font-medium text-primary">{notice}</p>}
          </section>
        </div>
      </div>
    </div>
  );
}

export function ImageLightbox({
  image,
  onClose,
  downloadLabel,
}: {
  image: { url: string; prompt?: string } | null;
  onClose: () => void;
  downloadLabel: string;
}) {
  if (!image) return null;

  return (
    <div
      className="fixed inset-0 z-50 grid place-items-center bg-black/75 p-4 backdrop-blur-sm"
      onMouseDown={onClose}
    >
      <div
        className="relative max-w-2xl rounded-2xl border border-border bg-popover p-3 shadow-2xl"
        onMouseDown={(e) => e.stopPropagation()}
      >
        <img
          src={image.url}
          alt={image.prompt || 'LoxAI'}
          className="max-h-[75vh] w-full rounded-xl object-contain"
        />
        <div className="mt-3 flex items-center justify-between gap-3 px-1">
          <p className="truncate text-xs text-muted-foreground">{image.prompt}</p>
          <div className="flex items-center gap-2">
            <a
              href={image.url}
              download="loxai-image.png"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-xl bg-primary px-3 py-1.5 text-xs font-semibold text-primary-foreground"
            >
              <Download className="size-3.5" />
              {downloadLabel}
            </a>
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-border px-3 py-1.5 text-xs font-medium text-foreground hover:bg-secondary"
            >
              Kapat
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
