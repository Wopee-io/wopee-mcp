// Run with: npm test (it starts build/http.js, which `pretest` builds).
// The remote server's public, tokenless paths: favicon redirects and the root page.
import { test } from "node:test";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { createServer } from "node:net";
import { fileURLToPath } from "node:url";

const SERVER = fileURLToPath(new URL("../build/http.js", import.meta.url));

function freePort(): Promise<number> {
  return new Promise((resolve, reject) => {
    const probe = createServer();
    probe.once("error", reject);
    probe.listen(0, "127.0.0.1", () => {
      const { port } = probe.address() as { port: number };
      probe.close(() => resolve(port));
    });
  });
}

test("the remote server redirects favicon paths and serves a root page with icon links", async () => {
  const port = await freePort();
  const base = `http://127.0.0.1:${port}`;
  const inherited = Object.fromEntries(
    Object.entries(process.env).filter(([name]) => !name.startsWith("WOPEE_") && !name.startsWith("MCP_")),
  );
  const child = spawn(process.execPath, [SERVER], {
    env: {
      ...inherited,
      PORT: String(port),
      MCP_RESOURCE_URL: `${base}/mcp`,
      // Never contacted: these paths need no token.
      WOPEE_AUTHORIZATION_SERVER: "http://127.0.0.1:9",
    },
    stdio: ["ignore", "ignore", "pipe"],
  });
  const exited = new Promise((resolve) => child.on("exit", resolve));
  try {
    await new Promise<void>((resolve, reject) => {
      child.stderr.on("data", (chunk: Buffer) => {
        if (chunk.toString().includes("Wopee MCP server on")) resolve();
      });
      child.on("exit", (code) => reject(new Error(`server exited with ${code}`)));
    });

    const icon = await fetch(`${base}/favicon.ico`, { redirect: "manual" });
    assert.equal(icon.status, 302);
    assert.equal(icon.headers.get("location"), "https://wopee.io/favicon.ico");

    const head = await fetch(`${base}/icon.png`, { method: "HEAD", redirect: "manual" });
    assert.equal(head.status, 302);
    assert.equal(head.headers.get("location"), "https://wopee.io/img/icon-512.png");

    // Only reads redirect; anything else on these paths stays a 404.
    const post = await fetch(`${base}/favicon.ico`, { method: "POST", redirect: "manual" });
    assert.equal(post.status, 404);

    const root = await fetch(`${base}/`);
    assert.equal(root.status, 200);
    assert.match(root.headers.get("content-type") ?? "", /^text\/html/);
    const html = await root.text();
    assert.match(html, /<link rel="icon" href="\/favicon.svg"/);
    assert.match(html, /<link rel="icon" href="\/icon.png"/);

    assert.equal((await fetch(`${base}/healthz`)).status, 200);
    assert.equal((await fetch(`${base}/nothing-here`)).status, 404);
  } finally {
    child.kill();
    await exited;
  }
});
