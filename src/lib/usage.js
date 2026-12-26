import { db, getLocalSettings } from "@/api/base44Client";

export function todayKeyIstanbul() {
  try {
    return new Intl.DateTimeFormat("en-CA", {
      timeZone: "Europe/Istanbul",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).format(new Date());
  } catch {
    return new Date().toISOString().slice(0, 10);
  }
}

export function estimateTokens(text = "") {
  return Math.max(1, Math.ceil(String(text).length / 4));
}

export async function getTodayTokenUsage() {
  const day = todayKeyIstanbul();
  const limit = Number(getLocalSettings().dailyTokenLimit) || 50000;
  try {
    const page = await db.entities.TokenUsage.filter({ day }, { limit: 1 });
    const row = page?.items?.[0];
    const used = Number(row?.tokens || 0);
    return { day, record: row || null, used, limit, remaining: Math.max(0, limit - used) };
  } catch {
    return { day, record: null, used: 0, limit, remaining: limit };
  }
}

export async function addTokenUsage(delta) {
  const safeDelta = Math.max(0, Math.round(Number(delta) || 0));
  if (!safeDelta) return getTodayTokenUsage();
  const current = await getTodayTokenUsage();
  if (current.record?.id) {
    await db.entities.TokenUsage.update(current.record.id, {
      tokens: current.used + safeDelta,
    });
  } else {
    await db.entities.TokenUsage.create({
      day: current.day,
      tokens: safeDelta,
    });
  }
  return getTodayTokenUsage();
}

export async function resetTodayTokenUsage() {
  const current = await getTodayTokenUsage();
  if (current.record?.id) {
    await db.entities.TokenUsage.update(current.record.id, { tokens: 0 });
  }
  return getTodayTokenUsage();
}
