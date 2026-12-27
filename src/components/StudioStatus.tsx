"use client";

import { useEffect, useState } from "react";
import { siteConfig } from "@/lib/site";

interface StatusInfo {
  isOpen: boolean;
  label: string;
  detail: string;
}

function toMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(":").map(Number);
  return h * 60 + m;
}

function format12Hour(hhmm: string): string {
  const [h, m] = hhmm.split(":").map(Number);
  const period = h >= 12 ? "PM" : "AM";
  const hour12 = h % 12 === 0 ? 12 : h % 12;
  return m === 0 ? `${hour12} ${period}` : `${hour12}:${String(m).padStart(2, "0")} ${period}`;
}

function computeStudioStatus(): StatusInfo {
  const now = new Date();
  const weekday = new Intl.DateTimeFormat("en-US", {
    timeZone: "Asia/Kolkata",
    weekday: "long",
  }).format(now);
  const timeParts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Kolkata",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).formatToParts(now);

  const hour = Number(timeParts.find((p) => p.type === "hour")?.value ?? 0);
  const minute = Number(timeParts.find((p) => p.type === "minute")?.value ?? 0);
  const currentMins = hour * 60 + minute;

  const todayRule = siteConfig.hours.find((entry) =>
    (entry.days as readonly string[]).includes(weekday)
  );

  if (!todayRule) {
    return { isOpen: false, label: "Closed now", detail: "Check working hours" };
  }

  const opensMins = toMinutes(todayRule.opens);
  const closesMins = toMinutes(todayRule.closes);

  if (currentMins >= opensMins && currentMins < closesMins) {
    return {
      isOpen: true,
      label: "Open now",
      detail: `Closes at ${format12Hour(todayRule.closes)} IST`,
    };
  }

  if (currentMins < opensMins) {
    return {
      isOpen: false,
      label: "Closed now",
      detail: `Opens today at ${format12Hour(todayRule.opens)} IST`,
    };
  }

  return {
    isOpen: false,
    label: "Closed now",
    detail: "See tomorrow's hours",
  };
}

export function StudioStatus() {
  const [status, setStatus] = useState<StatusInfo | null>(null);

  useEffect(() => {
    const update = () => setStatus(computeStudioStatus());
    const id = requestAnimationFrame(update);
    const interval = window.setInterval(update, 60_000);
    return () => {
      cancelAnimationFrame(id);
      window.clearInterval(interval);
    };
  }, []);

  if (!status) return null;

  return (
    <span
      role="status"
      className={`animate-studio-fade inline-flex flex-wrap items-center gap-2 rounded-full border px-3 py-1 text-xs font-semibold ${
        status.isOpen
          ? "border-emerald-200 bg-emerald-50 text-emerald-900"
          : "border-border-soft bg-white text-navy"
      }`}
    >
      <span
        aria-hidden="true"
        className={`h-2 w-2 shrink-0 rounded-full ${
          status.isOpen ? "bg-emerald-600" : "bg-slate-400"
        }`}
      />
      <span>{status.label}</span>
      <span className="font-normal text-muted">· {status.detail}</span>
    </span>
  );
}
