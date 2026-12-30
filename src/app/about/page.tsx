import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Clock, MapPin } from "lucide-react";
import { Reveal } from "@/components/Reveal";
import { StudioStatus } from "@/components/StudioStatus";
import { siteConfig } from "@/lib/site";

export const metadata: Metadata = {
  title: "About",
  description:
    "About Jenny Digital Studio — a photography and videography studio in Raopura, Vadodara covering weddings, family occasions and business work.",
  alternates: { canonical: "/about" },
};

export default function AboutPage() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16">
      <div className="grid gap-10 lg:grid-cols-12 lg:items-start">
        <div className="lg:col-span-7">
          <h1 className="animate-studio-rise font-heading text-4xl font-bold tracking-tight text-navy">
            About us
          </h1>
          <p
            style={{ animationDelay: "90ms" }}
            className="animate-studio-rise mt-5 max-w-2xl text-lg leading-relaxed text-ink"
          >
            Jenny Digital Studio is a photography and videography studio in
            Raopura, Vadodara with 20+ years of experience covering weddings,
            family occasions and business work across the city.
          </p>

          <Reveal delay={100}>
            <section className="mt-10 rounded-xl border border-border-soft bg-surface p-6 sm:p-8">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="flex items-center gap-2 font-heading text-2xl font-semibold text-navy">
                  <Clock className="h-5 w-5 text-brand-blue" aria-hidden="true" />
                  <span>Working hours</span>
                </h2>
                <StudioStatus />
              </div>
              <dl className="mt-4 divide-y divide-border-soft text-base">
                {siteConfig.hours.map((entry) => (
                  <div
                    key={entry.label}
                    className="flex flex-col gap-1 py-3 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <dt className="font-semibold text-navy">{entry.label}</dt>
                    <dd className="text-muted">{entry.time}</dd>
                  </div>
                ))}
              </dl>
            </section>
          </Reveal>

          <Reveal delay={160}>
            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Link
                href="/contact"
                className="studio-btn inline-flex items-center justify-center rounded-md bg-brand-blue px-6 py-3 text-base font-semibold text-white hover:bg-navy"
              >
                Send an enquiry
              </Link>
              <a
                href={siteConfig.mapsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="studio-btn inline-flex items-center gap-2 rounded-md border border-border-soft bg-white px-5 py-3 text-base font-semibold text-navy hover:bg-ice hover:text-brand-blue"
              >
                <MapPin className="h-4 w-4 text-brand-blue" aria-hidden="true" />
                <span>Get directions</span>
              </a>
            </div>
          </Reveal>
        </div>

        <div className="lg:col-span-5">
          <div
            style={{ animationDelay: "120ms" }}
            className="animate-studio-frame relative aspect-[4/5] w-full overflow-hidden rounded-2xl border border-border-soft bg-surface shadow-sm"
          >
            <Image
              src="/images/studio/pre-wedding/08-jwf-8433.webp"
              alt="Couple walking along a tree-lined garden path captured by Jenny Digital Studio"
              fill
              sizes="(max-width: 1024px) 100vw, 40vw"
              className="object-cover object-top"
            />
          </div>
        </div>
      </div>
    </div>
  );
}
