import { SERVICES, SERVICE_AREAS } from "../../../shared/config";
import { IMAGES, MARQUEE, waLink } from "../data/content";
import { Arrow, Check, WhatsApp } from "./Icons";
import { SwipeCompare } from "./SwipeCompare";

export function Hero({ onBook }: { onBook: () => void }) {
  const stats = [[String(SERVICES.length), "cleaning services"], [String(SERVICE_AREAS.length), "Bengaluru areas"], ["10–10", "booking slots, AM to PM"]];
  return (
    <>
      <section className="relative pt-32 pb-20 md:pt-44 md:pb-28 overflow-hidden" style={{ background: "linear-gradient(180deg,#fcfbf6 0%,#f6f7f2 100%)" }}>
        <div className="container grid md:grid-cols-2 gap-14 items-center">
          <div className="reveal in">
            <div className="inline-flex items-center gap-2 chip mb-6" style={{ background: "var(--sage-100)", borderColor: "var(--sage-300)" }}>
              <span style={{ width: 7, height: 7, borderRadius: "50%", background: "#2f8f52", display: "inline-block" }} /> Now booking across Bengaluru
            </div>
            <h1 className="font-display font-medium leading-[1.04] text-[42px] md:text-[62px] tracking-tight" style={{ color: "var(--forest)" }}>
              A home that feels <span style={{ fontStyle: "italic", color: "var(--gold)" }}>wiped clean</span>, not just tidied.
            </h1>
            <p className="mt-6 text-[16.5px] md:text-[18px] leading-relaxed max-w-md" style={{ color: "var(--ink-soft)" }}>
              Home cleaning in Bengaluru with clear scope and upfront pricing — from a kitchen deep clean to a full move-out clean.
            </p>
            <div className="mt-9 flex flex-wrap gap-3.5">
              <button className="btn btn-primary" onClick={onBook}>Book a clean <Arrow /></button>
              <a href={waLink()} target="_blank" rel="noopener noreferrer" className="btn btn-wa"><WhatsApp /> WhatsApp</a>
            </div>
            <div className="mt-11 flex items-center gap-7 flex-wrap">
              {stats.map(([n, l], i) => (
                <div key={l} className="flex items-center gap-7">
                  {i > 0 && <div className="w-px h-9" style={{ background: "var(--line)" }} />}
                  <div><div className="font-display text-[26px] font-semibold" style={{ color: "var(--forest)" }}>{n}</div><div className="text-[12.5px]" style={{ color: "var(--ink-soft)" }}>{l}</div></div>
                </div>
              ))}
            </div>
          </div>
          <div className="relative reveal in" style={{ transitionDelay: ".12s" }}>
            <SwipeCompare before={IMAGES.heroBefore} after={IMAGES.heroAfter} beforeAlt="Sink piled with dirty dishes (representative image)" afterAlt="Clean kitchen sink (representative image)" />
            <p className="text-[11.5px] mt-2 text-center" style={{ color: "var(--ink-soft)" }}>Drag to compare · representative images</p>
            <div className="absolute -bottom-6 -left-6 hidden md:flex items-center gap-3 py-3 pl-3 pr-5 rounded-2xl float-y" style={{ background: "var(--paper)", boxShadow: "0 20px 40px -14px rgba(22,38,28,.3)" }}>
              <div className="w-11 h-11 rounded-full flex items-center justify-center" style={{ background: "var(--sage-100)" }}><Check /></div>
              <div><div className="text-[13px] font-semibold" style={{ color: "var(--forest)" }}>Requests open</div><div className="text-[11.5px]" style={{ color: "var(--ink-soft)" }}>Slots 10 AM – 10 PM</div></div>
            </div>
          </div>
        </div>
      </section>
      <div className="py-6" style={{ background: "var(--forest)", overflow: "hidden" }} aria-hidden="true">
        <div className="marquee-track">
          {[0, 1].map((k) => (
            <span key={k} className="font-mono text-[12.5px] tracking-widest uppercase" style={{ color: "var(--sage-300)" }}>
              {[...MARQUEE, ...MARQUEE].map((m, i) => <span key={i}>{m} &nbsp;•&nbsp; </span>)}
            </span>
          ))}
        </div>
      </div>
    </>
  );
}
