// No runtime imports (loads under `node --test`).

export type DescribedConfig = { description: string; remoteDescription?: string };

/** The tool config a server registers: the hosted server uses the remote wording where a tool has one. */
export function configFor<T extends DescribedConfig>(
  { remoteDescription, ...config }: T,
  { remote }: { remote: boolean },
): Omit<T, "remoteDescription"> {
  return remote && remoteDescription ? { ...config, description: remoteDescription } : config;
}
