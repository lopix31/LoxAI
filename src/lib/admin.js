export const ADMIN_EMAIL = "lopix037@gmail.com";

export function isAdminUser(user) {
  if (!user?.email) return false;
  return String(user.email).trim().toLowerCase() === ADMIN_EMAIL;
}
