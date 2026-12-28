import { LIMITS, findPropertyType, findService, findSlot, type BookingStatus } from "../../shared/config";
import type { ValidBooking } from "../../shared/validation";

const REF_ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789"; // no 0/O/1/I/L

export function generateReference(now: Date = new Date()): string {
  const yymmdd = now.toISOString().slice(2, 10).replace(/-/g, "");
  const bytes = crypto.getRandomValues(new Uint8Array(6));
  let suffix = "";
  for (const b of bytes) suffix += REF_ALPHABET[b % REF_ALPHABET.length];
  return `GS-${yymmdd}-${suffix}`;
}

export interface BookingRow {
  id: string;
  booking_reference: string;
  customer_name: string;
  customer_phone: string;
  customer_email: string | null;
  service_id: string;
  service_name: string;
  property_type: string;
  service_area: string;
  customer_address: string;
  preferred_date: string;
  preferred_time_slot: string;
  customer_notes: string | null;
  estimated_price: number | null;
  price_is_estimate: number;
  booking_status: BookingStatus;
  created_at: string;
  updated_at: string;
}

export type CreateResult =
  | { kind: "created"; reference: string }
  | { kind: "duplicate"; reference: string }
  | { kind: "rate_limited" }
  | { kind: "failed" };

const isUnique = (e: unknown, col?: string) => {
  const m = String((e as Error)?.message ?? e);
  return m.includes("UNIQUE") && (!col || m.includes(col));
};

export async function createBooking(db: D1Database, v: ValidBooking, now: Date = new Date()): Promise<CreateResult> {
  const service = findService(v.serviceId)!; // validated upstream; price + name come from server config

  // 1. Same idempotency key => this is a retry of an already-saved booking.
  const byKey = await db.prepare("SELECT booking_reference FROM bookings WHERE idempotency_key = ?1")
    .bind(v.idempotencyKey).first<{ booking_reference: string }>();
  if (byKey) return { kind: "duplicate", reference: byKey.booking_reference };

  // 2. Same customer, service, date and slot already requested (and not cancelled) => duplicate.
  const same = await db.prepare(
    `SELECT booking_reference FROM bookings
      WHERE customer_phone = ?1 AND service_id = ?2 AND preferred_date = ?3
        AND preferred_time_slot = ?4 AND booking_status != 'CANCELLED' LIMIT 1`,
  ).bind(v.phone, v.serviceId, v.preferredDate, v.timeSlot).first<{ booking_reference: string }>();
  if (same) return { kind: "duplicate", reference: same.booking_reference };

  // 3. Simple abuse cap per phone number (no extra infrastructure needed).
  const since = new Date(now.getTime() - 24 * 60 * 60 * 1000).toISOString();
  const recent = await db.prepare(
    "SELECT COUNT(*) AS n FROM bookings WHERE customer_phone = ?1 AND created_at >= ?2",
  ).bind(v.phone, since).first<{ n: number }>();
  if ((recent?.n ?? 0) >= LIMITS.maxBookingsPerPhonePerDay) return { kind: "rate_limited" };

  const id = crypto.randomUUID();
  const iso = now.toISOString();
  for (let attempt = 0; attempt < 4; attempt++) {
    const reference = generateReference(now);
    try {
      await db.prepare(
        `INSERT INTO bookings (
           id, booking_reference, idempotency_key, customer_name, customer_phone, customer_email,
           service_id, service_name, property_type, service_area, customer_address,
           preferred_date, preferred_time_slot, customer_notes, estimated_price, price_is_estimate,
           consent_given_at, booking_status, created_at, updated_at
         ) VALUES (?1,?2,?3,?4,?5,?6,?7,?8,?9,?10,?11,?12,?13,?14,?15,?16,?17,'PENDING',?18,?18)`,
      ).bind(
        id, reference, v.idempotencyKey, v.name, v.phone, v.email,
        service.id, service.name, v.propertyType, v.area, v.address,
        v.preferredDate, v.timeSlot, v.notes, service.priceInr, service.isEstimate ? 1 : 0,
        iso, iso,
      ).run();
      return { kind: "created", reference };
    } catch (e) {
      if (isUnique(e, "idempotency_key")) {
        const row = await db.prepare("SELECT booking_reference FROM bookings WHERE idempotency_key = ?1")
          .bind(v.idempotencyKey).first<{ booking_reference: string }>();
        if (row) return { kind: "duplicate", reference: row.booking_reference };
        return { kind: "failed" };
      }
      if (isUnique(e, "booking_reference")) continue; // astronomically rare; try a new reference
      return { kind: "failed" };
    }
  }
  return { kind: "failed" };
}

export interface ListFilters {
  q?: string; status?: string; service?: string; area?: string;
  date?: string; from?: string; to?: string;
}

/** Builds a parameterised WHERE clause — user input is only ever bound, never concatenated. */
export function buildWhere(f: ListFilters): { where: string; params: (string | number)[] } {
  const clauses: string[] = [];
  const params: (string | number)[] = [];
  const add = (sql: string, value: string | number) => {
    params.push(value);
    clauses.push(sql.replace("?", `?${params.length}`));
  };
  if (f.q) {
    const like = `%${f.q.replace(/[\\%_]/g, (c) => "\\" + c)}%`;
    params.push(like);
    const n = params.length;
    clauses.push(
      `(customer_name LIKE ?${n} ESCAPE '\\' OR customer_phone LIKE ?${n} ESCAPE '\\' OR booking_reference LIKE ?${n} ESCAPE '\\')`,
    );
  }
  if (f.status) add("booking_status = ?", f.status);
  if (f.service) add("service_id = ?", f.service);
  if (f.area) add("service_area = ?", f.area);
  if (f.date) add("preferred_date = ?", f.date);
  if (f.from) add("preferred_date >= ?", f.from);
  if (f.to) add("preferred_date <= ?", f.to);
  return { where: clauses.length ? `WHERE ${clauses.join(" AND ")}` : "", params };
}

export function toCsv(rows: BookingRow[]): string {
  const cols: [string, (r: BookingRow) => unknown][] = [
    ["Reference", (r) => r.booking_reference],
    ["Status", (r) => r.booking_status],
    ["Created (UTC)", (r) => r.created_at],
    ["Preferred date", (r) => r.preferred_date],
    ["Time slot", (r) => findSlot(r.preferred_time_slot)?.label ?? r.preferred_time_slot],
    ["Service", (r) => r.service_name],
    ["Home size", (r) => findPropertyType(r.property_type)?.label ?? r.property_type],
    ["Area", (r) => r.service_area],
    ["Address", (r) => r.customer_address],
    ["Customer name", (r) => r.customer_name],
    ["Phone", (r) => r.customer_phone],
    ["Email", (r) => r.customer_email],
    ["Notes", (r) => r.customer_notes],
    ["Listed price (INR)", (r) => r.estimated_price],
    ["Price is estimate", (r) => (r.price_is_estimate ? "yes" : "no")],
  ];
  const cell = (v: unknown) => {
    let s = v == null ? "" : String(v);
    if (/^[=+\-@\t\r]/.test(s)) s = "'" + s; // neutralise spreadsheet formula injection
    return `"${s.replace(/"/g, '""')}"`;
  };
  const lines = [cols.map(([h]) => cell(h)).join(",")];
  for (const r of rows) lines.push(cols.map(([, f]) => cell(f(r))).join(","));
  return "\uFEFF" + lines.join("\r\n") + "\r\n"; // BOM so Excel reads UTF-8
}
