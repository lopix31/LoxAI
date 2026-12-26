import { db } from "@/api/base44Client";

export async function loginWithMfa(email, password) {
  return db.auth.loginViaEmailPassword(email, password);
}
