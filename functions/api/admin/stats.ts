import { nowInIST } from "../../../shared/validation";
import type { Env } from "../../_lib/env";
import { json } from "../../_lib/http";

/** GET /api/admin/stats — counts for the overview cards. */
export const onRequestGet: PagesFunction<Env> = async ({ env }) => {
  const today = nowInIST().date;
  const monthStart = today.slice(0, 7) + "-01";
  const byStatus = await env.DB.prepare("SELECT booking_status AS s, COUNT(*) AS n FROM bookings GROUP BY booking_status").all<{ s: string; n: number }>();
  const scheduledToday = await env.DB.prepare("SELECT COUNT(*) AS n FROM bookings WHERE preferred_date = ?1 AND booking_status != 'CANCELLED'").bind(today).first<{ n: number }>();
  const receivedToday = await env.DB.prepare("SELECT COUNT(*) AS n FROM bookings WHERE created_at >= ?1").bind(new Date(`${today}T00:00:00+05:30`).toISOString()).first<{ n: number }>();
  const thisMonth = await env.DB.prepare("SELECT COUNT(*) AS n FROM bookings WHERE preferred_date >= ?1 AND booking_status != 'CANCELLED'").bind(monthStart).first<{ n: number }>();
  const counts: Record<string, number> = {};
  let total = 0;
  for (const r of byStatus.results ?? []) { counts[r.s] = r.n; total += r.n; }
  return json({
    ok: true, today, total, byStatus: counts,
    scheduledToday: scheduledToday?.n ?? 0,
    receivedToday: receivedToday?.n ?? 0,
    scheduledThisMonth: thisMonth?.n ?? 0,
  });
};
