/// <reference types="vite/client" />
interface ImportMetaEnv {
  /** Cloudflare Turnstile site key (public). */
  readonly VITE_TURNSTILE_SITE_KEY?: string;
}
