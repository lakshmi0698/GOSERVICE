import { BUSINESS, SERVICES, SERVICE_AREAS, TIME_SLOTS } from "../../../shared/config";

/**
 * Presentation content for the website. Prices, ids and names live in shared/config.ts
 * (the single source of truth used by the API as well) — edit prices THERE.
 * Items marked "owner to confirm" are drafts based on the original site and must be checked.
 */

export interface ServiceView {
  id: string;
  photo: string;
  desc: string;
  tag?: string;
  included: string[]; // owner to confirm
  suitableFor: string;
}

const px = (id: number, w = 800) => `https://images.pexels.com/photos/${id}/pexels-photo-${id}.jpeg?auto=compress&cs=tinysrgb&w=${w}`;

export const SERVICE_VIEWS: Record<string, ServiceView> = {
  "full-home-deep-cleaning": {
    id: "full-home-deep-cleaning", photo: px(6195274), desc: "Top-to-bottom reset for every room.",
    included: ["Every room dusted top to bottom — skirting, fans, switchboards, window sills", "Kitchen degreasing — hob, chimney exterior, cabinets, countertops", "Bathroom descaling — tiles, fittings, mirrors, grout lines", "Floors washed and polished"],
    suitableFor: "All home sizes",
  },
  "1-bhk-cleaning": {
    id: "1-bhk-cleaning", photo: px(6195273), desc: "Complete clean for compact homes.",
    included: ["Living area and bedroom — dusting and floor cleaning", "Kitchen — countertops, sink and surfaces", "Bathroom — fittings, tiles and mirrors", "Doors, switchboards and window sills dusted"],
    suitableFor: "Studio / 1RK, 1 BHK",
  },
  "2-bhk-cleaning": {
    id: "2-bhk-cleaning", photo: px(6195277), desc: "Thorough clean across two bedrooms.", tag: "10% off",
    included: ["Living area and bedrooms — dusting and floor cleaning", "Kitchen — countertops, sink and surfaces", "Bathrooms — fittings, tiles and mirrors", "Doors, switchboards and window sills dusted"],
    suitableFor: "2 BHK",
  },
  "3-bhk-cleaning": {
    id: "3-bhk-cleaning", photo: px(6197116), desc: "Full coverage for larger families.",
    included: ["Living area and bedrooms — dusting and floor cleaning", "Kitchen — countertops, sink and surfaces", "Bathrooms — fittings, tiles and mirrors", "Doors, switchboards and window sills dusted"],
    suitableFor: "3 BHK",
  },
  "kitchen-deep-cleaning": {
    id: "kitchen-deep-cleaning", photo: px(6196689), desc: "Degreasing, chimney, cabinets & more.", tag: "57% off",
    included: ["Degreasing of surfaces", "Chimney exterior, hob and countertops", "Cabinets cleaned"],
    suitableFor: "All home sizes",
  },
  "bathroom-deep-cleaning": {
    id: "bathroom-deep-cleaning", photo: px(9462650), desc: "Descaling, tile & fixture restoration.",
    included: ["Descaling of tiles and fittings", "Mirrors and grout lines", "Fixture cleaning and restoration"],
    suitableFor: "All home sizes",
  },
  "sump-water-tank-cleaning": {
    id: "sump-water-tank-cleaning", photo: px(8486978), desc: "Sediment flush & sanitisation.",
    included: ["Sediment flush", "Sanitisation of the tank"],
    suitableFor: "Homes with a sump or overhead tank",
  },
  "move-in-move-out-cleaning": {
    id: "move-in-move-out-cleaning", photo: px(4246119), desc: "Deep reset before or after moving.",
    included: ["All rooms cleaned top to bottom", "Kitchen and bathrooms deep cleaned", "Floors washed"],
    suitableFor: "All home sizes",
  },
};

export const HOW_STEPS = [
  { t: "Choose a service", d: "Pick from 8 home-cleaning services, or tell us what you need on WhatsApp." },
  { t: "Pick a slot", d: `Choose a date and a 2-hour slot between 10 AM and 10 PM.` },
  { t: "We confirm", d: "Our team calls or messages you to confirm availability and the final price." },
  { t: "We clean", d: "Our cleaners arrive at your chosen slot and get to work." },
];

export const WHY = [
  { icon: `<path d="M12 1v22M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/>`, t: "Upfront pricing", d: "Prices are on every service card. Where a price is an estimate, we say so and confirm the final number before work starts." },
  { icon: `<path d="M9 12l2 2 4-4"/><circle cx="12" cy="12" r="9"/>`, t: "Clear scope", d: "See what each service includes before you book — and ask us if you need something specific." },
  { icon: `<rect x="3" y="4" width="18" height="17" rx="2"/><path d="M8 2v4M16 2v4M3 10h18"/>`, t: "Simple booking", d: "Book online in a minute, or call or WhatsApp us. Slots run from 10 AM to 10 PM." },
];

export const FAQS = [
  { q: "Is my booking confirmed straight away?", a: "No. Your request is saved with a reference number and shows as pending. The GoServices team then calls or messages you to confirm availability and the final price." },
  { q: "How is pricing decided?", a: "Most services have a fixed starting price on the service card. A few (marked “estimated”) depend on your home's size and condition — we confirm the final price before any work begins. For any pricing questions, call or WhatsApp us on " + BUSINESS.phoneDisplay + "." },
  { q: "What time slots are available?", a: `Bookings run in 2-hour slots between 10 AM and 10 PM (${TIME_SLOTS.map((s) => s.label).join(", ")}). We confirm the exact time when we contact you.` },
  { q: "Can I reschedule or cancel?", a: "Yes — message or call us as early as you can and we'll rearrange." },
  { q: "Which areas do you cover?", a: `We currently take bookings in ${SERVICE_AREAS.join(", ")}. If your area isn't listed, you can still send a request or message us on WhatsApp and we'll tell you if we can come.` },
  { q: "What if my question isn't answered here?", a: `Call or WhatsApp us on ${BUSINESS.phoneDisplay} — we're happy to help.` },
];

export const MARQUEE = ["Upfront pricing", "Slots 10 AM – 10 PM", "Book online, call or WhatsApp", `Serving ${SERVICE_AREAS.length} Bengaluru areas`, `${SERVICES.length} cleaning services`];

export const IMAGES = {
  heroBefore: px(6248900, 900), heroAfter: px(5904036, 900),
  diffBefore: px(4239131, 1100), diffAfter: px(9462650, 1100),
  featured: px(6196694, 1000),
};

export const waLink = (text?: string) =>
  `https://wa.me/${BUSINESS.whatsappNumber}${text ? `?text=${encodeURIComponent(text)}` : ""}`;
