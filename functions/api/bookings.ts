import { LIMITS, findService } from "../../shared/config";
import { validateBooking } from "../../shared/validation";
import { createBooking } from "../_lib/bookings";
import type { Env } from "../_lib/env";
import { errorJson, json, readJsonLimited, sameOrigin } from "../_lib/http";
import { verifyTurnstile } from "../_lib/turnstile";

/**
 * POST /api/bookings — public.
 * Success is returned ONLY after D1 has acknowledged the INSERT.
 */
export const onRequestPost: PagesFunction<Env> = async ({ request, env }) => {
  if (!sameOrigin(request)) return errorJson(403, "forbidden_origin", "Request not allowed.");

  const body = await readJsonLimited(request, LIMITS.maxBodyBytes);
  if (!body.ok) {
    const msg = body.status === 413 ? "Request too large." : body.status === 415 ? "Unsupported request type." : "Invalid request.";
    return errorJson(body.status, "bad_request", msg);
  }

  // Honeypot: real people never fill this hidden field. Pretend success so bots learn nothing.
  const raw = body.data as Record<string, unknown>;
  if (raw && typeof raw === "object" && typeof raw.website === "string" && raw.website.trim() !== "") {
    return json({ ok: true, bookingReference: "GS-000000-XXXXXX", status: "PENDING" }, 201);
  }

  const parsed = validateBooking(body.data);
  if (!parsed.ok) {
    return errorJson(422, "validation_failed", "Please check the highlighted fields.", parsed.errors as Record<string, string>);
  }

  const ts = await verifyTurnstile(env, (raw.turnstileToken as string | undefined), request.headers.get("CF-Connecting-IP"));
  if (ts === "failed") return errorJson(403, "bot_check_failed", "Security check failed. Please refresh the page and try again.");
  if (ts === "unavailable") return errorJson(503, "bot_check_unavailable", "We couldn't run the security check. Please try again in a moment.");
  if (ts === "misconfigured") {
    console.error("TURNSTILE_SECRET_KEY is not configured");
    return errorJson(500, "server_misconfigured", "Booking is temporarily unavailable. Please call us to book.");
  }

  try {
    const result = await createBooking(env.DB, parsed.value);
    if (result.kind === "rate_limited")
      return errorJson(429, "too_many_requests", "Too many booking requests from this number today. Please call us to book.");
    if (result.kind === "failed")
      return errorJson(500, "save_failed", "We couldn't save your booking. Your details are still on screen — please try again or call us.");
    const service = findService(parsed.value.serviceId)!;
    return json(
      {
        ok: true,
        bookingReference: result.reference,
        status: "PENDING",
        duplicate: result.kind === "duplicate",
        serviceName: service.name,
      },
      result.kind === "created" ? 201 : 200,
    );
  } catch (e) {
    // Do not log customer data — only the error type.
    console.error("booking_insert_error", (e as Error)?.name);
    return errorJson(500, "save_failed", "We couldn't save your booking. Your details are still on screen — please try again or call us.");
  }
};

export const onRequest: PagesFunction<Env> = async () =>
  errorJson(405, "method_not_allowed", "Method not allowed.");
