import {
  Code2,
  LogIn,
  LogOut,
  Image as ImageIcon,
  MessageSquare,
  Pencil,
  Pin,
  PinOff,
  Plus,
  Search,
  Settings,
  Trash2,
  X,
} from 'lucide-react';
import { LoxLogo } from '@/components/LoxLogo';
import type { Dictionary } from '@/lib/i18n';
import type { ChatMode, Conversation, TokenUsage, UserSettings } from '@/types/loxai';
import type { LoxAIUser } from '@/lib/firebase';

interface SidebarProps {
  open: boolean;
  onClose: () => void;
  conversations: Conversation[];
  activeId: string | null;
  search: string;
  onSearchChange: (value: string) => void;
  onNewChat: () => void;
  onSelectChat: (id: string) => void;
  onTogglePin: (chat: Conversation) => void;
  onRequestRename: (chat: Conversation) => void;
  onRequestDelete: (chat: Conversation) => void;
  onOpenSettings: () => void;
  settings: UserSettings;
  tokenUsage: TokenUsage;
  authUser: LoxAIUser | null;
  firebaseConfigured: boolean;
  accountNotice: string;
  onGoogleSignIn: () => void;
  onSignOut: () => void;
  t: Dictionary;
}

function ModeIcon({ mode, active }: { mode: ChatMode; active: boolean }) {
  const cls = `size-4 shrink-0 ${active ? 'text-primary' : 'text-muted-foreground'}`;
  if (mode === 'coding') return <Code2 className={cls} />;
  if (mode === 'image') return <ImageIcon className={cls} />;
  return <MessageSquare className={cls} />;
}

function ChatRow({
  chat,
  active,
  onSelect,
  onTogglePin,
  onRename,
  onDelete,
  t,
}: {
  chat: Conversation;
  active: boolean;
  onSelect: () => void;
  onTogglePin: () => void;
  onRename: () => void;
  onDelete: () => void;
  t: Dictionary;
}) {
  return (
    <div
      className={`group relative flex items-center gap-1.5 rounded-xl px-2.5 py-2 transition-colors ${
        active
          ? 'bg-card shadow-xs ring-1 ring-border'
          : 'hover:bg-secondary/80'
      }`}
    >
      {active && (
        <span className="absolute left-0 top-2.5 bottom-2.5 w-[3px] rounded-full bg-primary" />
      )}
      <button
        type="button"
        onClick={onSelect}
        className="flex min-w-0 flex-1 items-center gap-2.5 text-left"
      >
        <ModeIcon mode={chat.mode} active={active} />
        <span className="min-w-0 flex-1">
          <span className="block truncate text-[13px] font-medium text-foreground">
            {chat.title}
          </span>
          {chat.preview && (
            <span className="mt-0.5 block truncate text-[11px] text-muted-foreground">
              {chat.preview}
            </span>
          )}
        </span>
      </button>

      <div className="flex shrink-0 items-center gap-0.5 opacity-0 transition-opacity group-hover:opacity-100 focus-within:opacity-100">
        <button
          type="button"
          onClick={onTogglePin}
          title={chat.pinned ? t.unpin : t.pin}
          aria-label={`${chat.pinned ? t.unpin : t.pin}: ${chat.title}`}
          className="rounded-md p-1.5 text-muted-foreground transition-colors hover:bg-secondary hover:text-primary"
        >
          {chat.pinned ? <PinOff className="size-3.5" /> : <Pin className="size-3.5" />}
        </button>
        <button
          type="button"
          onClick={onRename}
          title={t.rename}
          aria-label={`${t.rename}: ${chat.title}`}
          className="rounded-md p-1.5 text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
        >
          <Pencil className="size-3.5" />
        </button>
        <button
          type="button"
          onClick={onDelete}
          title={t.deleteChat}
          aria-label={`${t.deleteChat}: ${chat.title}`}
          className="rounded-md p-1.5 text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive"
        >
          <Trash2 className="size-3.5" />
        </button>
      </div>
    </div>
  );
}

