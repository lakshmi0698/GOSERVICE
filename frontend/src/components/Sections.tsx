import { useState } from "react";
import { BUSINESS, SERVICE_AREAS, SERVICES } from "../../../shared/config";
import { FAQS, HOW_STEPS, IMAGES, WHY, SERVICE_VIEWS, waLink } from "../data/content";
import { Check, Phone, Svg, WhatsApp } from "./Icons";
import { SwipeCompare } from "./SwipeCompare";

export function Difference() {
  return (
    <section id="difference" className="py-24 md:py-32" style={{ background: "var(--forest)" }}>
      <div className="container">
        <div className="text-center max-w-xl mx-auto mb-14 reveal">
          <span className="font-mono text-[12px] tracking-widest uppercase" style={{ color: "var(--gold)" }}>The finish</span>
          <h2 className="font-display font-medium text-[32px] md:text-[44px] mt-4 tracking-tight" style={{ color: "var(--paper)" }}>The kind of finish we aim for</h2>
          <p className="mt-4 text-[15px]" style={{ color: "var(--sage-300)" }}>Drag the handle. Representative stock images — not photos of GoServices jobs.</p>
        </div>
        <div className="max-w-3xl mx-auto reveal">
          <SwipeCompare before={IMAGES.diffBefore} after={IMAGES.diffAfter} beforeAlt="Bathroom mid-scrub (representative image)" afterAlt="Clean bathroom tiles (representative image)" beforeLabel="BEFORE" afterLabel="AFTER" aspect="16/10" start={50} />
        </div>
      </div>
    </section>
  );
}

export function Featured({ onBook }: { onBook: (id: string) => void }) {
  const v = SERVICE_VIEWS["full-home-deep-cleaning"];
  return (
    <section className="py-24 md:py-32">
      <div className="container grid lg:grid-cols-2 gap-16 items-center">
        <div className="reveal">
          <span className="font-mono text-[12px] tracking-widest uppercase" style={{ color: "var(--sage-700)" }}>Full home service</span>
          <h2 className="font-display font-medium text-[32px] md:text-[42px] mt-4 tracking-tight" style={{ color: "var(--forest)" }}>Full Home Deep Cleaning</h2>
          <p className="mt-4 text-[15.5px] leading-relaxed max-w-md" style={{ color: "var(--ink-soft)" }}>A top-to-bottom reset for every room of your home.</p>
          <div className="mt-7 flex items-center gap-3 flex-wrap">
            <span className="price-tag est">from ~₹6,999 · estimated</span>
            <span className="text-[12.5px]" style={{ color: "var(--ink-soft)" }}>Final price confirmed before work starts</span>
          </div>
          <button className="btn btn-primary mt-8" onClick={() => onBook("full-home-deep-cleaning")}>Book this service</button>
        </div>
        <div>
          <div className="rounded-[22px] overflow-hidden mb-4 reveal" style={{ aspectRatio: "16/9" }}>
            <img src={IMAGES.featured} alt="Home cleaning in progress (stock photo)" loading="lazy" decoding="async" style={{ width: "100%", height: "100%", objectFit: "cover" }} />
          </div>
          <ul className="grid sm:grid-cols-2 gap-4 reveal-stagger">
            {v.included.map((line) => {
              const [t, d] = line.split(" — ");
              return <li key={line} className="p-5 rounded-2xl" style={{ background: "var(--sage-100)" }}><div className="mb-3"><Check size={22} /></div><div className="font-semibold text-[14.5px]" style={{ color: "var(--forest)" }}>{t}</div>{d && <div className="text-[12.5px] mt-1" style={{ color: "var(--ink-soft)" }}>{d}</div>}</li>;
            })}
          </ul>
        </div>
      </div>
    </section>
  );
}

export function How() {
  return (
    <section id="how" className="py-24 md:py-32" style={{ background: "var(--sage-100)" }}>
      <div className="container">
        <div className="mb-14 reveal"><span className="font-mono text-[12px] tracking-widest uppercase" style={{ color: "var(--sage-700)" }}>Process</span>
          <h2 className="font-display font-medium text-[32px] md:text-[44px] mt-4 tracking-tight" style={{ color: "var(--forest)" }}>Four steps, one clean home</h2></div>
        <ol className="grid md:grid-cols-4 gap-8 reveal-stagger">
          {HOW_STEPS.map((h, i) => (
            <li key={h.t}><div className="font-mono text-[13px] mb-4" style={{ color: "var(--sage-700)" }}>0{i + 1}</div>
              <h3 className="font-display text-[19px] mb-2" style={{ color: "var(--forest)" }}>{h.t}</h3>
              <p className="text-[13.5px] leading-relaxed" style={{ color: "var(--ink-soft)" }}>{h.d}</p></li>
          ))}
        </ol>
      </div>
    </section>
  );
}

