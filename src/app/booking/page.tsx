import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Reveal } from "@/components/Reveal";
import { bookingSteps } from "@/lib/services";

export const metadata: Metadata = {
  title: "Booking process",
  description:
    "How to book a photography or videography shoot with Jenny Digital Studio in Raopura, Vadodara — from initial enquiry to album delivery.",
  alternates: { canonical: "/booking" },
};

export default function BookingPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 sm:py-16">
      <h1 className="animate-studio-rise font-heading text-4xl font-bold tracking-tight text-navy">
        Booking process
      </h1>
      <p
        style={{ animationDelay: "90ms" }}
        className="animate-studio-rise mt-3 max-w-2xl text-lg leading-relaxed text-muted"
      >
        Six straightforward steps from your first enquiry to collecting your
        album and files.
      </p>

      <ol className="mt-10 grid gap-5 sm:grid-cols-2">
        {bookingSteps.map((step, index) => (
          <Reveal key={step.title} delay={Math.min(index * 70, 350)}>
            <li className="studio-card group flex h-full gap-4 rounded-xl border border-border-soft bg-surface p-6">
              <span
                aria-hidden="true"
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-brand-blue font-heading text-base font-bold text-white transition-transform duration-200 group-hover:scale-110"
              >
                {index + 1}
              </span>
              <div>
                <h2 className="font-heading text-xl font-semibold text-navy transition-colors group-hover:text-brand-blue">
                  {step.title}
                </h2>
                <p className="mt-1.5 text-base leading-relaxed text-muted">
                  {step.description}
                </p>
              </div>
            </li>
          </Reveal>
        ))}
      </ol>

      <Reveal delay={140}>
        <div className="mt-10">
          <Link
            href="/contact"
            className="studio-btn group inline-flex items-center justify-center gap-2 rounded-md bg-brand-blue px-6 py-3.5 text-base font-semibold text-white hover:bg-navy"
          >
            <span>Start your booking</span>
            <ArrowRight
              className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1"
              aria-hidden="true"
            />
          </Link>
        </div>
      </Reveal>
    </div>
  );
}
