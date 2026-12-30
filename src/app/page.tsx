import Image from "next/image";
import Link from "next/link";
import { ArrowRight, ArrowUpRight, Phone } from "lucide-react";
import { PhotoPlaceholder } from "@/components/PhotoPlaceholder";
import { Reveal } from "@/components/Reveal";
import { galleryCategories, galleryItems } from "@/lib/gallery";
import { services } from "@/lib/services";
import { siteConfig } from "@/lib/site";

/** Editorial photo frame. Set src once real studio photos are added. */
function HeroFrame({
  label,
  sublabel,
  src = null,
  tone = "navy",
  priority = false,
  objectPosition = "center",
  className,
}: {
  label: string;
  sublabel?: string;
  src?: string | null;
  tone?: "light" | "navy" | "slate";
  priority?: boolean;
  objectPosition?: "top" | "center";
  className: string;
}) {
  return (
    <div className={`group overflow-hidden ${className}`}>
      {src ? (
        <Image
          src={src}
          alt={label}
          fill
          priority={priority}
          sizes="(max-width: 1024px) 85vw, 45vw"
          className={`object-cover transition-transform duration-700 ease-out group-hover:scale-[1.03] ${
            objectPosition === "top" ? "object-top" : "object-center"
          }`}
        />
      ) : (
        <PhotoPlaceholder tone={tone} label={label} sublabel={sublabel} />
      )}
    </div>
  );
}

