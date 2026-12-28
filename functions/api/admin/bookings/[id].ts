import { BOOKING_STATUSES, STATUS_TRANSITIONS, type BookingStatus } from "../../../../shared/config";
import type { BookingRow } from "../../../_lib/bookings";
import type { Env } from "../../../_lib/env";
import { errorJson, json, readJsonLimited } from "../../../_lib/http";

const ID_RE = /^[0-9a-f-]{36}$/i;

export const onRequestGet: PagesFunction<Env, "id"> = async ({ params, env }) => {
  const id = String(params.id);
  if (!ID_RE.test(id)) return errorJson(404, "not_found", "Booking not found.");
  const row = await env.DB.prepare("SELECT * FROM bookings WHERE id = ?1").bind(id).first<BookingRow>();
  if (!row) return errorJson(404, "not_found", "Booking not found.");
  return json({ ok: true, booking: row });
};

/** PATCH /api/admin/bookings/:id  body: { "status": "CONFIRMED" } */
export const onRequestPatch: PagesFunction<Env, "id"> = async ({ params, request, env }) => {
  const id = String(params.id);
  if (!ID_RE.test(id)) return errorJson(404, "not_found", "Booking not found.");
  const body = await readJsonLimited(request, 1024);
  if (!body.ok) return errorJson(body.status, "bad_request", "Invalid request.");
  const next = String((body.data as { status?: unknown })?.status ?? "");
  if (!(BOOKING_STATUSES as readonly string[]).includes(next)) return errorJson(400, "invalid_status", "Invalid status.");

  const row = await env.DB.prepare("SELECT booking_status FROM bookings WHERE id = ?1").bind(id).first<{ booking_status: BookingStatus }>();
  if (!row) return errorJson(404, "not_found", "Booking not found.");
  if (!STATUS_TRANSITIONS[row.booking_status].includes(next as BookingStatus))
    return errorJson(409, "invalid_transition", `Cannot change a ${row.booking_status} booking to ${next}.`);

  // Guard on the old status too, so two admins can't overwrite each other silently.
  const res = await env.DB.prepare(
    `UPDATE bookings SET booking_status = ?1, updated_at = ?2 WHERE id = ?3 AND booking_status = ?4`,
  ).bind(next, new Date().toISOString(), id, row.booking_status).run();
  if (!res.meta?.changes) return errorJson(409, "conflict", "This booking was just changed by someone else. Please refresh.");

  const updated = await env.DB.prepare("SELECT * FROM bookings WHERE id = ?1").bind(id).first<BookingRow>();
  return json({ ok: true, booking: updated });
};
