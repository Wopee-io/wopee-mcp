// How the server presents itself to MCP clients. Clients differ in where they look: some read the
// `title`, `websiteUrl` and `icons` of serverInfo (MCP 2025-11-25), others take the favicon of the
// server's host (claude.ai uses the one Google has indexed), and ChatGPT lets the user upload an
// icon when they add the server. The images live on wopee.io, so there is one copy of the brand.

export const SERVER_TITLE = "Wopee.io";
export const SERVER_WEBSITE = "https://wopee.io/mcp/";

export const SERVER_ICONS = [
  { src: "https://wopee.io/img/favicon.svg", mimeType: "image/svg+xml", sizes: ["any"] },
  { src: "https://wopee.io/img/icon-512.png", mimeType: "image/png", sizes: ["512x512"] },
];

// The remote server's host had no favicon, so favicon lookups for mcp.wopee.io found nothing.
// These paths redirect to the same images on wopee.io.
const BRAND_REDIRECTS: Record<string, string> = {
  "/favicon.ico": "https://wopee.io/favicon.ico",
  "/favicon.svg": "https://wopee.io/img/favicon.svg",
  "/icon.png": "https://wopee.io/img/icon-512.png",
  "/apple-touch-icon.png": "https://wopee.io/img/apple-touch-icon.png",
};

/** Where a GET for this path should be redirected, or undefined when it is not a brand image. */
export function brandRedirect(path: string): string | undefined {
  return Object.hasOwn(BRAND_REDIRECTS, path) ? BRAND_REDIRECTS[path] : undefined;
}
