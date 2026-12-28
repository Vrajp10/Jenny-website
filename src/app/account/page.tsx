import type { Metadata } from "next";
import Link from "next/link";
import {
  AlertCircle,
  ArrowRight,
  Images,
  Lock,
  ShieldCheck,
  UserCircle2,
} from "lucide-react";
import { LogoutButton } from "@/components/LogoutButton";
import { getSupabaseAdminClient } from "@/lib/supabase/admin";
import { requireUserPage } from "@/lib/supabase/auth";

export const metadata: Metadata = {
  title: "Account",
  robots: { index: false, follow: false },
};

export default async function AccountPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const profile = await requireUserPage("/account");
  const { error } = await searchParams;

  // Fetch ONLY galleries assigned to this verified user (never drafts or other customers)
  const supabase = getSupabaseAdminClient();
  const normalizedEmail = profile.email.trim().toLowerCase();
  const { data: galleries } = await supabase
    .from("client_galleries")
    .select("id, title, event_date, status, customer_user_id, customer_email")
    .neq("status", "draft")
    .or(
      `customer_user_id.eq.${profile.id},customer_email.ilike.${normalizedEmail}`
    )
    .order("created_at", { ascending: false });

  const myGalleries = (galleries ?? []).filter(
    (g) =>
      g.customer_user_id === profile.id ||
      g.customer_email.trim().toLowerCase() === normalizedEmail
  );

  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 sm:py-16">
      <h1 className="text-2xl text-navy sm:text-3xl">Your account</h1>
      <p className="mt-2 text-sm text-muted">
        Signed in as <strong className="text-navy">{profile.email}</strong>
      </p>

      {error === "admin_required" && (
        <div
          role="alert"
          className="mt-6 flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-950"
        >
          <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-amber-700" aria-hidden="true" />
          <p>
            That section requires studio administrator access. If you are the
            studio owner, add your email to <code>ADMIN_EMAILS</code> or promote
            your role to <code>admin</code> in Supabase.
          </p>
        </div>
      )}

      <div className="mt-8 grid gap-5 sm:grid-cols-12">
        <div className="rounded-2xl border border-border-soft bg-white p-6 shadow-xs sm:col-span-5">
          <UserCircle2 className="h-7 w-7 text-brand-blue" aria-hidden="true" />
          <h2 className="mt-3 font-heading text-lg font-semibold text-navy">
            Profile
          </h2>
          <dl className="mt-3 space-y-2 text-sm">
            <div>
              <dt className="text-muted">Name</dt>
              <dd className="font-medium text-navy">
                {profile.fullName || "Not set"}
              </dd>
            </div>
            <div>
              <dt className="text-muted">Email</dt>
              <dd className="break-all font-medium text-navy">{profile.email}</dd>
            </div>
            <div>
              <dt className="text-muted">Role</dt>
              <dd className="mt-0.5 inline-block rounded-full bg-ice px-2.5 py-0.5 text-xs font-semibold text-brand-blue uppercase">
                {profile.role}
              </dd>
            </div>
          </dl>

          <div className="mt-6 flex flex-col gap-2">
            {profile.role === "admin" && (
              <Link
                href="/admin"
                className="studio-btn inline-flex min-h-[42px] items-center justify-center gap-2 rounded-lg bg-navy px-4 py-2 font-heading text-sm font-semibold text-white hover:bg-brand-blue"
              >
                <ShieldCheck className="h-4 w-4 text-brand-sky" aria-hidden="true" />
                <span>Open Admin Panel</span>
              </Link>
            )}
            <LogoutButton />
          </div>
        </div>

        <div className="rounded-2xl border border-border-soft bg-white p-6 shadow-xs sm:col-span-7">
          <div className="flex items-center gap-2">
            <Images className="h-6 w-6 text-brand-blue" aria-hidden="true" />
            <h2 className="font-heading text-lg font-semibold text-navy">
              Your private galleries
            </h2>
          </div>

          {myGalleries.length === 0 ? (
            <p className="mt-4 text-sm leading-relaxed text-muted">
              No private galleries are assigned to{" "}
              <strong className="text-navy">{profile.email}</strong> yet. Once
              the studio shares your gallery, it will appear here.
            </p>
          ) : (
            <ul className="mt-4 space-y-3">
              {myGalleries.map((gallery) => (
                <li key={gallery.id}>
                  <Link
                    href={`/galleries/${gallery.id}`}
                    className="studio-card group flex items-center justify-between gap-3 rounded-xl border border-border-soft bg-surface p-4 hover:border-brand-sky hover:bg-ice"
                  >
                    <div className="min-w-0">
                      <p className="inline-flex items-center gap-1.5 font-heading text-[11px] font-semibold text-brand-blue uppercase">
                        <Lock className="h-3 w-3" aria-hidden="true" />
                        <span>{gallery.status.replace("_", " ")}</span>
                      </p>
                      <p className="truncate font-heading text-base font-semibold text-navy">
                        {gallery.title}
                      </p>
                      {gallery.event_date && (
                        <p className="text-xs text-muted">{gallery.event_date}</p>
                      )}
                    </div>
                    <ArrowRight
                      className="h-5 w-5 shrink-0 text-brand-blue transition-transform group-hover:translate-x-1"
                      aria-hidden="true"
                    />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
