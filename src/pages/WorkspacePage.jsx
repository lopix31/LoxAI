import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { Menu, Moon, Sun } from "lucide-react";
import { toast } from "sonner";
import { db } from "@/api/base44Client";
import { useAuth } from "@/lib/AuthContext";
import { useI18n } from "@/lib/i18n";
import { useTheme } from "@/lib/theme";
import ChatSidebar from "@/components/chat/ChatSidebar";
import ChatPanel from "@/components/chat/ChatPanel";
import { Button } from "@/components/ui/button";

export default function WorkspacePage({ initialChatId = null }) {
  const { user, logout } = useAuth();
  const { t, lang, setLang } = useI18n();
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();

  const [chats, setChats] = useState([]);
  const [activeId, setActiveId] = useState(initialChatId);
  const [mode, setMode] = useState("companion");
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const loadChats = useCallback(async () => {
    try {
      const page = await db.entities.Conversation.filter({}, { sort: "-updated_date", limit: 200 });
      const items = page.items ?? [];
      setChats(items);
      if (initialChatId) {
        const match = items.find((c) => c.id === initialChatId);
        if (match?.mode) setMode(match.mode);
      }
    } catch {
      setChats([]);
    }
  }, [initialChatId]);

  useEffect(() => {
    loadChats();
  }, [loadChats, user?.id]);

  useEffect(() => {
    setActiveId(initialChatId);
  }, [initialChatId]);

  const handleNewChat = useCallback(() => {
    setActiveId(null);
    setSidebarOpen(false);
    navigate({ to: "/" });
  }, [navigate]);

  // Ctrl+K / Cmd+K shortcut merged from LoxAI (Figma)
  useEffect(() => {
    const onKeyDown = (event) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        handleNewChat();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [handleNewChat]);

  const activeChat = chats.find((c) => c.id === activeId) || null;
  const activeMode = activeChat?.mode || mode;

  const handleSelectChat = (id) => {
    const found = chats.find((c) => c.id === id);
    if (found?.mode) setMode(found.mode);
    setActiveId(id);
    setSidebarOpen(false);
    navigate({ to: "/chat/$chatId", params: { chatId: id } });
  };

  const handleModeChange = async (nextMode) => {
    setMode(nextMode);
    if (activeId) {
      await db.entities.Conversation.update(activeId, { mode: nextMode }).catch(() => {});
      loadChats();
    }
  };

  const handleCreated = (created) => {
    setActiveId(created.id);
    setChats((prev) => [created, ...prev.filter((c) => c.id !== created.id)]);
    navigate({ to: "/chat/$chatId", params: { chatId: created.id }, replace: true });
  };

  const handleTogglePin = async (chat) => {
    await db.entities.Conversation.update(chat.id, { pinned: !chat.pinned });
    loadChats();
  };

  const handleRename = async (chat, nextTitle) => {
    await db.entities.Conversation.update(chat.id, { title: nextTitle });
    loadChats();
    toast.success(t("settings.savedToast"));
  };

  const handleDelete = async (chat) => {
    // Delete associated messages as well
    const msgPage = await db.entities.Message.filter({ conversation_id: chat.id }, { limit: 500 });
    for (const msg of msgPage.items ?? []) {
      await db.entities.Message.delete(msg.id).catch(() => {});
    }
    await db.entities.Conversation.delete(chat.id);
    if (activeId === chat.id) {
      handleNewChat();
    }
    loadChats();
  };

  const handleSignOut = async () => {
    await logout();
    toast.success(t("common.signOut"));
  };

  return (
    <div className="lox-ambient-bg flex h-dvh overflow-hidden bg-background text-foreground">
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-30 bg-black/65 backdrop-blur-sm md:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      <div
        className={`fixed inset-y-0 left-0 z-40 transition-transform duration-200 md:static md:z-10 md:translate-x-0 ${
          sidebarOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <ChatSidebar
          chats={chats}
          activeId={activeId}
          onSelect={handleSelectChat}
          onNew={handleNewChat}
          onDelete={handleDelete}
          onRename={handleRename}
          onTogglePin={handleTogglePin}
          user={user}
          onSignOut={handleSignOut}
          onCloseMobile={() => setSidebarOpen(false)}
        />
      </div>

      <main className="relative z-10 flex min-w-0 flex-1 flex-col">
        <header className="flex h-[68px] shrink-0 items-center gap-3 border-b border-border/80 bg-background/60 px-4 backdrop-blur-md sm:px-6">
          <button
            type="button"
            onClick={() => setSidebarOpen(true)}
            aria-label="Open menu"
            className="flex h-9 w-9 items-center justify-center rounded-xl border border-border text-foreground md:hidden"
          >
            <Menu className="h-4 w-4" />
          </button>

          <div className="min-w-0 flex-1">
            <h2 className="truncate text-[14px] font-semibold text-foreground">
              {activeChat?.title || "LoxAI"}
            </h2>
          </div>

          <button
            type="button"
            onClick={() => setLang(lang === "tr" ? "en" : "tr")}
            className="rounded-lg border border-border px-2.5 py-1.5 font-mono text-[11px] font-semibold uppercase text-muted-foreground transition-colors hover:border-primary/40 hover:text-foreground"
            title="TR / EN"
          >
            {lang}
          </button>

          <button
            type="button"
            onClick={toggleTheme}
            aria-label="Toggle theme"
            className="flex h-9 w-9 items-center justify-center rounded-xl border border-border text-muted-foreground transition-colors hover:border-primary/40 hover:text-foreground"
          >
            {theme === "dark" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>

          {!user && (
            <Button size="sm" variant="outline" asChild className="border-primary/35 text-primary hover:bg-primary hover:text-primary-foreground">
              <Link to="/login">{t("common.signIn")}</Link>
            </Button>
          )}
        </header>

        <ChatPanel
          conversationId={activeId}
          mode={activeMode}
          onModeChange={handleModeChange}
          onCreated={handleCreated}
          onChanged={loadChats}
        />
      </main>
    </div>
  );
}
