import { BOOKING_STATUSES } from "../../../../shared/config";
import { buildWhere, type BookingRow } from "../../../_lib/bookings";
import type { Env } from "../../../_lib/env";
import { errorJson, json } from "../../../_lib/http";

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

/** GET /api/admin/bookings?q=&status=&service=&area=&date=&from=&to=&page=&pageSize= */
export const onRequestGet: PagesFunction<Env> = async ({ request, env }) => {
  const u = new URL(request.url).searchParams;
  const status = u.get("status") || undefined;
  const date = u.get("date") || undefined;
  const from = u.get("from") || undefined;
  const to = u.get("to") || undefined;
  if (status && !(BOOKING_STATUSES as readonly string[]).includes(status)) return errorJson(400, "bad_filter", "Invalid status filter.");
  for (const d of [date, from, to]) if (d && !DATE_RE.test(d)) return errorJson(400, "bad_filter", "Invalid date filter.");

  const page = Math.max(1, parseInt(u.get("page") ?? "1", 10) || 1);
  const pageSize = Math.min(100, Math.max(1, parseInt(u.get("pageSize") ?? "25", 10) || 25));

  const { where, params } = buildWhere({
    q: (u.get("q") ?? "").trim().slice(0, 80) || undefined,
    status, date, from, to,
    service: u.get("service") || undefined,
    area: u.get("area") || undefined,
  });

  const total = await env.DB.prepare(`SELECT COUNT(*) AS n FROM bookings ${where}`).bind(...params).first<{ n: number }>();
  const rows = await env.DB.prepare(
    `SELECT * FROM bookings ${where} ORDER BY created_at DESC LIMIT ?${params.length + 1} OFFSET ?${params.length + 2}`,
  ).bind(...params, pageSize, (page - 1) * pageSize).all<BookingRow>();

  return json({ ok: true, page, pageSize, total: total?.n ?? 0, bookings: rows.results ?? [] });
};
