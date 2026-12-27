import { Camera } from "lucide-react";

interface PhotoPlaceholderProps {
  label: string;
  sublabel?: string;
  tone?: "light" | "navy";
  className?: string;
}

export function PhotoPlaceholder({
  label,
  sublabel = "Placeholder — replace with studio photo",
  tone = "light",
  className = "",
}: PhotoPlaceholderProps) {
  const isNavy = tone === "navy";

  return (
    <div
      className={`relative flex h-full w-full flex-col items-center justify-center overflow-hidden p-6 text-center transition-colors duration-300 ${
        isNavy
          ? "bg-navy text-white"
          : "border border-dashed border-border-soft bg-surface text-navy"
      } ${className}`}
      role="img"
      aria-label={label}
    >
      {/* Subtle framing corners evoking a camera viewfinder that tightens gently on hover */}
      <span
        aria-hidden="true"
        className={`pointer-events-none absolute top-3 left-3 h-5 w-5 border-t-2 border-l-2 transition-transform duration-300 ease-out group-hover:translate-x-1 group-hover:translate-y-1 ${
          isNavy ? "border-brand-sky/75" : "border-brand-blue/45"
        }`}
      />
      <span
        aria-hidden="true"
        className={`pointer-events-none absolute top-3 right-3 h-5 w-5 border-t-2 border-r-2 transition-transform duration-300 ease-out group-hover:-translate-x-1 group-hover:translate-y-1 ${
          isNavy ? "border-brand-sky/75" : "border-brand-blue/45"
        }`}
      />
      <span
        aria-hidden="true"
        className={`pointer-events-none absolute bottom-3 left-3 h-5 w-5 border-b-2 border-l-2 transition-transform duration-300 ease-out group-hover:translate-x-1 group-hover:-translate-y-1 ${
          isNavy ? "border-brand-sky/75" : "border-brand-blue/45"
        }`}
      />
      <span
        aria-hidden="true"
        className={`pointer-events-none absolute right-3 bottom-3 h-5 w-5 border-r-2 border-b-2 transition-transform duration-300 ease-out group-hover:-translate-x-1 group-hover:-translate-y-1 ${
          isNavy ? "border-brand-sky/75" : "border-brand-blue/45"
        }`}
      />

      <Camera
        className={`mb-3 h-7 w-7 transition-transform duration-300 ease-out group-hover:scale-110 ${
          isNavy ? "text-brand-sky" : "text-brand-blue"
        }`}
        strokeWidth={1.6}
        aria-hidden="true"
      />
      <p
        className={`font-heading text-sm font-semibold tracking-tight sm:text-base ${
          isNavy ? "text-white" : "text-navy"
        }`}
      >
        {label}
      </p>
      <p
        className={`mt-1 max-w-[26ch] text-xs leading-relaxed ${
          isNavy ? "text-slate-200" : "text-muted"
        }`}
      >
        {sublabel}
      </p>
    </div>
  );
}
