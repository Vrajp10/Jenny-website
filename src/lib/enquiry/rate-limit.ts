import { createHash } from "node:crypto";
import { getSupabaseAdminClient } from "@/lib/supabase/admin";

const WINDOW_SECONDS = 15 * 60; // 15 minutes
const MAX_REQUESTS_PER_WINDOW = 5;

function getClientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first;
  }
  const realIp = request.headers.get("x-real-ip")?.trim();
  if (realIp) return realIp;
  return "unknown";
}

function hashIp(ip: string): string {
  const salt = (process.env.SUPABASE_SERVICE_ROLE_KEY ?? "jenny-studio").trim().slice(0, 16);
  return createHash("sha256").update(`${salt}:${ip}`).digest("hex");
}

export async function checkEnquiryRateLimit(
  request: Request
): Promise<{ allowed: boolean; degraded: boolean }> {
  if (typeof window !== "undefined") {
    throw new Error("Rate limiting must run on the server.");
  }

  try {
    const ipHash = hashIp(getClientIp(request));
    const supabase = getSupabaseAdminClient();
    const { data, error } = await supabase.rpc("check_enquiry_rate_limit", {
      p_ip_hash: ipHash,
      p_window_seconds: WINDOW_SECONDS,
      p_max_requests: MAX_REQUESTS_PER_WINDOW,
    });

    if (error) {
      console.error("[rate-limit] RPC error:", error.message);
      return { allowed: true, degraded: true };
    }

    return { allowed: Boolean(data), degraded: false };
  } catch (err) {
    console.error("[rate-limit] Unexpected error:", err);
    return { allowed: true, degraded: true };
  }
}
