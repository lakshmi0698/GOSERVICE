import { StrictMode, useCallback, useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import { BOOKING_STATUSES, PROPERTY_TYPES, SERVICES, SERVICE_AREAS, STATUS_TRANSITIONS, TIME_SLOTS, type BookingStatus } from "../../shared/config";
import "./styles/site.css";

interface Booking {
  id: string; booking_reference: string; customer_name: string; customer_phone: string; customer_email: string | null;
  service_id: string; service_name: string; property_type: string; service_area: string; customer_address: string;
  preferred_date: string; preferred_time_slot: string; customer_notes: string | null; estimated_price: number | null;
  price_is_estimate: number; booking_status: BookingStatus; created_at: string; updated_at: string;
}
interface Stats { total: number; byStatus: Record<string, number>; scheduledToday: number; receivedToday: number; scheduledThisMonth: number; today: string }

class ApiError extends Error { constructor(public status: number, message: string) { super(message); } }
async function api<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(path, { credentials: "same-origin", ...init, headers: { "Content-Type": "application/json", ...(init?.headers ?? {}) } });
  const data = await res.json().catch(() => null);
  if (!res.ok) throw new ApiError(res.status, data?.error?.message ?? `Request failed (${res.status})`);
  return data as T;
}

const slotLabel = (id: string) => TIME_SLOTS.find((s) => s.id === id)?.label ?? id;
const sizeLabel = (id: string) => PROPERTY_TYPES.find((p) => p.id === id)?.label ?? id;
const fmtDT = (iso: string) => new Date(iso).toLocaleString("en-IN", { timeZone: "Asia/Kolkata", dateStyle: "medium", timeStyle: "short" });
const Pill = ({ s }: { s: string }) => <span className={`status-pill st-${s}`}>{s.replace("_", " ")}</span>;

