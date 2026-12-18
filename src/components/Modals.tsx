import { useRef, useState, type ChangeEvent } from 'react';
import { Download, Upload, X } from 'lucide-react';
import type { Dictionary } from '@/lib/i18n';
import type { Conversation, Language, ThemeMode, UserSettings } from '@/types/loxai';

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
  const [notice, setNotice] = useState('');
  const importRef = useRef<HTMLInputElement>(null);

  if (!open) return null;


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
                  <option value="ar">العربية</option>
                  <option value="de">Deutsch</option>
                  <option value="fr">Français</option>
                  <option value="es">Español</option>
                  <option value="it">Italiano</option>
                  <option value="pt">Português</option>
                  <option value="ru">Русский</option>
                  <option value="zh">中文</option>
                  <option value="ja">日本語</option>
                  <option value="ko">한국어</option>
                  <option value="nl">Nederlands</option>
                  <option value="pl">Polski</option>
                  <option value="uk">Українська</option>
                  <option value="sv">Svenska</option>
                  <option value="no">Norsk</option>
                  <option value="da">Dansk</option>
                  <option value="fi">Suomi</option>
                  <option value="el">Ελληνικά</option>
                  <option value="he">עברית</option>
                  <option value="hi">हिन्दी</option>
                  <option value="id">Bahasa Indonesia</option>
                  <option value="ms">Bahasa Melayu</option>
                  <option value="th">ไทย</option>
                  <option value="vi">Tiếng Việt</option>
                  <option value="cs">Čeština</option>
                  <option value="hu">Magyar</option>
                  <option value="ro">Română</option>
                  <option value="bg">Български</option>
                  <option value="hr">Hrvatski</option>
                  <option value="sk">Slovenčina</option>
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
