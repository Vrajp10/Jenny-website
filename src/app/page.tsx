import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { PhotoPlaceholder } from "@/components/PhotoPlaceholder";
import { Reveal } from "@/components/Reveal";
import { services } from "@/lib/services";
import { siteConfig } from "@/lib/site";

export default function HomePage() {
  const featuredServices = services.filter((service) => service.featured);

  return (
    <>
      {/* Hero section: photography-first layout with crisp staggered entrance */}
      <section className="border-b border-border-soft bg-white">
        <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-14 lg:py-16">
          <div className="grid items-center gap-8 lg:grid-cols-12 lg:gap-12">
            <div className="lg:col-span-5">
              <div className="animate-studio-rise flex items-center gap-3">
                <span
                  aria-hidden="true"
                  className="animate-studio-accent inline-block h-[2px] w-8 bg-brand-sky"
                />
                <p className="text-sm font-semibold tracking-wide text-brand-blue uppercase">
                  Raopura, Vadodara
                </p>
              </div>
              <h1
                style={{ animationDelay: "90ms" }}
                className="animate-studio-rise mt-3 font-heading text-[clamp(2rem,5.2vw,3.35rem)] leading-[1.12] font-bold tracking-tight text-navy"
              >
                Photos and films for the days you want to keep
              </h1>
              <p
                style={{ animationDelay: "180ms" }}
                className="animate-studio-rise mt-4 max-w-md text-lg leading-relaxed text-muted"
              >
                {siteConfig.tagline}
              </p>
              <div
                style={{ animationDelay: "260ms" }}
                className="animate-studio-rise mt-7 flex flex-col gap-3 sm:flex-row sm:items-center"
              >
                <Link
                  href="/contact"
                  className="studio-btn group inline-flex items-center justify-center gap-2 rounded-md bg-brand-blue px-6 py-3.5 text-base font-semibold text-white shadow-sm hover:bg-navy hover:shadow-md"
                >
                  <span>Send an enquiry</span>
                  <ArrowRight
                    className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1"
                    aria-hidden="true"
                  />
                </Link>
                <Link
                  href="/gallery"
                  className="studio-btn inline-flex items-center justify-center rounded-md border border-border-soft bg-white px-6 py-3.5 text-base font-semibold text-navy hover:bg-ice hover:text-brand-blue"
                >
                  Work samples
                </Link>
              </div>
            </div>

            <div className="lg:col-span-7">
              <div
                style={{ animationDelay: "120ms" }}
                className="animate-studio-frame group relative aspect-[4/3] w-full overflow-hidden rounded-2xl border border-border-soft bg-navy shadow-md transition-shadow duration-500 hover:shadow-xl sm:aspect-[16/10]"
              >
                <PhotoPlaceholder
                  tone="navy"
                  label="Hero photography placeholder"
                  sublabel="Add a full-resolution signature wedding or portrait photograph here (recommended 1600×1000 px)"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Featured services */}
      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-16">
        <Reveal>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h2 className="font-heading text-3xl font-bold tracking-tight text-navy">
                Our services
              </h2>
              <p className="mt-2 max-w-xl text-base text-muted">
                Photography, videography and album design for families, events
                and businesses.
              </p>
            </div>
            <Link
              href="/services"
              className="group inline-flex w-fit items-center gap-1.5 text-sm font-semibold text-brand-blue underline-offset-4 hover:text-navy hover:underline"
            >
              <span>See all types of work</span>
              <ArrowRight
                className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1"
                aria-hidden="true"
              />
            </Link>
          </div>
        </Reveal>

        <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {featuredServices.map((service, index) => (
            <Reveal key={service.slug} delay={index * 90} className="h-full">
              <article className="studio-card group flex h-full flex-col overflow-hidden rounded-xl border border-border-soft bg-white">
                <div className="relative aspect-[4/3] w-full overflow-hidden border-b border-border-soft bg-surface">
                  {service.imageSrc ? (
                    <Image
                      src={service.imageSrc}
                      alt={service.imageAlt}
                      fill
                      sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                      className="object-cover transition-transform duration-500 ease-out group-hover:scale-[1.04]"
                    />
                  ) : (
                    <PhotoPlaceholder
                      label={service.placeholderLabel}
                      className="border-0 group-hover:bg-ice"
                    />
                  )}
                </div>
                <div className="flex flex-1 flex-col p-6">
                  <h3 className="font-heading text-xl font-semibold text-navy transition-colors group-hover:text-brand-blue">
                    {service.title}
                  </h3>
                  <p className="mt-2 flex-1 text-base leading-relaxed text-muted">
                    {service.description}
                  </p>
                  <Link
                    href="/contact"
                    className="mt-5 inline-flex w-fit items-center gap-1.5 text-sm font-semibold text-brand-blue underline-offset-4 hover:text-navy hover:underline"
                  >
                    <span>Ask about this</span>
                    <ArrowRight
                      className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1"
                      aria-hidden="true"
                    />
                  </Link>
                </div>
              </article>
            </Reveal>
          ))}
        </div>
      </section>

      {/* Why choose us — keeps exact existing rating text */}
      <section className="border-t border-border-soft bg-surface">
        <Reveal className="mx-auto flex max-w-7xl flex-col gap-6 px-4 py-12 sm:flex-row sm:items-center sm:justify-between sm:px-6 sm:py-14">
          <div>
            <h2 className="font-heading text-2xl font-bold tracking-tight text-navy sm:text-3xl">
              Why choose us
            </h2>
            <p className="mt-2 text-lg text-ink">{siteConfig.ratingSummary}</p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link
              href="/booking"
              className="studio-btn inline-flex items-center justify-center rounded-md border border-border-soft bg-white px-5 py-2.5 text-sm font-semibold text-navy hover:bg-ice hover:text-brand-blue"
            >
              Booking process
            </Link>
            <Link
              href="/contact"
              className="studio-btn inline-flex items-center justify-center rounded-md bg-brand-sky px-5 py-2.5 text-sm font-semibold text-navy shadow-xs hover:bg-brand-blue hover:text-white"
            >
              Send an enquiry
            </Link>
          </div>
        </Reveal>
      </section>
    </>
  );
}
