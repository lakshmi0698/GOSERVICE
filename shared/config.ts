/**
 * Business configuration shared by the website (display) and the API (validation).
 * The API NEVER trusts prices or names sent by the browser — it looks them up here.
 * Prices come from the owner-approved list. Items with isEstimate=true are shown as
 * "from ~₹X · estimated" and the final price is confirmed with the customer by phone.
 */

export const BUSINESS = {
  name: "GoServices",
  phoneDisplay: "99454 99957",
  phoneE164: "+919945499957",
  whatsappNumber: "919945499957",
  address: "NO 350, 9th Cross, Bengaluru K B Colony, Girinagar, Bangalore, Karnataka, India – 560085",
  city: "Bengaluru",
} as const;

export interface ServiceDef {
  id: string;
  name: string;
  priceInr: number;
  /** true => price is an estimate; final price confirmed by GoServices before work starts */
  isEstimate: boolean;
  /** original price shown struck-through when a discount is running */
  wasPriceInr?: number;
}

export const SERVICES: readonly ServiceDef[] = [
  { id: "full-home-deep-cleaning", name: "Full Home Deep Cleaning", priceInr: 6999, isEstimate: true },
  { id: "1-bhk-cleaning", name: "1 BHK Cleaning", priceInr: 3500, isEstimate: false },
  { id: "2-bhk-cleaning", name: "2 BHK Cleaning", priceInr: 4500, isEstimate: false, wasPriceInr: 5000 },
  { id: "3-bhk-cleaning", name: "3 BHK Cleaning", priceInr: 6500, isEstimate: true },
  { id: "kitchen-deep-cleaning", name: "Kitchen Deep Cleaning", priceInr: 1500, isEstimate: false, wasPriceInr: 3500 },
  { id: "bathroom-deep-cleaning", name: "Bathroom Deep Cleaning", priceInr: 1800, isEstimate: true },
  { id: "sump-water-tank-cleaning", name: "Sump / Water Tank Cleaning", priceInr: 2500, isEstimate: false },
  { id: "move-in-move-out-cleaning", name: "Move-in / Move-out Cleaning", priceInr: 5500, isEstimate: true },
] as const;

export const PROPERTY_TYPES = [
  { id: "studio-1rk", label: "Studio / 1RK" },
  { id: "1-bhk", label: "1 BHK" },
  { id: "2-bhk", label: "2 BHK" },
  { id: "3-bhk", label: "3 BHK" },
  { id: "4-bhk-plus", label: "4 BHK+" },
  { id: "villa", label: "Villa / Independent house" },
] as const;

export const SERVICE_AREAS = [
  "Koramangala", "Indiranagar", "HSR Layout", "Whitefield", "Marathahalli",
  "JP Nagar", "Jayanagar", "Electronic City", "Sarjapur Road", "Yelahanka",
] as const;
/** Customers outside the listed areas can still submit; the owner checks availability. */
export const OTHER_AREA = "Other";

/** Bookable windows: 10 AM to 10 PM, in 2-hour slots (IST). */
export const TIME_SLOTS = [
  { id: "10-12", label: "10:00 AM – 12:00 PM", endHour: 12 },
  { id: "12-14", label: "12:00 – 2:00 PM", endHour: 14 },
  { id: "14-16", label: "2:00 – 4:00 PM", endHour: 16 },
  { id: "16-18", label: "4:00 – 6:00 PM", endHour: 18 },
  { id: "18-20", label: "6:00 – 8:00 PM", endHour: 20 },
  { id: "20-22", label: "8:00 – 10:00 PM", endHour: 22 },
] as const;

export const BOOKING_STATUSES = [
  "PENDING", "CONFIRMED", "ASSIGNED", "IN_PROGRESS", "COMPLETED", "CANCELLED",
] as const;
export type BookingStatus = (typeof BOOKING_STATUSES)[number];

/** Allowed admin status changes. Anything else is rejected with 409. */
export const STATUS_TRANSITIONS: Record<BookingStatus, readonly BookingStatus[]> = {
  PENDING: ["CONFIRMED", "CANCELLED"],
  CONFIRMED: ["ASSIGNED", "PENDING", "CANCELLED"],
  ASSIGNED: ["IN_PROGRESS", "CONFIRMED", "CANCELLED"],
  IN_PROGRESS: ["COMPLETED", "CANCELLED"],
  COMPLETED: [],
  CANCELLED: ["PENDING"],
};

export const LIMITS = {
  maxBodyBytes: 8 * 1024,
  maxBookingsPerPhonePerDay: 5,
  maxDaysAhead: 90,
  nameMax: 80,
  addressMin: 10,
  addressMax: 300,
  notesMax: 500,
  emailMax: 120,
} as const;

export function findService(id: string): ServiceDef | undefined {
  return SERVICES.find((s) => s.id === id);
}
export function findSlot(id: string) {
  return TIME_SLOTS.find((s) => s.id === id);
}
export function findPropertyType(id: string) {
  return PROPERTY_TYPES.find((p) => p.id === id);
}
