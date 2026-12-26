export function getAppParams() {
  return {
    appId: import.meta.env.VITE_BASE44_APP_ID || "000000000000000000000000",
    serverUrl: import.meta.env.VITE_BASE44_SERVER_URL || "",
  };
}
