import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { PhotoPlaceholder } from "@/components/PhotoPlaceholder";
import { Reveal } from "@/components/Reveal";
import { services } from "@/lib/services";

export const metadata: Metadata = {
  title: "Types of work",
  description:
    "Explore photography and videography services at Jenny Digital Studio in Vadodara: weddings, events, maternity, newborn, family portraits, corporate shoots and photo editing.",
  alternates: { canonical: "/services" },
};

export default function ServicesPage() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16">
      <div className="max-w-2xl">
        <h1 className="animate-studio-rise font-heading text-4xl font-bold tracking-tight text-navy">
          Types of work
        </h1>
        <p
          style={{ animationDelay: "90ms" }}
          className="animate-studio-rise mt-3 text-lg leading-relaxed text-muted"
        >
          From weddings and family milestones to corporate shoots and photo
          editing in Vadodara.
        </p>
      </div>

      <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {services.map((service, index) => (
          <Reveal
            key={service.slug}
            delay={Math.min(index * 70, 350)}
            className="h-full"
          >
            <article className="studio-card group flex h-full flex-col overflow-hidden rounded-xl border border-border-soft bg-white">
              <div className="relative aspect-[4/3] w-full overflow-hidden border-b border-border-soft bg-surface">
                {service.imageSrc ? (
                  <Image
                    src={service.imageSrc}
                    alt={service.imageAlt}
                    fill
                    sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                    className={`object-cover transition-transform duration-500 ease-out group-hover:scale-[1.04] ${
                      service.imagePosition === "top" ? "object-top" : "object-center"
                    }`}
                  />
                ) : (
                  <PhotoPlaceholder
                    label={service.placeholderLabel}
                    className="border-0 group-hover:bg-ice"
                  />
                )}
              </div>
              <div className="flex flex-1 flex-col p-6">
                <h2 className="font-heading text-xl font-semibold text-navy transition-colors group-hover:text-brand-blue">
                  {service.title}
                </h2>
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
    </div>
  );
}
