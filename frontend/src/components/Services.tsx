import { BUSINESS, SERVICES, type ServiceDef } from "../../../shared/config";
import { SERVICE_VIEWS } from "../data/content";
import { Arrow } from "./Icons";

const inr = (n: number) => "₹" + n.toLocaleString("en-IN");

function Price({ s }: { s: ServiceDef }) {
  if (s.wasPriceInr) return <><span className="price-tag">{inr(s.priceInr)}</span> <span className="text-[12px] strike font-mono ml-1">{inr(s.wasPriceInr)}</span></>;
  return <span className={`price-tag ${s.isEstimate ? "est" : ""}`}>{s.isEstimate ? "from ~" : ""}{inr(s.priceInr)}{s.isEstimate ? " · est." : ""}</span>;
}

export function Services({ onBook }: { onBook: (id: string) => void }) {
  return (
    <section id="services" className="py-24 md:py-32">
      <div className="container">
        <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-6 mb-14 reveal">
          <div>
            <span className="font-mono text-[12px] tracking-widest uppercase" style={{ color: "var(--gold-soft)", background: "var(--forest)", padding: "5px 12px", borderRadius: 999 }}>Services</span>
            <h2 className="font-display font-medium text-[34px] md:text-[46px] mt-4 tracking-tight" style={{ color: "var(--forest)" }}>Eight ways to a cleaner home</h2>
          </div>
          <p className="max-w-sm text-[15px]" style={{ color: "var(--ink-soft)" }}>Prices marked “estimated” depend on your home — we confirm the final price before any work begins. Questions? Call {BUSINESS.phoneDisplay}.</p>
        </div>
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6 reveal-stagger">
          {SERVICES.map((s) => {
            const v = SERVICE_VIEWS[s.id];
            return (
              <article key={s.id} className="svc-card flex flex-col">
                <div className="svc-art">
                  <img src={v.photo} alt={`${s.name} in a Bengaluru home (stock photo)`} loading="lazy" decoding="async" width={800} height={550} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                  <div style={{ position: "absolute", inset: 0, background: "linear-gradient(180deg,rgba(22,38,28,0) 55%,rgba(22,38,28,.45) 100%)" }} />
                  {v.tag && <span className="absolute top-3 left-3 font-mono text-[10.5px] uppercase tracking-wide px-2.5 py-1 rounded-full" style={{ background: "var(--gold)", color: "var(--forest)" }}>{v.tag}</span>}
                </div>
                <div className="p-5 flex flex-col flex-1">
                  <h3 className="font-display text-[17px] leading-snug" style={{ color: "var(--forest)" }}>{s.name}</h3>
                  <p className="text-[12.5px] mt-1.5 mb-3" style={{ color: "var(--ink-soft)" }}>{v.desc}</p>
                  <details className="text-[12.5px] mb-4" style={{ color: "var(--ink-soft)" }}>
                    <summary className="cursor-pointer font-semibold" style={{ color: "var(--sage-700)" }}>What's included</summary>
                    <ul className="mt-2 space-y-1.5 list-disc pl-4">{v.included.map((i) => <li key={i}>{i}</li>)}</ul>
                    <p className="mt-2"><strong>Suitable for:</strong> {v.suitableFor}</p>
                    <p className="mt-1">Not sure if something is covered? Call us on {BUSINESS.phoneDisplay}.</p>
                  </details>
                  <div className="flex items-center justify-between mt-auto">
                    <span><Price s={s} /></span>
                    <button onClick={() => onBook(s.id)} aria-label={`Book ${s.name}`} className="w-9 h-9 rounded-full flex items-center justify-center" style={{ background: "var(--forest)", color: "var(--paper)" }}><Arrow size={14} /></button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