export function Why() {
  return (
    <section className="py-24 md:py-32">
      <div className="container grid lg:grid-cols-3 gap-6 reveal-stagger">
        {WHY.map((w) => (
          <div key={w.t} className="p-8 rounded-[22px]" style={{ background: "var(--mist)", border: "1px solid var(--line)" }}>
            <div className="w-12 h-12 rounded-full flex items-center justify-center mb-5" style={{ background: "var(--sage-100)" }}>
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#3c6349" strokeWidth="1.9" aria-hidden="true" dangerouslySetInnerHTML={{ __html: w.icon }} />
            </div>
            <h3 className="font-display text-[19px] mb-2" style={{ color: "var(--forest)" }}>{w.t}</h3>
            <p className="text-[13.5px] leading-relaxed" style={{ color: "var(--ink-soft)" }}>{w.d}</p>
          </div>
        ))}
      </div>
    </section>
  );
}

/** Honest placeholder: no invented reviews. Replace with real, permissioned reviews when collected. */
export function Feedback() {
  return (
    <section id="reviews" className="py-24 md:py-32" style={{ background: "var(--forest)" }}>
      <div className="container max-w-3xl text-center reveal">
        <span className="font-mono text-[12px] tracking-widest uppercase" style={{ color: "var(--gold)" }}>Customer feedback</span>
        <h2 className="font-display font-medium text-[32px] md:text-[44px] mt-4 tracking-tight" style={{ color: "var(--paper)" }}>Reviews are on their way</h2>
        <p className="mt-5 text-[15.5px] leading-relaxed" style={{ color: "var(--sage-300)" }}>
          Our first customers booked by phone and WhatsApp and shared their feedback with us in person. We're now collecting written reviews — with permission — and they'll appear here as they come in. We'd rather show you real words than made-up ones.
        </p>
        <a href={waLink("Hi GoServices, I'd like to share feedback about my cleaning.")} target="_blank" rel="noopener noreferrer" className="btn btn-gold mt-8">Had a GoServices clean? Share your feedback</a>
      </div>
    </section>
  );
}

export function Areas() {
  return (
    <section className="py-24 md:py-32">
      <div className="container text-center">
        <span className="font-mono text-[12px] tracking-widest uppercase" style={{ color: "var(--sage-700)" }}>Coverage</span>
        <h2 className="font-display font-medium text-[32px] md:text-[44px] mt-4 tracking-tight" style={{ color: "var(--forest)" }}>Serving Bengaluru, area by area</h2>
        <ul className="flex flex-wrap justify-center gap-3 mt-10 max-w-2xl mx-auto reveal-stagger">{SERVICE_AREAS.map((a) => <li key={a} className="chip">{a}</li>)}</ul>
        <p className="mt-6 text-[13.5px]" style={{ color: "var(--ink-soft)" }}>Don't see your area? Send a request or message us — we'll confirm if we can come.</p>
      </div>
    </section>
  );
}

