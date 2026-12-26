export function safeReturnTo() {
  if (typeof window === "undefined") return "/";
  const params = new URLSearchParams(window.location.search);
  const raw = params.get("returnTo") || params.get("from_url") || "/";
  if (raw.startsWith("/") && !raw.startsWith("//")) return raw;
  return "/";
}

export function returnToSearch(returnTo) {
  if (!returnTo || returnTo === "/") return undefined;
  return { returnTo };
}
