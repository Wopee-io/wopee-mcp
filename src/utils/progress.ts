// MCP progress notifications for tools that wait. A client that asked for them (a progressToken in
// the call) shows the message, and many restart their tool-call timeout on each one.

/** The part of the SDK's request context this needs. */
export interface RequestExtra {
  _meta?: { progressToken?: string | number };
  sendNotification?: (notification: {
    method: "notifications/progress";
    params: {
      progressToken: string | number;
      progress: number;
      total?: number;
      message?: string;
    };
  }) => Promise<void>;
}

/** Reports the seconds waited; does nothing when the client did not ask. Never fails the tool. */
export function progressReporter(
  extra: RequestExtra | undefined,
  totalSeconds: number,
): (waitedMs: number, message: string) => void {
  const progressToken = extra?._meta?.progressToken;
  const send = extra?.sendNotification;
  if (progressToken === undefined || !send) return () => {};
  let last = -1;
  return (waitedMs, message) => {
    const progress = Math.round(waitedMs / 1000);
    // The protocol wants every value higher than the one before.
    if (progress <= last) return;
    last = progress;
    void send({
      method: "notifications/progress",
      params: { progressToken, progress, total: totalSeconds, message },
    }).catch(() => {});
  };
}
