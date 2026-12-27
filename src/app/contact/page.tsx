import type { Metadata } from "next";
import { Instagram, MapPin, Phone } from "lucide-react";
import { EnquiryForm } from "@/components/EnquiryForm";
import { Reveal } from "@/components/Reveal";
import { StudioStatus } from "@/components/StudioStatus";
import { siteConfig } from "@/lib/site";

export const metadata: Metadata = {
  title: "Contact",
  description:
    "Contact Jenny Digital Studio in Raopura, Vadodara. Call 98257 41686, get directions, follow on Instagram or send an enquiry.",
  alternates: { canonical: "/contact" },
};

export default function ContactPage() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16">
      <div className="grid gap-12 lg:grid-cols-12">
        <div className="lg:col-span-5">
          <h1 className="animate-studio-rise font-heading text-4xl font-bold tracking-tight text-navy">
            Contact us
          </h1>
          <p
            style={{ animationDelay: "90ms" }}
            className="animate-studio-rise mt-4 text-base leading-relaxed text-ink"
          >
            {siteConfig.address.full}
          </p>

          <ul
            style={{ animationDelay: "160ms" }}
            className="animate-studio-rise mt-6 space-y-3 text-base"
          >
            <li>
              <a
                href={siteConfig.phoneHref}
                className="group inline-flex items-center gap-2.5 font-semibold text-brand-blue underline-offset-4 hover:text-navy hover:underline"
              >
                <Phone
                  className="h-5 w-5 transition-transform duration-200 group-hover:scale-110"
                  aria-hidden="true"
                />
                <span>Call {siteConfig.phoneDisplay}</span>
              </a>
            </li>
            <li>
              <a
                href={siteConfig.mapsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="group inline-flex items-center gap-2.5 font-semibold text-brand-blue underline-offset-4 hover:text-navy hover:underline"
              >
                <MapPin
                  className="h-5 w-5 transition-transform duration-200 group-hover:scale-110"
                  aria-hidden="true"
                />
                <span>Get directions</span>
              </a>
            </li>
            <li>
              <a
                href={siteConfig.instagramUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="group inline-flex items-center gap-2.5 font-semibold text-brand-blue underline-offset-4 hover:text-navy hover:underline"
              >
                <Instagram
                  className="h-5 w-5 transition-transform duration-200 group-hover:scale-110"
                  aria-hidden="true"
                />
                <span>Instagram</span>
              </a>
            </li>
          </ul>

          <Reveal delay={120}>
            <div className="mt-8 rounded-xl border border-border-soft bg-surface p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-heading text-lg font-semibold text-navy">
                  Working hours
                </h2>
                <StudioStatus />
              </div>
              <dl className="mt-3 space-y-2 text-sm text-muted">
                {siteConfig.hours.map((entry) => (
                  <div key={entry.label} className="flex flex-col gap-0.5">
                    <dt className="font-semibold text-navy">{entry.label}</dt>
                    <dd>{entry.time}</dd>
                  </div>
                ))}
              </dl>
            </div>
          </Reveal>
        </div>

        <div className="lg:col-span-7">
          <div
            style={{ animationDelay: "120ms" }}
            className="animate-studio-rise rounded-2xl border border-border-soft bg-surface p-6 shadow-xs sm:p-8"
          >
            <h2 className="font-heading text-2xl font-bold text-navy">
              Send an enquiry
            </h2>
            <p className="mt-2 mb-6 text-sm text-muted">
              Share your event date and preferred service to get started.
            </p>
            <EnquiryForm />
          </div>
        </div>
      </div>
    </div>
  );
}
