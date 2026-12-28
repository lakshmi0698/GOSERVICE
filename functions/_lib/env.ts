export interface Env {
  DB: D1Database;
  /** Cloudflare Turnstile secret (set as a Pages secret, never committed). */
  TURNSTILE_SECRET_KEY?: string;
  /** Comma-separated owner emails allowed into /admin (Pages secret). */
  ACCESS_ALLOWED_EMAILS?: string;
  /** e.g. yourteam.cloudflareaccess.com */
  ACCESS_TEAM_DOMAIN?: string;
  /** Audience (AUD) tag of the Cloudflare Access application */
  ACCESS_AUD?: string;
  /** "development" enables the local-only bypasses below. Never set in production. */
  ENVIRONMENT?: string;
  DEV_SKIP_TURNSTILE?: string;
  DEV_ADMIN_EMAIL?: string;
}

export const isDev = (env: Env) => env.ENVIRONMENT === "development";
