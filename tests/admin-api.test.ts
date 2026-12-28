import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { onRequest as adminMiddleware } from "../functions/api/admin/_middleware";
import { onRequestGet as listBookings } from "../functions/api/admin/bookings/index";
import { onRequestGet as getOne, onRequestPatch as patchOne } from "../functions/api/admin/bookings/[id]";
import { onRequestGet as exportCsv } from "../functions/api/admin/export";
import { onRequestGet as stats } from "../functions/api/admin/stats";
import { onRequestPost } from "../functions/api/bookings";
import { resetAuthCache } from "../functions/_lib/auth";
import { toCsv } from "../functions/_lib/bookings";
import { call, devEnv, futureDate, makeDb, post, validBody } from "./helpers";

const TEAM = "goservices.cloudflareaccess.com";
const AUD = "test-aud-tag";
const OWNER = "lakshmilavanya292@gmail.com";

const b64u = (b: ArrayBuffer | string) =>
  Buffer.from(typeof b === "string" ? b : new Uint8Array(b)).toString("base64url");

let keyPair: CryptoKeyPair; let jwk: JsonWebKey & { kid?: string };
beforeAll(async () => {
  keyPair = await crypto.subtle.generateKey({ name: "RSASSA-PKCS1-v1_5", modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: "SHA-256" }, true, ["sign", "verify"]) as CryptoKeyPair;
  jwk = { ...(await crypto.subtle.exportKey("jwk", keyPair.publicKey)), kid: "k1", alg: "RS256", use: "sig" } as JsonWebKey & { kid?: string };
});
afterEach(() => { vi.unstubAllGlobals(); resetAuthCache(); });

async function jwt(over: Record<string, unknown> = {}, signWith = () => keyPair.privateKey) {
  const header = b64u(JSON.stringify({ alg: "RS256", kid: "k1", typ: "JWT" }));
  const payload = b64u(JSON.stringify({ aud: [AUD], iss: `https://${TEAM}`, email: OWNER, exp: Math.floor(Date.now() / 1000) + 600, ...over }));
  const sig = await crypto.subtle.sign("RSASSA-PKCS1-v1_5", signWith(), new TextEncoder().encode(`${header}.${payload}`));
  return `${header}.${payload}.${b64u(sig)}`;
}
const stubJwks = () => vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify({ keys: [jwk] }))));
const prodEnv = (db: D1Database) => ({ DB: db, ACCESS_TEAM_DOMAIN: TEAM, ACCESS_AUD: AUD, ACCESS_ALLOWED_EMAILS: OWNER });
const adminReq = (path: string, token?: string, init: RequestInit = {}) =>
  new Request(`https://goservices.pages.dev${path}`, { ...init, headers: { ...(token ? { "Cf-Access-Jwt-Assertion": token } : {}), ...(init.headers ?? {}) } });
const guard = (env: any, req: Request) => call(adminMiddleware, { request: req, env, next: async () => new Response("passed") });

describe("admin authentication (public users must never reach customer data)", () => {
  it("rejects requests with no token", async () => {
    expect((await guard(prodEnv(makeDb()), adminReq("/api/admin/bookings"))).status).toBe(401);
  });
  it("rejects garbage and forged tokens", async () => {
    stubJwks(); const env = prodEnv(makeDb());
    expect((await guard(env, adminReq("/api/admin/bookings", "abc.def.ghi"))).status).toBe(401);
    const other = await crypto.subtle.generateKey({ name: "RSASSA-PKCS1-v1_5", modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: "SHA-256" }, true, ["sign", "verify"]) as CryptoKeyPair;
    expect((await guard(env, adminReq("/api/admin/bookings", await jwt({}, () => other.privateKey)))).status).toBe(401);
  });
  it("rejects expired tokens, wrong audience and wrong issuer", async () => {
    stubJwks(); const env = prodEnv(makeDb());
    expect((await guard(env, adminReq("/x", await jwt({ exp: 1 })))).status).toBe(401);
    expect((await guard(env, adminReq("/x", await jwt({ aud: ["other"] })))).status).toBe(401);
    expect((await guard(env, adminReq("/x", await jwt({ iss: "https://evil.example" })))).status).toBe(401);
  });
  it("rejects a valid Cloudflare user whose email is not on the allow-list", async () => {
    stubJwks();
    expect((await guard(prodEnv(makeDb()), adminReq("/x", await jwt({ email: "stranger@example.com" })))).status).toBe(403);
  });
  it("lets the owner through", async () => {
    stubJwks();
    const res = await guard(prodEnv(makeDb()), adminReq("/x", await jwt({ email: OWNER.toUpperCase() })));
    expect(res.status).toBe(200); expect(await res.text()).toBe("passed");
  });
  it("fails closed (503) if Access is not configured, and dev bypass is impossible in production", async () => {
    expect((await guard({ DB: makeDb() }, adminReq("/x", "a.b.c"))).status).toBe(503);
    expect((await guard({ DB: makeDb(), DEV_ADMIN_EMAIL: OWNER }, adminReq("/x"))).status).toBe(503);
  });
  it("blocks cross-origin writes", async () => {
    stubJwks();
    const res = await guard(prodEnv(makeDb()), adminReq("/x", await jwt(), { method: "PATCH", headers: { Origin: "https://evil.example" } }));
    expect(res.status).toBe(403);
  });
});

