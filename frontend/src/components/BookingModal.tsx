import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { BUSINESS, OTHER_AREA, PROPERTY_TYPES, SERVICES, SERVICE_AREAS, TIME_SLOTS, findService } from "../../../shared/config";
import { LIMITS } from "../../../shared/config";
import { nowInIST, validateBooking, type BookingInput } from "../../../shared/validation";
import { waLink } from "../data/content";
import { useTurnstile } from "../hooks/useTurnstile";
import { submitBooking } from "../services/api";
import { Close, Phone, WhatsApp } from "./Icons";

type Form = Omit<BookingInput, "idempotencyKey" | "turnstileToken">;
const EMPTY: Form = { serviceId: "", propertyType: "", preferredDate: "", timeSlot: "", area: "", address: "", name: "", phone: "", email: "", notes: "", consent: false, website: "" };

// Which form fields belong to which wizard step (used for per-step validation and error jumping).
const STEP_FIELDS: (keyof BookingInput)[][] = [
  ["serviceId"], ["propertyType"], ["preferredDate", "timeSlot"], ["area", "address"], ["name", "phone", "email", "notes"], ["consent"],
];
const STEP_TITLES = ["Service", "Home size", "Date & time", "Address", "Contact", "Review"];
const inr = (n: number) => "₹" + n.toLocaleString("en-IN");
const newKey = () => (crypto.randomUUID ? crypto.randomUUID() : "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => { const r = (Math.random() * 16) | 0; return (c === "x" ? r : (r & 3) | 8).toString(16); }));

export function BookingModal({ open, preset, onClose }: { open: boolean; preset?: string; onClose: () => void }) {
  const [form, setForm] = useState<Form>(EMPTY);
  const [step, setStep] = useState(0);
  const [errors, setErrors] = useState<Partial<Record<keyof BookingInput, string>>>({});
  const [submitting, setSubmitting] = useState(false);
  const [banner, setBanner] = useState<string | null>(null);
  const [done, setDone] = useState<{ reference: string; duplicate: boolean; phone: string; service: string } | null>(null);
  const idemKey = useRef(newKey()); // one key per booking attempt → retries can never duplicate
  const dialogRef = useRef<HTMLDivElement>(null);
  const lastFocus = useRef<HTMLElement | null>(null);
  const ts = useTurnstile(open && step === 5 && !done);

  // preselect a service when opened from a service card
  useEffect(() => {
    if (open && preset) { const s = SERVICES.find((x) => x.id === preset); if (s) setForm((f) => ({ ...f, serviceId: s.id })); }
  }, [open, preset]);

  // focus management + Escape to close
  useEffect(() => {
    if (!open) return;
    lastFocus.current = document.activeElement as HTMLElement;
    document.body.style.overflow = "hidden";
    const t = setTimeout(() => dialogRef.current?.querySelector<HTMLElement>("[data-autofocus],input,select,textarea,button")?.focus(), 50);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      if (e.key === "Tab" && dialogRef.current) { // simple focus trap
        const f = Array.from(dialogRef.current.querySelectorAll<HTMLElement>("a[href],button:not([disabled]),input:not([disabled]),select,textarea")).filter((x) => x.offsetParent !== null);
        if (!f.length) return;
        const first = f[0], last = f[f.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    };
    document.addEventListener("keydown", onKey);
    return () => { clearTimeout(t); document.removeEventListener("keydown", onKey); document.body.style.overflow = ""; lastFocus.current?.focus?.(); };
  }, [open, onClose, step, done]);

  const set = <K extends keyof Form>(k: K, v: Form[K]) => { setForm((f) => ({ ...f, [k]: v })); setErrors((e) => ({ ...e, [k]: undefined })); };

  const today = useMemo(() => nowInIST(), [open]);
  const maxDate = useMemo(() => { const d = new Date(`${today.date}T00:00:00Z`); d.setUTCDate(d.getUTCDate() + LIMITS.maxDaysAhead); return d.toISOString().slice(0, 10); }, [today]);
  const slotDisabled = (endHour: number) => form.preferredDate === today.date && today.hour >= endHour - 0.5;

  const validateFields = useCallback((fields: (keyof BookingInput)[]) => {
    const r = validateBooking({ ...form, idempotencyKey: idemKey.current });
    const errs = r.ok ? {} : r.errors;
    const mine: Partial<Record<keyof BookingInput, string>> = {};
    fields.forEach((f) => { if (errs[f]) mine[f] = errs[f]; });
    setErrors((e) => ({ ...e, ...mine }));
    return Object.keys(mine).length === 0;
  }, [form]);

  const next = () => { if (validateFields(STEP_FIELDS[step])) setStep((s) => Math.min(5, s + 1)); };
  const back = () => { setBanner(null); setStep((s) => Math.max(0, s - 1)); };

  const submit = async () => {
    if (submitting) return; // blocks double taps
    const all = STEP_FIELDS.flat();
    const r = validateBooking({ ...form, idempotencyKey: idemKey.current });
    if (!r.ok) {
      setErrors(r.errors);
      const bad = STEP_FIELDS.findIndex((fs) => fs.some((f) => r.errors[f]));
      if (bad >= 0) setStep(bad);
      return;
    }
    void all;
    setSubmitting(true); setBanner(null);
    const out = await submitBooking({ ...form, idempotencyKey: idemKey.current, turnstileToken: ts.token });
    setSubmitting(false);
    ts.reset(); // Turnstile tokens are single use
    if (out.kind === "success") {
      const svc = findService(form.serviceId)?.name ?? "";
      setDone({ reference: out.reference, duplicate: out.duplicate, phone: form.phone, service: svc });
    } else if (out.kind === "field_errors") {
      setErrors(out.fields as any);
      const bad = STEP_FIELDS.findIndex((fs) => fs.some((f) => (out.fields as any)[f]));
      if (bad >= 0) setStep(bad);
    } else {
      setBanner(out.message); // form data is kept so the customer can retry
    }
  };

  const startOver = () => { setForm(EMPTY); setStep(0); setErrors({}); setBanner(null); setDone(null); idemKey.current = newKey(); };
  if (!open) return null;

  const svc = findService(form.serviceId);
  const errP = (f: keyof BookingInput) => errors[f] ? <p className="field-err" role="alert" id={`err-${f}`}>{errors[f]}</p> : null;
  const inv = (f: keyof BookingInput) => ({ "aria-invalid": errors[f] ? true : undefined, "aria-describedby": errors[f] ? `err-${f}` : undefined } as const);

  return (
    <div className="fixed inset-0 z-[200]">
      <div className="absolute inset-0" style={{ background: "rgba(22,38,28,.55)" }} onClick={onClose} />
      <div ref={dialogRef} role="dialog" aria-modal="true" aria-labelledby="bk-title"
        className="absolute inset-x-0 bottom-0 md:inset-0 md:m-auto md:max-w-xl md:h-fit rounded-t-[28px] md:rounded-[28px] max-h-[92vh] overflow-y-auto" style={{ background: "var(--paper)" }}>
        <div className="sticky top-0 flex items-center justify-between px-6 md:px-8 pt-6 pb-4 z-10" style={{ background: "var(--paper)" }}>
          <h2 id="bk-title" className="font-display text-[19px] font-medium" style={{ color: "var(--forest)" }}>{done ? "Request received" : "Book a clean"}</h2>
          <button onClick={onClose} aria-label="Close booking form" className="w-9 h-9 rounded-full flex items-center justify-center" style={{ border: "1.5px solid var(--line)" }}><Close /></button>
        </div>

        {done ? (
          <div className="px-6 md:px-8 pb-9" aria-live="polite">
            <div className="rounded-2xl p-6 text-center" style={{ background: "var(--sage-100)" }}>
              <p className="text-[13px]" style={{ color: "var(--ink-soft)" }}>Your booking reference</p>
              <p className="font-mono text-[26px] font-bold mt-1 select-all" style={{ color: "var(--forest)" }} data-autofocus tabIndex={-1}>{done.reference}</p>
              <p className="text-[12.5px] mt-1" style={{ color: "var(--ink-soft)" }}>{done.service}</p>
            </div>
            <p className="mt-5 text-[14.5px] leading-relaxed" style={{ color: "var(--ink)" }}>
              {done.duplicate ? "We already had this request on file. " : ""}
              <strong>Your request has been received — it is not confirmed yet.</strong> The GoServices team will call or message you on <strong>{done.phone}</strong> to confirm availability and the final price.
            </p>
            <p className="mt-3 text-[13px]" style={{ color: "var(--ink-soft)" }}>Please keep this reference handy. Need to change something? Call or WhatsApp {BUSINESS.phoneDisplay} and quote it.</p>
            <div className="flex gap-3 mt-6">
              <a href={waLink(`Hi GoServices, my booking reference is ${done.reference}.`)} target="_blank" rel="noopener noreferrer" className="btn btn-wa flex-1"><WhatsApp /> WhatsApp us</a>
              <button className="btn btn-ghost flex-1" onClick={() => { startOver(); onClose(); }}>Done</button>
            </div>
          </div>
        ) : (
          <>
            <div className="px-6 md:px-8 pb-4">
              <ol className="flex items-center gap-1.5" aria-label="Booking progress">
                {STEP_TITLES.map((t, i) => (
                  <li key={t} className="flex items-center gap-1.5" style={{ flex: i < 5 ? 1 : "0 0 auto" }} aria-current={i === step ? "step" : undefined}>
                    <span className={`step-dot ${i === step ? "active" : i < step ? "done" : ""}`} title={t}>{i + 1}</span>
                    {i < 5 && <span className="step-line"><span className="fill" style={{ width: i < step ? "100%" : "0%" }} /></span>}
                  </li>
                ))}
              </ol>
              <p className="text-[12px] mt-2 font-mono" style={{ color: "var(--ink-soft)" }}>Step {step + 1} of 6 · {STEP_TITLES[step]}</p>
            </div>

            <form className="px-6 md:px-8 pb-9" onSubmit={(e) => { e.preventDefault(); step === 5 ? submit() : next(); }} noValidate>
              {/* honeypot — hidden from people, tempting to bots */}
              <div className="hp-field" aria-hidden="true"><label>Website<input tabIndex={-1} autoComplete="off" value={form.website} onChange={(e) => set("website", e.target.value)} /></label></div>

              {step === 0 && (
                <fieldset>
                  <legend className="font-display text-[20px] mb-1" style={{ color: "var(--forest)" }}>What needs cleaning?</legend>
                  <p className="text-[13.5px] mb-5" style={{ color: "var(--ink-soft)" }}>Pick one to start. Prices are shown as listed on our site.</p>
                  <div className="grid grid-cols-2 gap-3" role="radiogroup" aria-label="Service">
                    {SERVICES.map((s, i) => (
                      <button type="button" key={s.id} role="radio" aria-checked={form.serviceId === s.id} data-autofocus={i === 0 ? true : undefined}
                        className={`pick text-left text-[13.5px] ${form.serviceId === s.id ? "selected" : ""}`} onClick={() => set("serviceId", s.id)}>
                        <span className="block font-semibold">{s.name}</span>
                        <span className="block text-[12px] mt-0.5" style={{ color: "var(--ink-soft)" }}>{s.isEstimate ? "from ~" : "from "}{inr(s.priceInr)}</span>
                      </button>
                    ))}
                  </div>
                  {errP("serviceId")}
                </fieldset>
              )}

              {step === 1 && (
                <fieldset>
                  <legend className="font-display text-[20px] mb-1" style={{ color: "var(--forest)" }}>Home size</legend>
                  <p className="text-[13.5px] mb-5" style={{ color: "var(--ink-soft)" }}>Helps us plan the right crew size.</p>
                  <div className="grid grid-cols-2 gap-3" role="radiogroup" aria-label="Home size">
                    {PROPERTY_TYPES.map((p, i) => (
                      <button type="button" key={p.id} role="radio" aria-checked={form.propertyType === p.id} data-autofocus={i === 0 ? true : undefined}
                        className={`pick text-left text-[13.5px] ${form.propertyType === p.id ? "selected" : ""}`} onClick={() => set("propertyType", p.id)}>{p.label}</button>
                    ))}
                  </div>
                  {errP("propertyType")}
                </fieldset>
              )}

              {step === 2 && (
                <div>
                  <h3 className="font-display text-[20px] mb-1" style={{ color: "var(--forest)" }}>Pick a date &amp; time</h3>
                  <p className="text-[13.5px] mb-5" style={{ color: "var(--ink-soft)" }}>Slots run from 10 AM to 10 PM. We confirm the exact time with you.</p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label htmlFor="bk-date" className="block text-[12.5px] font-semibold mb-1.5">Date</label>
                      <input id="bk-date" type="date" className={`field ${errors.preferredDate ? "invalid" : ""}`} min={today.date} max={maxDate} value={form.preferredDate} onChange={(e) => set("preferredDate", e.target.value)} data-autofocus {...inv("preferredDate")} />
                      {errP("preferredDate")}
                    </div>
                    <div>
                      <label htmlFor="bk-slot" className="block text-[12.5px] font-semibold mb-1.5">Time slot</label>
                      <select id="bk-slot" className={`field ${errors.timeSlot ? "invalid" : ""}`} value={form.timeSlot} onChange={(e) => set("timeSlot", e.target.value)} {...inv("timeSlot")}>
                        <option value="">Choose a slot</option>
                        {TIME_SLOTS.map((s) => <option key={s.id} value={s.id} disabled={slotDisabled(s.endHour)}>{s.label}</option>)}
                      </select>
                      {errP("timeSlot")}
                    </div>
                  </div>
                </div>
              )}

              {step === 3 && (
                <div>
                  <h3 className="font-display text-[20px] mb-1" style={{ color: "var(--forest)" }}>Where should we come?</h3>
                  <p className="text-[13.5px] mb-5" style={{ color: "var(--ink-soft)" }}>A full address helps us arrive without back-and-forth.</p>
                  <label htmlFor="bk-area" className="block text-[12.5px] font-semibold mb-1.5">Area</label>
                  <select id="bk-area" className={`field ${errors.area ? "invalid" : ""}`} value={form.area} onChange={(e) => set("area", e.target.value)} data-autofocus {...inv("area")}>
                    <option value="">Select your area</option>
                    {SERVICE_AREAS.map((a) => <option key={a}>{a}</option>)}
                    <option>{OTHER_AREA}</option>
                  </select>
                  {form.area === OTHER_AREA && <p className="text-[12.5px] mt-2" style={{ color: "var(--ink-soft)" }}>We'll check whether we can cover your area when we contact you.</p>}
                  {errP("area")}
                  <label htmlFor="bk-address" className="block text-[12.5px] font-semibold mb-1.5 mt-4">Address</label>
                  <textarea id="bk-address" rows={3} maxLength={LIMITS.addressMax} className={`field ${errors.address ? "invalid" : ""}`} placeholder="Flat / house no., building, street, landmark" value={form.address} onChange={(e) => set("address", e.target.value)} {...inv("address")} />
                  {errP("address")}
                </div>
              )}

              {step === 4 && (
                <div>
                  <h3 className="font-display text-[20px] mb-1" style={{ color: "var(--forest)" }}>Your contact details</h3>
                  <p className="text-[13.5px] mb-5" style={{ color: "var(--ink-soft)" }}>We'll confirm your slot on this number.</p>
                  <div className="grid gap-4">
                    <div><label htmlFor="bk-name" className="block text-[12.5px] font-semibold mb-1.5">Full name</label>
                      <input id="bk-name" className={`field ${errors.name ? "invalid" : ""}`} autoComplete="name" maxLength={LIMITS.nameMax} value={form.name} onChange={(e) => set("name", e.target.value)} data-autofocus {...inv("name")} />{errP("name")}</div>
                    <div><label htmlFor="bk-phone" className="block text-[12.5px] font-semibold mb-1.5">Mobile number</label>
                      <input id="bk-phone" className={`field ${errors.phone ? "invalid" : ""}`} inputMode="tel" autoComplete="tel" placeholder="10-digit mobile number" value={form.phone} onChange={(e) => set("phone", e.target.value)} {...inv("phone")} />{errP("phone")}</div>
                    <div><label htmlFor="bk-email" className="block text-[12.5px] font-semibold mb-1.5">Email <span style={{ color: "var(--ink-soft)", fontWeight: 400 }}>(optional)</span></label>
                      <input id="bk-email" type="email" className={`field ${errors.email ? "invalid" : ""}`} autoComplete="email" value={form.email} onChange={(e) => set("email", e.target.value)} {...inv("email")} />{errP("email")}</div>
                    <div><label htmlFor="bk-notes" className="block text-[12.5px] font-semibold mb-1.5">Anything we should know? <span style={{ color: "var(--ink-soft)", fontWeight: 400 }}>(optional)</span></label>
                      <textarea id="bk-notes" rows={2} maxLength={LIMITS.notesMax} className="field" value={form.notes} onChange={(e) => set("notes", e.target.value)} />{errP("notes")}</div>
                  </div>
                </div>
              )}

              {step === 5 && (
                <div>
                  <h3 className="font-display text-[20px] mb-1" style={{ color: "var(--forest)" }}>Review &amp; submit</h3>
                  <p className="text-[13.5px] mb-5" style={{ color: "var(--ink-soft)" }}>Check the details. Submitting sends a request — it isn't confirmed until we contact you.</p>
                  <dl className="rounded-2xl p-5 space-y-2.5 text-[14px]" style={{ background: "var(--sage-100)" }}>
                    {([
                      ["Service", svc?.name], ["Listed price", svc ? `${svc.isEstimate ? "from ~" : "from "}${inr(svc.priceInr)}${svc.isEstimate ? " (estimate — final price confirmed by us)" : ""}` : ""],
                      ["Home size", PROPERTY_TYPES.find((p) => p.id === form.propertyType)?.label], ["Date", form.preferredDate],
                      ["Time slot", TIME_SLOTS.find((s) => s.id === form.timeSlot)?.label], ["Area", form.area], ["Address", form.address],
                      ["Name", form.name], ["Phone", form.phone], ...(form.email ? [["Email", form.email]] : []),
                    ] as [string, string | undefined][]).map(([k, v]) => (
                      <div key={k} className="flex justify-between gap-4"><dt style={{ color: "var(--ink-soft)" }}>{k}</dt><dd className="font-semibold text-right break-words max-w-[65%]">{v}</dd></div>
                    ))}
                  </dl>
                  <label className="flex items-start gap-3 mt-5 text-[13px] leading-relaxed cursor-pointer">
                    <input type="checkbox" className="mt-1 w-4 h-4 shrink-0" checked={form.consent} onChange={(e) => set("consent", e.target.checked)} {...inv("consent")} />
                    <span>I agree that GoServices may store my details and contact me about this booking, as described in the <a href="/privacy/" target="_blank" rel="noopener" className="underline font-semibold">Privacy Policy</a>.</span>
                  </label>
                  {errP("consent")}
                  <div className="mt-4" ref={ts.ref} />
                  {!ts.configured && <p className="banner-err mt-3" role="alert">Online booking isn't set up yet. Please call or WhatsApp us on {BUSINESS.phoneDisplay} to book.</p>}
                  {ts.failed && <p className="banner-err mt-3" role="alert">The security check couldn't load. Refresh the page, or call us on {BUSINESS.phoneDisplay}.</p>}
                </div>
              )}

              {banner && (
                <div className="banner-err mt-5" role="alert">
                  <p>{banner}</p>
                  <p className="mt-1">Prefer to talk? <a className="underline font-semibold" href={`tel:${BUSINESS.phoneE164}`}>Call {BUSINESS.phoneDisplay}</a></p>
                </div>
              )}

              <div className="flex gap-3 mt-8">
                {step > 0 && <button type="button" className="btn btn-ghost" onClick={back} disabled={submitting}>Back</button>}
                {step < 5 ? (
                  <button type="submit" className="btn btn-primary flex-1">Continue</button>
                ) : (
                  <button type="submit" className="btn btn-primary flex-1" disabled={submitting || !ts.configured || !ts.token}>
                    {submitting ? "Sending…" : banner ? "Try again" : !ts.token && ts.configured ? "Verifying…" : "Submit booking request"}
                  </button>
                )}
              </div>

              <div className="flex items-center gap-3 mt-6"><div className="flex-1 h-px" style={{ background: "var(--line)" }} /><span className="text-[12px]" style={{ color: "var(--ink-soft)" }}>or skip the form</span><div className="flex-1 h-px" style={{ background: "var(--line)" }} /></div>
              <div className="flex gap-3 mt-5">
                <a href={`tel:${BUSINESS.phoneE164}`} className="btn btn-ghost flex-1"><Phone /> Call us</a>
                <a href={waLink()} target="_blank" rel="noopener noreferrer" className="btn btn-wa flex-1"><WhatsApp /> WhatsApp</a>
              </div>
            </form>
          </>
        )}
      </div>
    </div>
  );
}
