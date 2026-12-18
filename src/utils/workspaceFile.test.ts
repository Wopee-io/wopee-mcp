// Run with: node --test src/utils/workspaceFile.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { isPng, readWorkspaceFile, WorkspaceFileError } from "./workspaceFile.ts";

const PNG = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 1, 2, 3]);

/** A workspace folder with shot.png in it, and a secret.png next to it outside the workspace. */
function setUp() {
  const base = mkdtempSync(join(tmpdir(), "wopee-mcp-file-"));
  const workspace = join(base, "workspace");
  mkdirSync(join(workspace, "shots"), { recursive: true });
  writeFileSync(join(workspace, "shots", "shot.png"), PNG);
  writeFileSync(join(base, "secret.png"), PNG);
  return { base, workspace, cleanUp: () => rmSync(base, { recursive: true, force: true }) };
}

const refused = (pattern: RegExp) => (error: unknown) =>
  error instanceof WorkspaceFileError && pattern.test(error.message);

test("reads a file inside the workspace, by a relative or an absolute path", async () => {
  const { workspace, cleanUp } = setUp();
  try {
    const relative = await readWorkspaceFile("shots/shot.png", { folders: [workspace], maxBytes: 1024 });
    const absolute = await readWorkspaceFile(join(workspace, "shots", "shot.png"), {
      folders: [workspace],
      maxBytes: 1024,
    });
    assert.deepEqual(relative.bytes, PNG);
    assert.deepEqual(absolute.bytes, PNG);
  } finally {
    cleanUp();
  }
});

test("reads from any of the workspace folders", async () => {
  const { base, workspace, cleanUp } = setUp();
  try {
    const file = await readWorkspaceFile(join(base, "secret.png"), { folders: [workspace, base], maxBytes: 1024 });
    assert.deepEqual(file.bytes, PNG);
  } finally {
    cleanUp();
  }
});

test("refuses a file outside the workspace, however the path gets there", async () => {
  const { base, workspace, cleanUp } = setUp();
  try {
    for (const path of ["../secret.png", join(base, "secret.png"), "shots/../../secret.png"]) {
      await assert.rejects(readWorkspaceFile(path, { folders: [workspace], maxBytes: 1024 }), refused(/only files inside the workspace/), path);
    }
  } finally {
    cleanUp();
  }
});

test("refuses a link inside the workspace that points outside it", async (t) => {
  const { base, workspace, cleanUp } = setUp();
  try {
    try {
      symlinkSync(join(base, "secret.png"), join(workspace, "link.png"), "file");
    } catch {
      t.skip("this system does not let the test create a symbolic link");
      return;
    }
    await assert.rejects(readWorkspaceFile("link.png", { folders: [workspace], maxBytes: 1024 }), refused(/only files inside the workspace/));
  } finally {
    cleanUp();
  }
});

// A junction needs no privilege on Windows, where a file link does; elsewhere it is a plain link.
test("refuses a file reached through a linked folder that leads outside the workspace", async () => {
  const { base, workspace, cleanUp } = setUp();
  try {
    symlinkSync(base, join(workspace, "out"), "junction");
    await assert.rejects(readWorkspaceFile("out/secret.png", { folders: [workspace], maxBytes: 1024 }), refused(/only files inside the workspace/));
  } finally {
    cleanUp();
  }
});

test("refuses a missing file, a folder and a file over the size limit", async () => {
  const { workspace, cleanUp } = setUp();
  try {
    await assert.rejects(readWorkspaceFile("missing.png", { folders: [workspace], maxBytes: 1024 }), refused(/File not found: missing.png/));
    await assert.rejects(readWorkspaceFile("shots", { folders: [workspace], maxBytes: 1024 }), refused(/Not a file: shots/));
    await assert.rejects(readWorkspaceFile("shots/shot.png", { folders: [workspace], maxBytes: 4 }), refused(/over the 0 MB limit/));
  } finally {
    cleanUp();
  }
});

test("a PNG is told by its signature", () => {
  assert.equal(isPng(PNG), true);
  assert.equal(isPng(Buffer.from("<html></html>")), false);
  assert.equal(isPng(Buffer.from([0x89, 0x50])), false);
});