export function Faq() {
  const [open, setOpen] = useState<number | null>(null);
  return (
    <section id="faq" className="py-24 md:py-32" style={{ background: "var(--sage-100)" }}>
      <div className="container max-w-2xl">
        <div className="mb-10 reveal"><span className="font-mono text-[12px] tracking-widest uppercase" style={{ color: "var(--sage-700)" }}>FAQ</span>
          <h2 className="font-display font-medium text-[32px] md:text-[42px] mt-4 tracking-tight" style={{ color: "var(--forest)" }}>Good to know</h2></div>
        <div className="reveal">
          {FAQS.map((f, i) => (
            <div key={f.q} className={`acc-item ${open === i ? "open" : ""}`}>
              <h3><button className="acc-btn" aria-expanded={open === i} aria-controls={`faq-${i}`} onClick={() => setOpen(open === i ? null : i)}>
                <span className="font-display text-[16.5px]" style={{ color: "var(--forest)" }}>{f.q}</span>
                <span className="acc-icon"><Svg size={13} stroke="#3c6349" sw={2.3}><path d="M12 5v14M5 12h14" /></Svg></span></button></h3>
              <div className="acc-panel" id={`faq-${i}`} role="region" style={{ maxHeight: open === i ? 400 : 0 }}><p className="pb-6 text-[14px] leading-relaxed" style={{ color: "var(--ink-soft)" }}>{f.a}</p></div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

export function FinalCta({ onBook }: { onBook: () => void }) {
  return (
    <section className="py-24 md:py-32">
      <div className="container">
        <div className="rounded-[28px] p-10 md:p-16 text-center relative overflow-hidden reveal" style={{ background: "var(--forest)" }}>
          <h2 className="font-display font-medium text-[32px] md:text-[48px] tracking-tight" style={{ color: "var(--paper)" }}>Ready for a cleaner home?</h2>
          <p className="mt-4 text-[15.5px]" style={{ color: "var(--sage-300)" }}>No app, no account — pick a service and a slot, and we'll confirm with you.</p>
          <div className="mt-9 flex flex-wrap justify-center gap-4">
            <button className="btn btn-gold" onClick={onBook}>Book a clean now</button>
            <a href={`tel:${BUSINESS.phoneE164}`} className="btn" style={{ background: "transparent", border: "1.5px solid var(--sage-700)", color: "var(--paper)" }}><Phone /> Call {BUSINESS.phoneDisplay}</a>
          </div>
        </div>
      </div>
    </section>
  );
}

export function Footer() {
  return (
    <footer className="pt-20 pb-32 md:pb-10" style={{ background: "var(--forest)", color: "var(--sage-300)" }}>
      <div className="container grid md:grid-cols-4 gap-12">
        <div>
          <div className="flex items-center gap-2.5 mb-4"><img src="/logo.png" alt="" width={34} height={36} loading="lazy" /><span className="font-display font-semibold text-[19px]" style={{ color: "var(--paper)" }}>GO<span style={{ color: "var(--gold)" }}>SERVICES</span></span></div>
          <p className="text-[13.5px] leading-relaxed max-w-[220px]">Home cleaning across Bengaluru with upfront pricing.</p>
        </div>
        <div><div className="font-mono text-[11px] uppercase tracking-widest mb-4" style={{ color: "var(--gold)" }}>Services</div>
          <ul className="space-y-2.5 text-[13.5px]">{SERVICES.slice(0, 6).map((s) => <li key={s.id}><a href="#services" className="hover:text-white">{s.name}</a></li>)}</ul></div>
        <div><div className="font-mono text-[11px] uppercase tracking-widest mb-4" style={{ color: "var(--gold)" }}>Company</div>
          <ul className="space-y-2.5 text-[13.5px]"><li><a href="#how" className="hover:text-white">How it works</a></li><li><a href="#faq" className="hover:text-white">FAQ</a></li><li><a href="/privacy/" className="hover:text-white">Privacy Policy</a></li></ul></div>
        <div><div className="font-mono text-[11px] uppercase tracking-widest mb-4" style={{ color: "var(--gold)" }}>Reach us</div>
          <ul className="space-y-2.5 text-[13.5px]">
            <li><a href={`tel:${BUSINESS.phoneE164}`} className="hover:text-white">{BUSINESS.phoneDisplay}</a></li>
            <li><a href={waLink()} target="_blank" rel="noopener noreferrer" className="hover:text-white"><WhatsApp size={13} /> WhatsApp chat</a></li>
            <li className="max-w-[210px] leading-relaxed"><span className="block text-[11px] uppercase tracking-wide mb-1" style={{ color: "var(--gold-soft)" }}>Office</span>{BUSINESS.address}</li></ul></div>
      </div>
      <div className="container mt-14 pt-6 flex flex-col sm:flex-row justify-between gap-2 text-[12px]" style={{ borderTop: "1px solid var(--sage-900)" }}>
        <span>© {new Date().getFullYear()} GoServices. All rights reserved.</span>
        <span>Prices marked “estimated” are confirmed by our team before work begins.</span>
      </div>
    </footer>
  );
}