async function seed(db: D1Database, n = 3) {
  const env = devEnv(db); const refs: string[] = [];
  const slots = ["10-12", "12-14", "14-16", "16-18"];
  for (let i = 0; i < n; i++) {
    const r = await call(onRequestPost, { env, request: post(validBody({ name: i === 0 ? "Anita Rao" : `Customer ${i}`, phone: `98765432${10 + i}`, timeSlot: slots[i], serviceId: i === 1 ? "kitchen-deep-cleaning" : "2-bhk-cleaning" })) });
    refs.push(((await r.json()) as any).bookingReference);
  }
  return refs;
}
const adminEnv = (db: D1Database) => devEnv(db, { DEV_ADMIN_EMAIL: OWNER });

describe("admin APIs", () => {
  it("lists, searches by name/phone/reference and filters", async () => {
    const db = makeDb(); const [ref0] = await seed(db); const env = adminEnv(db);
    const list = async (qs: string) => ((await (await call(listBookings, { env, request: adminReq(`/api/admin/bookings?${qs}`) })).json()) as any);
    expect((await list("")).total).toBe(3);
    expect((await list("q=anita")).total).toBe(1);
    expect((await list("q=9876543211")).total).toBe(1);
    expect((await list(`q=${ref0}`)).total).toBe(1);
    expect((await list("service=kitchen-deep-cleaning")).total).toBe(1);
    expect((await list("status=CONFIRMED")).total).toBe(0);
    expect((await list(`date=${futureDate()}`)).total).toBe(3);
    expect((await list("pageSize=2&page=2")).bookings.length).toBe(1);
  });
  it("treats SQL in search/filter parameters as plain text", async () => {
    const db = makeDb(); await seed(db); const env = adminEnv(db);
    const r = await call(listBookings, { env, request: adminReq(`/api/admin/bookings?q=${encodeURIComponent("' OR 1=1 --")}`) });
    expect(((await r.json()) as any).total).toBe(0);
    const bad = await call(listBookings, { env, request: adminReq("/api/admin/bookings?status=x';DROP") });
    expect(bad.status).toBe(400);
    expect(((await db.prepare("SELECT COUNT(*) n FROM bookings").first()) as any).n).toBe(3);
  });
  it("updates status along allowed transitions and rejects invalid ones", async () => {
    const db = makeDb(); await seed(db, 1); const env = adminEnv(db);
    const id = ((await db.prepare("SELECT id FROM bookings").first()) as any).id;
    const patch = (status: string) => call(patchOne, { env, params: { id }, request: adminReq(`/api/admin/bookings/${id}`, undefined, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ status }) }) });
    expect((await patch("COMPLETED")).status).toBe(409);       // PENDING → COMPLETED not allowed
    expect((await patch("BANANA")).status).toBe(400);          // unknown status
    const ok = await patch("CONFIRMED"); expect(ok.status).toBe(200);
    expect(((await ok.json()) as any).booking.booking_status).toBe("CONFIRMED");
    expect((await call(getOne, { env, params: { id: "not-a-uuid" }, request: adminReq("/x") })).status).toBe(404);
  });
  it("returns dashboard stats", async () => {
    const db = makeDb(); await seed(db); const env = adminEnv(db);
    const s = (await (await call(stats, { env, request: adminReq("/api/admin/stats") })).json()) as any;
    expect(s.total).toBe(3); expect(s.byStatus.PENDING).toBe(3);
  });
  it("exports CSV (date-range filter) with spreadsheet-formula protection", async () => {
    const db = makeDb(); const env = adminEnv(db);
    await call(onRequestPost, { env, request: post(validBody({ name: "=HYPERLINK(\"http://evil\",\"x\")", notes: "he said \"hi\", ok" })) });
    const res = await call(exportCsv, { env, request: adminReq(`/api/admin/export?from=${futureDate(1)}&to=${futureDate(10)}`) });
    expect(res.headers.get("Content-Type")).toContain("text/csv");
    const text = await res.text();
    expect(text).toContain("Reference"); expect(text).toContain("\"'=HYPERLINK"); expect(text).toContain("he said \"\"hi\"\", ok");
    const none = await (await call(exportCsv, { env, request: adminReq(`/api/admin/export?from=2020-01-01&to=2020-01-31`) })).text();
    expect(none.trim().split(/\r?\n/).length).toBe(1);        // header only
    expect((await call(exportCsv, { env, request: adminReq("/api/admin/export?from=bad") })).status).toBe(400);
  });
  it("toCsv handles empty input", () => expect(toCsv([])).toContain("Reference"));
});
