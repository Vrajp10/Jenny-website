"use client";

import Image from "next/image";
import Link from "next/link";
import {
  AlertCircle,
  ArrowLeft,
  Check,
  CheckCircle2,
  Expand,
  Loader2,
  Lock,
  Send,
  X,
} from "lucide-react";
import { useState } from "react";

export interface ClientPhotoView {
  id: string;
  filename: string;
  width: number | null;
  height: number | null;
  signedUrl: string | null;
  selected: boolean;
}

interface ClientGalleryViewerProps {
  galleryId: string;
  title: string;
  description: string;
  initialStatus: string;
  maxSelections: number | null;
  initialNote: string;
  isAdmin: boolean;
  photos: ClientPhotoView[];
}

export function ClientGalleryViewer({
  galleryId,
  title,
  description,
  initialStatus,
  maxSelections,
  initialNote,
  isAdmin,
  photos: initialPhotos,
}: ClientGalleryViewerProps) {
  const [photos, setPhotos] = useState(initialPhotos);
  const [status, setStatus] = useState(initialStatus);
  const [note, setNote] = useState(initialNote);
  const [busyPhotoId, setBusyPhotoId] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: "ok" | "err";
    text: string;
  } | null>(null);
  const [lightboxPhoto, setLightboxPhoto] = useState<ClientPhotoView | null>(null);

  const selectedCount = photos.filter((p) => p.selected).length;
  const isLocked = status !== "shared" && !isAdmin;

  const togglePhoto = async (photo: ClientPhotoView) => {
    if (isLocked || busyPhotoId) return;
    const nextSelected = !photo.selected;
    setBusyPhotoId(photo.id);
    setFeedback(null);

    try {
      const res = await fetch(`/api/galleries/${galleryId}/selection`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ photo_id: photo.id, selected: nextSelected }),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        setFeedback({
          type: "err",
          text: json.error ?? "Could not update selection.",
        });
        return;
      }

      setPhotos((prev) =>
        prev.map((p) =>
          p.id === photo.id ? { ...p, selected: nextSelected } : p
        )
      );
    } catch {
      setFeedback({ type: "err", text: "Network error — please try again." });
    } finally {
      setBusyPhotoId(null);
    }
  };

  const handleSubmit = async () => {
    if (selectedCount === 0) {
      setFeedback({
        type: "err",
        text: "Select at least one photo before submitting your album choices.",
      });
      return;
    }

    setSubmitting(true);
    setFeedback(null);

    try {
      const res = await fetch(`/api/galleries/${galleryId}/submit`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ selection_note: note }),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        setFeedback({
          type: "err",
          text: json.error ?? "Could not submit selection.",
        });
        return;
      }

      setStatus("selection_submitted");
      setFeedback({
        type: "ok",
        text: json.emailWarning
          ? `Selection of ${json.count} photos saved! The studio can view it in the Admin Panel.`
          : `Selection of ${json.count} photos submitted! The studio has been notified by email.`,
      });
    } catch {
      setFeedback({ type: "err", text: "Network error — please try again." });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-12">
      <Link
        href="/account"
        className="inline-flex items-center gap-1.5 font-heading text-sm font-semibold text-brand-blue hover:text-navy"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        <span>Back to account</span>
      </Link>

      <div className="mt-4 flex flex-col gap-4 border-b border-border-soft pb-6 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="inline-flex items-center gap-1.5 font-heading text-xs font-semibold tracking-[0.22em] text-brand-blue uppercase">
            <Lock className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Private gallery · Expiring secure links</span>
          </p>
          <h1 className="mt-2 text-2xl text-navy sm:text-3xl">{title}</h1>
          {description && (
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted">
              {description}
            </p>
          )}
        </div>

        <div className="shrink-0 rounded-xl border border-border-soft bg-white px-5 py-3 text-center shadow-xs">
          <p className="font-heading text-xl font-bold text-navy">
            {selectedCount}
            {maxSelections ? ` / ${maxSelections}` : ""}
          </p>
          <p className="text-xs font-medium text-muted">Photos selected</p>
        </div>
      </div>

      {status === "selection_submitted" && (
        <div className="mt-6 flex items-start gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-950">
          <CheckCircle2
            className="mt-0.5 h-5 w-5 shrink-0 text-[#128c4a]"
            aria-hidden="true"
          />
          <p>
            <strong>Selection submitted.</strong> Your chosen album photos are
            saved and locked for editing. Call the studio if you need to make a
            change.
          </p>
        </div>
      )}

      {feedback && (
        <div
          role={feedback.type === "err" ? "alert" : "status"}
          className={`mt-5 flex items-center gap-2.5 rounded-xl border px-4 py-3 text-sm font-medium ${
            feedback.type === "err"
              ? "border-red-200 bg-red-50 text-red-900"
              : "border-emerald-200 bg-emerald-50 text-emerald-950"
          }`}
        >
          {feedback.type === "err" ? (
            <AlertCircle className="h-4 w-4 shrink-0 text-red-700" aria-hidden="true" />
          ) : (
            <CheckCircle2 className="h-4 w-4 shrink-0 text-[#128c4a]" aria-hidden="true" />
          )}
          <span>{feedback.text}</span>
        </div>
      )}

      {photos.length === 0 ? (
        <p className="mt-10 rounded-xl border border-border-soft bg-white p-10 text-center text-sm text-muted">
          No photos have been added to this gallery yet.
        </p>
      ) : (
        <div className="mt-8 columns-1 gap-5 sm:columns-2 lg:columns-3">
          {photos.map((photo) => {
            const w = photo.width && photo.width > 0 ? photo.width : 4;
            const h = photo.height && photo.height > 0 ? photo.height : 3;
            const busy = busyPhotoId === photo.id;

            return (
              <figure
                key={photo.id}
                className={`mb-5 break-inside-avoid overflow-hidden rounded-xl border bg-white shadow-xs transition-all ${
                  photo.selected
                    ? "border-[#128c4a] ring-2 ring-[#128c4a]/25"
                    : "border-border-soft"
                }`}
              >
                <div
                  className="group relative w-full overflow-hidden bg-surface"
                  style={{ aspectRatio: `${w} / ${h}` }}
                >
                  {photo.signedUrl ? (
                    <Image
                      src={photo.signedUrl}
                      alt={photo.filename}
                      fill
                      unoptimized
                      sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                      className="object-cover"
                    />
                  ) : null}

                  <button
                    type="button"
                    onClick={() => setLightboxPhoto(photo)}
                    aria-label={`View ${photo.filename} full size`}
                    className="absolute top-3 right-3 inline-flex h-9 w-9 items-center justify-center rounded-full bg-navy/75 text-white hover:bg-brand-blue"
                  >
                    <Expand className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>

                <figcaption className="flex items-center justify-between gap-2 p-3">
                  <span className="truncate text-xs font-medium text-navy">
                    {photo.filename}
                  </span>
                  <button
                    type="button"
                    disabled={isLocked || busy}
                    onClick={() => togglePhoto(photo)}
                    className={`studio-btn inline-flex min-h-[36px] shrink-0 items-center gap-1.5 rounded-full px-3.5 py-1.5 font-heading text-xs font-semibold ${
                      photo.selected
                        ? "bg-[#128c4a] text-white hover:bg-[#0f743d]"
                        : "border border-border-soft bg-surface text-navy hover:border-brand-blue hover:text-brand-blue"
                    } disabled:cursor-not-allowed disabled:opacity-60`}
                  >
                    {busy ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                    ) : (
                      <Check className="h-3.5 w-3.5" aria-hidden="true" />
                    )}
                    <span>{photo.selected ? "Selected" : "Select"}</span>
                  </button>
                </figcaption>
              </figure>
            );
          })}
        </div>
      )}

      {/* Submit bar */}
      {!isLocked && photos.length > 0 && (
        <div className="mt-10 rounded-2xl border border-border-soft bg-white p-6 shadow-sm">
          <label
            htmlFor="selection-note"
            className="mb-1.5 block font-heading text-sm font-semibold text-navy"
          >
            Optional note for the studio (e.g. cover photo choice)
          </label>
          <textarea
            id="selection-note"
            rows={2}
            maxLength={1000}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Any instructions for album design..."
            className="block w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-navy"
          />
          <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-xs text-muted">
              Submitting locks your album selection and emails the studio.
            </p>
            <button
              type="button"
              disabled={submitting || selectedCount === 0}
              onClick={handleSubmit}
              className="studio-btn inline-flex min-h-[46px] items-center justify-center gap-2 rounded-md bg-brand-blue px-6 py-2.5 font-heading text-sm font-semibold text-white hover:bg-navy disabled:cursor-not-allowed disabled:opacity-60"
            >
              {submitting ? (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              ) : (
                <Send className="h-4 w-4" aria-hidden="true" />
              )}
              <span>Submit selection ({selectedCount})</span>
            </button>
          </div>
        </div>
      )}

      {/* Lightbox */}
      {lightboxPhoto && (
        <div
          role="dialog"
          aria-modal="true"
          className="animate-studio-backdrop fixed inset-0 z-50 flex items-center justify-center bg-navy/95 p-4"
          onClick={() => setLightboxPhoto(null)}
        >
          <div
            className="relative flex max-h-[92dvh] w-full max-w-5xl flex-col items-center"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-3 flex w-full items-center justify-between text-white">
              <p className="truncate font-heading text-sm font-semibold">
                {lightboxPhoto.filename}
              </p>
              <button
                type="button"
                onClick={() => setLightboxPhoto(null)}
                aria-label="Close preview"
                className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-white/10 hover:bg-white/20"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>
            {lightboxPhoto.signedUrl && (
              <div className="relative h-[75dvh] w-full">
                <Image
                  src={lightboxPhoto.signedUrl}
                  alt={lightboxPhoto.filename}
                  fill
                  unoptimized
                  sizes="95vw"
                  className="object-contain"
                />
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
