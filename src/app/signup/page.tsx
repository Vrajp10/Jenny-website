import type { Metadata } from "next";
import Image from "next/image";
import { AuthForm } from "@/components/AuthForm";
import { siteConfig } from "@/lib/site";

export const metadata: Metadata = {
  title: "Sign up",
  description:
    "Create a Jenny Digital Studio account with Google or a one-time email code to view private client galleries.",
  robots: { index: false, follow: false },
};

export default function SignupPage() {
  return (
    <div className="mx-auto flex max-w-[460px] flex-col justify-center px-4 py-12 sm:px-6 sm:py-16">
      <div className="overflow-hidden rounded-2xl border border-border-soft border-t-4 border-t-brand-sky bg-white shadow-sm">
        <div className="flex justify-center border-b border-border-soft px-6 py-4">
          <Image
            src="/images/logo.png"
            alt={siteConfig.name}
            width={168}
            height={40}
            className="h-8 w-auto"
          />
        </div>
        <div className="px-6 py-6 sm:px-7">
          <AuthForm mode="signup" variant="page" />
        </div>
      </div>
    </div>
  );
}
