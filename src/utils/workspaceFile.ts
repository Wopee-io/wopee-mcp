// Reading a file the agent names, from the user's workspace only. Only node: imports, so it loads
// under `node --test` in strip-only mode.
import { readFile, realpath, stat } from "node:fs/promises";
import { isAbsolute, relative, resolve } from "node:path";

/** A file the tool refuses to read; its message says why, for the agent. */
export class WorkspaceFileError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "WorkspaceFileError";
  }
}

const PNG_SIGNATURE = Buffer.from([
  0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a,
]);

export const isPng = (bytes: Buffer): boolean =>
  bytes.subarray(0, PNG_SIGNATURE.length).equals(PNG_SIGNATURE);

const megabytes = (bytes: number) =>
  `${Math.round((bytes / 1024 / 1024) * 10) / 10} MB`;

// `relative` compares Windows paths case-insensitively, as the file system does.
const isInside = (folder: string, path: string): boolean => {
  const rel = relative(folder, path);
  return rel !== "" && !rel.startsWith("..") && !isAbsolute(rel);
};

/**
 * The bytes of `path` (relative paths resolve against the first folder), when the file, with every
 * link followed, lies inside one of `folders` and holds at most `maxBytes`.
 */
export async function readWorkspaceFile(
  path: string,
  { folders, maxBytes }: { folders: string[]; maxBytes: number },
): Promise<{ path: string; bytes: Buffer }> {
  let fullPath: string;
  try {
    fullPath = await realpath(resolve(folders[0], path));
  } catch {
    throw new WorkspaceFileError(`File not found: ${path}`);
  }

  const realFolders = await Promise.all(
    folders.map((folder) => realpath(folder).catch(() => null)),
  );
  if (
    !realFolders.some((folder) => folder !== null && isInside(folder, fullPath))
  ) {
    throw new WorkspaceFileError(
      `Refused to read ${path}: only files inside the workspace (${folders.join(", ")}) can be read. Save the file inside the workspace and pass its path.`,
    );
  }

  const info = await stat(fullPath);
  if (!info.isFile()) throw new WorkspaceFileError(`Not a file: ${path}`);
  if (info.size > maxBytes) {
    throw new WorkspaceFileError(
      `Refused to read ${path}: it is ${megabytes(info.size)}, over the ${megabytes(maxBytes)} limit.`,
    );
  }

  return { path: fullPath, bytes: await readFile(fullPath) };
}
