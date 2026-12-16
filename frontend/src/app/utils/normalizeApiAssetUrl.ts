const configuredApiBaseUrl =
  ((import.meta.env.VITE_API_BASE_URL as string | undefined) || "").replace(/\/$/, "");
const secureApiBaseUrl = configuredApiBaseUrl.startsWith("https://")
  ? configuredApiBaseUrl
  : "https://api.pruzo.me";
const secureApiHost = new URL(secureApiBaseUrl).host;

export function normalizeApiAssetUrl(url: string): string {
  const insecureApiPrefix = `http://${secureApiHost}/`;
  return url.toLowerCase().startsWith(insecureApiPrefix)
    ? `https://${url.slice("http://".length)}`
    : url;
}
