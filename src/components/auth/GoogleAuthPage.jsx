import { useEffect, useRef, useState } from "react";
import { ArrowLeft, ExternalLink, Loader2, ShieldCheck } from "lucide-react";
import { db, getLocalSettings, saveLocalSettings } from "@/api/base44Client";
import { AuthLayout } from "@/components/auth/AuthLayout";
import { AuthError, AuthLink } from "@/components/auth/parts";
import { GoogleIcon } from "@/components/auth/GoogleIcon";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { safeReturnTo } from "@/lib/authReturnTo";

const GSI_SCRIPT_SRC = "https://accounts.google.com/gsi/client";

function loadGsiScript() {
  return new Promise((resolve, reject) => {
    if (typeof window === "undefined") return reject(new Error("Tarayıcı ortamı gerekli."));
    if (window.google?.accounts?.id) return resolve(window.google);
    const existing = document.querySelector(`script[src="${GSI_SCRIPT_SRC}"]`);
    if (existing) {
      existing.addEventListener("load", () => resolve(window.google));
      existing.addEventListener("error", () => reject(new Error("Google giriş servisi yüklenemedi.")));
      return;
    }
    const script = document.createElement("script");
    script.src = GSI_SCRIPT_SRC;
    script.async = true;
    script.defer = true;
    script.onload = () => resolve(window.google);
    script.onerror = () => reject(new Error("Google giriş servisi yüklenemedi."));
    document.head.appendChild(script);
  });
}

export function GoogleAuthPage() {
  const returnTo = safeReturnTo();
  const initialClientId = getLocalSettings().googleClientId || "";
  const [clientId, setClientId] = useState(initialClientId);
  const [draftClientId, setDraftClientId] = useState(initialClientId);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const buttonRef = useRef(null);

  useEffect(() => {
    let alive = true;
    if (!clientId) return;

    setLoading(true);
    setError("");
    loadGsiScript()
      .then((google) => {
        if (!alive || !google?.accounts?.id) return;
        google.accounts.id.initialize({
          client_id: clientId,
          callback: async (response) => {
            try {
              setLoading(true);
              setError("");
              await db.auth.loginWithGoogle(response.credential);
              window.location.href = returnTo || "/";
            } catch (err) {
              setError(err instanceof Error ? err.message : "Google ile giriş tamamlanamadı.");
              setLoading(false);
            }
          },
        });
        if (buttonRef.current) {
          buttonRef.current.innerHTML = "";
          google.accounts.id.renderButton(buttonRef.current, {
            theme: "outline",
            size: "large",
            width: 320,
            text: "continue_with",
            locale: "tr",
          });
        }
        setLoading(false);
      })
      .catch((err) => {
        if (!alive) return;
        setError(err instanceof Error ? err.message : "Google giriş ekranı yüklenemedi.");
        setLoading(false);
      });

    return () => {
      alive = false;
    };
  }, [clientId, returnTo]);

  function handleSaveClientId(e) {
    e.preventDefault();
    const cleaned = draftClientId.trim();
    if (!cleaned || !cleaned.endsWith(".apps.googleusercontent.com")) {
      setError("Geçerli bir Google OAuth Client ID gir (.apps.googleusercontent.com ile bitmeli).");
      return;
    }
    saveLocalSettings({ googleClientId: cleaned });
    setClientId(cleaned);
    setError("");
  }

  return (
    <AuthLayout
      icon={ShieldCheck}
      title="Google ile giriş"
      subtitle="Gerçek Google hesabınla güvenli oturum aç"
    >
      <AuthError>{error}</AuthError>

      {clientId ? (
        <div className="space-y-4">
          <p className="text-center text-sm text-muted-foreground">
            Google hesap seçiciyi açmak için aşağıdaki butona tıkla:
          </p>
          <div className="flex min-h-[48px] items-center justify-center">
            {loading ? (
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <Loader2 className="h-4 w-4 animate-spin text-primary" />
                Google giriş ekranı hazırlanıyor…
              </div>
            ) : null}
            <div ref={buttonRef} className={loading ? "hidden" : "flex justify-center"} />
          </div>
          <div className="flex justify-center pt-2">
            <button
              type="button"
              onClick={() => {
                setDraftClientId(clientId);
                setClientId("");
              }}
              className="text-xs text-muted-foreground hover:text-foreground hover:underline"
            >
              Client ID değiştir
            </button>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="rounded-xl border border-border bg-muted/40 p-3.5 text-xs leading-relaxed text-muted-foreground">
            <p className="font-semibold text-foreground">Google OAuth Client ID gerekli</p>
            <p className="mt-1">
              Gerçek Google hesap giriş ekranının açılabilmesi için Google Cloud Console&apos;dan ücretsiz bir
              OAuth 2.0 Client ID tanımlaman gerekiyor (sahte giriş devre dışı bırakıldı).
            </p>
            <ol className="mt-2 list-decimal space-y-1 pl-4">
              <li>Google Cloud Console → APIs &amp; Services → Credentials aç</li>
              <li>OAuth Client ID (Web application) oluştur</li>
              <li>
                Authorized JavaScript origins kısmına bu adresi ekle:{" "}
                <code className="rounded bg-background px-1 py-0.5 font-mono text-[11px] text-foreground">
                  {typeof window !== "undefined" ? window.location.origin : "http://localhost:5173"}
                </code>
              </li>
            </ol>
            <a
              href="https://console.cloud.google.com/apis/credentials"
              target="_blank"
              rel="noopener noreferrer"
              className="mt-2.5 inline-flex items-center gap-1 font-medium text-primary hover:underline"
            >
              Google Cloud Console&apos;u aç
              <ExternalLink className="h-3 w-3" />
            </a>
          </div>

          <form onSubmit={handleSaveClientId} className="space-y-3">
            <div className="space-y-1.5">
              <Label htmlFor="g-client-id">Google Client ID</Label>
              <Input
                id="g-client-id"
                placeholder="123456789-xxxx.apps.googleusercontent.com"
                value={draftClientId}
                onChange={(e) => setDraftClientId(e.target.value)}
                className="font-mono text-xs"
              />
            </div>
            <Button type="submit" className="h-11 w-full">
              Kaydet ve Google girişini aç
            </Button>
          </form>
        </div>
      )}

      <div className="mt-6 flex items-center justify-center">
        <AuthLink
          to="/login"
          returnTo={returnTo}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4" />
          Giriş sayfasına dön
        </AuthLink>
      </div>
    </AuthLayout>
  );
}
