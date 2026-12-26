import { db } from "@/api/base44Client";

export async function loadSignInOptions() {
  if (typeof db.auth.getAppInfo === "function") {
    return db.auth.getAppInfo();
  }
  return {
    name: "LoxAI",
    auth_config: {
      enable_google_login: true,
      enable_username_password: true,
    },
    password_policy: { min_length: 6 },
  };
}

export async function signInWithProvider(provider, returnTo = "/") {
  if (provider === "google") {
    // Base44 platform handles OAuth directly if connected
    if (!db.isLocal && typeof db.auth.loginWithGoogle === "function") {
      await db.auth.loginWithGoogle();
      window.location.href = returnTo || "/";
      return;
    }
    // In standalone/local mode, route to the real Google Sign-In page (/login/google)
    const base = (import.meta.env?.BASE_URL || "/").replace(/\/+$/, "");
    const target = returnTo && returnTo !== "/" ? `?returnTo=${encodeURIComponent(returnTo)}` : "";
    window.location.href = `${base}/login/google${target}`;
    return;
  }
  throw new Error(`${provider} girişi yerel modda yapılandırılmadı.`);
}

export async function finishSignIn(accessToken, returnTo = "/") {
  if (accessToken && typeof db.auth.setToken === "function") {
    db.auth.setToken(accessToken);
  }
  window.location.href = returnTo || "/";
}

export async function resumeMfa() {
  return null;
}

export async function signInToManageMfa(email, password) {
  const result = await db.auth.loginViaEmailPassword(email, password);
  if (result?.mfa_required) return result;
  throw new Error("Bu yerel demo ortamında MFA sunucusu bağlı değil; Base44 platformuna bağlandığında aktif olur.");
}

export function mfaSession(challenge) {
  return {
    challenge,
    async status() {
      return { methods: [], phone_hint: null };
    },
    async setupAuthenticator() {
      return { qr_code: "", secret_formatted: "XXXX XXXX XXXX XXXX" };
    },
    async confirmAuthenticator() {
      return { ok: true };
    },
    async sendPhoneCode() {
      return { ok: true };
    },
    async confirmPhone() {
      return { ok: true };
    },
    async sendSignInCode() {
      return { ok: true };
    },
    async sendProofCode() {
      return { ok: true };
    },
    async verify() {
      return { access_token: "local" };
    },
    async removeMethod() {
      return { ok: true };
    },
    async forgetDevices() {
      return { ok: true };
    },
  };
}
