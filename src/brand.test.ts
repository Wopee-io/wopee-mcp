// Run with: node --test src/brand.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";

import { SERVER_ICONS, brandRedirect } from "./brand.ts";

test("favicon and icon paths redirect to the images on wopee.io", () => {
  assert.equal(brandRedirect("/favicon.ico"), "https://wopee.io/favicon.ico");
  assert.equal(brandRedirect("/icon.png"), "https://wopee.io/img/icon-512.png");
});

test("other paths are not brand images", () => {
  for (const path of ["/", "/mcp", "/healthz", "/toString", "/__proto__", "/favicon.ico/x"]) {
    assert.equal(brandRedirect(path), undefined, path);
  }
});

test("every icon is an https URL with a MIME type and sizes", () => {
  for (const icon of SERVER_ICONS) {
    assert.match(icon.src, /^https:\/\//);
    assert.ok(icon.mimeType);
    assert.ok(icon.sizes.length > 0);
  }
});
