import { buildWhere, toCsv, type BookingRow } from "../../_lib/bookings";
import { BOOKING_STATUSES } from "../../../shared/config";
import type { Env } from "../../_lib/env";
import { errorJson } from "../../_lib/http";

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

/** GET /api/admin/export?from=YYYY-MM-DD&to=YYYY-MM-DD&status= → CSV download (max 5000 rows). */
export const onRequestGet: PagesFunction<Env> = async ({ request, env }) => {
  const u = new URL(request.url).searchParams;
  const from = u.get("from") || undefined;
  const to = u.get("to") || undefined;
  const status = u.get("status") || undefined;
  for (const d of [from, to]) if (d && !DATE_RE.test(d)) return errorJson(400, "bad_filter", "Invalid date.");
  if (status && !(BOOKING_STATUSES as readonly string[]).includes(status)) return errorJson(400, "bad_filter", "Invalid status.");
  const { where, params } = buildWhere({ from, to, status });
  const rows = await env.DB.prepare(`SELECT * FROM bookings ${where} ORDER BY preferred_date, preferred_time_slot LIMIT 5000`).bind(...params).all<BookingRow>();
  const stamp = new Date().toISOString().slice(0, 10);
  return new Response(toCsv(rows.results ?? []), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="goservices-bookings-${stamp}.csv"`,
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
};
