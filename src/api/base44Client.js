/**
 * LoxAI Unified Base44 Client
 *
 * - Base44 platformunda çalıştığında otomatik olarak `globalThis.__B44_DB__` kullanır.
 * - Yerel / bağımsız ortamda ise Conversation, Message, TokenUsage ve Auth akışlarını
 *   tarayıcı localStorage üzerinde çalışan tam uyumlu bir motorla sağlar.
 */

const STORAGE_PREFIX = "loxai_b44_";
const USERS_KEY = `${STORAGE_PREFIX}users`;
const SESSION_KEY = `${STORAGE_PREFIX}session`;
const PENDING_OTP_KEY = `${STORAGE_PREFIX}pending_otp`;
const SETTINGS_KEY = `${STORAGE_PREFIX}settings`;

function safeParse(raw, fallback) {
  try {
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function readStore(key, fallback) {
  if (typeof window === "undefined") return fallback;
  return safeParse(window.localStorage.getItem(key), fallback);
}

function writeStore(key, value) {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(key, JSON.stringify(value));
}

function makeId(prefix = "id") {
  if (typeof crypto !== "undefined" && crypto.randomUUID) {
    return crypto.randomUUID();
  }
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
}

function entityKey(name) {
  return `${STORAGE_PREFIX}entity_${name}`;
}

function getAllRecords(entityName) {
  return readStore(entityKey(entityName), []);
}

function saveAllRecords(entityName, rows) {
  writeStore(entityKey(entityName), rows);
}

function matchesQuery(row, query = {}) {
  return Object.entries(query).every(([k, v]) => {
    if (v === undefined) return true;
    return row[k] === v;
  });
}

function sortRows(rows, sort) {
  if (!sort) return rows;
  const desc = sort.startsWith("-");
  const field = desc ? sort.slice(1) : sort;
  return [...rows].sort((a, b) => {
    const av = a[field] ?? "";
    const bv = b[field] ?? "";
    const cmp =
      typeof av === "number" && typeof bv === "number"
        ? av - bv
        : String(av).localeCompare(String(bv));
    return desc ? -cmp : cmp;
  });
}

function createLocalEntity(entityName) {
  return {
    async list(sort = "-created_date", limit = 200) {
      return this.filter({}, { sort, limit });
    },
    async filter(query = {}, options = {}) {
      const sort = typeof options === "string" ? options : options.sort;
      const limit = typeof options === "object" && options.limit ? options.limit : 200;
      const rows = getAllRecords(entityName).filter((r) => matchesQuery(r, query));
      const sorted = sortRows(rows, sort).slice(0, limit);
      return { items: sorted, total: rows.length };
    },
    async get(id) {
      return getAllRecords(entityName).find((r) => r.id === id) || null;
    },
    async create(data = {}) {
      const session = getSession();
      const now = new Date().toISOString();
      const record = {
        id: makeId(entityName.toLowerCase()),
        created_date: now,
        updated_date: now,
        created_by_id: session?.userId || "guest",
        ...data,
      };
      const rows = getAllRecords(entityName);
      rows.push(record);
      saveAllRecords(entityName, rows);
      return record;
    },
    async update(id, patch = {}) {
      const rows = getAllRecords(entityName);
      const idx = rows.findIndex((r) => r.id === id);
      if (idx === -1) throw new Error(`${entityName} kaydı bulunamadı.`);
      rows[idx] = {
        ...rows[idx],
        ...patch,
        updated_date: new Date().toISOString(),
      };
      saveAllRecords(entityName, rows);
      return rows[idx];
    },
    async delete(id) {
      const rows = getAllRecords(entityName);
      const next = rows.filter((r) => r.id !== id);
      saveAllRecords(entityName, next);
      return { id, deleted: true };
    },
  };
}

function getSession() {
  return readStore(SESSION_KEY, null);
}

function getUsers() {
  return readStore(USERS_KEY, []);
}

function saveUsers(users) {
  writeStore(USERS_KEY, users);
}

function sanitizeUser(user) {
  if (!user) return null;
  const { password: _password, ...safe } = user;
  return safe;
}

const localAuth = {
  async isAuthenticated() {
    return Boolean(getSession()?.userId);
  },

  async me() {
    const session = getSession();
    if (!session?.userId) return null;
    const user = getUsers().find((u) => u.id === session.userId);
    return sanitizeUser(user) || null;
  },

  async loginViaEmailPassword(email, password) {
    const normalized = String(email || "").trim().toLowerCase();
    const user = getUsers().find((u) => u.email === normalized);
    if (!user || user.password !== password) {
      throw new Error("E-posta veya şifre hatalı.");
    }
    const token = `local_${makeId("tok")}`;
    writeStore(SESSION_KEY, { token, userId: user.id, provider: "email" });
    return { access_token: token, user: sanitizeUser(user) };
  },

  async loginWithGoogle(googleCredential) {
    // Expect a real Google Identity Services ID token (JWT)
    if (!googleCredential || typeof googleCredential !== "string") {
      throw new Error("Google doğrulama bilgisi alınamadı.");
    }
    const parts = googleCredential.split(".");
    if (parts.length !== 3) {
      throw new Error("Geçersiz Google kimlik doğrulama yanıtı.");
    }
    const base64 = parts[1].replace(/-/g, "+").replace(/_/g, "/");
    const jsonPayload = decodeURIComponent(
      atob(base64)
        .split("")
        .map((c) => `%${`00${c.charCodeAt(0).toString(16)}`.slice(-2)}`)
        .join("")
    );
    const payload = JSON.parse(jsonPayload);
    if (!payload?.email) {
      throw new Error("Google hesabından e-posta bilgisi alınamadı.");
    }

    const normalized = String(payload.email).trim().toLowerCase();
    const users = getUsers();
    let user = users.find((u) => u.email === normalized);
    if (!user) {
      user = {
        id: makeId("usr"),
        email: normalized,
        full_name: payload.name || normalized.split("@")[0],
        role: "user",
        provider: "google",
        google_sub: payload.sub || "",
        avatar_url: payload.picture || "",
        created_date: new Date().toISOString(),
      };
      users.push(user);
      saveUsers(users);
    } else {
      user.full_name = user.full_name || payload.name || normalized.split("@")[0];
      user.avatar_url = payload.picture || user.avatar_url || "";
      user.provider = "google";
      saveUsers(users);
    }
    const token = `local_google_${makeId("tok")}`;
    writeStore(SESSION_KEY, { token, userId: user.id, provider: "google" });
    return { access_token: token, user: sanitizeUser(user) };
  },

  async register({ email, password, full_name }) {
    const normalized = String(email || "").trim().toLowerCase();
    if (!normalized) throw new Error("Geçerli bir e-posta gir.");
    if (getUsers().some((u) => u.email === normalized)) {
      throw new Error("Bu e-posta adresi zaten kayıtlı.");
    }
    const code = "123456";
    writeStore(PENDING_OTP_KEY, {
      email: normalized,
      password,
      full_name: full_name || normalized.split("@")[0],
      code,
    });
    return { ok: true, demo_otp: code, password_breached: false };
  },

  async verifyOtp({ email, otpCode }) {
    const normalized = String(email || "").trim().toLowerCase();
    const pending = readStore(PENDING_OTP_KEY, null);
    if (!pending || pending.email !== normalized || String(otpCode).trim() !== pending.code) {
      throw new Error("Doğrulama kodu geçersiz. (Yerel demo kodu: 123456)");
    }
    const users = getUsers();
    const user = {
      id: makeId("usr"),
      email: pending.email,
      password: pending.password,
      full_name: pending.full_name,
      role: "user",
      provider: "email",
      avatar_url: "",
      created_date: new Date().toISOString(),
    };
    users.push(user);
    saveUsers(users);
    window.localStorage.removeItem(PENDING_OTP_KEY);
    const token = `local_${makeId("tok")}`;
    writeStore(SESSION_KEY, { token, userId: user.id, provider: "email" });
    return { access_token: token, user: sanitizeUser(user) };
  },

  async resendOtp() {
    return { ok: true, demo_otp: "123456" };
  },

  async resetPasswordRequest() {
    return { ok: true };
  },

  async resetPassword({ newPassword }) {
    const session = getSession();
    if (session?.userId) {
      const users = getUsers().map((u) =>
        u.id === session.userId ? { ...u, password: newPassword } : u
      );
      saveUsers(users);
    }
    return { ok: true, password_breached: false };
  },

  async updateMe(patch = {}) {
    const session = getSession();
    if (!session?.userId) throw new Error("Giriş yapmış bir hesap yok.");
    const users = getUsers();
    const idx = users.findIndex((u) => u.id === session.userId);
    if (idx === -1) throw new Error("Kullanıcı bulunamadı.");
    users[idx] = { ...users[idx], ...patch };
    saveUsers(users);
    return sanitizeUser(users[idx]);
  },

  setToken(token) {
    const current = getSession() || {};
    writeStore(SESSION_KEY, { ...current, token });
  },

  async logout() {
    if (typeof window !== "undefined") {
      window.localStorage.removeItem(SESSION_KEY);
    }
  },

  async getAppInfo() {
    return {
      name: "LoxAI",
      auth_config: {
        enable_google_login: true,
        enable_username_password: true,
      },
      password_policy: {
        min_length: 6,
      },
    };
  },
};

const localEntities = new Proxy(
  {},
  {
    get(target, prop) {
      if (typeof prop !== "string") return undefined;
      if (!target[prop]) target[prop] = createLocalEntity(prop);
      return target[prop];
    },
  }
);

const localDb = {
  isLocal: true,
  auth: localAuth,
  entities: localEntities,
  integrations: {
    Core: {
      async UploadFile({ file }) {
        if (!file) return { file_url: "" };
        return new Promise((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve({ file_url: String(reader.result || "") });
          reader.onerror = () => reject(new Error("Dosya okunamadı."));
          reader.readAsDataURL(file);
        });
      },
    },
  },
  mcp: {
    async getConsentInfo() {
      return { authenticated: true, app_name: "LoxAI", client_name: "MCP Client", tools: [] };
    },
    async respondToConsent() {
      return { redirect_url: "/" };
    },
  },
};

export function getLocalSettings() {
  const envGoogleId =
    typeof import.meta !== "undefined" && import.meta.env?.VITE_GOOGLE_CLIENT_ID
      ? String(import.meta.env.VITE_GOOGLE_CLIENT_ID).trim()
      : "";
  const envLovableUrl =
    typeof import.meta !== "undefined" && import.meta.env?.VITE_LOXAI_API_URL
      ? String(import.meta.env.VITE_LOXAI_API_URL).trim()
      : "";
  return {
    apiBaseUrl: "",
    apiKey: "",
    lovableApiUrl: envLovableUrl,
    textModel: "openai/gpt-6.1-sol",
    dailyTokenLimit: 50000,
    googleClientId: envGoogleId,
    learningEnabled: true,
    backgroundResearchEnabled: true,
    backgroundResearchCount: 3,
    ...readStore(SETTINGS_KEY, {}),
  };
}

export function saveLocalSettings(patch = {}) {
  const next = { ...getLocalSettings(), ...patch };
  writeStore(SETTINGS_KEY, next);
  return next;
}

export function clearAllLocalData() {
  if (typeof window === "undefined") return;
  const protectedKey = entityKey("LearningMemory");
  const keys = Object.keys(window.localStorage).filter(
    (k) => k.startsWith(STORAGE_PREFIX) && k !== protectedKey
  );
  keys.forEach((k) => window.localStorage.removeItem(k));
}

export function exportAllLocalData() {
  if (typeof window === "undefined") return {};
  return {
    exportedAt: new Date().toISOString(),
    conversations: getAllRecords("Conversation"),
    messages: getAllRecords("Message"),
    tokenUsage: getAllRecords("TokenUsage"),
    learningMemory: getAllRecords("LearningMemory"),
    settings: getLocalSettings(),
  };
}

export const db = globalThis.__B44_DB__ || localDb;
export const base44 = db;
export default db;
