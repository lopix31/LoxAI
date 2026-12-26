import { useMemo, useState } from "react";
import { Link } from "@tanstack/react-router";
import {
  LogIn,
  LogOut,
  MoreHorizontal,
  Pencil,
  Pin,
  PinOff,
  Plus,
  Search,
  Settings,
  ShieldCheck,
  Trash2,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { getMode } from "@/components/chat/models";
import { LoxLogo } from "@/components/Logo";
import { isAdminUser } from "@/lib/admin";
import { useI18n } from "@/lib/i18n";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

function ChatItem({ chat, active, onSelect, onDeleteClick, onRenameClick, onTogglePin }) {
  const { t } = useI18n();
  const Mode = getMode(chat.mode).icon;
  return (
    <div
      className={cn(
        "group relative flex items-center gap-1.5 rounded-xl pl-2.5 pr-1 transition-colors",
        active ? "bg-white/[0.1]" : "hover:bg-white/[0.055]"
      )}
    >
      {active && (
        <span className="absolute bottom-2.5 left-0 top-2.5 w-[2.5px] rounded-full bg-brand" />
      )}
      <button
        type="button"
        onClick={() => onSelect(chat.id)}
        className="flex min-w-0 flex-1 items-center gap-2.5 py-2.5 text-left"
      >
        <Mode className={cn("h-4 w-4 shrink-0", active ? "text-brand" : "text-white/40")} />
        <span className="min-w-0 flex-1">
          <span className="block truncate text-[13px] font-medium text-white/90">{chat.title}</span>
          {chat.preview && (
            <span className="mt-0.5 block truncate text-[11px] text-white/40">{chat.preview}</span>
          )}
        </span>
      </button>

      <div className="flex shrink-0 items-center gap-0.5 opacity-0 transition-opacity group-hover:opacity-100 focus-within:opacity-100">
        <button
          type="button"
          onClick={() => onTogglePin(chat)}
          title={chat.pinned ? t("common.unpin") : t("common.pin")}
          className="rounded-md p-1.5 text-white/45 transition-colors hover:bg-white/10 hover:text-brand"
        >
          {chat.pinned ? <PinOff className="h-3.5 w-3.5" /> : <Pin className="h-3.5 w-3.5" />}
        </button>

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button
              type="button"
              title={t("common.more")}
              className="rounded-md p-1.5 text-white/45 transition-colors hover:bg-white/10 hover:text-white"
            >
              <MoreHorizontal className="h-3.5 w-3.5" />
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-44">
            <DropdownMenuItem onSelect={() => onRenameClick(chat)}>
              <Pencil className="h-3.5 w-3.5" />
              {t("common.rename")}
            </DropdownMenuItem>
            <DropdownMenuItem
              onSelect={() => onDeleteClick(chat)}
              className="text-destructive focus:text-destructive"
            >
              <Trash2 className="h-3.5 w-3.5" />
              {t("common.deleteChat")}
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </div>
  );
}

export default function ChatSidebar({
  chats = [],
  activeId,
  onSelect,
  onNew,
  onDelete,
  onRename,
  onTogglePin,
  user,
  onSignOut,
  onCloseMobile,
  className,
}) {
  const { t } = useI18n();
  const [search, setSearch] = useState("");
  const [editing, setEditing] = useState(null);
  const [editTitle, setEditTitle] = useState("");
  const [deleting, setDeleting] = useState(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLocaleLowerCase("tr");
    if (!q) return chats;
    return chats.filter((c) => c.title.toLocaleLowerCase("tr").includes(q));
  }, [chats, search]);

  const pinned = filtered.filter((chat) => chat.pinned);
  const rest = filtered.filter((chat) => !chat.pinned);
  const initials = (user?.full_name || user?.email || "L").trim().charAt(0).toUpperCase();

  const openRename = (chat) => {
    setEditing(chat);
    setEditTitle(chat.title);
  };

  const submitRename = async () => {
    if (!editing || !editTitle.trim()) return;
    await onRename?.(editing, editTitle.trim());
    setEditing(null);
  };

  const confirmDelete = async () => {
    if (!deleting) return;
    await onDelete?.(deleting);
    setDeleting(null);
  };

  return (
    <aside className={cn("flex h-full w-[288px] flex-col border-r border-white/10 bg-rail", className)}>
      <div className="px-4 pb-3 pt-5">
        <div className="flex items-center justify-between px-1">
          <Link to="/" onClick={onCloseMobile}>
            <LoxLogo showTagline />
          </Link>
          {onCloseMobile && (
            <button
              type="button"
              onClick={onCloseMobile}
              aria-label="Close sidebar"
              className="rounded-lg p-1.5 text-white/50 hover:bg-white/10 hover:text-white md:hidden"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        <button
          type="button"
          onClick={onNew}
          className="mt-4 flex w-full items-center gap-2 rounded-xl border border-brand/25 bg-brand/95 px-3.5 py-2.5 text-[13px] font-semibold text-brand-foreground transition-all hover:brightness-105 active:scale-[0.99]"
        >
          <Plus className="h-4 w-4" />
          <span>{t("common.newChat")}</span>
          <kbd className="ml-auto rounded bg-black/15 px-1.5 py-0.5 font-mono text-[9.5px] opacity-75">
            Ctrl K
          </kbd>
        </button>

        {/* Search input merged from LoxAI (Figma) */}
        <div className="mt-3 flex items-center gap-2 border-b border-white/10 px-2 py-2 text-white/40">
          <Search className="h-3.5 w-3.5 shrink-0" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t("common.searchChats")}
            aria-label={t("common.searchChats")}
            className="w-full bg-transparent text-[12px] text-white/85 placeholder:text-white/35 focus:outline-none"
          />
        </div>
      </div>

      <div className="scrollbar-thin flex-1 overflow-y-auto px-2 pb-2">
        {filtered.length === 0 && (
          <p className="mx-2 my-4 rounded-xl border border-dashed border-white/10 px-3 py-5 text-center text-[11.5px] leading-relaxed text-white/35">
            {search.trim() ? t("common.emptySearch") : t("common.emptyChats")}
          </p>
        )}

        {pinned.length > 0 && (
          <>
            <p className="px-3 pb-1 pt-2 font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-white/35">
              {t("common.pinned")}
            </p>
            <div className="space-y-0.5">
              {pinned.map((chat) => (
                <ChatItem
                  key={chat.id}
                  chat={chat}
                  active={chat.id === activeId}
                  onSelect={onSelect}
                  onDeleteClick={setDeleting}
                  onRenameClick={openRename}
                  onTogglePin={onTogglePin}
                />
              ))}
            </div>
          </>
        )}

        {rest.length > 0 && (
          <>
            <div className="flex items-center justify-between px-3 pb-1 pt-3">
              <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-white/35">
                {user ? t("common.chats") : t("common.tempChats")}
              </p>
              {!user && (
                <span className="rounded-full border border-brand/20 bg-brand/10 px-2 py-0.5 font-mono text-[9px] uppercase tracking-wider text-brand/75">
                  {t("common.guestBadge")}
                </span>
              )}
            </div>
            <div className="space-y-0.5">
              {rest.map((chat) => (
                <ChatItem
                  key={chat.id}
                  chat={chat}
                  active={chat.id === activeId}
                  onSelect={onSelect}
                  onDeleteClick={setDeleting}
                  onRenameClick={openRename}
                  onTogglePin={onTogglePin}
                />
              ))}
            </div>
          </>
        )}
      </div>

      {/* Admin tab — visible ONLY to lopix037@gmail.com */}
      {isAdminUser(user) && (
        <div className="border-t border-white/10 px-3 py-2">
          <Link
            to="/admin"
            onClick={onCloseMobile}
            className="flex items-center justify-between rounded-xl border border-brand/30 bg-brand/10 px-3 py-2 text-[12px] font-semibold text-brand transition-colors hover:bg-brand/20"
          >
            <span className="flex items-center gap-2">
              <ShieldCheck className="h-3.5 w-3.5" />
              {t("common.adminPanel")}
            </span>
            <span className="rounded bg-brand/20 px-1.5 py-0.5 font-mono text-[9.5px] uppercase">
              Admin
            </span>
          </Link>
        </div>
      )}

      {/* Footer */}
      <div className="flex items-center gap-2 border-t border-white/10 px-3.5 py-3">
        {user?.avatar_url ? (
          <img
            src={user.avatar_url}
            alt={user.full_name || "Avatar"}
            className="h-8 w-8 shrink-0 rounded-full object-cover"
          />
        ) : (
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-brand/30 bg-brand/10 text-[12.5px] font-semibold text-brand">
            {user ? initials : "?"}
          </span>
        )}

        <div className="min-w-0 flex-1">
          <p className="truncate text-[12.5px] font-medium text-white/90">
            {user ? user.full_name || t("common.account") : t("common.guestUser")}
          </p>
          <p className="truncate text-[10.5px] text-white/40">
            {user ? user.email : t("common.guestSubtitle")}
          </p>
        </div>

        <Link
          to="/settings"
          title={t("common.settings")}
          aria-label={t("common.settings")}
          className="rounded-md p-1.5 text-white/45 transition-colors hover:bg-white/10 hover:text-white"
        >
          <Settings className="h-4 w-4" />
        </Link>

        {user ? (
          <button
            type="button"
            onClick={onSignOut}
            title={t("common.signOut")}
            className="rounded-md p-1.5 text-white/45 transition-colors hover:bg-white/10 hover:text-white"
          >
            <LogOut className="h-4 w-4" />
          </button>
        ) : (
          <Link
            to="/login"
            title={t("common.signIn")}
            aria-label={t("common.signIn")}
            className="rounded-md p-1.5 text-brand transition-colors hover:bg-brand/15"
          >
            <LogIn className="h-4 w-4" />
          </Link>
        )}
      </div>

      {/* Rename Dialog (merged from LoxAI Lovable) */}
      <Dialog open={Boolean(editing)} onOpenChange={(open) => !open && setEditing(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t("common.renameTitle")}</DialogTitle>
            <DialogDescription>{t("common.renamePlaceholder")}</DialogDescription>
          </DialogHeader>
          <Input
            value={editTitle}
            onChange={(e) => setEditTitle(e.target.value)}
            maxLength={120}
            autoFocus
            onKeyDown={(e) => e.key === "Enter" && submitRename()}
          />
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditing(null)}>
              {t("common.cancel")}
            </Button>
            <Button disabled={!editTitle.trim()} onClick={submitRename}>
              {t("common.save")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog (merged from LoxAI Lovable) */}
      <Dialog open={Boolean(deleting)} onOpenChange={(open) => !open && setDeleting(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t("common.deleteConfirmTitle")}</DialogTitle>
            <DialogDescription>
              “{deleting?.title}” — {t("common.deleteConfirmCopy")}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleting(null)}>
              {t("common.cancel")}
            </Button>
            <Button variant="destructive" onClick={confirmDelete}>
              {t("common.deleteChat")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </aside>
  );
}
