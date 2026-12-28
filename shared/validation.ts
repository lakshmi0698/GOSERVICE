import {
  LIMITS, OTHER_AREA, SERVICE_AREAS, findPropertyType, findService, findSlot,
} from "./config";

export interface BookingInput {
  idempotencyKey: string;
  serviceId: string;
  propertyType: string;
  preferredDate: string; // YYYY-MM-DD (IST calendar date)
  timeSlot: string;
  area: string;
  address: string;
  name: string;
  phone: string;
  email?: string;
  notes?: string;
  consent: boolean;
  turnstileToken?: string;
  website?: string; // honeypot — must stay empty
}

export type FieldErrors = Partial<Record<keyof BookingInput, string>>;

export interface ValidBooking {
  idempotencyKey: string;
  serviceId: string;
  propertyType: string;
  preferredDate: string;
  timeSlot: string;
  area: string;
  address: string;
  name: string;
  phone: string; // normalised 10-digit Indian mobile
  email: string | null;
  notes: string | null;
}

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const IST_OFFSET_MS = 5.5 * 60 * 60 * 1000;

/** Normalise +91 / 0 / spaces / dashes to a 10-digit mobile number, or null if invalid. */
export function normalisePhone(raw: string): string | null {
  let digits = String(raw ?? "").replace(/[\s\-().]/g, "");
  if (digits.startsWith("+91")) digits = digits.slice(3);
  else if (digits.startsWith("91") && digits.length === 12) digits = digits.slice(2);
  else if (digits.startsWith("0") && digits.length === 11) digits = digits.slice(1);
  return /^[6-9]\d{9}$/.test(digits) ? digits : null;
}

/** Current date and hour in India (IST has no daylight saving). */
export function nowInIST(now: Date = new Date()) {
  const ist = new Date(now.getTime() + IST_OFFSET_MS);
  const date = ist.toISOString().slice(0, 10);
  return { date, hour: ist.getUTCHours() + ist.getUTCMinutes() / 60 };
}

function isRealDate(s: string): boolean {
  if (!DATE_RE.test(s)) return false;
  const d = new Date(`${s}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === s;
}

function addDays(date: string, days: number): string {
  const d = new Date(`${date}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

/** Strip control characters and collapse whitespace. */
function clean(s: unknown, max: number): string {
  return String(s ?? "")
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "")
    .trim()
    .slice(0, max + 1);
}

export function validateBooking(
  body: unknown,
  now: Date = new Date(),
): { ok: true; value: ValidBooking } | { ok: false; errors: FieldErrors } {
  const errors: FieldErrors = {};
  const b = (body && typeof body === "object" ? body : {}) as Record<string, unknown>;

  const idempotencyKey = String(b.idempotencyKey ?? "");
  if (!UUID_RE.test(idempotencyKey)) errors.idempotencyKey = "Invalid request key.";

  const serviceId = String(b.serviceId ?? "");
  if (!findService(serviceId)) errors.serviceId = "Please choose a valid service.";

  const propertyType = String(b.propertyType ?? "");
  if (!findPropertyType(propertyType)) errors.propertyType = "Please choose your home size.";

  const preferredDate = String(b.preferredDate ?? "");
  const timeSlot = String(b.timeSlot ?? "");
  const slot = findSlot(timeSlot);
  if (!slot) errors.timeSlot = "Please choose a time slot.";
  if (!isRealDate(preferredDate)) {
    errors.preferredDate = "Please choose a valid date.";
  } else {
    const today = nowInIST(now);
    if (preferredDate < today.date) errors.preferredDate = "That date is in the past.";
    else if (preferredDate > addDays(today.date, LIMITS.maxDaysAhead))
      errors.preferredDate = `Please choose a date within the next ${LIMITS.maxDaysAhead} days.`;
    else if (preferredDate === today.date && slot && today.hour >= slot.endHour - 0.5)
      errors.timeSlot = "That slot has already started or passed today. Please pick a later slot or date.";
  }

  const area = clean(b.area, 40);
  const knownArea = (SERVICE_AREAS as readonly string[]).includes(area) || area === OTHER_AREA;
  if (!knownArea) errors.area = "Please select your area.";

  const address = clean(b.address, LIMITS.addressMax);
  if (address.length < LIMITS.addressMin) errors.address = "Please enter your full address (house no., building, street).";
  else if (address.length > LIMITS.addressMax) errors.address = `Address must be under ${LIMITS.addressMax} characters.`;

  const name = clean(b.name, LIMITS.nameMax);
  if (name.length < 2) errors.name = "Please enter your name.";
  else if (name.length > LIMITS.nameMax) errors.name = "Name is too long.";

  const phone = normalisePhone(String(b.phone ?? ""));
  if (!phone) errors.phone = "Please enter a valid 10-digit Indian mobile number.";

  const emailRaw = clean(b.email, LIMITS.emailMax);
  if (emailRaw && (!EMAIL_RE.test(emailRaw) || emailRaw.length > LIMITS.emailMax))
    errors.email = "Please enter a valid email or leave it blank.";

  const notesRaw = clean(b.notes, LIMITS.notesMax);
  if (notesRaw.length > LIMITS.notesMax) errors.notes = `Notes must be under ${LIMITS.notesMax} characters.`;

  if (b.consent !== true) errors.consent = "Please accept the privacy notice to continue.";

  if (Object.keys(errors).length) return { ok: false, errors };

  return {
    ok: true,
    value: {
      idempotencyKey, serviceId, propertyType, preferredDate, timeSlot, area, address, name,
      phone: phone as string,
      email: emailRaw || null,
      notes: notesRaw || null,
    },
  };
}
