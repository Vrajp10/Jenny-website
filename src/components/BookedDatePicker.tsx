"use client";

import { Calendar, ChevronLeft, ChevronRight } from "lucide-react";
import { useEffect, useMemo, useState } from "react";

interface BookedDatePickerProps {
  id: string;
  value: string;
  onChange: (isoDate: string) => void;
  minDate: string;
  invalid?: boolean;
}

const WEEKDAYS = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"];

function pad2(n: number): string {
  return String(n).padStart(2, "0");
}

function toIso(year: number, monthIndex: number, day: number): string {
  return `${year}-${pad2(monthIndex + 1)}-${pad2(day)}`;
}

function formatDisplayDate(iso: string): string {
  const [y, m, d] = iso.split("-").map(Number);
  if (!y || !m || !d) return iso;
  return new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(Date.UTC(y, m - 1, d)));
}

export function BookedDatePicker({
  id,
  value,
  onChange,
  minDate,
  invalid = false,
}: BookedDatePickerProps) {
  const [open, setOpen] = useState(false);
  const [bookedDates, setBookedDates] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(true);

  const initialYear = Number(minDate.slice(0, 4)) || new Date().getFullYear();
  const initialMonth = (Number(minDate.slice(5, 7)) || new Date().getMonth() + 1) - 1;
  const [viewYear, setViewYear] = useState(initialYear);
  const [viewMonth, setViewMonth] = useState(initialMonth);

  useEffect(() => {
    let active = true;
    fetch("/api/booked-dates")
      .then((res) => (res.ok ? res.json() : { dates: [] }))
      .then((payload: { dates?: string[] }) => {
        if (!active) return;
        setBookedDates(new Set(payload.dates ?? []));
      })
      .catch(() => {
        // Keep picker usable even if booked dates request fails
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const cells = useMemo(() => {
    const firstDay = new Date(Date.UTC(viewYear, viewMonth, 1)).getUTCDay();
    const daysInMonth = new Date(Date.UTC(viewYear, viewMonth + 1, 0)).getUTCDate();
    const list: ({ day: number; iso: string } | null)[] = [];
    for (let i = 0; i < firstDay; i++) list.push(null);
    for (let d = 1; d <= daysInMonth; d++) {
      list.push({ day: d, iso: toIso(viewYear, viewMonth, d) });
    }
    return list;
  }, [viewYear, viewMonth]);

  const monthLabel = new Intl.DateTimeFormat("en-IN", {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(Date.UTC(viewYear, viewMonth, 1)));

  const canGoPrev =
    viewYear > initialYear ||
    (viewYear === initialYear && viewMonth > initialMonth);

  const prevMonth = () => {
    if (!canGoPrev) return;
    if (viewMonth === 0) {
      setViewYear((y) => y - 1);
      setViewMonth(11);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const nextMonth = () => {
    if (viewYear >= initialYear + 2 && viewMonth === 11) return;
    if (viewMonth === 11) {
      setViewYear((y) => y + 1);
      setViewMonth(0);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const isSelectedBooked = Boolean(value && bookedDates.has(value));

  return (
    <div className="relative">
      <input
        id={id}
        name="eventDate"
        type="text"
        required
        readOnly
        aria-invalid={invalid || isSelectedBooked}
        value={value ? formatDisplayDate(value) : ""}
        placeholder="Choose an available date"
        onClick={() => setOpen((prev) => !prev)}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            setOpen((prev) => !prev);
          } else if (e.key === "Escape") {
            setOpen(false);
          }
        }}
        className="block min-h-[46px] w-full cursor-pointer rounded-md border border-slate-300 bg-white py-2.5 pr-11 pl-3.5 text-base text-navy placeholder:text-slate-400 focus:border-brand-blue"
      />
      <button
        type="button"
        aria-label={open ? "Close date picker" : "Open date picker"}
        onClick={() => setOpen((prev) => !prev)}
        className="absolute top-1/2 right-2 inline-flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded text-brand-blue hover:bg-ice"
      >
        <Calendar className="h-4 w-4" aria-hidden="true" />
      </button>

      {isSelectedBooked && (
        <p className="mt-1 text-xs font-medium text-amber-800">
          This date is currently marked as booked — please pick another date or
          contact us directly.
        </p>
      )}

      {open && (
        <div
          role="dialog"
          aria-label="Event date calendar"
          className="animate-studio-modal mt-2 rounded-xl border border-border-soft bg-white p-4 shadow-lg"
        >
          <div className="mb-3 flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={prevMonth}
              disabled={!canGoPrev}
              aria-label="Previous month"
              className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-border-soft text-navy hover:bg-ice disabled:opacity-35"
            >
              <ChevronLeft className="h-4 w-4" aria-hidden="true" />
            </button>
            <p className="font-heading text-sm font-semibold text-navy">
              {monthLabel}
            </p>
            <button
              type="button"
              onClick={nextMonth}
              aria-label="Next month"
              className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-border-soft text-navy hover:bg-ice"
            >
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          <div className="mb-1 grid grid-cols-7 gap-1 text-center font-heading text-[11px] font-semibold text-muted">
            {WEEKDAYS.map((d) => (
              <div key={d} className="py-1">
                {d}
              </div>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-1">
            {cells.map((cell, idx) => {
              if (!cell) {
                return <div key={`empty-${idx}`} />;
              }

              const isPast = cell.iso < minDate;
              const isBooked = bookedDates.has(cell.iso);
              const isSelected = value === cell.iso;
              const disabled = isPast || isBooked;

              return (
                <button
                  key={cell.iso}
                  type="button"
                  disabled={disabled}
                  title={
                    isBooked
                      ? "Booked"
                      : isPast
                        ? "Past date"
                        : formatDisplayDate(cell.iso)
                  }
                  onClick={() => {
                    onChange(cell.iso);
                    setOpen(false);
                  }}
                  className={`flex h-9 w-full items-center justify-center rounded-md text-xs font-semibold transition-colors ${
                    isSelected
                      ? "bg-brand-blue text-white"
                      : isBooked
                        ? "cursor-not-allowed bg-red-50 text-red-700 line-through"
                        : isPast
                          ? "cursor-not-allowed text-slate-300"
                          : "text-navy hover:bg-ice hover:text-brand-blue"
                  }`}
                >
                  {cell.day}
                </button>
              );
            })}
          </div>

          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-border-soft pt-3 text-[11px] text-muted">
            <div className="flex items-center gap-3">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-sm bg-brand-blue" />
                Selected
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-sm border border-red-200 bg-red-50" />
                Booked
              </span>
            </div>
            {loading && <span>Checking dates…</span>}
          </div>
        </div>
      )}
    </div>
  );
}
