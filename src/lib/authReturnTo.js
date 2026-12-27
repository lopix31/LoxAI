function appBase() {
  const raw = typeof import.meta !== "undefined" && import.meta.env?.BASE_URL
    ? import.meta.env.BASE_URL
    : "/";
  return raw.endsWith("/") ? raw : `${raw}/`;
}

export function safeReturnTo() {
  const base = appBase();
  if (typeof window === "undefined") return base;
  const params = new URLSearchParams(window.location.search);
  const raw = params.get("returnTo") || params.get("from_url") || "";
  if (!raw || raw === "/") return base;
  if (raw.startsWith("/") && !raw.startsWith("//")) {
    if (base !== "/" && !raw.startsWith(base)) {
      return `${base}${raw.replace(/^\/+/, "")}`;
    }
    return raw;
  }
  return base;
}

export function returnToSearch(returnTo) {
  const base = appBase();
  if (!returnTo || returnTo === "/" || returnTo === base) return undefined;
  return { returnTo };
}
