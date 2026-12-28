import type { Metadata } from "next";
import Link from "next/link";
import { AlertCircle, Images, ShieldCheck, UserCircle2 } from "lucide-react";
import { LogoutButton } from "@/components/LogoutButton";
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

  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6 sm:py-16">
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
            studio owner, promote your email role to <code>admin</code> in the
            Supabase SQL Editor.
          </p>
        </div>
      )}

      <div className="mt-8 grid gap-5 sm:grid-cols-2">
        <div className="rounded-2xl border border-border-soft bg-white p-6 shadow-xs">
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
          <div className="mt-6">
            <LogoutButton />
          </div>
        </div>

        <div className="flex flex-col rounded-2xl border border-border-soft bg-white p-6 shadow-xs">
          <Images className="h-7 w-7 text-brand-blue" aria-hidden="true" />
          <h2 className="mt-3 font-heading text-lg font-semibold text-navy">
            Private galleries
          </h2>
          <p className="mt-2 flex-1 text-sm leading-relaxed text-muted">
            Private client galleries assigned to your email will appear here in
            Phase 4, where you can review photos and submit your album
            selection.
          </p>

          {profile.role === "admin" && (
            <Link
              href="/admin"
              className="studio-btn mt-6 inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg bg-brand-blue px-5 py-2.5 text-sm font-semibold text-white hover:bg-navy"
            >
              <ShieldCheck className="h-4 w-4" aria-hidden="true" />
              <span>Open Admin Panel</span>
            </Link>
          )}
        </div>
      </div>
    </div>
  );
}
