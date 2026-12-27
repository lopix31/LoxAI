import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "@tanstack/react-router";
import {
  ArrowLeft,
  Brain,
  ExternalLink,
  Gauge,
  KeyRound,
  Loader2,
  Lock,
  MessageSquare,
  Pencil,
  Search,
  ShieldCheck,
  Sparkles,
  Users,
} from "lucide-react";
import { toast } from "sonner";
import { db, getLocalSettings, saveLocalSettings } from "@/api/base44Client";
import { ADMIN_EMAIL, isAdminUser } from "@/lib/admin";
import {
  getTodayTokenUsage,
  LOXAI_IDENTITY,
  LOVABLE_IMAGE_MODEL,
  LOVABLE_TEXT_MODEL,
  resetTodayTokenUsage,
} from "@/lib/ai";
import {
  extractKeywords,
  getMemoryStats,
  listMemories,
  MEMORY_EVENT,
  runSilentBackgroundLearning,
  saveMemory,
  updateMemory,
} from "@/lib/memory";
import { researchTopic } from "@/lib/researcher";
import { useAuth } from "@/lib/AuthContext";
import { useI18n } from "@/lib/i18n";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

function readRegisteredUsers() {
  try {
    const raw = window.localStorage.getItem("loxai_b44_users");
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed)
      ? parsed.map(({ password: _p, ...safe }) => safe)
      : [];
  } catch {
    return [];
  }
}

