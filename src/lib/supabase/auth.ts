import { NextResponse } from "next/server";
import { redirect } from "next/navigation";
import { getSupabaseAdminClient } from "@/lib/supabase/admin";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export type UserRole = "customer" | "admin";

export interface AuthenticatedProfile {
  id: string;
  email: string;
  fullName: string | null;
  role: UserRole;
}

function getConfiguredAdminEmails(): Set<string> {
  const raw = (process.env.ADMIN_EMAILS ?? "").trim().replace(/^["']|["']$/g, "");
  if (!raw) return new Set();
  return new Set(
    raw
      .split(",")
      .map((entry) => entry.trim().toLowerCase())
      .filter((entry) => entry.length > 0 && entry.includes("@"))
  );
}

/**
 * Verifies the user via Supabase Auth server (getUser(), never unverified getSession())
 * and reads the authoritative role from public.profiles (never user_metadata).
 *
 * If the user's verified email is explicitly listed in the server-only ADMIN_EMAILS
 * environment variable, their profile role is synced to 'admin' so Postgres RLS
 * policies also recognize them.
 */
export async function getCurrentProfile(): Promise<AuthenticatedProfile | null> {
  try {
    const supabase = await createSupabaseServerClient();
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user || !user.email) {
      return null;
    }

    const normalizedEmail = user.email.trim().toLowerCase();
    const adminEmails = getConfiguredAdminEmails();
    const isAllowlistedAdmin =
      Boolean(user.email_confirmed_at) && adminEmails.has(normalizedEmail);

    const { data: profile, error: profileError } = await supabase
      .from("profiles")
      .select("id, email, full_name, role")
      .eq("id", user.id)
      .maybeSingle();

    let role: UserRole =
      !profileError && profile?.role === "admin" ? "admin" : "customer";

    if (isAllowlistedAdmin && role !== "admin") {
      try {
        const adminClient = getSupabaseAdminClient();
        await adminClient
          .from("profiles")
          .update({ role: "admin" })
          .eq("id", user.id);
        role = "admin";
      } catch (syncError) {
        console.error("[auth] Could not sync admin role:", syncError);
        // Server-side allowlist still applies safely even if DB sync failed
        role = "admin";
      }
    }

    if (profileError || !profile) {
      return {
        id: user.id,
        email: normalizedEmail,
        fullName:
          typeof user.user_metadata?.full_name === "string"
            ? user.user_metadata.full_name
            : null,
        role,
      };
    }

    return {
      id: profile.id,
      email: profile.email,
      fullName: profile.full_name,
      role,
    };
  } catch {
    return null;
  }
}

/** Server Component guard for /admin pages. Redirects if unauthenticated or not admin. */
export async function requireAdminPage(): Promise<AuthenticatedProfile> {
  const profile = await getCurrentProfile();
  if (!profile) {
    redirect("/login?next=/admin");
  }
  if (profile.role !== "admin") {
    redirect("/account?error=admin_required");
  }
  return profile;
}

/** Server Component guard for signed-in pages (/account, future client galleries). */
export async function requireUserPage(
  nextPath = "/account"
): Promise<AuthenticatedProfile> {
  const profile = await getCurrentProfile();
  if (!profile) {
    redirect(`/login?next=${encodeURIComponent(nextPath)}`);
  }
  return profile;
}

/** Route Handler guard for /api/admin/* endpoints. Never trusts client role flags. */
export async function requireAdminApi(): Promise<
  | { ok: true; profile: AuthenticatedProfile }
  | { ok: false; response: NextResponse }
> {
  const profile = await getCurrentProfile();
  if (!profile) {
    return {
      ok: false,
      response: NextResponse.json(
        { ok: false, error: "Please log in to continue." },
        { status: 401 }
      ),
    };
  }

  if (profile.role !== "admin") {
    return {
      ok: false,
      response: NextResponse.json(
        { ok: false, error: "Admin access is required for this action." },
        { status: 403 }
      ),
    };
  }

  return { ok: true, profile };
}