export function Sidebar({
  open,
  onClose,
  conversations,
  activeId,
  search,
  onSearchChange,
  onNewChat,
  onSelectChat,
  onTogglePin,
  onRequestRename,
  onRequestDelete,
  onOpenSettings,
  settings,
  tokenUsage,
  authUser,
  firebaseConfigured,
  accountNotice,
  onGoogleSignIn,
  onSignOut,
  t,
}: SidebarProps) {
  const pinned = conversations.filter((c) => c.pinned);
  const regular = conversations.filter((c) => !c.pinned);
  const displayName = authUser?.displayName || authUser?.email || (settings.guestMode ? t.guestUser : settings.userName || t.account);
  const initials = displayName.trim().slice(0, 2).toUpperCase() || 'LX';
  const usagePct = Math.min(100, Math.round((tokenUsage.tokens / tokenUsage.limit) * 100));

  return (
    <>
      {open && (
        <button
          type="button"
          aria-label="Menüyü kapat"
          onClick={onClose}
          className="fixed inset-0 z-30 bg-black/45 backdrop-blur-[2px] md:hidden"
        />
      )}

      <aside
        aria-label="Sohbet listesi"
        className={`fixed inset-y-0 left-0 z-40 flex w-[284px] shrink-0 flex-col border-r border-sidebar-border bg-sidebar backdrop-blur-xl transition-transform duration-200 md:static md:translate-x-0 ${
          open ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex items-center justify-between px-4 pt-5 pb-3">
          <button
            type="button"
            onClick={onNewChat}
            className="text-left focus-visible:rounded-lg"
          >
            <LoxLogo />
          </button>
          <button
            type="button"
            onClick={onClose}
            aria-label="Menüyü kapat"
            className="grid size-8 place-items-center rounded-lg text-muted-foreground hover:bg-secondary md:hidden"
          >
            <X className="size-4" />
          </button>
        </div>

        <div className="space-y-2.5 px-3.5 pb-3">
          <button
            type="button"
            onClick={onNewChat}
            className="flex w-full items-center gap-2 rounded-xl bg-primary px-3.5 py-2.5 text-[13px] font-semibold text-primary-foreground shadow-xs transition-all hover:brightness-105 active:scale-[0.99]"
          >
            <Plus className="size-4" />
            <span>{t.newChat}</span>
            <kbd className="ml-auto rounded bg-primary-foreground/15 px-1.5 py-0.5 font-mono text-[10px] font-medium">
              Ctrl K
            </kbd>
          </button>

          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
            <input
              type="text"
              value={search}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder={t.searchPlaceholder}
              aria-label={t.searchPlaceholder}
              className="h-9 w-full rounded-xl border border-border bg-card pl-8.5 pr-3 text-[12.5px] text-foreground placeholder:text-muted-foreground/70 focus:border-primary/50 focus:outline-none"
            />
          </div>
        </div>

        <div className="lox-scroll flex-1 overflow-y-auto px-2.5 pb-4">
          {settings.guestMode && (
            <div className="mx-1 mb-3 flex items-center justify-between rounded-lg border border-primary/20 bg-primary/8 px-2.5 py-1.5 text-[11px] text-primary">
              <span className="font-medium">{t.guestBadge}</span>
              <span className="text-[10px] opacity-80">{t.notSaved}</span>
            </div>
          )}

          {conversations.length === 0 && (
            <p className="mx-1 mt-2 rounded-xl border border-dashed border-border px-3 py-6 text-center text-[12px] leading-relaxed text-muted-foreground">
              {search ? t.noSearchResults : t.emptyChats}
            </p>
          )}

          {pinned.length > 0 && (
            <div className="mb-3">
              <p className="px-2.5 pb-1.5 pt-1 text-[10.5px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                {t.pinned}
              </p>
              <div className="space-y-1">
                {pinned.map((chat) => (
                  <ChatRow
                    key={chat.id}
                    chat={chat}
                    active={chat.id === activeId}
                    onSelect={() => onSelectChat(chat.id)}
                    onTogglePin={() => onTogglePin(chat)}
                    onRename={() => onRequestRename(chat)}
                    onDelete={() => onRequestDelete(chat)}
                    t={t}
                  />
                ))}
              </div>
            </div>
          )}

          {regular.length > 0 && (
            <div>
              <p className="px-2.5 pb-1.5 pt-1 text-[10.5px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                {t.chats}
              </p>
              <div className="space-y-1">
                {regular.map((chat) => (
                  <ChatRow
                    key={chat.id}
                    chat={chat}
                    active={chat.id === activeId}
                    onSelect={() => onSelectChat(chat.id)}
                    onTogglePin={() => onTogglePin(chat)}
                    onRename={() => onRequestRename(chat)}
                    onDelete={() => onRequestDelete(chat)}
                    t={t}
                  />
                ))}
              </div>
            </div>
          )}
        </div>

        <div className="border-t border-sidebar-border p-3 space-y-2.5">
          <div className="rounded-xl border border-border bg-card/70 px-3 py-2">
            <div className="flex items-center justify-between text-[11px]">
              <span className="text-muted-foreground">{t.tokensToday}</span>
              <span className="font-mono font-medium text-foreground">
                {tokenUsage.tokens.toLocaleString()} / {(tokenUsage.limit / 1000).toFixed(0)}k
              </span>
            </div>
            <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-secondary">
              <div
                className="h-full rounded-full bg-primary transition-all duration-300"
                style={{ width: `${usagePct}%` }}
              />
            </div>
          </div>

          <button
            type="button"
            onClick={onOpenSettings}
            className="flex w-full items-center gap-2.5 rounded-xl px-2 py-2 text-left transition-colors hover:bg-secondary"
          >
            <span className="grid size-8 shrink-0 place-items-center rounded-full bg-primary/15 text-[11px] font-bold text-primary">
              {initials}
            </span>
            <span className="min-w-0 flex-1">
              <span className="block truncate text-[12.5px] font-semibold text-foreground">
                {displayName}
              </span>
              <span className="block truncate text-[11px] text-muted-foreground">
                {authUser ? (t.cloudSaved ?? 'Google cloud') : (firebaseConfigured ? (t.googleSignIn ?? 'Google ile giriş yap') : (t.cloudSetupRequired ?? 'Bulut ayarı gerekli'))}
              </span>
            </span>
            <Settings className="size-4 shrink-0 text-muted-foreground" />
          </button>
          {authUser ? (
            <button
              type="button"
              onClick={onSignOut}
              className="flex w-full items-center justify-center gap-2 rounded-xl border border-border bg-card/70 px-3 py-2 text-xs font-medium text-foreground hover:bg-secondary"
            >
              <LogOut className="size-3.5" />
              {t.signOut ?? 'Çıkış yap'}
            </button>
          ) : (
            <button
              type="button"
              onClick={onGoogleSignIn}
              disabled={!firebaseConfigured}
              className="flex w-full items-center justify-center gap-2 rounded-xl border border-border bg-card/70 px-3 py-2 text-xs font-medium text-foreground hover:bg-secondary disabled:cursor-not-allowed disabled:opacity-50"
              title={!firebaseConfigured ? (t.cloudSetupRequired ?? 'Firebase ayarı gerekli') : undefined}
            >
              <LogIn className="size-3.5" />
              {t.googleSignIn ?? 'Google ile giriş yap'}
            </button>
          )}
          {accountNotice && <p role="status" className="break-words px-1 text-[10px] leading-relaxed text-destructive">{accountNotice}</p>}
        </div>
      </aside>
    </>
  );
}
