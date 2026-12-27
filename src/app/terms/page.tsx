import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Terms and conditions",
  description: "Draft terms and conditions for booking with Jenny Digital Studio.",
  alternates: { canonical: "/terms" },
};

const termsSections = [
  {
    title: "Booking",
    body: "A date is confirmed only after the studio accepts it and receives the advance.",
  },
  {
    title: "Payment",
    body: "Price and payment schedule are as written in your quotation.",
  },
  {
    title: "Cancellation and changes",
    body: "Tell us as early as possible. Any refund follows the terms in your quotation.",
  },
  {
    title: "Delivery",
    body: "Delivery time depends on photo selection and editing, and is agreed at booking.",
  },
  {
    title: "Use of photos",
    body: "The studio asks for your permission before showing your photos publicly.",
  },
];

export default function TermsPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6 sm:py-16">
      <div className="inline-block rounded-full border border-brand-sky bg-ice px-3 py-1 text-xs font-semibold text-brand-blue">
        Draft for studio approval
      </div>
      <h1 className="mt-4 font-heading text-4xl font-bold tracking-tight text-navy">
        Terms and conditions
      </h1>
      <p className="mt-3 text-base text-muted">Draft for studio approval.</p>

      <div className="mt-8 space-y-5">
        {termsSections.map((section) => (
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
