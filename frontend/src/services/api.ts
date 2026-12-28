import type { BookingInput } from "../../../shared/validation";

export type SubmitOutcome =
  | { kind: "success"; reference: string; duplicate: boolean }
  | { kind: "field_errors"; fields: Record<string, string> }
  | { kind: "error"; message: string }
  | { kind: "network"; message: string };

const TIMEOUT_MS = 20000;

/** Sends the booking. Success is reported ONLY when the server confirms the booking was stored. */
export async function submitBooking(payload: BookingInput): Promise<SubmitOutcome> {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), TIMEOUT_MS);
  try {
    const res = await fetch("/api/bookings", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
      signal: ctrl.signal,
    });
    let data: any = null;
    try { data = await res.json(); } catch { /* non-JSON error page */ }

    if (res.ok && data?.ok === true && typeof data.bookingReference === "string")
      return { kind: "success", reference: data.bookingReference, duplicate: data.duplicate === true };
    if (res.status === 422 && data?.error?.fields) return { kind: "field_errors", fields: data.error.fields };
    return {
      kind: "error",
      message: data?.error?.message ?? "We couldn't save your booking. Please try again or call us.",
      
    };
  } catch (e) {
    const timedOut = (e as Error)?.name === "AbortError";
    return {
      kind: "network",
      message: timedOut
        ? "The request took too long. Your details are still here — tap Try again. (Retrying is safe: we won't create a duplicate booking.)"
        : "We couldn't reach the server. Check your connection and tap Try again — your details are still here.",
    };
  } finally {
    clearTimeout(timer);
  }
}
