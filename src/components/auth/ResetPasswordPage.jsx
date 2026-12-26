import { db } from "@/api/base44Client";

import { Link } from "@tanstack/react-router";
import { AlertTriangle, Lock } from "lucide-react";
import { useState } from "react";

import { AuthLayout } from "@/components/auth/AuthLayout";
import { useAppInfo } from "@/components/auth/MfaParts";
import { AuthError, SubmitButton } from "@/components/auth/parts";
import { BreachedPasswordNote, PasswordRequirements } from "@/components/auth/PasswordPolicy";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { passwordErrorMessage, passwordRules, UNMET_POLICY_MESSAGE } from "@/lib/passwordPolicy";

// The /reset-password page; the reset email links here with ?token=.
export function ResetPasswordPage() {
  // Read raw: the router's search parser would turn an all-digit token into a number.
  const token = new URLSearchParams(window.location.search).get("token");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [breachedNote, setBreachedNote] = useState(false);
  const rules = passwordRules(useAppInfo()?.password_policy, password);

  async function submit(e) {
    e.preventDefault();
    setError("");
    if (!rules.every((rule) => rule.met)) {
      setError(UNMET_POLICY_MESSAGE);
      return;
    }
    if (password !== confirm) {
      setError("Şifreler eşleşmiyor");
      return;
    }
    setBusy(true);
    try {
      const result = await db.auth.resetPassword({ resetToken: token, newPassword: password });
      if (result?.password_breached) {
        setBreachedNote(true);
        setBusy(false);
        return;
      }
      window.location.href = "/login";
    } catch (err) {
      setError(passwordErrorMessage(err, rules, "Failed to reset password"));
      setBusy(false);
    }
  }

  if (!token) {
    return (
      <AuthLayout
        icon={AlertTriangle}
        title="Bağlantı geçersiz"
        subtitle="Bu şifre sıfırlama bağlantısı eksik ya da geçersiz"
        footer={
          <Link to="/forgot-password" className="font-medium text-primary hover:underline">
            Yeni bağlantı iste
          </Link>
        }
      >
        <p className="text-center text-sm text-foreground">Kullandığın bağlantı eksik görünüyor. Yeni bir şifre sıfırlama e-postası isteyebilirsin.</p>
      </AuthLayout>
    );
  }
  if (breachedNote) {
    return (
      <AuthLayout icon={Lock} title="Şifre güncellendi" subtitle="Yeni şifrenle giriş yapabilirsin">
        <BreachedPasswordNote />
        <Button className="h-12 w-full font-medium" onClick={() => { window.location.href = "/login"; }}>
          Girişe devam et
        </Button>
      </AuthLayout>
    );
  }
  return (
    <AuthLayout icon={Lock} title="Yeni şifre" subtitle="Aşağıya yeni şifreni yaz">
      <AuthError>{error}</AuthError>
      <form onSubmit={submit} className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="reset-password">Yeni şifre</Label>
          <div className="relative">
            <Lock className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
            <Input id="reset-password" type="password" autoComplete="new-password" autoFocus placeholder="••••••••" value={password} onChange={(e) => setPassword(e.target.value)} className="h-12 pl-10" aria-describedby={rules.length ? "reset-password-requirements" : undefined} required />
          </div>
          <PasswordRequirements id="reset-password-requirements" rules={rules} />
        </div>
        <div className="space-y-2">
          <Label htmlFor="reset-confirm">Şifreyi doğrula</Label>
          <div className="relative">
            <Lock className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
            <Input id="reset-confirm" type="password" autoComplete="new-password" placeholder="••••••••" value={confirm} onChange={(e) => setConfirm(e.target.value)} className="h-12 pl-10" required />
          </div>
        </div>
        <SubmitButton busy={busy} busyLabel="Sıfırlanıyor...">
          Şifreyi sıfırla
        </SubmitButton>
      </form>
    </AuthLayout>
  );
}