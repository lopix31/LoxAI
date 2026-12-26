import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { ArrowLeft, Gauge, Moon, ShieldCheck, Sun, User } from "lucide-react";
import { toast } from "sonner";
import { db } from "@/api/base44Client";
import { getTodayTokenUsage } from "@/lib/ai";
import { useAuth } from "@/lib/AuthContext";
import { useI18n } from "@/lib/i18n";
import { useTheme } from "@/lib/theme";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export default function SettingsPage() {
  const { user, refresh } = useAuth();
  const { t, lang, setLang } = useI18n();
  const { theme, setTheme } = useTheme();

  const [displayName, setDisplayName] = useState(user?.full_name || "");
  const [usage, setUsage] = useState({ used: 0, limit: 50000, remaining: 50000 });

  useEffect(() => {
    getTodayTokenUsage().then(setUsage).catch(() => {});
  }, []);

  useEffect(() => {
    setDisplayName(user?.full_name || "");
  }, [user?.full_name]);

  const handleSaveProfile = async () => {
    if (!user) return;
    try {
      await db.auth.updateMe({ full_name: displayName.trim() });
      await refresh();
      toast.success(t("settings.savedToast"));
    } catch (err) {
      toast.error(err.message);
    }
  };

  const pct = Math.min(100, Math.round((usage.used / Math.max(1, usage.limit)) * 100));

  return (
    <div className="lox-ambient-bg min-h-dvh bg-background text-foreground">
      <div className="relative z-10 mx-auto max-w-3xl px-4 py-8 sm:px-6">
        <div className="mb-8 flex items-center justify-between gap-4">
          <div>
            <Link
              to="/"
              className="mb-3 inline-flex items-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-primary"
            >
              <ArrowLeft className="h-4 w-4" />
              {t("common.backToChat")}
            </Link>
            <h1 className="text-3xl font-bold tracking-tight">{t("settings.title")}</h1>
            <p className="mt-1 text-sm text-muted-foreground">{t("settings.subtitle")}</p>
          </div>
        </div>

        <div className="space-y-5">
          {/* Appearance & Language */}
          <section className="rounded-2xl border border-border bg-card p-6">
            <h2 className="mb-4 flex items-center gap-2 text-base font-semibold">
              {theme === "dark" ? (
                <Moon className="h-4 w-4 text-primary" />
              ) : (
                <Sun className="h-4 w-4 text-primary" />
              )}
              {t("settings.appearance")}
            </h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label>{t("settings.theme")}</Label>
                <div className="grid grid-cols-2 gap-2">
                  <Button
                    type="button"
                    variant={theme === "dark" ? "default" : "outline"}
                    onClick={() => setTheme("dark")}
                  >
                    <Moon className="h-3.5 w-3.5" />
                    Dark
                  </Button>
                  <Button
                    type="button"
                    variant={theme === "light" ? "default" : "outline"}
                    onClick={() => setTheme("light")}
                  >
                    <Sun className="h-3.5 w-3.5" />
                    Light
                  </Button>
                </div>
              </div>

              <div className="space-y-2">
                <Label>{t("settings.language")}</Label>
                <div className="grid grid-cols-2 gap-2">
                  <Button
                    type="button"
                    variant={lang === "tr" ? "default" : "outline"}
                    onClick={() => setLang("tr")}
                  >
                    Türkçe
                  </Button>
                  <Button
                    type="button"
                    variant={lang === "en" ? "default" : "outline"}
                    onClick={() => setLang("en")}
                  >
                    English
                  </Button>
                </div>
              </div>
            </div>
          </section>

          {/* Profile & Security */}
          <section className="rounded-2xl border border-border bg-card p-6">
            <h2 className="mb-4 flex items-center gap-2 text-base font-semibold">
              <User className="h-4 w-4 text-primary" />
              {t("settings.profile")}
            </h2>
            {user ? (
              <div className="space-y-4">
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label htmlFor="s-name">{t("settings.displayName")}</Label>
                    <Input
                      id="s-name"
                      value={displayName}
                      onChange={(e) => setDisplayName(e.target.value)}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label>{t("settings.email")}</Label>
                    <Input value={user.email || ""} disabled />
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-3">
                  <Button onClick={handleSaveProfile}>{t("common.save")}</Button>
                  <Button variant="outline" asChild>
                    <Link to="/mfa">
                      <ShieldCheck className="h-4 w-4" />
                      {t("settings.manageMfa")}
                    </Link>
                  </Button>
                </div>
              </div>
            ) : (
              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="text-sm text-muted-foreground">
                  {t("common.guestUser")} — {t("common.guestSubtitle")}
                </p>
                <div className="flex gap-2">
                  <Button variant="outline" asChild>
                    <Link to="/register">Hesap oluştur</Link>
                  </Button>
                  <Button asChild>
                    <Link to="/login">{t("common.signIn")}</Link>
                  </Button>
                </div>
              </div>
            )}
          </section>

          {/* Daily Token Usage (read-only) */}
          <section className="rounded-2xl border border-border bg-card p-6">
            <div className="mb-3 flex items-center justify-between gap-2">
              <h2 className="flex items-center gap-2 text-base font-semibold">
                <Gauge className="h-4 w-4 text-primary" />
                {t("settings.quota")}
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
          </section>
        </div>
      </div>
    </div>
  );
}
