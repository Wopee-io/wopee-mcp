// No runtime imports (loads under `node --test`).

export type DescribedConfig = {
  description: string;
  inputSchema?: unknown;
  remoteDescription?: string;
  remoteInputSchema?: unknown;
};

/** The tool config a server registers: the hosted server uses the remote wording and input where a tool has them. */
export function configFor<T extends DescribedConfig>(
  { remoteDescription, remoteInputSchema, ...config }: T,
  { remote }: { remote: boolean },
): Omit<T, "remoteDescription" | "remoteInputSchema"> {
  if (!remote) return config;
  return {
    ...config,
    ...(remoteDescription ? { description: remoteDescription } : {}),
    ...(remoteInputSchema ? { inputSchema: remoteInputSchema } : {}),
  };
}
