import { authenticateAdmin } from "../../_lib/auth";
import type { Env } from "../../_lib/env";
import { errorJson, sameOrigin } from "../../_lib/http";

/** Runs before EVERY /api/admin/* route: Cloudflare Access JWT must verify and email must be allowed. */
export const onRequest: PagesFunction<Env> = async (context) => {
  const auth = await authenticateAdmin(context.request, context.env);
  if (!auth.ok) {
    if (auth.status === 503) console.error("Admin auth not configured — refusing all admin requests");
    return errorJson(auth.status, "unauthorized", auth.status === 403 ? "Not authorised." : "Authentication required.");
  }
  if (context.request.method !== "GET" && !sameOrigin(context.request))
    return errorJson(403, "forbidden_origin", "Request not allowed.");
  context.data.adminEmail = auth.email;
  return context.next();
};
