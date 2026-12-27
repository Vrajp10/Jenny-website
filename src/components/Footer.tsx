import Link from "next/link";
import { ChevronDown, Instagram, MapPin, Phone } from "lucide-react";
import { siteConfig } from "@/lib/site";

export function Footer() {
  return (
    <footer className="bg-navy text-white">
      {/* Compact mobile footer (< md) — ~60% shorter & thumb-friendly */}
      <div className="mx-auto max-w-7xl px-4 pt-8 pb-[calc(5.25rem+env(safe-area-inset-bottom))] md:hidden">
        <div className="text-center">
          <h2 className="font-heading text-lg font-semibold text-white">
            {siteConfig.name}
          </h2>
          <p className="mx-auto mt-1.5 max-w-[34ch] text-xs leading-relaxed text-slate-300">
            {siteConfig.address.full}
          </p>
        </div>

        {/* One-row quick action pills */}
        <div className="mt-5 grid grid-cols-3 gap-2">
          <a
            href={siteConfig.phoneHref}
            className="flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-white/15 bg-white/8 px-2.5 text-xs font-semibold text-white transition-colors hover:border-brand-sky hover:bg-white/14"
          >
            <Phone className="h-4 w-4 shrink-0 text-brand-sky" aria-hidden="true" />
            <span>Call</span>
          </a>
          <a
            href={siteConfig.mapsUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-white/15 bg-white/8 px-2.5 text-xs font-semibold text-white transition-colors hover:border-brand-sky hover:bg-white/14"
          >
            <MapPin className="h-4 w-4 shrink-0 text-brand-sky" aria-hidden="true" />
            <span>Map</span>
          </a>
          <a
            href={siteConfig.instagramUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-white/15 bg-white/8 px-2.5 text-xs font-semibold text-white transition-colors hover:border-brand-sky hover:bg-white/14"
          >
            <Instagram className="h-4 w-4 shrink-0 text-brand-sky" aria-hidden="true" />
            <span>Instagram</span>
          </a>
        </div>

        {/* Collapsible accordions keep mobile footer neat and short */}
        <div className="mt-5 divide-y divide-white/12 rounded-xl border border-white/12 bg-white/[0.04]">
          <details className="group">
            <summary className="flex min-h-[48px] cursor-pointer list-none items-center justify-between px-4 text-sm font-semibold text-white [&::-webkit-details-marker]:hidden">
              <span>Working hours</span>
              <ChevronDown
                className="h-4 w-4 text-brand-sky transition-transform duration-200 group-open:rotate-180"
                aria-hidden="true"
              />
            </summary>
            <dl className="space-y-2 px-4 pb-4 text-xs text-slate-200">
              {siteConfig.hours.map((entry) => (
                <div
                  key={entry.label}
                  className="flex items-start justify-between gap-3"
                >
                  <dt className="font-semibold text-white">{entry.label}</dt>
                  <dd className="text-right">{entry.time}</dd>
                </div>
              ))}
            </dl>
          </details>

          <details className="group">
            <summary className="flex min-h-[48px] cursor-pointer list-none items-center justify-between px-4 text-sm font-semibold text-white [&::-webkit-details-marker]:hidden">
              <span>Quick links</span>
              <ChevronDown
                className="h-4 w-4 text-brand-sky transition-transform duration-200 group-open:rotate-180"
                aria-hidden="true"
              />
            </summary>
            <ul className="grid grid-cols-2 gap-x-3 gap-y-1 px-4 pb-4 text-xs">
              {siteConfig.navLinks.map((link) => (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    className="inline-flex min-h-[36px] items-center text-slate-200 underline-offset-4 hover:text-brand-sky hover:underline"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </details>
        </div>

        {/* Minimal mobile bottom row */}
        <div className="mt-5 flex flex-wrap items-center justify-center gap-x-4 gap-y-1.5 text-xs text-slate-300">
          <a
            href={siteConfig.phoneHref}
            className="font-medium text-white underline-offset-4 hover:text-brand-sky hover:underline"
          >
            {siteConfig.phoneDisplay}
          </a>
          <span aria-hidden="true">·</span>
          <Link
            href="/terms"
            className="underline-offset-4 hover:text-brand-sky hover:underline"
          >
            Terms
          </Link>
          <span aria-hidden="true">·</span>
          <Link
            href="/privacy"
            className="underline-offset-4 hover:text-brand-sky hover:underline"
          >
            Privacy
          </Link>
        </div>
      </div>

      {/* Full 3-column tablet & desktop footer (md+) */}
      <div className="hidden md:block">
        <div className="mx-auto grid max-w-7xl gap-10 px-6 py-12 md:grid-cols-2 lg:grid-cols-3">
          <div className="min-w-0">
            <h2 className="font-heading text-lg font-semibold text-white">
              {siteConfig.name}
            </h2>
            <p className="mt-3 max-w-sm break-words text-sm leading-relaxed text-slate-200">
              {siteConfig.address.full}
            </p>
            <div className="mt-4 flex flex-col gap-1.5 text-sm">
              <a
                href={siteConfig.phoneHref}
                className="inline-flex min-h-[38px] w-fit items-center gap-2 text-white underline-offset-4 hover:text-brand-sky hover:underline"
              >
                <Phone className="h-4 w-4 shrink-0 text-brand-sky" aria-hidden="true" />
                <span>{siteConfig.phoneDisplay}</span>
              </a>
              <a
                href={siteConfig.mapsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[38px] w-fit items-center gap-2 text-white underline-offset-4 hover:text-brand-sky hover:underline"
              >
                <MapPin className="h-4 w-4 shrink-0 text-brand-sky" aria-hidden="true" />
                <span>Get directions</span>
              </a>
              <a
                href={siteConfig.instagramUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[38px] w-fit items-center gap-2 text-white underline-offset-4 hover:text-brand-sky hover:underline"
              >
                <Instagram className="h-4 w-4 shrink-0 text-brand-sky" aria-hidden="true" />
                <span>Instagram ({siteConfig.instagramHandle})</span>
              </a>
            </div>
          </div>

          <div className="min-w-0">
            <h2 className="font-heading text-lg font-semibold text-white">
              Working hours
            </h2>
            <dl className="mt-3 space-y-2.5 text-sm text-slate-200">
              {siteConfig.hours.map((entry) => (
                <div key={entry.label}>
                  <dt className="font-semibold text-white">{entry.label}</dt>
                  <dd>{entry.time}</dd>
                </div>
              ))}
            </dl>
          </div>

          <div className="min-w-0 md:col-span-2 lg:col-span-1">
            <h2 className="font-heading text-lg font-semibold text-white">
              Explore
            </h2>
            <ul className="mt-3 grid grid-cols-3 gap-x-4 gap-y-1 text-sm lg:grid-cols-2">
              {siteConfig.navLinks.map((link) => (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    className="inline-flex min-h-[36px] items-center text-slate-200 underline-offset-4 hover:text-brand-sky hover:underline"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="border-t border-white/15 pb-[env(safe-area-inset-bottom)]">
          <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-6 py-5 pr-24 text-sm text-slate-200">
            <p>
              {siteConfig.name}, Raopura, Vadodara. Phone{" "}
              <a
                href={siteConfig.phoneHref}
                className="font-medium whitespace-nowrap text-white underline underline-offset-4 hover:text-brand-sky"
              >
                {siteConfig.phoneDisplay}
              </a>
            </p>
            <div className="flex flex-wrap items-center gap-5">
              <Link
                href="/terms"
                className="text-slate-200 underline underline-offset-4 hover:text-brand-sky"
              >
                Terms and conditions
              </Link>
              <Link
                href="/privacy"
                className="text-slate-200 underline underline-offset-4 hover:text-brand-sky"
              >
                Privacy policy
              </Link>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
}
