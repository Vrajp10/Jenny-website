import { Camera } from "lucide-react";

interface PhotoPlaceholderProps {
  label: string;
  sublabel?: string;
  tone?: "light" | "navy" | "slate";
  className?: string;
}

export function PhotoPlaceholder({
  label,
  sublabel = "Placeholder — replace with studio photo",
  tone = "light",
  className = "",
}: PhotoPlaceholderProps) {
  const isDark = tone === "navy" || tone === "slate";
  const surfaceClass =
    tone === "navy"
      ? "bg-navy text-white"
      : tone === "slate"
        ? "bg-[#1a2f4a] text-white"
        : "bg-neutral-200 text-navy";

  return (
    <div
      className={`relative flex h-full w-full flex-col items-center justify-center overflow-hidden p-4 text-center transition-colors duration-300 sm:p-6 ${surfaceClass} ${className}`}
      role="img"
      aria-label={label}
    >
      {/* Subtle framing corners evoking a camera viewfinder that tightens gently on hover */}
      <span
        aria-hidden="true"
        className={`pointer-events-none absolute top-3 left-3 h-5 w-5 border-t-2 border-l-2 transition-transform duration-300 ease-out group-hover:translate-x-1 group-hover:translate-y-1 ${
          isDark ? "border-brand-sky/75" : "border-brand-blue/45"
        }`}
      />
      <span
        aria-hidden="true"
        className={`pointer-events-none absolute top-3 right-3 h-5 w-5 border-t-2 border-r-2 transition-transform duration-300 ease-out group-hover:-translate-x-1 group-hover:translate-y-1 ${
          isDark ? "border-brand-sky/75" : "border-brand-blue/45"
        }`}
      />
      <span
        aria-hidden="true"
        className={`pointer-events-none absolute bottom-3 left-3 h-5 w-5 border-b-2 border-l-2 transition-transform duration-300 ease-out group-hover:translate-x-1 group-hover:-translate-y-1 ${
          isDark ? "border-brand-sky/75" : "border-brand-blue/45"
        }`}
      />
      <span
        aria-hidden="true"
        className={`pointer-events-none absolute right-3 bottom-3 h-5 w-5 border-r-2 border-b-2 transition-transform duration-300 ease-out group-hover:-translate-x-1 group-hover:-translate-y-1 ${
          isDark ? "border-brand-sky/75" : "border-brand-blue/45"
        }`}
      />

      <Camera
        className={`mb-2.5 h-6 w-6 transition-transform duration-300 ease-out group-hover:scale-110 sm:h-7 sm:w-7 ${
          isDark ? "text-brand-sky" : "text-brand-blue"
        }`}
        strokeWidth={1.6}
        aria-hidden="true"
      />
      <p
        className={`font-heading text-xs font-semibold tracking-wider uppercase sm:text-sm ${
          isDark ? "text-white" : "text-navy"
        }`}
      >
        {label}
      </p>
      <p
        className={`mt-1 max-w-[24ch] text-[11px] leading-relaxed sm:text-xs ${
          isDark ? "text-slate-200" : "text-muted"
        }`}
      >
        {sublabel}
      </p>
    </div>
  );
}
