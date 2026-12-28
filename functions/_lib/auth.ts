import { isDev, type Env } from "./env";

/**
 * Defence in depth for the admin area.
 * Cloudflare Access sits in front of /admin and /api/admin and injects a signed JWT in the
 * Cf-Access-Jwt-Assertion header. We ALSO verify that JWT here (signature, issuer, audience,
 * expiry, allowed email), so a mis-configured Access policy can never expose customer data:
 * if verification is not configured, every admin request is refused.
 */

type Jwk = JsonWebKey & { kid?: string };
let jwksCache: { url: string; keys: Jwk[]; fetchedAt: number } | null = null;
const JWKS_TTL_MS = 60 * 60 * 1000;

function b64urlToBytes(s: string): Uint8Array<ArrayBuffer> {
  const pad = "=".repeat((4 - (s.length % 4)) % 4);
  const bin = atob(s.replace(/-/g, "+").replace(/_/g, "/") + pad);
  const out = new Uint8Array(new ArrayBuffer(bin.length));
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}
const decodeJson = (s: string) => JSON.parse(new TextDecoder().decode(b64urlToBytes(s)));

async function getKeys(teamDomain: string, fetchImpl: typeof fetch, force = false): Promise<Jwk[]> {
  const url = `https://${teamDomain}/cdn-cgi/access/certs`;
  if (!force && jwksCache && jwksCache.url === url && Date.now() - jwksCache.fetchedAt < JWKS_TTL_MS)
    return jwksCache.keys;
  const res = await fetchImpl(url);
  if (!res.ok) throw new Error("jwks_unavailable");
  const body = (await res.json()) as { keys: Jwk[] };
  jwksCache = { url, keys: body.keys, fetchedAt: Date.now() };
  return body.keys;
}

export function resetAuthCache() {
  jwksCache = null;
}

export type AdminAuth = { ok: true; email: string } | { ok: false; status: 401 | 403 | 503 };

export async function authenticateAdmin(
  request: Request,
  env: Env,
  fetchImpl: typeof fetch = fetch,
): Promise<AdminAuth> {
  // Local development only (wrangler pages dev) — impossible unless ENVIRONMENT=development.
  if (isDev(env) && env.DEV_ADMIN_EMAIL) return { ok: true, email: env.DEV_ADMIN_EMAIL.toLowerCase() };

  const allowed = (env.ACCESS_ALLOWED_EMAILS ?? "")
    .split(",").map((e) => e.trim().toLowerCase()).filter(Boolean);
  if (!env.ACCESS_TEAM_DOMAIN || !env.ACCESS_AUD || allowed.length === 0) return { ok: false, status: 503 };

  const token = request.headers.get("Cf-Access-Jwt-Assertion");
  if (!token) return { ok: false, status: 401 };
  const parts = token.split(".");
  if (parts.length !== 3) return { ok: false, status: 401 };

  try {
    const header = decodeJson(parts[0]) as { alg?: string; kid?: string };
    const payload = decodeJson(parts[1]) as {
      aud?: string | string[]; iss?: string; exp?: number; nbf?: number; email?: string;
    };
    if (header.alg !== "RS256") return { ok: false, status: 401 };

    let keys = await getKeys(env.ACCESS_TEAM_DOMAIN, fetchImpl);
    let jwk = keys.find((k) => k.kid === header.kid);
    if (!jwk) {
      keys = await getKeys(env.ACCESS_TEAM_DOMAIN, fetchImpl, true); // key rotation
      jwk = keys.find((k) => k.kid === header.kid);
    }
    if (!jwk) return { ok: false, status: 401 };

    const key = await crypto.subtle.importKey(
      "jwk", jwk, { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" }, false, ["verify"],
    );
    const valid = await crypto.subtle.verify(
      "RSASSA-PKCS1-v1_5", key, b64urlToBytes(parts[2]), new TextEncoder().encode(`${parts[0]}.${parts[1]}`),
    );
    if (!valid) return { ok: false, status: 401 };

    const now = Math.floor(Date.now() / 1000);
    const auds = Array.isArray(payload.aud) ? payload.aud : [payload.aud];
    if (payload.iss !== `https://${env.ACCESS_TEAM_DOMAIN}`) return { ok: false, status: 401 };
    if (!auds.includes(env.ACCESS_AUD)) return { ok: false, status: 401 };
    if (typeof payload.exp !== "number" || payload.exp < now) return { ok: false, status: 401 };
    if (typeof payload.nbf === "number" && payload.nbf > now + 60) return { ok: false, status: 401 };

    const email = String(payload.email ?? "").toLowerCase();
    if (!email || !allowed.includes(email)) return { ok: false, status: 403 };
    return { ok: true, email };
  } catch {
    return { ok: false, status: 401 };
  }
}
