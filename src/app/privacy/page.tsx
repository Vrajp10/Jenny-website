import type { Metadata } from "next";
import { siteConfig } from "@/lib/site";

export const metadata: Metadata = {
  title: "Privacy policy",
  description:
    "Draft privacy policy for Jenny Digital Studio covering enquiry details, email notifications, login sessions and private client galleries.",
  alternates: { canonical: "/privacy" },
};

const sections = [
  {
    title: "What the enquiry form collects",
    body: "When you send an enquiry, we collect your name, mobile number, preferred service, event date, message, and an optional email address if you choose to receive a confirmation email.",
  },
  {
    title: "Where enquiry details are stored and sent",
    body: "Once online enquiry saving is active, enquiries are stored securely in our Supabase database (protected with access rules so only studio administrators can view them) and delivered to the studio by email through Resend. If you choose “Send on WhatsApp”, the website opens WhatsApp with your message pre-filled so you decide whether to send it; WhatsApp has its own privacy policy.",
  },
  {
    title: "Account login and one-time codes",
    body: "If you sign in to access a private client gallery or the studio admin area, we use passwordless email one-time codes (OTP) via Supabase Auth and Resend. Your email address and session token are used only to authenticate you and keep you signed in.",
  },
  {
    title: "Private client galleries and photo selections",
    body: "Photos placed in a private client gallery are stored in a private Supabase Storage bucket and accessed through expiring signed links. Only the assigned client account and studio administrators can view those photos and any album selection you submit.",
  },
  {
    title: "How the studio uses your details",
    body: "Only to reply to your enquiry, send requested confirmations or gallery notices, manage your booking, and prepare your album selection. We do not sell or share your personal details with third-party advertisers.",
  },
  {
    title: "Your choice and deletion requests",
    body: `You can ask ${siteConfig.name} to update or delete your stored enquiry details, account email, or private gallery access at any time by calling ${siteConfig.phoneDisplay} or visiting the studio in Raopura, Vadodara.`,
  },
];

export default function PrivacyPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6 sm:py-16">
      <div className="inline-block rounded-full border border-brand-sky bg-ice px-3 py-1 text-xs font-semibold text-brand-blue">
        Draft for studio approval
      </div>
      <h1 className="mt-4 font-heading text-4xl font-bold tracking-tight text-navy">
        Privacy policy
      </h1>
      <p className="mt-3 text-base leading-relaxed text-muted">
        Draft for studio approval. This updated draft describes what will be
        collected and stored across the upgraded website (enquiry form, email
        confirmations, OTP login, and private client galleries).
      </p>

      <div className="mt-8 space-y-5">
        {sections.map((section) => (
          <article
            key={section.title}
            className="rounded-xl border border-border-soft border-t-4 border-t-brand-sky bg-surface p-6"
          >
            <h2 className="font-heading text-xl font-semibold text-navy">
              {section.title}
            </h2>
            <p className="mt-2 text-base leading-relaxed text-ink">
              {section.body}
            </p>
          </article>
        ))}
      </div>
    </div>
  );
}
