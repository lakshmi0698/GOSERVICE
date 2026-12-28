import { describe, expect, it } from "vitest";
import { normalisePhone, nowInIST, validateBooking } from "../shared/validation";
import { futureDate, validBody } from "./helpers";

describe("normalisePhone", () => {
  it.each([["98765 43210", "9876543210"], ["+91 98765-43210", "9876543210"], ["09876543210", "9876543210"], ["919876543210", "9876543210"]])(
    "accepts %s", (raw, out) => expect(normalisePhone(raw)).toBe(out));
  it.each(["12345", "5876543210", "98765432101", "abcdefghij", ""])("rejects %s", (raw) => expect(normalisePhone(raw)).toBeNull());
});

describe("validateBooking", () => {
  it("accepts a valid booking", () => expect(validateBooking(validBody()).ok).toBe(true));
  it("reports every missing field", () => {
    const r = validateBooking({});
    expect(r.ok).toBe(false);
    if (!r.ok) expect(Object.keys(r.errors)).toEqual(expect.arrayContaining(["serviceId", "propertyType", "preferredDate", "timeSlot", "area", "address", "name", "phone", "consent", "idempotencyKey"]));
  });
  it("rejects invalid service id", () => expect(validateBooking(validBody({ serviceId: "plumbing" })).ok).toBe(false));
  it("rejects past dates", () => {
    const r = validateBooking(validBody({ preferredDate: "2020-01-01" }));
    expect(r.ok).toBe(false);
  });
  it("rejects impossible dates like 2026-02-31", () => expect(validateBooking(validBody({ preferredDate: "2026-02-31" })).ok).toBe(false));
  it("rejects dates too far ahead", () => expect(validateBooking(validBody({ preferredDate: futureDate(400) })).ok).toBe(false));
  it("rejects a slot that already started today (IST)", () => {
    const now = new Date("2026-03-10T08:30:00Z"); // 14:00 IST
    const today = nowInIST(now).date;
    expect(validateBooking(validBody({ preferredDate: today, timeSlot: "10-12" }), now).ok).toBe(false);
    expect(validateBooking(validBody({ preferredDate: today, timeSlot: "18-20" }), now).ok).toBe(true);
  });
  it("requires privacy consent", () => expect(validateBooking(validBody({ consent: false })).ok).toBe(false));
  it("offers exactly the 10 AM–10 PM slots", async () => {
    const { TIME_SLOTS } = await import("../shared/config");
    expect(TIME_SLOTS[0].label).toMatch(/^10:00 AM/);
    expect(TIME_SLOTS.at(-1)!.label).toMatch(/10:00 PM$/);
  });
});
