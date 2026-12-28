import { json } from "../_lib/http";
import type { Env } from "../_lib/env";

/** Public liveness + database check. Returns no customer data. */
export const onRequestGet: PagesFunction<Env> = async ({ env }) => {
  try {
    await env.DB.prepare("SELECT 1 AS ok").first();
    return json({ ok: true, database: "up" });
  } catch {
    return json({ ok: false, database: "down" }, 503);
  }
};
