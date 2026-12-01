// How the server presents itself to MCP clients. Clients differ in where they look: some read the
// `title`, `websiteUrl` and `icons` of serverInfo (MCP 2025-11-25), others take the favicon of the
// server's host (claude.ai shows the one Google's favicon service finds), and ChatGPT lets the
// user upload an icon when they add the server. The images are wopee.io's own; they are the same
// artwork as assets/brand/wopee-symbol-color-light.*, which the MCP Registry listing (server.json)
// links. Keep these URLs stable: clients fetch them as they are.

export const SERVER_TITLE = "Wopee.io";
export const SERVER_WEBSITE = "https://wopee.io/mcp/";

export const SERVER_ICONS = [
  { src: "https://wopee.io/img/favicon.svg", mimeType: "image/svg+xml", sizes: ["any"] },
  { src: "https://wopee.io/img/icon-512.png", mimeType: "image/png", sizes: ["512x512"] },
];

// The remote server's host had no favicon, so favicon lookups for mcp.wopee.io found nothing.
// These paths redirect to the same images on wopee.io (302, so they can be repointed later).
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

/**
 * The page at the host's root. Favicon services read a page's <link rel="icon"> before they try
 * /favicon.ico, and a person who opens the host learns what it is. No data, no scripts.
 */
export const ROOT_PAGE = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>Wopee.io MCP server</title>
<meta name="robots" content="noindex">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="icon" href="/icon.png" type="image/png" sizes="512x512">
<link rel="apple-touch-icon" href="/apple-touch-icon.png">
</head>
<body>
<h1>Wopee.io MCP server</h1>
<p>This is the address MCP clients connect to. Setup: <a href="${SERVER_WEBSITE}">${SERVER_WEBSITE}</a></p>
</body>
</html>
`;
