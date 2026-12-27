import Link from "next/link";
import { ArrowLeft, Camera } from "lucide-react";

export default function NotFound() {
  return (
    <div className="mx-auto flex min-h-[60dvh] max-w-2xl flex-col items-center justify-center px-4 py-16 text-center sm:px-6">
      <span className="inline-flex h-14 w-14 items-center justify-center rounded-full bg-ice text-brand-blue">
        <Camera className="h-7 w-7" aria-hidden="true" />
      </span>
      <p className="mt-5 text-sm font-semibold tracking-wide text-brand-blue uppercase">
        Page not found
      </p>
      <h1 className="mt-2 font-heading text-3xl font-bold tracking-tight text-navy sm:text-4xl">
        We couldn&apos;t find that page
      </h1>
      <p className="mt-3 max-w-md text-base leading-relaxed text-muted">
        The link may be outdated or moved. Head back home or send us an enquiry
        if you were looking for something specific.
      </p>
      <div className="mt-7 flex flex-col gap-3 sm:flex-row">
        <Link
          href="/"
          className="studio-btn inline-flex min-h-[44px] items-center justify-center gap-2 rounded-md bg-brand-blue px-6 py-3 text-sm font-semibold text-white hover:bg-navy"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>Back to home</span>
        </Link>
        <Link
          href="/contact"
          className="studio-btn inline-flex min-h-[44px] items-center justify-center rounded-md border border-border-soft bg-white px-6 py-3 text-sm font-semibold text-navy hover:bg-ice hover:text-brand-blue"
        >
          Contact us
        </Link>
      </div>
    </div>
  );
}