function Admin() {
  const [stats, setStats] = useState<Stats | null>(null);
  const [rows, setRows] = useState<Booking[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [filters, setFilters] = useState({ q: "", status: "", service: "", area: "", date: "" });
  const [applied, setApplied] = useState(filters);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<ApiError | null>(null);
  const [sel, setSel] = useState<Booking | null>(null);
  const [busy, setBusy] = useState(false);
  const [exp, setExp] = useState({ from: "", to: "" });
  const pageSize = 20;

  const load = useCallback(async () => {
    setLoading(true); setError(null);
    try {
      const qs = new URLSearchParams({ page: String(page), pageSize: String(pageSize) });
      Object.entries(applied).forEach(([k, v]) => v && qs.set(k, v));
      const [s, l] = await Promise.all([api<Stats & { ok: true }>("/api/admin/stats"), api<{ bookings: Booking[]; total: number }>(`/api/admin/bookings?${qs}`)]);
      setStats(s); setRows(l.bookings); setTotal(l.total);
    } catch (e) { setError(e as ApiError); } finally { setLoading(false); }
  }, [page, applied]);
  useEffect(() => { void load(); }, [load]);

  const changeStatus = async (b: Booking, status: BookingStatus) => {
    if (busy) return; setBusy(true);
    try {
      const r = await api<{ booking: Booking }>(`/api/admin/bookings/${b.id}`, { method: "PATCH", body: JSON.stringify({ status }) });
      setSel(r.booking); await load();
    } catch (e) { alert((e as Error).message); } finally { setBusy(false); }
  };

  const exportUrl = `/api/admin/export?${new URLSearchParams({ ...(exp.from && { from: exp.from }), ...(exp.to && { to: exp.to }), ...(applied.status && { status: applied.status }) })}`;
  const pages = Math.max(1, Math.ceil(total / pageSize));

  if (error && (error.status === 401 || error.status === 403 || error.status === 503))
    return <Shell><div className="banner-err"><p className="font-semibold">{error.status === 503 ? "Admin access isn't configured yet." : "You don't have access to this page."}</p>
      <p className="mt-1 text-[13px]">{error.status === 503 ? "Finish the Cloudflare Access setup in docs/DEPLOYMENT.md." : "Sign in with the owner email approved in Cloudflare Access."}</p></div></Shell>;

  const card = (label: string, value: number | string, bg = "var(--sage-100)") => (
    <div className="rounded-2xl p-4" style={{ background: bg }}><div className="text-[12px]" style={{ color: "var(--ink-soft)" }}>{label}</div><div className="font-display text-[28px] font-semibold" style={{ color: "var(--forest)" }}>{value}</div></div>
  );

  return (
    <Shell>
      <section aria-label="Overview" className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-7 gap-3 mb-8">
        {card("Total", stats?.total ?? "–")}{card("Pending", stats?.byStatus.PENDING ?? 0, "#fff3d6")}{card("Confirmed", stats?.byStatus.CONFIRMED ?? 0)}
        {card("Completed", stats?.byStatus.COMPLETED ?? 0)}{card("Cancelled", stats?.byStatus.CANCELLED ?? 0, "#f4dcd6")}
        {card("Scheduled today", stats?.scheduledToday ?? 0)}{card("Received today", stats?.receivedToday ?? 0)}
      </section>

      <form className="grid grid-cols-2 md:grid-cols-6 gap-3 mb-4" onSubmit={(e) => { e.preventDefault(); setPage(1); setApplied(filters); }} role="search">
        <label className="col-span-2 md:col-span-2"><span className="visually-hidden">Search name, phone or reference</span><input className="field" placeholder="Search name, phone or reference" value={filters.q} onChange={(e) => setFilters({ ...filters, q: e.target.value })} /></label>
        <label><span className="visually-hidden">Status</span><select className="field" value={filters.status} onChange={(e) => setFilters({ ...filters, status: e.target.value })}><option value="">All statuses</option>{BOOKING_STATUSES.map((s) => <option key={s}>{s}</option>)}</select></label>
        <label><span className="visually-hidden">Service</span><select className="field" value={filters.service} onChange={(e) => setFilters({ ...filters, service: e.target.value })}><option value="">All services</option>{SERVICES.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</select></label>
        <label><span className="visually-hidden">Area</span><select className="field" value={filters.area} onChange={(e) => setFilters({ ...filters, area: e.target.value })}><option value="">All areas</option>{[...SERVICE_AREAS, "Other"].map((a) => <option key={a}>{a}</option>)}</select></label>
        <label><span className="visually-hidden">Service date</span><input type="date" className="field" value={filters.date} onChange={(e) => setFilters({ ...filters, date: e.target.value })} /></label>
        <div className="col-span-2 md:col-span-6 flex gap-3">
          <button className="btn btn-primary" type="submit">Apply filters</button>
          <button className="btn btn-ghost" type="button" onClick={() => { const z = { q: "", status: "", service: "", area: "", date: "" }; setFilters(z); setApplied(z); setPage(1); }}>Clear</button>
        </div>
      </form>

      {error && <div className="banner-err mb-4" role="alert">{error.message} <button className="underline font-semibold" onClick={() => void load()}>Retry</button></div>}

      <div className="rounded-2xl overflow-hidden" style={{ border: "1px solid var(--line)", background: "var(--mist)" }}>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-[13.5px]">
            <caption className="visually-hidden">Bookings</caption>
            <thead style={{ background: "var(--sage-100)" }}><tr>{["Reference", "Customer", "Service", "When", "Area", "Status", ""].map((h) => <th key={h} scope="col" className="px-4 py-3 font-semibold whitespace-nowrap">{h}</th>)}</tr></thead>
            <tbody>
              {loading && <tr><td colSpan={7} className="px-4 py-8 text-center" style={{ color: "var(--ink-soft)" }}>Loading…</td></tr>}
              {!loading && rows.length === 0 && <tr><td colSpan={7} className="px-4 py-8 text-center" style={{ color: "var(--ink-soft)" }}>No bookings found.</td></tr>}
              {!loading && rows.map((b) => (
                <tr key={b.id} style={{ borderTop: "1px solid var(--line)" }}>
                  <td className="px-4 py-3 font-mono text-[12px] whitespace-nowrap">{b.booking_reference}</td>
                  <td className="px-4 py-3"><div className="font-semibold">{b.customer_name}</div><a className="underline" href={`tel:+91${b.customer_phone}`}>{b.customer_phone}</a></td>
                  <td className="px-4 py-3">{b.service_name}<div className="text-[12px]" style={{ color: "var(--ink-soft)" }}>{sizeLabel(b.property_type)}</div></td>
                  <td className="px-4 py-3 whitespace-nowrap">{b.preferred_date}<div className="text-[12px]" style={{ color: "var(--ink-soft)" }}>{slotLabel(b.preferred_time_slot)}</div></td>
                  <td className="px-4 py-3">{b.service_area}</td>
                  <td className="px-4 py-3"><Pill s={b.booking_status} /></td>
                  <td className="px-4 py-3"><button className="btn btn-ghost" style={{ padding: "7px 14px" }} onClick={() => setSel(b)}>View</button></td>
                </tr>))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="flex items-center justify-between mt-4 text-[13px]">
        <span>{total} booking{total === 1 ? "" : "s"} · page {page} of {pages}</span>
        <div className="flex gap-2"><button className="btn btn-ghost" style={{ padding: "8px 16px" }} disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous</button><button className="btn btn-ghost" style={{ padding: "8px 16px" }} disabled={page >= pages} onClick={() => setPage(page + 1)}>Next</button></div>
      </div>

      <section className="mt-10 rounded-2xl p-5" style={{ background: "var(--sage-100)" }} aria-label="Export">
        <h2 className="font-display text-[18px] mb-3" style={{ color: "var(--forest)" }}>Export to CSV (opens in Excel)</h2>
        <div className="flex flex-wrap items-end gap-3">
          <label className="text-[12.5px] font-semibold">From<input type="date" className="field mt-1" value={exp.from} onChange={(e) => setExp({ ...exp, from: e.target.value })} /></label>
          <label className="text-[12.5px] font-semibold">To<input type="date" className="field mt-1" value={exp.to} onChange={(e) => setExp({ ...exp, to: e.target.value })} /></label>
          <a className="btn btn-primary" href={exportUrl}>Download CSV</a>
        </div>
        <p className="text-[12px] mt-2" style={{ color: "var(--ink-soft)" }}>Filters by service date. Uses the status filter above if one is applied. Keep downloaded files private — they contain customer details.</p>
      </section>

      {sel && (
        <div className="fixed inset-0 z-[200]" role="dialog" aria-modal="true" aria-label="Booking details">
          <div className="absolute inset-0" style={{ background: "rgba(22,38,28,.55)" }} onClick={() => setSel(null)} />
          <div className="absolute inset-y-0 right-0 w-full max-w-md overflow-y-auto p-6" style={{ background: "var(--paper)" }}>
            <div className="flex items-center justify-between mb-4"><h2 className="font-display text-[20px]" style={{ color: "var(--forest)" }}>{sel.booking_reference}</h2><button className="btn btn-ghost" style={{ padding: "6px 14px" }} onClick={() => setSel(null)}>Close</button></div>
            <Pill s={sel.booking_status} />
            <dl className="mt-5 space-y-3 text-[14px]">
              {([["Customer", sel.customer_name], ["Phone", sel.customer_phone], ["Email", sel.customer_email ?? "—"], ["Service", sel.service_name], ["Home size", sizeLabel(sel.property_type)],
                ["Service date", sel.preferred_date], ["Time slot", slotLabel(sel.preferred_time_slot)], ["Area", sel.service_area], ["Address", sel.customer_address], ["Notes", sel.customer_notes ?? "—"],
                ["Listed price", sel.estimated_price != null ? `₹${sel.estimated_price.toLocaleString("en-IN")}${sel.price_is_estimate ? " (estimate — confirm with customer)" : ""}` : "—"],
                ["Received", fmtDT(sel.created_at)], ["Last updated", fmtDT(sel.updated_at)]] as [string, string][]).map(([k, v]) => (
                <div key={k}><dt className="text-[12px]" style={{ color: "var(--ink-soft)" }}>{k}</dt><dd className="font-semibold break-words">{v}</dd></div>))}
            </dl>
            <div className="flex gap-3 mt-5"><a className="btn btn-ghost flex-1" href={`tel:+91${sel.customer_phone}`}>Call</a><a className="btn btn-wa flex-1" target="_blank" rel="noopener noreferrer" href={`https://wa.me/91${sel.customer_phone}`}>WhatsApp</a></div>
            <h3 className="font-display text-[16px] mt-7 mb-2">Update status</h3>
            {STATUS_TRANSITIONS[sel.booking_status].length === 0 ? <p className="text-[13px]" style={{ color: "var(--ink-soft)" }}>This booking is {sel.booking_status.toLowerCase()} — no further changes.</p> :
              <div className="flex flex-wrap gap-2">{STATUS_TRANSITIONS[sel.booking_status].map((s) => <button key={s} disabled={busy} className="btn btn-primary" style={{ padding: "9px 16px" }} onClick={() => changeStatus(sel, s)}>Mark {s.replace("_", " ").toLowerCase()}</button>)}</div>}
          </div>
        </div>
      )}
    </Shell>
  );
}

function Shell({ children }: { children: React.ReactNode }) {
  return (
    <div className="container" style={{ maxWidth: 1280, paddingTop: 28, paddingBottom: 60 }}>
      <header className="flex items-center justify-between mb-8"><div className="flex items-center gap-3"><img src="/logo.png" alt="" width={34} height={36} /><h1 className="font-display text-[24px]" style={{ color: "var(--forest)" }}>GoServices <span style={{ color: "var(--gold)" }}>Admin</span></h1></div><a href="/" className="text-[13px] underline">View website</a></header>
      {children}
    </div>
  );
}

createRoot(document.getElementById("root")!).render(<StrictMode><Admin /></StrictMode>);
