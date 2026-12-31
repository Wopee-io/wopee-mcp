import { requestClient } from "../../utils/requestClient.js";
import { SetupCheck } from "./gql-queries.js";

/** The connected project in Commander, or null: a link is an extra, and an older api or a session has no setupCheck. */
export async function projectUrl(): Promise<string | null> {
  try {
    const result = await requestClient<{ setupCheck: { commanderUrl: string } | null }>(SetupCheck, {});
    return result?.setupCheck?.commanderUrl ?? null;
  } catch {
    return null;
  }
}
