"use client";

import Image from "next/image";
import Link from "next/link";
import {
  ArrowLeft,
  Check,
  Copy,
  ExternalLink,
  FolderPlus,
  Loader2,
  Lock,
  Trash2,
  Upload,
} from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";
import { CLIENT_GALLERY_STATUSES } from "@/lib/validation/client-gallery";

interface GallerySummary {
  id: string;
  title: string;
  description: string;
  customer_email: string;
  event_date: string | null;
  max_selections: number | null;
  status: string;
  selection_note: string;
  selection_submitted_at: string | null;
  photo_count: number;
  selection_count: number;
}

interface GalleryPhoto {
  id: string;
  filename: string;
  width: number | null;
  height: number | null;
  signed_url: string | null;
  selected: boolean;
}

function readDimensions(
  file: File
): Promise<{ width: number; height: number } | null> {
  return new Promise((resolve) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new window.Image();
    img.onload = () => {
      resolve({ width: img.naturalWidth, height: img.naturalHeight });
      URL.revokeObjectURL(objectUrl);
    };
    img.onerror = () => {
      resolve(null);
      URL.revokeObjectURL(objectUrl);
    };
    img.src = objectUrl;
  });
}

export function ClientGalleriesManager({
  onNotify,
}: {
  onNotify: (type: "ok" | "err", text: string) => void;
}) {
  const [galleries, setGalleries] = useState<GallerySummary[]>([]);
  const [loading, setLoading] = useState(true);

  // Create form
  const [title, setTitle] = useState("");
  const [customerEmail, setCustomerEmail] = useState("");
  const [eventDate, setEventDate] = useState("");
  const [maxSelections, setMaxSelections] = useState("");
  const [description, setDescription] = useState("");
  const [creating, setCreating] = useState(false);

  // Active gallery detail
  const [activeId, setActiveId] = useState<string | null>(null);
  const [activeGallery, setActiveGallery] = useState<GallerySummary | null>(null);
  const [activePhotos, setActivePhotos] = useState<GalleryPhoto[]>([]);
  const [loadingDetail, setLoadingDetail] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const copyGalleryLink = async (id: string) => {
    const shareUrl = `${window.location.origin}/galleries/${id}`;
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopiedId(id);
      onNotify("ok", "Private gallery link copied to clipboard.");
      window.setTimeout(() => setCopiedId((prev) => (prev === id ? null : prev)), 2500);
    } catch {
      onNotify("err", "Could not copy link — copy it from the address bar.");
    }
  };

  useEffect(() => {
    let alive = true;
    fetch("/api/admin/client-galleries")
      .then((res) => res.json())
      .then((json) => {
        if (!alive) return;
        if (json.ok) setGalleries(json.galleries ?? []);
      })
      .finally(() => {
        if (alive) setLoading(false);
      });
    return () => {
      alive = false;
    };
  }, []);

  const openGallery = async (id: string) => {
    setActiveId(id);
    setLoadingDetail(true);
    try {
      const res = await fetch(`/api/admin/client-galleries/${id}`);
      const json = await res.json();
      if (!res.ok || !json.ok) {
        onNotify("err", json.error ?? "Could not load gallery.");
        return;
      }
      setActiveGallery({
        ...json.gallery,
        photo_count: (json.photos ?? []).length,
        selection_count: (json.selectedPhotoIds ?? []).length,
      });
      setActivePhotos(json.photos ?? []);
    } finally {
      setLoadingDetail(false);
    }
  };

  const handleCreate = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setCreating(true);
    try {
      const res = await fetch("/api/admin/client-galleries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          customer_email: customerEmail,
          description,
          event_date: eventDate || null,
          max_selections: maxSelections ? Number(maxSelections) : null,
          status: "draft",
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        onNotify("err", json.error ?? "Could not create gallery.");
        return;
      }
      setGalleries((prev) => [json.gallery, ...prev]);
      setTitle("");
      setCustomerEmail("");
      setEventDate("");
      setMaxSelections("");
      setDescription("");
      onNotify("ok", "Private gallery created. Now upload photos and switch status to Shared.");
    } finally {
      setCreating(false);
    }
  };

  const handleStatusChange = async (id: string, status: string) => {
    const res = await fetch(`/api/admin/client-galleries/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    const json = await res.json();
    if (!res.ok || !json.ok) {
      onNotify("err", json.error ?? "Could not update status.");
      return;
    }
    setGalleries((prev) =>
      prev.map((g) => (g.id === id ? { ...g, status: json.gallery.status } : g))
    );
    if (activeGallery?.id === id) {
      setActiveGallery((prev) =>
        prev ? { ...prev, status: json.gallery.status } : prev
      );
    }
    onNotify("ok", `Gallery status updated to "${status}".`);
  };

  const handleUploadFiles = async (files: FileList | null) => {
    if (!files || !activeId || files.length === 0) return;
    setUploading(true);
    let uploaded = 0;
    try {
      for (const file of Array.from(files)) {
        const dims = await readDimensions(file);
        const fd = new FormData();
        fd.set("file", file);
        if (dims) {
          fd.set("width", String(dims.width));
          fd.set("height", String(dims.height));
        }

        const res = await fetch(`/api/admin/client-galleries/${activeId}/photos`, {
          method: "POST",
          body: fd,
        });
        const json = await res.json();
        if (res.ok && json.ok) {
          uploaded += 1;
          setActivePhotos((prev) => [...prev, json.photo]);
          setGalleries((prev) =>
            prev.map((g) =>
              g.id === activeId ? { ...g, photo_count: g.photo_count + 1 } : g
            )
          );
        } else {
          onNotify("err", `${file.name}: ${json.error ?? "Upload failed."}`);
        }
      }
      if (uploaded > 0) {
        onNotify("ok", `Uploaded ${uploaded} private photo(s).`);
      }
    } finally {
      setUploading(false);
    }
  };

  const handleDeletePhoto = async (photoId: string) => {
    if (!activeId) return;
    const res = await fetch(
      `/api/admin/client-galleries/${activeId}/photos/${photoId}`,
      { method: "DELETE" }
    );
    if (!res.ok) {
      onNotify("err", "Could not delete photo.");
      return;
    }
    setActivePhotos((prev) => prev.filter((p) => p.id !== photoId));
    setGalleries((prev) =>
      prev.map((g) =>
        g.id === activeId
          ? { ...g, photo_count: Math.max(0, g.photo_count - 1) }
          : g
      )
    );
    onNotify("ok", "Private photo deleted.");
  };

  const handleDeleteGallery = async (id: string, galleryTitle: string) => {
    if (
      typeof window !== "undefined" &&
      !window.confirm(`Delete "${galleryTitle}" and all its private photos? This cannot be undone.`)
    ) {
      return;
    }
    const res = await fetch(`/api/admin/client-galleries/${id}`, {
      method: "DELETE",
    });
    if (!res.ok) {
      onNotify("err", "Could not delete gallery.");
      return;
    }
    setGalleries((prev) => prev.filter((g) => g.id !== id));
    if (activeId === id) {
      setActiveId(null);
      setActiveGallery(null);
      setActivePhotos([]);
    }
    onNotify("ok", "Private gallery deleted.");
  };

  if (activeId && activeGallery) {
    const selectedFilenames = activePhotos
      .filter((p) => p.selected)
      .map((p) => p.filename);

    return (
      <section className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => {
              setActiveId(null);
              setActiveGallery(null);
              setActivePhotos([]);
            }}
            className="inline-flex items-center gap-1.5 font-heading text-sm font-semibold text-brand-blue hover:text-navy"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>Back to all client galleries</span>
          </button>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => copyGalleryLink(activeGallery.id)}
              className="inline-flex items-center gap-1.5 rounded-md border border-border-soft bg-white px-3.5 py-2 font-heading text-xs font-semibold text-navy hover:bg-ice hover:text-brand-blue"
            >
              {copiedId === activeGallery.id ? (
                <Check className="h-3.5 w-3.5 text-[#128c4a]" aria-hidden="true" />
              ) : (
                <Copy className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              <span>{copiedId === activeGallery.id ? "Copied" : "Copy link"}</span>
            </button>
            <Link
              href={`/galleries/${activeGallery.id}`}
              target="_blank"
              className="inline-flex items-center gap-1.5 rounded-md border border-border-soft bg-white px-3.5 py-2 font-heading text-xs font-semibold text-navy hover:bg-ice hover:text-brand-blue"
            >
              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Preview client view</span>
            </Link>
          </div>
        </div>

        <div className="rounded-2xl border border-border-soft bg-white p-6 shadow-xs">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <p className="inline-flex items-center gap-1.5 font-heading text-xs font-semibold text-brand-blue uppercase">
                <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Private Gallery</span>
              </p>
              <h2 className="mt-1 font-heading text-xl font-bold text-navy">
                {activeGallery.title}
              </h2>
              <p className="mt-1 text-sm text-muted">
                Assigned to:{" "}
                <strong className="text-navy">{activeGallery.customer_email}</strong>
                {activeGallery.max_selections
                  ? ` · Max ${activeGallery.max_selections} selections`
                  : ""}
              </p>
              {activeGallery.selection_note && (
                <p className="mt-3 rounded-lg bg-surface p-3 text-sm text-ink">
                  <strong>Client note:</strong> {activeGallery.selection_note}
                </p>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <select
                aria-label="Gallery status"
                value={activeGallery.status}
                onChange={(e) =>
                  handleStatusChange(activeGallery.id, e.target.value)
                }
                className="rounded-md border border-slate-300 bg-white px-3 py-2 font-heading text-xs font-semibold text-navy uppercase"
              >
                {CLIENT_GALLERY_STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {s.replace("_", " ")}
                  </option>
                ))}
              </select>

              <label className="studio-btn inline-flex min-h-[38px] cursor-pointer items-center gap-2 rounded-md bg-brand-blue px-4 py-2 font-heading text-xs font-semibold text-white hover:bg-navy">
                {uploading ? (
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                ) : (
                  <Upload className="h-4 w-4" aria-hidden="true" />
                )}
                <span>{uploading ? "Uploading…" : "Upload photos"}</span>
                <input
                  type="file"
                  multiple
                  accept="image/jpeg,image/png,image/webp,image/avif"
                  disabled={uploading}
                  className="sr-only"
                  onChange={(e) => handleUploadFiles(e.target.files)}
                />
              </label>
            </div>
          </div>

          {selectedFilenames.length > 0 && (
            <div className="mt-5 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-950">
              <p className="font-heading font-semibold">
                Selected by client ({selectedFilenames.length}):
              </p>
              <p className="mt-1 break-words text-xs leading-relaxed">
                {selectedFilenames.join(", ")}
              </p>
            </div>
          )}
        </div>

        {loadingDetail ? (
          <div className="flex items-center justify-center py-12 text-sm text-muted">
            <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />
            Loading private photos…
          </div>
        ) : activePhotos.length === 0 ? (
          <p className="rounded-xl border border-border-soft bg-white p-8 text-center text-sm text-muted">
            No private photos uploaded yet. Use “Upload photos” above.
          </p>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {activePhotos.map((photo) => (
              <div
                key={photo.id}
                className={`overflow-hidden rounded-xl border bg-white shadow-xs ${
                  photo.selected ? "border-[#128c4a] ring-2 ring-[#128c4a]/25" : "border-border-soft"
                }`}
              >
                <div className="relative aspect-[4/3] w-full bg-surface">
                  {photo.signed_url ? (
                    <Image
                      src={photo.signed_url}
                      alt={photo.filename}
                      fill
                      unoptimized
                      sizes="(max-width: 640px) 50vw, 25vw"
                      className="object-cover"
                    />
                  ) : null}
                  {photo.selected && (
                    <span className="absolute top-2 left-2 inline-flex items-center gap-1 rounded-full bg-[#128c4a] px-2.5 py-0.5 font-heading text-[11px] font-semibold text-white">
                      <Check className="h-3 w-3" aria-hidden="true" />
                      Selected
                    </span>
                  )}
                </div>
                <div className="flex items-center justify-between gap-2 p-3">
                  <span className="truncate text-xs font-medium text-navy">
                    {photo.filename}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleDeletePhoto(photo.id)}
                    aria-label={`Delete ${photo.filename}`}
                    className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-red-200 text-red-700 hover:bg-red-50"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    );
  }

  return (
    <section className="space-y-8">
      <form
        onSubmit={handleCreate}
        className="rounded-2xl border border-border-soft bg-white p-6 shadow-xs"
      >
        <h2 className="font-heading text-lg font-semibold text-navy">
          Create private client gallery
        </h2>
        <p className="mt-1 text-xs text-muted">
          Stored in a private Supabase bucket and served strictly through
          expiring signed URLs. Only the assigned email and admins can open it.
        </p>

        <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <label className="mb-1 block font-heading text-xs font-semibold text-navy uppercase">
              Gallery title *
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Shah Wedding Album"
              className="block h-10 w-full rounded-md border border-slate-300 px-3 text-sm text-navy"
            />
          </div>
          <div>
            <label className="mb-1 block font-heading text-xs font-semibold text-navy uppercase">
              Customer email *
            </label>
            <input
              type="email"
              required
              value={customerEmail}
              onChange={(e) => setCustomerEmail(e.target.value)}
              placeholder="client@example.com"
              className="block h-10 w-full rounded-md border border-slate-300 px-3 text-sm text-navy"
            />
          </div>
          <div>
            <label className="mb-1 block font-heading text-xs font-semibold text-navy uppercase">
              Event date (optional)
            </label>
            <input
              type="date"
              value={eventDate}
              onChange={(e) => setEventDate(e.target.value)}
              className="block h-10 w-full rounded-md border border-slate-300 px-3 text-sm text-navy"
            />
          </div>
          <div>
            <label className="mb-1 block font-heading text-xs font-semibold text-navy uppercase">
              Max album photos
            </label>
            <input
              type="number"
              min={1}
              max={5000}
              value={maxSelections}
              onChange={(e) => setMaxSelections(e.target.value)}
              placeholder="Unlimited"
              className="block h-10 w-full rounded-md border border-slate-300 px-3 text-sm text-navy"
            />
          </div>
          <div className="sm:col-span-2 lg:col-span-4">
            <label className="mb-1 block font-heading text-xs font-semibold text-navy uppercase">
              Note for client (optional)
            </label>
            <input
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="e.g. Please select your favourite 60 photos for the main album."
              className="block h-10 w-full rounded-md border border-slate-300 px-3 text-sm text-navy"
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={creating}
          className="studio-btn mt-4 inline-flex min-h-[42px] items-center gap-2 rounded-md bg-brand-blue px-5 py-2 font-heading text-sm font-semibold text-white hover:bg-navy disabled:opacity-60"
        >
          {creating ? (
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
          ) : (
            <FolderPlus className="h-4 w-4" aria-hidden="true" />
          )}
          <span>Create gallery</span>
        </button>
      </form>

      {loading ? (
        <div className="flex items-center justify-center py-8 text-sm text-muted">
          <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />
          Loading client galleries…
        </div>
      ) : galleries.length === 0 ? (
        <p className="rounded-xl border border-border-soft bg-white p-8 text-center text-sm text-muted">
          No private client galleries created yet.
        </p>
      ) : (
        <div className="space-y-3">
          {galleries.map((g) => (
            <article
              key={g.id}
              className="flex flex-col gap-3 rounded-xl border border-border-soft bg-white p-5 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="min-w-0">
                <p className="font-heading text-xs font-semibold text-brand-blue uppercase">
                  {g.status.replace("_", " ")} · {g.photo_count} photos ·{" "}
                  {g.selection_count} selected
                </p>
                <h3 className="mt-0.5 font-heading text-base font-semibold text-navy">
                  {g.title}
                </h3>
                <p className="mt-0.5 break-all text-xs text-muted">
                  Assigned to: {g.customer_email}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => copyGalleryLink(g.id)}
                  className="inline-flex items-center gap-1 rounded-md border border-border-soft bg-white px-3 py-2 font-heading text-xs font-semibold text-navy hover:bg-ice"
                >
                  {copiedId === g.id ? (
                    <Check className="h-3.5 w-3.5 text-[#128c4a]" aria-hidden="true" />
                  ) : (
                    <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                  )}
                  <span>{copiedId === g.id ? "Copied" : "Copy link"}</span>
                </button>
                <button
                  type="button"
                  onClick={() => openGallery(g.id)}
                  className="studio-btn rounded-md bg-navy px-4 py-2 font-heading text-xs font-semibold text-white hover:bg-brand-blue"
                >
                  Manage photos
                </button>
                <button
                  type="button"
                  onClick={() => handleDeleteGallery(g.id, g.title)}
                  className="inline-flex items-center gap-1 rounded-md border border-red-200 px-3 py-2 font-heading text-xs font-semibold text-red-700 hover:bg-red-50"
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Delete</span>
                </button>
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
