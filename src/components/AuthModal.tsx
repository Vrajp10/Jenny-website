"use client";

import Image from "next/image";
import { X } from "lucide-react";
import { useEffect, useRef } from "react";
import { AuthForm, type AuthMode } from "@/components/AuthForm";
import { siteConfig } from "@/lib/site";

interface AuthModalProps {
  open: boolean;
  mode: AuthMode;
  onModeChange: (mode: AuthMode) => void;
  onClose: () => void;
  triggerRef?: React.RefObject<HTMLButtonElement | null>;
}

export function AuthModal({
  open,
  mode,
  onModeChange,
  onClose,
  triggerRef,
}: AuthModalProps) {
  const closeButtonRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    if (!open) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeButtonRef.current?.focus();

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        onClose();
        requestAnimationFrame(() => triggerRef?.current?.focus());
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [open, onClose, triggerRef]);

  if (!open) return null;

  const handleClose = () => {
    onClose();
    requestAnimationFrame(() => triggerRef?.current?.focus());
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
      className="animate-studio-backdrop fixed inset-0 z-50 flex items-center justify-center bg-navy/70 px-3 pt-[max(1rem,env(safe-area-inset-top))] pb-[max(1rem,env(safe-area-inset-bottom))] backdrop-blur-sm sm:p-4"
      onClick={handleClose}
    >
      <div
        className="animate-studio-modal relative max-h-[92dvh] w-full max-w-[440px] overflow-y-auto rounded-2xl border border-border-soft border-t-4 border-t-brand-sky bg-white shadow-2xl"
        onClick={(event) => event.stopPropagation()}
      >
        {/* Dedicated modal header row so the close button never overlaps tabs */}
        <div className="flex items-center justify-between gap-4 border-b border-border-soft px-6 py-4">
          <Image
            src="/images/logo.png"
            alt={siteConfig.name}
            width={154}
            height={36}
            className="h-7 w-auto"
          />
          <button
            ref={closeButtonRef}
            type="button"
            onClick={handleClose}
            aria-label="Close login dialog"
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-muted transition-colors hover:bg-surface hover:text-navy"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <div className="px-6 py-6 sm:px-7">
          <AuthForm
            mode={mode}
            onModeChange={onModeChange}
            variant="modal"
            onAuthenticated={handleClose}
          />
        </div>
      </div>
    </div>
  );
}
