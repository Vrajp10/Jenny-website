import type { Metadata } from "next";
import Image from "next/image";
import { redirect } from "next/navigation";
import { AuthForm } from "@/components/AuthForm";
import { siteConfig } from "@/lib/site";
import { getCurrentProfile } from "@/lib/supabase/auth";

export const metadata: Metadata = {
  title: "Sign up",
  description:
    "Create a Jenny Digital Studio account with Google or a one-time email code to view private client galleries.",
  robots: { index: false, follow: false },
};

export default async function SignupPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; error?: string }>;
}) {
  const params = await searchParams;
  const profile = await getCurrentProfile();
  if (profile) {
    redirect(profile.role === "admin" ? "/admin" : "/account");
  }

  return (
    <div className="mx-auto flex max-w-[460px] flex-col justify-center px-4 py-12 sm:px-6 sm:py-16">
      <div className="overflow-hidden rounded-2xl border border-border-soft border-t-4 border-t-brand-sky bg-white shadow-sm">
        <div className="flex justify-center border-b border-border-soft px-6 py-4">
          <Image
            src="/images/logo.png"
            alt={siteConfig.name}
            width={168}
            height={40}
            className="h-8 w-auto mix-blend-multiply"
          />
        </div>
        <div className="px-6 py-6 sm:px-7">
          <AuthForm
            mode="signup"
            variant="page"
            nextPath={params.next}
            initialError={params.error ?? null}
          />
        </div>
      </div>
    </div>
  );
}