export default function HomePage() {
  const works = galleryCategories.flatMap(({ value, label }) => {
    if (value === "all") return [];
    const items = galleryItems.filter((item) => item.category === value);
    return [
      {
        value,
        label,
        cover: items.find((item) => item.src)?.src ?? null,
        count: items.filter((item) => item.src).length,
      },
    ];
  });

  const [leadWork, ...secondaryWorks] = works;
  const signatureServices = services.filter((service) => service.featured);

  return (
    <>
      {/* ACT 1 — Full-height editorial hero collage + clear enquiry CTA */}
      <section className="relative mx-auto flex max-w-7xl flex-col justify-between px-4 pt-6 pb-8 sm:px-6 sm:pt-10 lg:min-h-[calc(100dvh-5.25rem)] lg:pt-12 lg:pb-10">
        <div className="my-auto grid items-center gap-10 lg:grid-cols-12 lg:gap-14">
          {/* Layered photography collage */}
          <div className="order-1 lg:col-span-7">
            <div className="animate-studio-frame relative mx-auto aspect-[5/4] w-full max-w-2xl sm:aspect-[11/9] lg:mx-0">
              <HeroFrame
                tone="navy"
                priority
                src="/images/studio/wedding/10-dsc07264.webp"
                label="Bride and groom exchanging garlands during an evening ceremony with fireworks"
                className="absolute top-[6%] right-0 h-[78%] w-[82%] rounded-sm shadow-xl"
              />
              <HeroFrame
                tone="light"
                priority
                src="/images/studio/wedding/11-fd-02-10.webp"
                objectPosition="top"
                label="Smiling bridal portrait with jewelry and mehndi"
                className="absolute bottom-0 left-0 h-[46%] w-[44%] rounded-sm shadow-2xl ring-6 ring-paper sm:ring-8"
              />
              <div
                aria-hidden="true"
                className="absolute top-0 left-[6%] hidden items-center gap-2.5 sm:flex"
              >
                <span className="h-px w-8 bg-brand-sky" />
                <span className="font-heading text-[11px] font-semibold tracking-[0.28em] text-navy uppercase">
                  Raopura, Vadodara
                </span>
              </div>
            </div>
          </div>

          {/* Minimal, commanding typography */}
          <div className="order-2 text-center lg:col-span-5 lg:text-left">
            <p className="animate-studio-rise font-heading text-xs font-semibold tracking-[0.28em] text-brand-blue uppercase">
              Photography &amp; Film
            </p>
            <h1
              style={{ animationDelay: "90ms" }}
              className="animate-studio-rise mt-4 text-3xl leading-[1.2] text-navy sm:text-4xl lg:text-[2.65rem]"
            >
              Jenny Digital Studio
            </h1>
            <p
              style={{ animationDelay: "180ms" }}
              className="animate-studio-rise mx-auto mt-5 max-w-md text-base leading-relaxed font-light text-muted sm:text-lg lg:mx-0"
            >
              Photos and films for the days you want to keep.
            </p>

            <div
              style={{ animationDelay: "260ms" }}
              className="animate-studio-rise mt-8 flex flex-col items-center gap-4 sm:flex-row sm:justify-center lg:justify-start"
            >
              <Link
                href="/contact"
                className="studio-btn group inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-sm bg-brand-blue px-7 py-3 font-heading text-xs font-semibold tracking-[0.18em] text-white uppercase shadow-sm hover:bg-navy sm:w-auto"
              >
                <span>Send an enquiry</span>
                <ArrowRight
                  className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1"
                  aria-hidden="true"
                />
              </Link>
              <Link
                href="/gallery"
                className="inline-flex min-h-[44px] items-center border-b border-navy/50 pb-1 font-heading text-xs font-semibold tracking-[0.18em] text-navy uppercase transition-colors hover:border-brand-blue hover:text-brand-blue"
              >
                View gallery
              </Link>
            </div>
          </div>
        </div>

        {/* Calm scroll cue */}
        <a
          href="#studio-statement"
          className="mt-10 hidden flex-col items-center gap-2 self-center font-heading text-[10px] font-semibold tracking-[0.3em] text-muted uppercase transition-colors hover:text-brand-blue sm:inline-flex"
        >
          <span>Scroll</span>
          <span
            aria-hidden="true"
            className="animate-studio-scroll-cue block h-9 w-px bg-brand-sky"
          />
        </a>
      </section>

      {/* ACT 2 — Deep navy editorial statement band for strong visual contrast */}
      <section
        id="studio-statement"
        className="scroll-mt-20 bg-navy text-white"
      >
        <div className="mx-auto max-w-4xl px-4 py-20 text-center sm:px-6 sm:py-28">
          <Reveal variant="fade">
            <span
              aria-hidden="true"
              className="mx-auto block h-px w-12 bg-brand-sky"
            />
            <p className="mt-8 text-xl leading-relaxed font-light text-white sm:text-2xl md:text-3xl md:leading-snug">
              20+ years of covering weddings, family occasions and business work
              across Vadodara with honest, timeless photography and film.
            </p>
            <div className="mt-10 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 font-heading text-xs tracking-[0.24em] text-slate-300 uppercase">
              <span>Weddings</span>
              <span aria-hidden="true" className="text-brand-sky">
                ·
              </span>
              <span>Pre-wedding</span>
              <span aria-hidden="true" className="text-brand-sky">
                ·
              </span>
              <span>Events</span>
            </div>
            <Link
              href="/about"
              className="group mt-10 inline-flex min-h-[40px] items-center gap-2 border-b border-white/40 pb-1 font-heading text-xs font-semibold tracking-[0.22em] text-white uppercase transition-colors hover:border-brand-sky hover:text-brand-sky"
            >
              <span>About the studio</span>
              <ArrowRight
                className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-1"
                aria-hidden="true"
              />
            </Link>
          </Reveal>
        </div>
      </section>

      {/* ACT 3 — Asymmetric curated Works showcase */}
      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 sm:py-28">
        <Reveal>
          <div className="flex flex-col items-center justify-between gap-4 text-center sm:flex-row sm:text-left">
            <div>
              <p className="font-heading text-xs font-semibold tracking-[0.28em] text-brand-blue uppercase">
                Selected portfolio
              </p>
              <h2 className="tracked mt-2 text-2xl text-navy sm:text-3xl">
                Works
              </h2>
            </div>
            <Link
              href="/gallery"
              className="group inline-flex min-h-[40px] items-center gap-2 border-b border-navy/50 pb-1 font-heading text-xs font-semibold tracking-[0.2em] text-navy uppercase transition-colors hover:border-brand-blue hover:text-brand-blue"
            >
              <span>All samples</span>
              <ArrowRight
                className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-1"
                aria-hidden="true"
              />
            </Link>
          </div>
        </Reveal>

        <div className="mt-10 grid gap-5 lg:grid-cols-12">
          {/* Large lead category tile */}
          {leadWork && (
            <Reveal className="lg:col-span-7" delay={60}>
              <Link
                href={`/gallery?category=${leadWork.value}`}
                className="studio-card group relative block aspect-[4/3] h-full overflow-hidden rounded-sm bg-navy lg:aspect-auto lg:min-h-[460px]"
              >
                {leadWork.cover ? (
                  <Image
                    src={leadWork.cover}
                    alt={`${leadWork.label} work samples`}
                    fill
                    sizes="(max-width: 1024px) 100vw, 58vw"
                    className="object-cover transition-transform duration-700 ease-out group-hover:scale-105"
                  />
                ) : (
                  <div className="absolute inset-0 bg-gradient-to-br from-navy via-[#102d52] to-[#0852a0]/80" />
                )}
                <div
                  aria-hidden="true"
                  className="absolute inset-0 bg-gradient-to-t from-navy/80 via-navy/20 to-navy/10 transition-colors duration-300 group-hover:from-navy/90"
                />
                <div className="absolute inset-0 flex flex-col justify-between p-6 text-white sm:p-9">
                  <span className="font-heading text-xs font-semibold tracking-[0.3em] text-brand-sky uppercase">
                    01 / Gallery
                  </span>
                  <div className="flex items-end justify-between gap-4">
                    <div>
                      <span className="block font-heading text-2xl font-light tracking-[0.22em] text-white uppercase sm:text-4xl">
                        {leadWork.label}
                      </span>
                      <span className="mt-2 block text-xs tracking-wide text-slate-200 sm:text-sm">
                        {leadWork.count > 0
                          ? leadWork.count === 1
                            ? "1 photo"
                            : `${leadWork.count} photos`
                          : "Cover placeholder — explore category"}
                      </span>
                    </div>
                    <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-white/35 bg-white/10 text-white transition-all duration-300 group-hover:border-brand-sky group-hover:bg-brand-sky group-hover:text-navy">
                      <ArrowUpRight className="h-5 w-5" aria-hidden="true" />
                    </span>
                  </div>
                </div>
              </Link>
            </Reveal>
          )}

          {/* Two stacked editorial tiles */}
          <div className="grid gap-5 sm:grid-cols-2 lg:col-span-5 lg:grid-cols-1">
            {secondaryWorks.map((work, idx) => (
              <Reveal key={work.value} delay={120 + idx * 80}>
                <Link
                  href={`/gallery?category=${work.value}`}
                  className={`studio-card group relative block aspect-[4/3] overflow-hidden rounded-sm sm:aspect-[16/11] lg:aspect-[16/9] ${
                    idx === 0 ? "bg-[#1a3352]" : "bg-[#e3e9f0]"
                  }`}
                >
                  {work.cover && (
                    <Image
                      src={work.cover}
                      alt={`${work.label} work samples`}
                      fill
                      sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 42vw"
                      className="object-cover transition-transform duration-700 ease-out group-hover:scale-105"
                    />
                  )}
                  <div
                    aria-hidden="true"
                    className={`absolute inset-0 transition-colors duration-300 ${
                      work.cover
                        ? "bg-gradient-to-t from-navy/80 via-navy/20 to-navy/10 group-hover:from-navy/90"
                        : idx === 0
                          ? "bg-navy/10 group-hover:bg-navy/25"
                          : "bg-brand-blue/0 group-hover:bg-brand-blue/8"
                    }`}
                  />
                  <div
                    className={`absolute inset-0 flex flex-col justify-between p-6 sm:p-7 ${
                      work.cover || idx === 0 ? "text-white" : "text-navy"
                    }`}
                  >
                    <span
                      className={`font-heading text-xs font-semibold tracking-[0.3em] uppercase ${
                        work.cover || idx === 0
                          ? "text-brand-sky"
                          : "text-brand-blue"
                      }`}
                    >
                      0{idx + 2} / Gallery
                    </span>
                    <div className="flex items-end justify-between gap-4">
                      <div>
                        <span className="block font-heading text-xl font-light tracking-[0.22em] uppercase sm:text-2xl">
                          {work.label}
                        </span>
                        <span
                          className={`mt-1.5 block text-xs ${
                            work.cover || idx === 0
                              ? "text-slate-200"
                              : "text-muted"
                          }`}
                        >
                          {work.count > 0
                            ? work.count === 1
                              ? "1 photo"
                              : `${work.count} photos`
                            : "Cover placeholder — explore category"}
                        </span>
                      </div>
                      <span
                        className={`inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full border transition-all duration-300 ${
                          work.cover || idx === 0
                            ? "border-white/35 bg-white/10 text-white group-hover:border-brand-sky group-hover:bg-brand-sky group-hover:text-navy"
                            : "border-navy/25 bg-white/70 text-navy group-hover:border-brand-blue group-hover:bg-brand-blue group-hover:text-white"
                        }`}
                      >
                        <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                      </span>
                    </div>
                  </div>
                </Link>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* ACT 4 — Clean white band: just 3 signature services teaser */}
      <section className="border-y border-border-soft bg-white">
        <div className="mx-auto max-w-5xl px-4 py-20 sm:px-6 sm:py-24">
          <Reveal>
            <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-end">
              <div>
                <p className="font-heading text-xs font-semibold tracking-[0.28em] text-brand-blue uppercase">
                  What we do
                </p>
                <h2 className="tracked mt-2 text-2xl text-navy sm:text-3xl">
                  Signature work
                </h2>
              </div>
              <Link
                href="/services"
                className="group inline-flex min-h-[40px] items-center gap-2 border-b border-navy/50 pb-1 font-heading text-xs font-semibold tracking-[0.2em] text-navy uppercase transition-colors hover:border-brand-blue hover:text-brand-blue"
              >
                <span>All {services.length} services</span>
                <ArrowRight
                  className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-1"
                  aria-hidden="true"
                />
              </Link>
            </div>
          </Reveal>

          <ul className="mt-10 divide-y divide-border-soft border-y border-border-soft">
            {signatureServices.map((service, index) => (
              <Reveal key={service.slug} delay={index * 70}>
                <li>
                  <Link
                    href="/services"
                    className="group flex flex-col gap-3 py-7 transition-colors hover:bg-surface/70 sm:flex-row sm:items-center sm:justify-between sm:px-4"
                  >
                    <div className="flex items-baseline gap-5">
                      <span className="font-heading text-xs font-semibold tracking-[0.22em] text-brand-sky">
                        0{index + 1}
                      </span>
                      <div>
                        <h3 className="font-heading text-lg font-light tracking-[0.14em] text-navy uppercase transition-colors group-hover:text-brand-blue sm:text-xl">
                          {service.title}
                        </h3>
                        <p className="mt-1.5 text-sm font-light text-muted sm:text-base">
                          {service.description}
                        </p>
                      </div>
                    </div>
                    <ArrowRight
                      className="hidden h-5 w-5 shrink-0 text-navy/40 transition-all duration-200 group-hover:translate-x-1 group-hover:text-brand-blue sm:block"
                      aria-hidden="true"
                    />
                  </Link>
                </li>
              </Reveal>
            ))}
          </ul>
        </div>
      </section>

      {/* ACT 5 — Focused, magnetic closing CTA (details stay in /contact & Footer) */}
      <section className="mx-auto max-w-3xl px-4 py-20 text-center sm:px-6 sm:py-28">
        <Reveal variant="scale">
          <p className="font-heading text-xs font-semibold tracking-[0.28em] text-brand-blue uppercase">
            Booking open
          </p>
          <h2 className="tracked mt-3 text-2xl text-navy sm:text-4xl">
            Save your date
          </h2>
          <p className="mx-auto mt-5 max-w-md text-sm leading-relaxed text-muted sm:text-base">
            <a
              href={siteConfig.googleProfileUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="underline decoration-navy/25 underline-offset-4 transition-colors hover:text-brand-blue hover:decoration-brand-blue"
            >
              {siteConfig.ratingSummary}
            </a>
          </p>

          <div className="mt-9 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <Link
              href="/contact"
              className="studio-btn group inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-sm bg-brand-blue px-8 py-3 font-heading text-xs font-semibold tracking-[0.2em] text-white uppercase shadow-sm hover:bg-navy sm:w-auto"
            >
              <span>Send an enquiry</span>
              <ArrowRight
                className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1"
                aria-hidden="true"
              />
            </Link>
            <a
              href={siteConfig.phoneHref}
              className="studio-btn inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-sm border border-navy/25 bg-white px-7 py-3 font-heading text-xs font-semibold tracking-[0.18em] text-navy uppercase hover:border-brand-blue hover:text-brand-blue sm:w-auto"
            >
              <Phone className="h-4 w-4 text-brand-blue" aria-hidden="true" />
              <span>{siteConfig.phoneDisplay}</span>
            </a>
          </div>
        </Reveal>
      </section>
    </>
  );
}
