import { useEffect, useMemo, useRef, useState } from 'react';
import { Menu, Moon, SlidersHorizontal, Sparkles, Sun } from 'lucide-react';
import { Composer } from '@/components/Composer';
import { MessageList } from '@/components/MessageList';
import { DeleteModal, ImageLightbox, RenameModal, SettingsModal } from '@/components/Modals';
import { Sidebar } from '@/components/Sidebar';
import { generateImage, streamChatCompletion } from '@/lib/ai';
import { dictionaries } from '@/lib/i18n';
import {
  initializeFirebase,
  loadCloudConversations,
  observeFirebaseAuth,
  signInWithGoogle,
  signOutFirebase,
  saveCloudConversations,
  type LoxAIUser,
} from '@/lib/firebase';
import {
  addTokenUsage,
  loadConversations,
  loadSettings,
  loadTokenUsage,
  saveConversations,
  saveSettings,
  sortConversations,
} from '@/lib/storage';
import type { Attachment, ChatMessage, ChatMode, Conversation, UserSettings } from '@/types/loxai';

export default function App() {
  const [settings, setSettings] = useState<UserSettings>(() => loadSettings());
  const [conversations, setConversations] = useState<Conversation[]>(() =>
    loadConversations(),
  );
  const [tokenUsage, setTokenUsage] = useState(() => loadTokenUsage());
  const [activeId, setActiveId] = useState<string | null>(null);
  const [mode, setMode] = useState<ChatMode>('companion');
  const [input, setInput] = useState('');
  const [attachments, setAttachments] = useState<Attachment[]>([]);
  const [search, setSearch] = useState('');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const [firebaseConfigured, setFirebaseConfigured] = useState(false);
  const [authUser, setAuthUser] = useState<LoxAIUser | null>(null);
  const [cloudReady, setCloudReady] = useState(false);
  const [accountNotice, setAccountNotice] = useState('');

  const [renaming, setRenaming] = useState<Conversation | null>(null);
  const [deleting, setDeleting] = useState<Conversation | null>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [lightbox, setLightbox] = useState<{ url: string; prompt?: string } | null>(null);

  const abortRef = useRef<AbortController | null>(null);
  const t = dictionaries[settings.language];

  const activeConversation = useMemo(
    () => conversations.find((c) => c.id === activeId) ?? null,
    [conversations, activeId],
  );

  const visibleConversations = useMemo(() => {
    const query = search.trim().toLocaleLowerCase(settings.language);
    const sorted = sortConversations(conversations);
    if (!query) return sorted;
    return sorted.filter(
      (c) =>
        c.title.toLocaleLowerCase(settings.language).includes(query) ||
        c.preview.toLocaleLowerCase(settings.language).includes(query),
    );
  }, [conversations, search, settings.language]);

  useEffect(() => {
    saveSettings(settings);
    document.documentElement.classList.toggle('dark', settings.theme === 'dark');
    document.documentElement.lang = settings.language;
    document.documentElement.dir = ['ar', 'he'].includes(settings.language) ? 'rtl' : 'ltr';
  }, [settings]);

  useEffect(() => {
    if (!authUser) saveConversations(conversations, settings.guestMode);
  }, [conversations, settings.guestMode, authUser]);

  useEffect(() => {
    let active = true;
    let unsubscribe = () => {};
    void initializeFirebase().then((configured) => {
      if (!active) return;
      setFirebaseConfigured(configured);
      if (!configured) {
        setCloudReady(true);
        return;
      }
      unsubscribe = observeFirebaseAuth(async (user) => {
        setAuthUser(user);
        setCloudReady(false);
        setAccountNotice('');
        if (!user) {
          setCloudReady(true);
          return;
        }
        try {
          const cloudChats = await loadCloudConversations(user.uid);
          if (!active) return;
          // Never merge anonymous browser history into a signed-in account automatically:
          // a shared device could otherwise copy one person's chats into another account.
          setConversations(sortConversations(cloudChats));
          setCloudReady(true);
        } catch (error) {
          console.error('Bulut sohbetleri yüklenemedi:', error);
          setAccountNotice('Bulut sohbetleri yüklenemedi. Firebase ayarlarını ve Firestore kurallarını kontrol et.');
          setCloudReady(false);
        }
      });
    });
    return () => {
      active = false;
      unsubscribe();
    };
  }, []);

  useEffect(() => {
    if (!authUser || !cloudReady || settings.guestMode) return;
    const timer = window.setTimeout(() => {
      void saveCloudConversations(authUser.uid, conversations).catch((error) => {
        console.error('Bulut sohbetleri kaydedilemedi:', error);
        setAccountNotice('Buluta kaydedilemedi. İnternet bağlantını ve Firestore kurallarını kontrol et.');
      });
    }, 650);
    return () => window.clearTimeout(timer);
  }, [authUser, cloudReady, conversations, settings.guestMode]);

  async function handleGoogleSignIn() {
    try {
      setAccountNotice('');
      await signInWithGoogle();
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Google ile giriş yapılamadı.';
      setAccountNotice(message);
    }
  }

  async function handleSignOut() {
    try {
      await signOutFirebase();
      setCloudReady(false);
      setConversations([]);
      setActiveId(null);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Çıkış yapılamadı.';
      setAccountNotice(message);
    }
  }

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        startNewChat();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  function startNewChat() {
    if (abortRef.current) {
      abortRef.current.abort();
      abortRef.current = null;
    }
    setIsGenerating(false);
    setActiveId(null);
    setInput('');
    setAttachments([]);
    setSidebarOpen(false);
  }

  function selectChat(id: string) {
    if (abortRef.current) {
      abortRef.current.abort();
      abortRef.current = null;
    }
    setIsGenerating(false);
    const found = conversations.find((c) => c.id === id);
    if (found) {
      setActiveId(found.id);
      setMode(found.mode);
    }
    setSidebarOpen(false);
  }

  function updateConversation(id: string, updater: (prev: Conversation) => Conversation) {
    setConversations((prev) => prev.map((c) => (c.id === id ? updater(c) : c)));
  }

  async function runAssistant(
    conversationId: string,
    historyForApi: ChatMessage[],
    assistantMessageId: string,
    chatMode: ChatMode,
    promptForImage: string,
  ) {
    const controller = new AbortController();
    abortRef.current = controller;
    setIsGenerating(true);

    try {
      if (chatMode === 'image') {
        const imgResult = await generateImage(promptForImage, settings, controller.signal);
        setTokenUsage(addTokenUsage(320));
        updateConversation(conversationId, (conv) => ({
          ...conv,
          preview: imgResult.caption || t.imageReady,
          updatedAt: new Date().toISOString(),
          messages: conv.messages.map((m) =>
            m.id === assistantMessageId
              ? {
                  ...m,
                  text: imgResult.caption || t.imageReady,
                  imageUrl: imgResult.imageUrl,
                  imagePrompt: imgResult.translatedPrompt,
                  modelLabel: imgResult.modelLabel,
                }
              : m,
          ),
        }));
      } else {
        const result = await streamChatCompletion(
          historyForApi,
          chatMode,
          settings,
          controller.signal,
          {
            onDelta: (accumulatedText) => {
              updateConversation(conversationId, (conv) => ({
                ...conv,
                messages: conv.messages.map((m) =>
                  m.id === assistantMessageId ? { ...m, text: accumulatedText } : m,
                ),
              }));
            },
          },
        );

        setTokenUsage(addTokenUsage(result.tokensUsed));
        updateConversation(conversationId, (conv) => ({
          ...conv,
          preview: result.text.replace(/\s+/g, ' ').slice(0, 56),
          updatedAt: new Date().toISOString(),
          messages: conv.messages.map((m) =>
            m.id === assistantMessageId
              ? { ...m, text: result.text, modelLabel: result.modelLabel }
              : m,
          ),
        }));
      }
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') {
        return;
      }
      const detail = error instanceof Error ? error.message : 'Bağlantı hatası';
      updateConversation(conversationId, (conv) => ({
        ...conv,
        preview: detail.slice(0, 48),
        updatedAt: new Date().toISOString(),
        messages: conv.messages.map((m) =>
          m.id === assistantMessageId
            ? {
                ...m,
                text: `Yanıt alınamadı: ${detail}`,
                error: true,
              }
            : m,
        ),
      }));
    } finally {
      if (abortRef.current === controller) {
        abortRef.current = null;
      }
      setIsGenerating(false);
    }
  }

  async function handleSend(overrideText?: string) {
    const text = (overrideText ?? input).trim();
    if ((!text && attachments.length === 0) || isGenerating) return;

    const effectiveText =
      text ||
      (attachments.length > 0
        ? `Eklenen dosyaları incele (${attachments.map((a) => a.name).join(', ')})`
        : '');

    const now = new Date().toISOString();
    const userMsg: ChatMessage = {
      id: crypto.randomUUID(),
      role: 'user',
      text: effectiveText,
      attachments: attachments.length > 0 ? [...attachments] : undefined,
      createdAt: now,
      mode,
    };

    const assistantMsgId = crypto.randomUUID();
    const assistantPlaceholder: ChatMessage = {
      id: assistantMsgId,
      role: 'assistant',
      text: '',
      createdAt: now,
      mode,
    };

    let targetId = activeId;
    let historyForApi: ChatMessage[] = [];

    if (!targetId || !activeConversation) {
      targetId = crypto.randomUUID();
      const title =
        effectiveText.length > 48 ? `${effectiveText.slice(0, 48)}…` : effectiveText;
      const newConv: Conversation = {
        id: targetId,
        title,
        mode,
        pinned: false,
        preview: t.thinking,
        createdAt: now,
        updatedAt: now,
        messages: [userMsg, assistantPlaceholder],
      };
      setConversations((prev) => [newConv, ...prev]);
      setActiveId(targetId);
      historyForApi = [userMsg];
    } else {
      historyForApi = [...activeConversation.messages, userMsg];
      updateConversation(targetId, (conv) => ({
        ...conv,
        mode,
        updatedAt: now,
        messages: [...conv.messages, userMsg, assistantPlaceholder],
      }));
    }

    if (!overrideText) {
      setInput('');
      setAttachments([]);
    }

    await runAssistant(targetId, historyForApi, assistantMsgId, mode, effectiveText);
  }

  async function handleRegenerate(assistantMessageId: string) {
    if (!activeConversation || isGenerating) return;
    const idx = activeConversation.messages.findIndex((m) => m.id === assistantMessageId);
    if (idx <= 0) return;

    const historyBefore = activeConversation.messages.slice(0, idx);
    const lastUser = [...historyBefore].reverse().find((m) => m.role === 'user');
    if (!lastUser) return;

    const newAssistantId = crypto.randomUUID();
    const placeholder: ChatMessage = {
      id: newAssistantId,
      role: 'assistant',
      text: '',
      createdAt: new Date().toISOString(),
      mode,
    };

    updateConversation(activeConversation.id, (conv) => ({
      ...conv,
      messages: [...historyBefore, placeholder],
    }));

    await runAssistant(activeConversation.id, historyBefore, newAssistantId, mode, lastUser.text);
  }

  function handleStop() {
    if (abortRef.current) {
      abortRef.current.abort();
      abortRef.current = null;
    }
    setIsGenerating(false);
  }

  return (
    <div className="editorial-backdrop flex h-dvh overflow-hidden text-foreground">
      <Sidebar
        open={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        conversations={visibleConversations}
        activeId={activeId}
        search={search}
        onSearchChange={setSearch}
        onNewChat={startNewChat}
        onSelectChat={selectChat}
        onTogglePin={(chat) =>
          updateConversation(chat.id, (prev) => ({ ...prev, pinned: !prev.pinned }))
        }
        onRequestRename={(chat) => setRenaming(chat)}
        onRequestDelete={(chat) => setDeleting(chat)}
        onOpenSettings={() => setSettingsOpen(true)}
        settings={settings}
        tokenUsage={tokenUsage}
        authUser={authUser}
        firebaseConfigured={firebaseConfigured}
        accountNotice={accountNotice}
        onGoogleSignIn={() => void handleGoogleSignIn()}
        onSignOut={() => void handleSignOut()}
        t={t}
      />

      <main className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-16 shrink-0 items-center justify-between gap-3 border-b border-border/80 bg-background/80 px-4 backdrop-blur-md sm:px-7">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Sohbet listesini aç"
              className="grid size-9 shrink-0 place-items-center rounded-xl border border-border bg-card text-foreground hover:bg-secondary md:hidden"
            >
              <Menu className="size-4" />
            </button>

            <div className="flex min-w-0 items-center gap-2.5">
              <span className="truncate text-sm font-semibold text-foreground">
                {activeConversation ? activeConversation.title : 'LoxAI'}
              </span>
              <span className="hidden items-center gap-1 rounded-full border border-border bg-card px-2.5 py-0.5 text-[11px] font-medium text-muted-foreground sm:inline-flex">
                <Sparkles className="size-3 text-primary" />
                {t.modes[mode].name}
              </span>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={() =>
                setSettings((prev) => ({
                  ...prev,
                  theme: prev.theme === 'dark' ? 'light' : 'dark',
                }))
              }
              aria-label={settings.theme === 'dark' ? t.toggleToLight : t.toggleToDark}
              title={settings.theme === 'dark' ? t.toggleToLight : t.toggleToDark}
              className="grid size-9 place-items-center rounded-full border border-border bg-card text-foreground shadow-2xs transition-colors hover:bg-secondary"
            >
              {settings.theme === 'dark' ? (
                <Sun className="size-4 text-primary" />
              ) : (
                <Moon className="size-4 text-foreground" />
              )}
            </button>

            <button
              type="button"
              onClick={() => setSettingsOpen(true)}
              className="inline-flex shrink-0 items-center gap-2 rounded-full border border-border bg-card px-3.5 py-1.5 text-xs font-medium text-foreground shadow-2xs transition-colors hover:bg-secondary"
            >
              <SlidersHorizontal className="size-3.5 text-muted-foreground" />
              <span className="hidden sm:inline">{t.settings}</span>
            </button>
          </div>
        </header>

        <MessageList
          messages={activeConversation?.messages ?? []}
          mode={mode}
          isGenerating={isGenerating}
          onSelectPrompt={(prompt) => void handleSend(prompt)}
          onRegenerate={(msgId) => void handleRegenerate(msgId)}
          onZoomImage={(url, prompt) => setLightbox({ url, prompt })}
          t={t}
        />

        <Composer
          value={input}
          onChange={setInput}
          mode={mode}
          onModeChange={(nextMode) => {
            setMode(nextMode);
            if (activeConversation) {
              updateConversation(activeConversation.id, (prev) => ({
                ...prev,
                mode: nextMode,
              }));
            }
          }}
          attachments={attachments}
          onAddAttachments={(files) => setAttachments((prev) => [...prev, ...files].slice(0, 4))}
          onRemoveAttachment={(id) =>
            setAttachments((prev) => prev.filter((item) => item.id !== id))
          }
          onSubmit={() => void handleSend()}
          onStop={handleStop}
          isGenerating={isGenerating}
          t={t}
        />
      </main>

      <RenameModal
        key={renaming?.id ?? 'rename'}
        conversation={renaming}
        onClose={() => setRenaming(null)}
        onSave={(newTitle) => {
          if (renaming) {
            updateConversation(renaming.id, (prev) => ({
              ...prev,
              title: newTitle,
              updatedAt: new Date().toISOString(),
            }));
          }
          setRenaming(null);
        }}
        t={t}
      />

      <DeleteModal
        conversation={deleting}
        onClose={() => setDeleting(null)}
        onConfirm={() => {
          if (deleting) {
            setConversations((prev) => prev.filter((c) => c.id !== deleting.id));
            if (activeId === deleting.id) {
              startNewChat();
            }
          }
          setDeleting(null);
        }}
        t={t}
      />

      <SettingsModal
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        settings={settings}
        onUpdateSettings={setSettings}
        conversations={conversations}
        onImportConversations={(imported) => {
          setConversations((prev) => {
            const existingIds = new Set(prev.map((c) => c.id));
            const merged = [...prev];
            for (const item of imported) {
              if (item && typeof item.id === 'string' && !existingIds.has(item.id)) {
                merged.push(item);
              }
            }
            return sortConversations(merged);
          });
        }}
        onClearAll={() => {
          setConversations([]);
          startNewChat();
        }}
        t={t}
      />

      <ImageLightbox
        image={lightbox}
        onClose={() => setLightbox(null)}
        downloadLabel={t.downloadImage}
      />
    </div>
  );
}