export default function AdminPage() {
  const { user, isLoading } = useAuth();
  const { t, lang } = useI18n();
  const allowed = isAdminUser(user);

  const [tab, setTab] = useState("overview");
  const [counts, setCounts] = useState({ chats: 0, messages: 0, users: 0 });
  const [usage, setUsage] = useState({ used: 0, limit: 50000, remaining: 50000 });
  const [memStats, setMemStats] = useState({
    total: 0,
    background: 0,
    conversation: 0,
    manual: 0,
    totalHits: 0,
  });
  const [memories, setMemories] = useState([]);
  const [memFilter, setMemFilter] = useState("all");
  const [memSearch, setMemSearch] = useState("");
  const [learnTopic, setLearnTopic] = useState("");
  const [learnBusy, setLearnBusy] = useState(false);
  const [users, setUsers] = useState([]);

  // Chat replies editing state
  const [chatsById, setChatsById] = useState({});
  const [replies, setReplies] = useState([]);
  const [replySearch, setReplySearch] = useState("");

  // Edit Learning Memory Dialog
  const [editingMemory, setEditingMemory] = useState(null);
  const [memForm, setMemForm] = useState({ topic: "", summary: "", content: "", tags: "" });
  const [memSaveBusy, setMemSaveBusy] = useState(false);

  // Edit Chat Reply Dialog
  const [editingReply, setEditingReply] = useState(null);
  const [replyContent, setReplyContent] = useState("");
  const [replySyncMemory, setReplySyncMemory] = useState(true);
  const [replySaveBusy, setReplySaveBusy] = useState(false);

  // Admin-only engine & OAuth settings
  const [lovableApiUrl, setLovableApiUrl] = useState("");
  const [apiBaseUrl, setApiBaseUrl] = useState("");
  const [apiKey, setApiKey] = useState("");
  const [textModel, setTextModel] = useState(LOVABLE_TEXT_MODEL);
  const [dailyTokenLimit, setDailyTokenLimit] = useState(50000);
  const [googleClientId, setGoogleClientId] = useState("");
  const [learningEnabled, setLearningEnabled] = useState(true);
  const [backgroundResearchEnabled, setBackgroundResearchEnabled] = useState(true);
  const [backgroundResearchCount, setBackgroundResearchCount] = useState(3);

  const loadAll = useCallback(async () => {
    if (!allowed) return;
    const [chatPage, msgPage, tok, st, memList] = await Promise.all([
      db.entities.Conversation.filter({}, { sort: "-updated_date", limit: 500 }).catch(() => ({
        items: [],
        total: 0,
      })),
      db.entities.Message.filter({}, { sort: "-created_date", limit: 2000 }).catch(() => ({
        items: [],
        total: 0,
      })),
      getTodayTokenUsage().catch(() => ({ used: 0, limit: 50000, remaining: 50000 })),
      getMemoryStats().catch(() => ({
        total: 0,
        background: 0,
        conversation: 0,
        manual: 0,
        totalHits: 0,
      })),
      listMemories({ sourceType: memFilter, search: memSearch, limit: 300 }).catch(() => []),
    ]);
    const localUsers = readRegisteredUsers();
    const chatItems = chatPage?.items ?? [];
    const msgItems = msgPage?.items ?? [];

    const chatMap = {};
    for (const c of chatItems) {
      chatMap[c.id] = c;
    }

    // Build user question map per conversation so admin sees what each reply answered
    const orderedMsgs = [...msgItems].sort((a, b) =>
      String(a.created_date || "").localeCompare(String(b.created_date || ""))
    );
    const lastUserByChat = {};
    const assistantList = [];
    for (const m of orderedMsgs) {
      if (m.role === "user") {
        lastUserByChat[m.conversation_id] = m.content || "";
      } else if (m.role === "assistant" && !m.image_url) {
        assistantList.push({
          ...m,
          promptQuestion: lastUserByChat[m.conversation_id] || "",
          chatTitle: chatMap[m.conversation_id]?.title || "Sohbet",
        });
      }
    }
    assistantList.reverse();

    setChatsById(chatMap);
    setReplies(assistantList);
    setCounts({
      chats: chatPage?.total ?? chatItems.length,
      messages: msgPage?.total ?? msgItems.length,
      users: localUsers.length,
    });
    setUsers(localUsers);
    setUsage(tok);
    setMemStats(st);
    setMemories(memList);
  }, [allowed, memFilter, memSearch]);

  useEffect(() => {
    if (!allowed) return;
    const s = getLocalSettings();
    setLovableApiUrl(s.lovableApiUrl || "");
    setApiBaseUrl(s.apiBaseUrl || "");
    setApiKey(s.apiKey || "");
    setTextModel(s.textModel || LOVABLE_TEXT_MODEL);
    setDailyTokenLimit(Number(s.dailyTokenLimit) || 50000);
    setGoogleClientId(s.googleClientId || "");
    setLearningEnabled(s.learningEnabled !== false);
    setBackgroundResearchEnabled(s.backgroundResearchEnabled !== false);
    setBackgroundResearchCount(Number(s.backgroundResearchCount) || 3);
  }, [allowed]);

  useEffect(() => {
    loadAll();
    const handler = () => loadAll();
    window.addEventListener(MEMORY_EVENT, handler);
    return () => window.removeEventListener(MEMORY_EVENT, handler);
  }, [loadAll]);

  const filteredReplies = useMemo(() => {
    const q = replySearch.trim().toLocaleLowerCase("tr");
    if (!q) return replies;
    return replies.filter((r) => {
      const hay = `${r.chatTitle || ""} ${r.promptQuestion || ""} ${r.content || ""}`.toLocaleLowerCase(
        "tr"
      );
      return hay.includes(q);
    });
  }, [replies, replySearch]);

  async function handleSaveEngine(e) {
    e.preventDefault();
    saveLocalSettings({
      lovableApiUrl: lovableApiUrl.trim().replace(/\/+$/, ""),
      apiBaseUrl: apiBaseUrl.trim(),
      apiKey: apiKey.trim(),
      textModel: textModel.trim() || LOVABLE_TEXT_MODEL,
      dailyTokenLimit: Math.max(1000, Number(dailyTokenLimit) || 50000),
      googleClientId: googleClientId.trim(),
      learningEnabled,
      backgroundResearchEnabled,
      backgroundResearchCount: Math.max(1, Math.min(6, Number(backgroundResearchCount) || 3)),
    });
    setUsage(await getTodayTokenUsage());
    toast.success("Yönetici ayarları kaydedildi.");
  }

  async function handleResetQuota() {
    setUsage(await resetTodayTokenUsage());
    toast.success("Günlük token sayacı sıfırlandı.");
  }

  async function handleLearnNow(e) {
    e.preventDefault();
    const topic = learnTopic.trim();
    if (!topic || learnBusy) return;
    setLearnBusy(true);
    try {
      const research = await researchTopic({ mode: "companion", query: topic, lang });
      if (research?.text) {
        await saveMemory({
          topic,
          query: topic,
          summary: research.text.replace(/[#*`>]/g, "").replace(/\s+/g, " ").slice(0, 260),
          content: research.text,
          sources: research.sources || [],
          sourceType: "manual",
          lang,
        });
      }
      const bg = await runSilentBackgroundLearning({
        query: topic,
        topic,
        primarySources: research?.sources || [],
        mode: "companion",
        lang,
      });
      setLearnTopic("");
      await loadAll();
      toast.success(
        `Öğrenme tamamlandı (+${(bg?.learnedCount || 0) + (research?.text ? 1 : 0)} kayıt).`
      );
    } catch {
      toast.error("Araştırma sırasında hata oluştu.");
    } finally {
      setLearnBusy(false);
    }
  }

  function openEditMemory(item) {
    setEditingMemory(item);
    setMemForm({
      topic: item.topic || "",
      summary: item.summary || "",
      content: item.content || "",
      tags: Array.isArray(item.tags) ? item.tags.join(", ") : "",
    });
  }

  async function handleSaveMemoryEdit(e) {
    e.preventDefault();
    if (!editingMemory || memSaveBusy) return;
    if (!memForm.topic.trim() || !memForm.content.trim()) {
      toast.error("Başlık ve cevap içeriği boş olamaz.");
      return;
    }
    setMemSaveBusy(true);
    try {
      await updateMemory(editingMemory.id, {
        topic: memForm.topic,
        summary: memForm.summary,
        content: memForm.content,
        tags: memForm.tags,
      });
      setEditingMemory(null);
      await loadAll();
      toast.success("Cevap güncellendi ve öncelikli öğrenme belleğine kaydedildi.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Kayıt güncellenemedi.");
    } finally {
      setMemSaveBusy(false);
    }
  }

  function openEditReply(reply) {
    setEditingReply(reply);
    setReplyContent(reply.content || "");
    setReplySyncMemory(Boolean(reply.promptQuestion));
  }

  async function handleSaveReplyEdit(e) {
    e.preventDefault();
    if (!editingReply || replySaveBusy) return;
    const nextText = replyContent.trim();
    if (!nextText) {
      toast.error("Cevap metni boş olamaz.");
      return;
    }
    setReplySaveBusy(true);
    try {
      await db.entities.Message.update(editingReply.id, { content: nextText });

      // Update conversation preview if this is the newest message in that conversation
      const chatMsgs = replies.filter((r) => r.conversation_id === editingReply.conversation_id);
      if (chatMsgs[0]?.id === editingReply.id && chatsById[editingReply.conversation_id]) {
        await db.entities.Conversation.update(editingReply.conversation_id, {
          preview: nextText.replace(/\s+/g, " ").slice(0, 60),
        }).catch(() => {});
      }

      if (replySyncMemory && (editingReply.promptQuestion || editingReply.chatTitle)) {
        const topicName = (editingReply.promptQuestion || editingReply.chatTitle)
          .replace(/[?!.,;:]+$/g, "")
          .trim()
          .slice(0, 60);
        await saveMemory({
          topic: topicName,
          query: editingReply.promptQuestion || topicName,
          summary: nextText.replace(/[#*`>]/g, "").replace(/\s+/g, " ").slice(0, 260),
          content: nextText,
          tags: extractKeywords(`${topicName} ${editingReply.promptQuestion || ""}`, 8),
          sources: editingReply.sources || [],
          sourceType: "manual",
          lang,
          editedByAdmin: true,
        });
      }

      setEditingReply(null);
      await loadAll();
      toast.success(
        replySyncMemory
          ? "Cevap düzenlendi ve gelecekteki sorular için öğrenme belleğine kaydedildi."
          : "Sohbet cevabı güncellendi."
      );
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Cevap güncellenemedi.");
    } finally {
      setReplySaveBusy(false);
    }
  }

  if (isLoading) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-background">
        <Loader2 className="h-5 w-5 animate-spin text-primary" />
      </div>
    );
  }

  if (!allowed) {
    return (
      <div className="lox-ambient-bg flex min-h-dvh items-center justify-center bg-background px-4 text-foreground">
        <div className="w-full max-w-md rounded-2xl border border-border bg-card p-8 text-center shadow-sm">
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-2xl border border-destructive/30 bg-destructive/10 text-destructive">
            <Lock className="h-6 w-6" />
          </div>
          <h1 className="text-xl font-bold">Yetkisiz Erişim</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Bu sekme yalnızca yetkili yönetici hesabı ({ADMIN_EMAIL}) için kullanılabilir.
          </p>
          <div className="mt-6 flex items-center justify-center gap-2">
            <Button variant="outline" asChild>
              <Link to="/">
                <ArrowLeft className="h-4 w-4" />
                {t("common.backToChat")}
              </Link>
            </Button>
            {!user && (
              <Button asChild>
                <Link to="/login">{t("common.signIn")}</Link>
              </Button>
            )}
          </div>
        </div>
      </div>
    );
  }

  const tabs = [
    { id: "overview", label: "Genel Bakış", icon: ShieldCheck },
    { id: "replies", label: "Cevaplar", icon: MessageSquare },
    { id: "memory", label: "Öğrenme Belleği", icon: Brain },
    { id: "engine", label: "Motor & API", icon: KeyRound },
    { id: "users", label: "Kullanıcılar", icon: Users },
  ];

  const pct = Math.min(100, Math.round((usage.used / Math.max(1, usage.limit)) * 100));

  return (
    <div className="lox-ambient-bg min-h-dvh bg-background text-foreground">
      <div className="relative z-10 mx-auto max-w-5xl px-4 py-8 sm:px-6">
        <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
          <div>
            <Link
              to="/"
              className="mb-3 inline-flex items-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-primary"
            >
              <ArrowLeft className="h-4 w-4" />
              {t("common.backToChat")}
            </Link>
            <h1 className="flex items-center gap-2.5 text-3xl font-bold tracking-tight">
              <ShieldCheck className="h-7 w-7 text-primary" />
              Yönetici Paneli
            </h1>
            <p className="mt-1 text-sm text-muted-foreground">
              Yalnızca <strong className="text-foreground">{ADMIN_EMAIL}</strong> hesabına görünür.
            </p>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-primary/30 bg-primary/10 px-3 py-1 font-mono text-[11px] font-semibold text-primary">
            <span className="h-1.5 w-1.5 rounded-full bg-primary" />
            ADMIN · {user.email}
          </span>
        </div>

        {/* Navigation Tabs */}
        <div className="mb-6 flex flex-wrap gap-2 border-b border-border pb-3">
          {tabs.map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`inline-flex items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-semibold transition-colors ${
                  active
                    ? "border-primary/40 bg-primary/15 text-primary"
                    : "border-border bg-card text-muted-foreground hover:text-foreground"
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {item.label}
              </button>
            );
          })}
        </div>

        {tab === "overview" && (
          <div className="space-y-5">
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <div className="rounded-2xl border border-border bg-card p-4">
                <p className="font-mono text-[10.5px] uppercase tracking-wider text-muted-foreground">
                  Kayıtlı Kullanıcı
                </p>
                <p className="mt-1 text-2xl font-bold">{counts.users}</p>
              </div>
              <div className="rounded-2xl border border-border bg-card p-4">
                <p className="font-mono text-[10.5px] uppercase tracking-wider text-muted-foreground">
                  Toplam Sohbet
                </p>
                <p className="mt-1 text-2xl font-bold">{counts.chats}</p>
              </div>
              <div className="rounded-2xl border border-border bg-card p-4">
                <p className="font-mono text-[10.5px] uppercase tracking-wider text-muted-foreground">
                  Toplam Mesaj
                </p>
                <p className="mt-1 text-2xl font-bold">{counts.messages}</p>
              </div>
              <div className="rounded-2xl border border-primary/25 bg-primary/[0.06] p-4">
                <p className="font-mono text-[10.5px] uppercase tracking-wider text-primary/80">
                  Öğrenme Belleği
                </p>
                <p className="mt-1 text-2xl font-bold text-primary">{memStats.total}</p>
              </div>
            </div>

            <div className="rounded-2xl border border-border bg-card p-6">
              <div className="mb-3 flex items-center justify-between gap-2">
                <h2 className="flex items-center gap-2 text-base font-semibold">
                  <Gauge className="h-4 w-4 text-primary" />
                  Bugünkü Token Kullanımı
                </h2>
                <span className="font-mono text-xs text-muted-foreground">
                  {usage.used.toLocaleString()} / {usage.limit.toLocaleString()} ({pct}%)
                </span>
              </div>
              <div className="h-2.5 w-full overflow-hidden rounded-full bg-muted">
                <div
                  className="h-full rounded-full bg-primary transition-all"
                  style={{ width: `${pct}%` }}
                />
              </div>
              <div className="mt-4 flex flex-wrap items-center justify-between gap-3 text-xs text-muted-foreground">
                <span className="inline-flex items-center gap-1.5">
                  <MessageSquare className="h-3.5 w-3.5 text-primary" />
                  Arka plan gizli öğrenimi:{" "}
                  <strong className="text-foreground">{memStats.background}</strong> · Sohbet kaydı:{" "}
                  <strong className="text-foreground">{memStats.conversation}</strong>
                </span>
                <Button variant="outline" size="sm" onClick={handleResetQuota}>
                  Sayacı sıfırla
                </Button>
              </div>
            </div>
          </div>
        )}

        {tab === "replies" && (
          <div className="space-y-4">
            <div className="flex flex-col gap-3 rounded-2xl border border-border bg-card p-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 className="text-sm font-semibold text-foreground">
                  Sohbet Cevaplarını Düzenle ({filteredReplies.length})
                </h2>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  LoxAI&apos;ın verdiği cevapları düzenleyebilir ve istersen gelecek sorular için öncelikli
                  öğrenme belleğine kaydedebilirsin.
                </p>
              </div>
              <div className="relative w-full sm:w-64">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
                <Input
                  value={replySearch}
                  onChange={(e) => setReplySearch(e.target.value)}
                  placeholder="Soru veya cevapta ara..."
                  className="pl-8 text-xs"
                />
              </div>
            </div>

            {filteredReplies.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-border bg-card/50 px-6 py-10 text-center text-sm text-muted-foreground">
                Düzenlenebilir metin cevabı bulunamadı.
              </div>
            ) : (
              <div className="space-y-3">
                {filteredReplies.map((reply) => (
                  <article key={reply.id} className="rounded-2xl border border-border bg-card p-5">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <Link
                            to="/chat/$chatId"
                            params={{ chatId: reply.conversation_id }}
                            className="text-sm font-semibold text-primary hover:underline"
                          >
                            {reply.chatTitle}
                          </Link>
                          <span className="rounded-md bg-muted px-1.5 py-0.5 font-mono text-[10px] uppercase text-muted-foreground">
                            {reply.mode || "companion"}
                          </span>
                          {reply.created_date && (
                            <span className="text-[11px] text-muted-foreground">
                              {new Date(reply.created_date).toLocaleString("tr-TR")}
                            </span>
                          )}
                        </div>
                        {reply.promptQuestion && (
                          <p className="mt-2 rounded-lg border border-border/60 bg-muted/40 px-3 py-1.5 text-xs text-foreground/85">
                            <span className="font-semibold text-muted-foreground">Soru:</span>{" "}
                            {reply.promptQuestion}
                          </p>
                        )}
                        <p className="mt-2 whitespace-pre-wrap text-[13px] leading-relaxed text-muted-foreground line-clamp-4">
                          {reply.content}
                        </p>
                      </div>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => openEditReply(reply)}
                        className="shrink-0"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                        Düzenle
                      </Button>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </div>
        )}

        {tab === "memory" && (
          <div className="space-y-4">
            <form
              onSubmit={handleLearnNow}
              className="flex flex-col gap-2 rounded-2xl border border-border bg-card p-3 sm:flex-row"
            >
              <Input
                value={learnTopic}
                onChange={(e) => setLearnTopic(e.target.value)}
                placeholder="Konu araştırıp belleğe ekle (ör: Yapay zeka tarihi)..."
                className="flex-1"
              />
              <Button type="submit" disabled={!learnTopic.trim() || learnBusy}>
                {learnBusy ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Sparkles className="h-4 w-4" />
                )}
                Araştır ve kaydet
              </Button>
            </form>

            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex flex-wrap gap-1.5">
                {[
                  { id: "all", label: `Tümü (${memStats.total})` },
                  { id: "background", label: `Gizli Araştırma (${memStats.background})` },
                  { id: "conversation", label: `Sohbetten (${memStats.conversation})` },
                  { id: "manual", label: `Elle (${memStats.manual})` },
                ].map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setMemFilter(item.id)}
                    className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${
                      memFilter === item.id
                        ? "border-primary/40 bg-primary/15 text-primary"
                        : "border-border bg-card text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
              <div className="relative w-full sm:w-64">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
                <Input
                  value={memSearch}
                  onChange={(e) => setMemSearch(e.target.value)}
                  placeholder="Bellekte ara..."
                  className="pl-8 text-xs"
                />
              </div>
            </div>

            {memories.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-border bg-card/50 px-6 py-10 text-center text-sm text-muted-foreground">
                Henüz kayıt bulunamadı.
              </div>
            ) : (
              <div className="space-y-3">
                {memories.map((item) => (
                  <article key={item.id} className="rounded-2xl border border-border bg-card p-5">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="text-sm font-semibold text-foreground">{item.topic}</h3>
                          <span
                            className={`rounded-full border px-2 py-0.5 font-mono text-[10px] ${
                              item.source_type === "background"
                                ? "border-primary/30 bg-primary/10 text-primary"
                                : "border-border bg-muted text-muted-foreground"
                            }`}
                          >
                            {item.source_type === "background"
                              ? "Gizli araştırma"
                              : item.source_type === "manual"
                                ? "Elle"
                                : "Sohbet"}
                          </span>
                          {item.edited_by_admin && (
                            <span className="rounded-full border border-emerald-500/35 bg-emerald-500/10 px-2 py-0.5 font-mono text-[10px] text-emerald-400">
                              Düzenlendi
                            </span>
                          )}
                          {item.related_to && (
                            <span className="text-[11px] text-muted-foreground">
                              Bağlantılı: <strong className="text-foreground/80">{item.related_to}</strong>
                            </span>
                          )}
                        </div>
                        <p className="mt-2 whitespace-pre-wrap text-[13px] leading-relaxed text-muted-foreground">
                          {item.summary || item.content}
                        </p>
                      </div>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => openEditMemory(item)}
                        className="shrink-0"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                        Düzenle
                      </Button>
                    </div>
                    {(item.sources || []).length > 0 && (
                      <div className="mt-2.5 flex flex-wrap gap-2">
                        {item.sources.slice(0, 3).map((src, idx) =>
                          src.url ? (
                            <a
                              key={`${src.url}-${idx}`}
                              href={src.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 text-[11px] text-primary hover:underline"
                            >
                              <ExternalLink className="h-3 w-3" />
                              {src.title || "Kaynak"}
                            </a>
                          ) : null
                        )}
                      </div>
                    )}
                  </article>
                ))}
              </div>
            )}
          </div>
        )}

        {tab === "engine" && (
          <form
            onSubmit={handleSaveEngine}
            className="space-y-5 rounded-2xl border border-border bg-card p-6"
          >
            <div>
              <h2 className="text-base font-semibold">Yapay Zeka Motoru ve OAuth (Sadece Yönetici)</h2>
              <p className="mt-1 text-xs text-muted-foreground">
                Model atamaları <strong>loxai new lovable</strong> projesinden alındı:{" "}
                <code className="rounded bg-muted px-1 py-0.5 font-mono text-[11px]">{LOVABLE_TEXT_MODEL}</code> (metin) ·{" "}
                <code className="rounded bg-muted px-1 py-0.5 font-mono text-[11px]">{LOVABLE_IMAGE_MODEL}</code> (görsel) ·
                Kimlik: <strong>{LOXAI_IDENTITY.name}</strong> / <strong>{LOXAI_IDENTITY.developer}</strong> /{" "}
                <strong>{LOXAI_IDENTITY.model}</strong>.
              </p>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="adm-lovable">Lovable AI Backend URL (loxai new lovable — opsiyonel)</Label>
                <Input
                  id="adm-lovable"
                  placeholder="https://senin-projen.lovable.app (yayınlanmış /api/chat ve /api/image adresi)"
                  value={lovableApiUrl}
                  onChange={(e) => setLovableApiUrl(e.target.value)}
                />
              </div>
              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="adm-url">Özel OpenAI Uyumlu API Base URL (opsiyonel)</Label>
                <Input
                  id="adm-url"
                  placeholder="https://api.openai.com/v1"
                  value={apiBaseUrl}
                  onChange={(e) => setApiBaseUrl(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="adm-key">API Anahtarı (opsiyonel)</Label>
                <Input
                  id="adm-key"
                  type="password"
                  placeholder="sk-..."
                  value={apiKey}
                  onChange={(e) => setApiKey(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="adm-model">Metin Modeli</Label>
                <Input
                  id="adm-model"
                  placeholder="gpt-4o-mini"
                  value={textModel}
                  onChange={(e) => setTextModel(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="adm-limit">Günlük Token Limiti</Label>
                <Input
                  id="adm-limit"
                  type="number"
                  min={1000}
                  step={1000}
                  value={dailyTokenLimit}
                  onChange={(e) => setDailyTokenLimit(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="adm-bgcount">Soru Başına Gizli Araştırma Sayısı</Label>
                <Input
                  id="adm-bgcount"
                  type="number"
                  min={1}
                  max={6}
                  value={backgroundResearchCount}
                  onChange={(e) => setBackgroundResearchCount(e.target.value)}
                />
              </div>
              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="adm-google">Google OAuth Client ID</Label>
                <Input
                  id="adm-google"
                  placeholder="123456789-xxxx.apps.googleusercontent.com"
                  value={googleClientId}
                  onChange={(e) => setGoogleClientId(e.target.value)}
                  className="font-mono text-xs"
                />
              </div>
            </div>

            <div className="space-y-2.5">
              <label className="flex cursor-pointer items-center justify-between rounded-xl border border-border bg-background/40 px-3.5 py-2.5 text-sm">
                <span>Öğrenme belleğini etkinleştir</span>
                <input
                  type="checkbox"
                  checked={learningEnabled}
                  onChange={(e) => setLearningEnabled(e.target.checked)}
                  className="h-4 w-4 accent-primary"
                />
              </label>
              <label className="flex cursor-pointer items-center justify-between rounded-xl border border-border bg-background/40 px-3.5 py-2.5 text-sm">
                <span>Arka planda sessiz araştırma yap</span>
                <input
                  type="checkbox"
                  checked={backgroundResearchEnabled}
                  disabled={!learningEnabled}
                  onChange={(e) => setBackgroundResearchEnabled(e.target.checked)}
                  className="h-4 w-4 accent-primary"
                />
              </label>
            </div>

            <Button type="submit">Yönetici ayarlarını kaydet</Button>
          </form>
        )}

        {tab === "users" && (
          <div className="rounded-2xl border border-border bg-card p-6">
            <h2 className="mb-4 text-base font-semibold">Kayıtlı Kullanıcılar ({users.length})</h2>
            {users.length === 0 ? (
              <p className="text-sm text-muted-foreground">Henüz kayıtlı kullanıcı yok.</p>
            ) : (
              <div className="divide-y divide-border">
                {users.map((u) => (
                  <div
                    key={u.id}
                    className="flex flex-wrap items-center justify-between gap-3 py-3 text-sm"
                  >
                    <div className="min-w-0">
                      <p className="font-medium text-foreground">
                        {u.full_name || "İsimsiz"}{" "}
                        {String(u.email || "").toLowerCase() === ADMIN_EMAIL && (
                          <span className="ml-1.5 rounded-full border border-primary/30 bg-primary/10 px-2 py-0.5 font-mono text-[10px] text-primary">
                            YÖNETİCİ
                          </span>
                        )}
                      </p>
                      <p className="text-xs text-muted-foreground">{u.email}</p>
                    </div>
                    <span className="rounded-md bg-muted px-2 py-0.5 font-mono text-[10.5px] uppercase text-muted-foreground">
                      {u.provider || "email"}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Edit Learning Memory Dialog */}
      <Dialog open={Boolean(editingMemory)} onOpenChange={(open) => !open && setEditingMemory(null)}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Öğrenme Belleği Cevabını Düzenle</DialogTitle>
            <DialogDescription>
              Düzenlenen cevap öncelikli kabul edilir ve gelecekteki ilgili sorularda canlı araştırmadan önce
              kullanılır.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSaveMemoryEdit} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="edit-mem-topic">Konu Başlığı</Label>
              <Input
                id="edit-mem-topic"
                value={memForm.topic}
                onChange={(e) => setMemForm((prev) => ({ ...prev, topic: e.target.value }))}
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="edit-mem-summary">Kısa Özet (opsiyonel)</Label>
              <Input
                id="edit-mem-summary"
                value={memForm.summary}
                onChange={(e) => setMemForm((prev) => ({ ...prev, summary: e.target.value }))}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="edit-mem-content">Tam Cevap İçeriği (Markdown destekli)</Label>
              <textarea
                id="edit-mem-content"
                rows={7}
                value={memForm.content}
                onChange={(e) => setMemForm((prev) => ({ ...prev, content: e.target.value }))}
                required
                className="w-full resize-y rounded-xl border border-input bg-background px-3 py-2 text-sm leading-relaxed text-foreground focus:border-primary/50 focus:outline-none"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="edit-mem-tags">Etiketler (virgülle ayır)</Label>
              <Input
                id="edit-mem-tags"
                placeholder="tarih, bilim, kuantum"
                value={memForm.tags}
                onChange={(e) => setMemForm((prev) => ({ ...prev, tags: e.target.value }))}
              />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setEditingMemory(null)}>
                Vazgeç
              </Button>
              <Button type="submit" disabled={memSaveBusy}>
                {memSaveBusy && <Loader2 className="h-4 w-4 animate-spin" />}
                Kaydet
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Edit Chat Reply Dialog */}
      <Dialog open={Boolean(editingReply)} onOpenChange={(open) => !open && setEditingReply(null)}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Sohbet Cevabını Düzenle</DialogTitle>
            <DialogDescription>
              {editingReply?.chatTitle}
              {editingReply?.promptQuestion ? ` — “${editingReply.promptQuestion.slice(0, 80)}”` : ""}
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSaveReplyEdit} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="edit-reply-content">Cevap Metni (Markdown destekli)</Label>
              <textarea
                id="edit-reply-content"
                rows={8}
                value={replyContent}
                onChange={(e) => setReplyContent(e.target.value)}
                required
                className="w-full resize-y rounded-xl border border-input bg-background px-3 py-2 text-sm leading-relaxed text-foreground focus:border-primary/50 focus:outline-none"
              />
            </div>
            <label className="flex cursor-pointer items-center justify-between gap-3 rounded-xl border border-border bg-background/40 px-3.5 py-2.5 text-xs">
              <span>Bu cevabı gelecekteki benzer sorular için öğrenme belleğine öncelikli kaydet</span>
              <input
                type="checkbox"
                checked={replySyncMemory}
                onChange={(e) => setReplySyncMemory(e.target.checked)}
                className="h-4 w-4 shrink-0 accent-primary"
              />
            </label>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setEditingReply(null)}>
                Vazgeç
              </Button>
              <Button type="submit" disabled={replySaveBusy}>
                {replySaveBusy && <Loader2 className="h-4 w-4 animate-spin" />}
                Cevabı güncelle
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
