import { useEffect, useState } from "react";
import { BUSINESS } from "../../../shared/config";
import { waLink } from "../data/content";
import { Close, Phone, Svg } from "./Icons";

const LINKS = [["#services", "Services"], ["#difference", "The finish"], ["#how", "How it works"], ["#reviews", "Feedback"], ["#faq", "FAQ"]];

export function Header({ onBook }: { onBook: () => void }) {
  const [scrolled, setScrolled] = useState(false);
  const [menu, setMenu] = useState(false);
  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 30);
    window.addEventListener("scroll", on, { passive: true }); on();
    return () => window.removeEventListener("scroll", on);
  }, []);
  return (
    <header className={`site-header ${scrolled ? "scrolled" : ""}`}>
      <div className="container flex items-center justify-between">
        <a href="#top" className="flex items-center gap-2.5" aria-label="GoServices home">
          <img src="/logo.png" alt="" width={36} height={38} />
          <span className="font-display font-semibold text-[20px] tracking-tight" style={{ color: "var(--forest)" }}>GO<span style={{ color: "var(--gold)" }}>SERVICES</span></span>
        </a>
        <nav className="hidden md:flex items-center gap-8" aria-label="Main">
          {LINKS.map(([h, t]) => <a key={h} href={h} className="nav-link">{t}</a>)}
        </nav>
        <div className="hidden md:flex items-center gap-3">
          <a href={`tel:${BUSINESS.phoneE164}`} className="btn btn-ghost"><Phone /> {BUSINESS.phoneDisplay}</a>
          <button className="btn btn-primary" onClick={onBook}>Book a clean</button>
        </div>
        <button className="md:hidden w-10 h-10 flex items-center justify-center rounded-full" style={{ border: "1.5px solid var(--line)" }} aria-label="Open menu" aria-expanded={menu} onClick={() => setMenu(true)}>
          <Svg size={18} stroke="#16261c"><path d="M3 6h18M3 12h18M3 18h18" /></Svg>
        </button>
      </div>
      {menu && (
        <div className="md:hidden fixed inset-0 z-50" role="dialog" aria-modal="true" aria-label="Menu">
          <div className="absolute inset-0" style={{ background: "rgba(22,38,28,.5)" }} onClick={() => setMenu(false)} />
          <div className="absolute top-0 right-0 bottom-0 w-[78%] max-w-xs p-7 flex flex-col gap-1" style={{ background: "var(--paper)" }}>
            <div className="flex justify-end mb-6"><button onClick={() => setMenu(false)} aria-label="Close menu" className="w-9 h-9 flex items-center justify-center rounded-full" style={{ border: "1.5px solid var(--line)" }}><Close /></button></div>
            {LINKS.map(([h, t]) => <a key={h} href={h} onClick={() => setMenu(false)} className="py-3 text-lg font-display" style={{ borderBottom: "1px solid var(--line)" }}>{t}</a>)}
            <div className="mt-6 flex flex-col gap-3">
              <a href={`tel:${BUSINESS.phoneE164}`} className="btn btn-ghost w-full">Call {BUSINESS.phoneDisplay}</a>
              <a href={waLink()} target="_blank" rel="noopener noreferrer" className="btn btn-wa w-full">WhatsApp us</a>
              <button className="btn btn-primary w-full" onClick={() => { setMenu(false); onBook(); }}>Book a clean</button>
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
