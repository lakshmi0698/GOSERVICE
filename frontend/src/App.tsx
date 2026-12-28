import { useCallback, useEffect, useState } from "react";
import { BUSINESS } from "../../shared/config";
import { BookingModal } from "./components/BookingModal";
import { Header } from "./components/Header";
import { Hero } from "./components/Hero";
import { Services } from "./components/Services";
import { Areas, Difference, Faq, Featured, Feedback, FinalCta, Footer, How, Why } from "./components/Sections";
import { waLink } from "./data/content";

export default function App() {
  const [open, setOpen] = useState(false);
  const [preset, setPreset] = useState<string | undefined>();
  const book = useCallback((id?: string) => { setPreset(id); setOpen(true); }, []);
  const close = useCallback(() => setOpen(false), []);

  // scroll-reveal
  useEffect(() => {
    const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } }), { threshold: 0.15 });
    document.querySelectorAll(".reveal, .reveal-stagger").forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, []);

  // hide the sticky mobile bar while scrolling down
  const [hide, setHide] = useState(false);
  useEffect(() => {
    let last = window.scrollY;
    const on = () => { setHide(window.scrollY > last && window.scrollY > 200); last = window.scrollY; };
    window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);

  return (
    <>
      <a href="#services" className="visually-hidden">Skip to services</a>
      <Header onBook={() => book()} />
      <main id="top">
        <Hero onBook={() => book()} />
        <Services onBook={book} />
        <Difference />
        <Featured onBook={book} />
        <How />
        <Why />
        <Feedback />
        <Areas />
        <Faq />
        <FinalCta onBook={() => book()} />
      </main>
      <Footer />
      <div className={`sticky-cta md:hidden ${hide ? "hide" : ""}`}>
        <a href={`tel:${BUSINESS.phoneE164}`} className="btn btn-ghost flex-1">Call</a>
        <a href={waLink()} target="_blank" rel="noopener noreferrer" className="btn btn-wa flex-1">WhatsApp</a>
        <button className="btn btn-primary flex-1" onClick={() => book()}>Book</button>
      </div>
      <BookingModal open={open} preset={preset} onClose={close} />
    </>
  );
}
