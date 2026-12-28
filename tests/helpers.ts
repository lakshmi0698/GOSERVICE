import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { resolve } from "node:path";
import type { Env } from "../functions/_lib/env";

const require = createRequire(import.meta.url);
const { DatabaseSync } = require("node:sqlite");

/** Minimal D1-compatible wrapper over node:sqlite, using the REAL migration file. */
export function makeDb(opts: { failWrites?: boolean } = {}): D1Database {
  const db = new DatabaseSync(":memory:");
  db.exec(readFileSync(resolve(__dirname, "../migrations/0001_initial_schema.sql"), "utf8"));
  const wrap = (sql: string) => {
    let args: unknown[] = [];
    const api = {
      bind(...a: unknown[]) { args = a; return api; },
      async first() { if (opts.failWrites && /INSERT|UPDATE/i.test(sql)) throw new Error("D1 down"); return db.prepare(sql).get(...args) ?? null; },
      async all() { return { results: db.prepare(sql).all(...args) }; },
      async run() {
        if (opts.failWrites && /INSERT|UPDATE/i.test(sql)) throw new Error("D1 down");
        const r = db.prepare(sql).run(...args);
        return { meta: { changes: Number(r.changes) } };
      },
    };
    return api;
  };
  return { prepare: wrap } as unknown as D1Database;
}

export const devEnv = (db: D1Database, extra: Partial<Env> = {}): Env => ({
  DB: db, ENVIRONMENT: "development", DEV_SKIP_TURNSTILE: "true", ...extra,
});

export function futureDate(daysAhead = 3): string {
  const d = new Date(Date.now() + daysAhead * 86400000 + 5.5 * 3600000);
  return d.toISOString().slice(0, 10);
}

export const validBody = (over: Record<string, unknown> = {}) => ({
  idempotencyKey: crypto.randomUUID(),
  serviceId: "2-bhk-cleaning",
  propertyType: "2-bhk",
  preferredDate: futureDate(),
  timeSlot: "10-12",
  area: "HSR Layout",
  address: "Flat 4B, Green Apartments, 5th Main, HSR Layout",
  name: "Test Customer",
  phone: "98765 43210",
  email: "",
  notes: "",
  consent: true,
  turnstileToken: "x",
  website: "",
  ...over,
});

export const post = (body: unknown, headers: Record<string, string> = {}) =>
  new Request("https://goservices.pages.dev/api/bookings", {
    method: "POST",
    headers: { "Content-Type": "application/json", ...headers },
    body: typeof body === "string" ? body : JSON.stringify(body),
  });

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const call = (fn: any, ctx: Record<string, unknown>) => fn({ data: {}, params: {}, ...ctx }) as Promise<Response>;
