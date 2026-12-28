import { describe, expect, it, vi } from "vitest";
import { onRequestPost } from "../functions/api/bookings";
import { onRequestGet as health } from "../functions/api/health";
import { call, devEnv, makeDb, post, validBody } from "./helpers";

const submit = (env: ReturnType<typeof devEnv>, body: unknown, headers = {}) => call(onRequestPost, { request: post(body, headers), env });
const count = async (db: D1Database) => (await db.prepare("SELECT COUNT(*) AS n FROM bookings").first<{ n: number }>())!.n;

describe("POST /api/bookings", () => {
  it("stores a PENDING booking and returns a reference only after saving", async () => {
    const db = makeDb(); const env = devEnv(db);
    const res = await submit(env, validBody());
    expect(res.status).toBe(201);
    const j = await res.json() as any;
    expect(j.ok).toBe(true);
    expect(j.bookingReference).toMatch(/^GS-\d{6}-[A-Z2-9]{6}$/);
    const row = await db.prepare("SELECT * FROM bookings WHERE booking_reference = ?1").bind(j.bookingReference).first<any>();
    expect(row.booking_status).toBe("PENDING");
    expect(row.customer_phone).toBe("9876543210");
    expect(row.estimated_price).toBe(4500);            // price came from server config
    expect(row.service_name).toBe("2 BHK Cleaning");
  });

  it("ignores any price/service name sent by the browser", async () => {
    const db = makeDb();
    await submit(devEnv(db), validBody({ price: 1, estimated_price: 1, serviceName: "Free clean" }));
    const row = await db.prepare("SELECT estimated_price, service_name FROM bookings").first<any>();
    expect(row.estimated_price).toBe(4500); expect(row.service_name).toBe("2 BHK Cleaning");
  });

  it("returns 422 with field errors for missing/invalid fields and saves nothing", async () => {
    const db = makeDb();
    const res = await submit(devEnv(db), validBody({ phone: "123", name: "" }));
    expect(res.status).toBe(422);
    const j = await res.json() as any;
    expect(j.error.fields.phone).toBeTruthy(); expect(j.error.fields.name).toBeTruthy();
    expect(await count(db)).toBe(0);
  });

  it("rejects invalid service id and past date", async () => {
    const db = makeDb();
    expect((await submit(devEnv(db), validBody({ serviceId: "hack" }))).status).toBe(422);
    expect((await submit(devEnv(db), validBody({ preferredDate: "2020-01-01" }))).status).toBe(422);
    expect(await count(db)).toBe(0);
  });

  it("is idempotent: retrying with the same key never creates a second booking", async () => {
    const db = makeDb(); const env = devEnv(db); const body = validBody();
    const a = await (await submit(env, body)).json() as any;
    const r2 = await submit(env, body); const b = await r2.json() as any;
    expect(r2.status).toBe(200); expect(b.duplicate).toBe(true);
    expect(b.bookingReference).toBe(a.bookingReference);
    expect(await count(db)).toBe(1);
  });

  it("treats the same customer+service+date+slot (new key) as a duplicate", async () => {
    const db = makeDb(); const env = devEnv(db); const base = validBody();
    await submit(env, base);
    const j = await (await submit(env, { ...base, idempotencyKey: crypto.randomUUID() })).json() as any;
    expect(j.duplicate).toBe(true); expect(await count(db)).toBe(1);
  });

  it("race: two simultaneous identical submissions create one booking", async () => {
    const db = makeDb(); const env = devEnv(db); const body = validBody();
    const [a, b] = await Promise.all([submit(env, body), submit(env, body)]);
    expect([a.status, b.status].every((s) => s === 200 || s === 201)).toBe(true);
    expect(await count(db)).toBe(1);
  });

  it("caps bookings per phone per day", async () => {
    const db = makeDb(); const env = devEnv(db);
    for (let i = 0; i < 5; i++) expect((await submit(env, validBody({ timeSlot: ["10-12","12-14","14-16","16-18","18-20"][i] }))).status).toBe(201);
    expect((await submit(env, validBody({ timeSlot: "20-22" }))).status).toBe(429);
  });

  it("honeypot: bots get a fake success and nothing is stored", async () => {
    const db = makeDb();
    const res = await submit(devEnv(db), validBody({ website: "http://spam.example" }));
    expect(res.status).toBe(201); expect(await count(db)).toBe(0);
  });

  it("DATABASE FAILURE: never shows success and saves nothing", async () => {
    const db = makeDb({ failWrites: true });
    const res = await submit(devEnv(db), validBody());
    expect(res.status).toBe(500);
    const j = await res.json() as any;
    expect(j.ok).toBe(false); expect(j.bookingReference).toBeUndefined();
  });

  it("blocks bot traffic when Turnstile verification fails", async () => {
    const db = makeDb();
    vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify({ success: false }), { status: 200 })));
    const env = { DB: db, TURNSTILE_SECRET_KEY: "secret" };
    const res = await submit(env as any, validBody());
    expect(res.status).toBe(403); expect(await count(db)).toBe(0);
    vi.unstubAllGlobals();
  });

  it("accepts the booking when Turnstile verifies", async () => {
    const db = makeDb();
    vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify({ success: true }), { status: 200 })));
    const res = await submit({ DB: db, TURNSTILE_SECRET_KEY: "secret" } as any, validBody());
    expect(res.status).toBe(201); vi.unstubAllGlobals();
  });

  it("fails closed when Turnstile is not configured in production", async () => {
    const db = makeDb();
    const res = await submit({ DB: db } as any, validBody());
    expect(res.status).toBe(500); expect(await count(db)).toBe(0);
  });

  it("stores SQL-injection text as harmless data", async () => {
    const db = makeDb();
    const evil = "Robert'); DROP TABLE bookings;-- ";
    const res = await submit(devEnv(db), validBody({ name: evil, notes: "' OR 1=1 --" }));
    expect(res.status).toBe(201);
    expect(await count(db)).toBe(1);
    const row = await db.prepare("SELECT customer_name FROM bookings").first<any>();
    expect(row.customer_name).toContain("DROP TABLE");
  });

  it("rejects oversized payloads, wrong content type, bad JSON and cross-origin posts", async () => {
    const db = makeDb(); const env = devEnv(db);
    expect((await submit(env, validBody({ notes: "x".repeat(20000) }))).status).toBe(413);
    expect((await call(onRequestPost, { env, request: new Request("https://goservices.pages.dev/api/bookings", { method: "POST", headers: { "Content-Type": "text/plain" }, body: "hi" }) })).status).toBe(415);
    expect((await submit(env, "{not json")).status).toBe(400);
    expect((await submit(env, validBody(), { Origin: "https://evil.example" })).status).toBe(403);
    expect(await count(db)).toBe(0);
  });
});

describe("GET /api/health", () => {
  it("reports database up/down", async () => {
    expect((await call(health, { env: devEnv(makeDb()) })).status).toBe(200);
    const broken = { prepare: () => ({ first: async () => { throw new Error("down"); } }) } as any;
    expect((await call(health, { env: { DB: broken } })).status).toBe(503);
  });
});
