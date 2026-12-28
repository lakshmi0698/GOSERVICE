import { isDev, type Env } from "./env";

const VERIFY_URL = "https://challenges.cloudflare.com/turnstile/v0/siteverify";

export type TurnstileResult = "ok" | "failed" | "misconfigured" | "unavailable";

/** Verifies a Turnstile token server-side. Fails closed. */
export async function verifyTurnstile(
  env: Env,
  token: string | undefined,
  ip: string | null,
  fetchImpl: typeof fetch = fetch,
): Promise<TurnstileResult> {
  if (isDev(env) && env.DEV_SKIP_TURNSTILE === "true") return "ok";
  if (!env.TURNSTILE_SECRET_KEY) return "misconfigured";
  if (!token || token.length > 2048) return "failed";
  try {
    const form = new FormData();
    form.append("secret", env.TURNSTILE_SECRET_KEY);
    form.append("response", token);
    if (ip) form.append("remoteip", ip);
    const res = await fetchImpl(VERIFY_URL, { method: "POST", body: form });
    if (!res.ok) return "unavailable";
    const data = (await res.json()) as { success?: boolean };
    return data.success === true ? "ok" : "failed";
  } catch {
    return "unavailable";
  }
}
