"use client";

import Image from "next/image";
import { ChevronLeft, ChevronRight, Expand, X } from "lucide-react";
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type TouchEvent,
} from "react";
import { createPortal } from "react-dom";
import { PhotoPlaceholder } from "@/components/PhotoPlaceholder";
import {
  galleryCategories,
  type GalleryCategory,
  type GalleryItem,
} from "@/lib/gallery";

interface GalleryShowcaseProps {
  items: GalleryItem[];
  initialFilter?: "all" | GalleryCategory;
}

export function GalleryShowcase({ items, initialFilter = "all" }: GalleryShowcaseProps) {
  const [activeFilter, setActiveFilter] = useState<"all" | GalleryCategory>(initialFilter);
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  const [slideDirection, setSlideDirection] = useState<"none" | "next" | "prev">("none");
  const touchStartX = useRef<number | null>(null);
  const lastTriggerRef = useRef<HTMLButtonElement | null>(null);
  const closeButtonRef = useRef<HTMLButtonElement | null>(null);

  const visibleItems = useMemo(() => {
    if (activeFilter === "all") return items;
    return items.filter((item) => item.category === activeFilter);
  }, [activeFilter, items]);

  const selectedItem =
    selectedIndex !== null ? visibleItems[selectedIndex] ?? null : null;

  const closeLightbox = useCallback(() => {
    setSelectedIndex(null);
    setSlideDirection("none");
    requestAnimationFrame(() => {
      lastTriggerRef.current?.focus({ preventScroll: true });
    });
  }, []);

  const showPrevious = useCallback(() => {
    setSlideDirection("prev");
    setSelectedIndex((prev) => {
      if (prev === null || visibleItems.length === 0) return null;
      return (prev - 1 + visibleItems.length) % visibleItems.length;
    });
  }, [visibleItems.length]);

  const showNext = useCallback(() => {
    setSlideDirection("next");
    setSelectedIndex((prev) => {
      if (prev === null || visibleItems.length === 0) return null;
      return (prev + 1) % visibleItems.length;
    });
  }, [visibleItems.length]);

  // Keyboard navigation and body scroll lock when lightbox is open
  useEffect(() => {
    if (selectedIndex === null) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeButtonRef.current?.focus({ preventScroll: true });

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        closeLightbox();
      } else if (event.key === "ArrowLeft") {
        event.preventDefault();
        showPrevious();
      } else if (event.key === "ArrowRight") {
        event.preventDefault();
        showNext();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [selectedIndex, closeLightbox, showPrevious, showNext]);

  const handleTouchStart = (event: TouchEvent<HTMLDivElement>) => {
    touchStartX.current = event.changedTouches[0]?.clientX ?? null;
  };

  const handleTouchEnd = (event: TouchEvent<HTMLDivElement>) => {
    if (touchStartX.current === null) return;
    const endX = event.changedTouches[0]?.clientX ?? touchStartX.current;
    const deltaX = endX - touchStartX.current;
    touchStartX.current = null;

    if (Math.abs(deltaX) > 45) {
      if (deltaX > 0) {
        showPrevious();
      } else {
        showNext();
      }
    }
  };

  const handleFilterChange = (filter: "all" | GalleryCategory) => {
    setActiveFilter(filter);
    setSelectedIndex(null);
    setSlideDirection("none");
  };

  const lightboxSlideClass =
    slideDirection === "next"
      ? "animate-studio-slide-next"
      : slideDirection === "prev"
        ? "animate-studio-slide-prev"
        : "animate-studio-modal";

  return (
    <div>
      {/* Category filter buttons */}
      <div
        role="tablist"
        aria-label="Filter work samples by category"
        className="mb-8 flex flex-wrap gap-2"
      >
        {galleryCategories.map((cat) => {
          const isActive = activeFilter === cat.value;
          return (
            <button
              key={cat.value}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => handleFilterChange(cat.value)}
              className={`studio-btn rounded-full px-5 py-2 text-sm font-semibold ${
                isActive
                  ? "bg-brand-blue text-white shadow-sm"
                  : "border border-border-soft bg-white text-navy hover:bg-ice hover:text-brand-blue"
              }`}
            >
              {cat.label}
            </button>
          );
        })}
      </div>

      {/* Masonry columns preserving portrait & landscape aspect ratios */}
      <div key={activeFilter} className="columns-1 gap-5 sm:columns-2 lg:columns-3">
        {visibleItems.map((item, index) => (
          <figure
            key={item.id}
            style={{ animationDelay: `${Math.min(index * 55, 380)}ms` }}
            className="animate-studio-rise studio-card mb-5 break-inside-avoid overflow-hidden rounded-xl border border-border-soft bg-white"
          >
            <button
              type="button"
              onClick={(event) => {
                lastTriggerRef.current = event.currentTarget;
                setSlideDirection("none");
                setSelectedIndex(index);
              }}
              aria-label={`Open ${item.title} (${item.categoryLabel}, ${item.orientation})`}
              className="group block w-full cursor-pointer text-left"
            >
              <div
                className="relative w-full overflow-hidden bg-surface"
                style={{
                  aspectRatio: `${item.aspectWidth} / ${item.aspectHeight}`,
                }}
              >
                {item.src ? (
                  <Image
                    src={item.src}
                    alt={item.alt}
                    fill
                    sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                    className="object-cover transition-transform duration-500 ease-out group-hover:scale-[1.04]"
                  />
                ) : (
                  <PhotoPlaceholder
                    label={item.title}
                    sublabel={`${item.categoryLabel} · ${item.orientation === "portrait" ? "Portrait" : "Landscape"} (${item.aspectWidth}:${item.aspectHeight})`}
                    className="border-0 group-hover:bg-ice"
                  />
                )}

                {/* Subtle hover cue */}
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute right-3 bottom-3 inline-flex translate-y-1.5 items-center gap-1.5 rounded-full bg-navy/85 px-3 py-1.5 text-xs font-semibold text-white opacity-0 shadow-md backdrop-blur-xs transition-all duration-200 ease-out group-hover:translate-y-0 group-hover:opacity-100"
                >
                  <Expand className="h-3.5 w-3.5 text-brand-sky" />
                  <span>View</span>
                </span>
              </div>
              <figcaption className="flex items-center justify-between gap-3 px-4 py-3 text-sm">
                <span className="font-semibold text-navy transition-colors group-hover:text-brand-blue">
                  {item.title}
                </span>
                <span className="rounded-full bg-ice px-2.5 py-0.5 text-xs font-medium text-brand-blue">
                  {item.categoryLabel}
                </span>
              </figcaption>
            </button>
          </figure>
        ))}
      </div>

      {/* Accessible Lightbox Modal portaled to body so it always centers in the viewport */}
      {selectedItem &&
        selectedIndex !== null &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="lightbox-title"
            className="animate-studio-backdrop fixed inset-0 z-50 flex items-center justify-center bg-navy/95 px-3 pt-[max(1rem,env(safe-area-inset-top))] pb-[max(1rem,env(safe-area-inset-bottom))] backdrop-blur-xs sm:p-6"
            onClick={closeLightbox}
            onTouchStart={handleTouchStart}
            onTouchEnd={handleTouchEnd}
          >
            <div
              className="relative flex max-h-[92dvh] w-full max-w-4xl flex-col items-center"
              onClick={(event) => event.stopPropagation()}
            >
              {/* Top bar */}
              <div className="mb-3 flex w-full items-center justify-between gap-3 text-white">
                <div key={selectedItem.id} className="animate-studio-fade min-w-0">
                  <h2
                    id="lightbox-title"
                    className="truncate font-heading text-base font-semibold text-white sm:text-lg"
                  >
                    {selectedItem.title}
                  </h2>
                  <p className="text-xs text-slate-200 sm:text-sm">
                    {selectedItem.categoryLabel} · {selectedIndex + 1} of{" "}
                    {visibleItems.length}
                  </p>
                </div>
                <button
                  ref={closeButtonRef}
                  type="button"
                  onClick={closeLightbox}
                  aria-label="Close lightbox"
                  className="studio-btn inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-white/25 bg-white/10 text-white hover:bg-white/20"
                >
                  <X className="h-5 w-5" aria-hidden="true" />
                </button>
              </div>

              {/* Image frame preserving aspect ratio with directional slide transition */}
              <div className="relative flex w-full items-center justify-center">
                <button
                  type="button"
                  onClick={showPrevious}
                  aria-label="Previous photo"
                  className="studio-btn absolute left-0 z-10 hidden h-11 w-11 items-center justify-center rounded-full border border-white/25 bg-navy/85 text-white hover:bg-brand-blue sm:inline-flex sm:-left-2"
                >
                  <ChevronLeft className="h-6 w-6" aria-hidden="true" />
                </button>

                <div
                  key={selectedItem.id}
                  className={`${lightboxSlideClass} relative mx-auto max-h-[64dvh] overflow-hidden rounded-xl bg-surface shadow-2xl sm:max-h-[72dvh]`}
                  style={{
                    aspectRatio: `${selectedItem.aspectWidth} / ${selectedItem.aspectHeight}`,
                    width:
                      selectedItem.orientation === "portrait"
                        ? "min(86vw, 460px)"
                        : "min(92vw, 760px)",
                  }}
                >
                  {selectedItem.src ? (
                    <Image
                      src={selectedItem.src}
                      alt={selectedItem.alt}
                      fill
                      sizes="(max-width: 768px) 92vw, 760px"
                      className="object-contain"
                      priority
                    />
                  ) : (
                    <PhotoPlaceholder
                      label={selectedItem.title}
                      sublabel={`${selectedItem.categoryLabel} · ${selectedItem.orientation === "portrait" ? "Portrait" : "Landscape"} placeholder — swipe or use arrow keys`}
                      className="border-0"
                    />
                  )}
                </div>

                <button
                  type="button"
                  onClick={showNext}
                  aria-label="Next photo"
                  className="studio-btn absolute right-0 z-10 hidden h-11 w-11 items-center justify-center rounded-full border border-white/25 bg-navy/85 text-white hover:bg-brand-blue sm:inline-flex sm:-right-2"
                >
                  <ChevronRight className="h-6 w-6" aria-hidden="true" />
                </button>
              </div>

              {/* Mobile-only bottom navigation bar so controls never cover portrait images */}
              <div className="mt-4 flex items-center gap-4 sm:hidden">
                <button
                  type="button"
                  onClick={showPrevious}
                  aria-label="Previous photo"
                  className="studio-btn inline-flex min-h-[44px] items-center gap-1.5 rounded-full border border-white/25 bg-white/10 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-blue"
                >
                  <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                  <span>Prev</span>
                </button>
                <button
                  type="button"
                  onClick={showNext}
                  aria-label="Next photo"
                  className="studio-btn inline-flex min-h-[44px] items-center gap-1.5 rounded-full border border-white/25 bg-white/10 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-blue"
                >
                  <span>Next</span>
                  <ChevronRight className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>

              <p className="mt-3 text-center text-xs text-slate-300">
                Swipe left or right, or use ← / → arrow keys and Escape to close.
              </p>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
}
