"use client";

import Image from "next/image";
import {
  AlertCircle,
  BookOpen,
  Calendar,
  CheckCircle2,
  Eye,
  EyeOff,
  Images,
  Inbox,
  Loader2,
  Lock,
  Plus,
  Trash2,
  Upload,
} from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";
import { ClientGalleriesManager } from "@/components/admin/ClientGalleriesManager";
import { LogoutButton } from "@/components/LogoutButton";
import { ENQUIRY_STATUSES, GALLERY_DB_CATEGORIES } from "@/lib/validation/admin";

type TabKey = "enquiries" | "gallery" | "clients" | "blog" | "dates";

interface EnquiryRow {
  id: string;
  name: string;
  mobile: string;
  email: string | null;
  service: string;
  event_date: string;
  message: string;
  status: string;
  admin_notes: string;
  email_studio_sent: boolean;
  email_customer_sent: boolean;
  email_error: string | null;
  created_at: string;
}

interface GalleryPhotoRow {
  id: string;
  title: string;
  category: string;
  storage_path: string;
  width: number | null;
  height: number | null;
  alt_text: string;
  is_published: boolean;
  public_url: string;
}

interface BlogPostRow {
  id: string;
  title: string;
  slug: string;
  category: string;
  excerpt: string;
  content: string;
  is_published: boolean;
  published_at: string | null;
}

interface BookedDateRow {
  id: string;
  event_date: string;
  label: string;
  enquiry_id: string | null;
}

function slugify(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .slice(0, 80);
}

function readImageDimensions(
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

export function AdminDashboard({ adminEmail }: { adminEmail: string }) {
  const [tab, setTab] = useState<TabKey>("enquiries");
  const [banner, setBanner] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  const [enquiries, setEnquiries] = useState<EnquiryRow[]>([]);
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [photos, setPhotos] = useState<GalleryPhotoRow[]>([]);
  const [posts, setPosts] = useState<BlogPostRow[]>([]);
  const [dates, setDates] = useState<BookedDateRow[]>([]);
  const [loading, setLoading] = useState(true);

  // Gallery upload form
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [photoTitle, setPhotoTitle] = useState("");
  const [photoCategory, setPhotoCategory] = useState<string>("wedding");
  const [photoAlt, setPhotoAlt] = useState("");
  const [uploading, setUploading] = useState(false);

  // Blog create form
  const [postTitle, setPostTitle] = useState("");
  const [postSlug, setPostSlug] = useState("");
  const [postCategory, setPostCategory] = useState("Weddings");
  const [postExcerpt, setPostExcerpt] = useState("");
  const [postContent, setPostContent] = useState("");
  const [postPublished, setPostPublished] = useState(true);
  const [savingPost, setSavingPost] = useState(false);

  // Booked date create form
  const [newDate, setNewDate] = useState("");
  const [newDateLabel, setNewDateLabel] = useState("");
  const [savingDate, setSavingDate] = useState(false);

  const notify = (type: "ok" | "err", text: string) => {
    setBanner({ type, text });
  };

  useEffect(() => {
    let active = true;
    async function loadAll() {
      setLoading(true);
      try {
        const [enqRes, galRes, blogRes, dateRes] = await Promise.all([
          fetch("/api/admin/enquiries"),
          fetch("/api/admin/gallery"),
          fetch("/api/admin/blog"),
          fetch("/api/admin/booked-dates"),
        ]);

        const [enqJson, galJson, blogJson, dateJson] = await Promise.all([
          enqRes.json(),
          galRes.json(),
          blogRes.json(),
          dateRes.json(),
        ]);

        if (!active) return;

        if (!enqRes.ok) {
          notify("err", enqJson.error ?? "Failed to load admin data.");
          return;
        }

        setEnquiries(enqJson.enquiries ?? []);
        setPhotos(galJson.photos ?? []);
        setPosts(blogJson.posts ?? []);
        setDates(dateJson.bookedDates ?? []);
      } catch {
        if (active) notify("err", "Network error loading admin panel.");
      } finally {
        if (active) setLoading(false);
      }
    }
    loadAll();
    return () => {
      active = false;
    };
  }, []);

  // --- Enquiry actions ---
  const updateEnquiry = async (
    id: string,
    patch: { status?: string; admin_notes?: string }
  ) => {
    const res = await fetch(`/api/admin/enquiries/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(patch),
    });
    const json = await res.json();
    if (!res.ok || !json.ok) {
      notify("err", json.error ?? "Could not update enquiry.");
      return;
    }
    setEnquiries((prev) =>
      prev.map((row) => (row.id === id ? json.enquiry : row))
    );
    notify("ok", "Enquiry updated.");
  };

  const deleteEnquiry = async (id: string) => {
    const res = await fetch(`/api/admin/enquiries/${id}`, { method: "DELETE" });
    if (!res.ok) {
      notify("err", "Could not delete enquiry.");
      return;
    }
    setEnquiries((prev) => prev.filter((row) => row.id !== id));
    notify("ok", "Enquiry deleted.");
  };

  const markEnquiryDateBooked = async (row: EnquiryRow) => {
    const res = await fetch("/api/admin/booked-dates", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        event_date: row.event_date,
        label: `${row.name} — ${row.service}`,
        enquiry_id: row.id,
      }),
    });
    const json = await res.json();
    if (!res.ok || !json.ok) {
      notify("err", json.error ?? "Could not mark date as booked.");
      return;
    }
    setDates((prev) => {
      const next = prev.filter((d) => d.event_date !== json.bookedDate.event_date);
      next.push(json.bookedDate);
      return next.sort((a, b) => a.event_date.localeCompare(b.event_date));
    });
    await updateEnquiry(row.id, { status: "booked" });
    notify("ok", `Marked ${row.event_date} as booked.`);
  };

  // --- Gallery actions ---
  const handlePhotoUpload = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!photoFile) {
      notify("err", "Select an image file first.");
      return;
    }
    setUploading(true);
    setBanner(null);

    try {
      const dims = await readImageDimensions(photoFile);
      const fd = new FormData();
      fd.set("file", photoFile);
      fd.set("title", photoTitle.trim());
      fd.set("category", photoCategory);
      fd.set("alt_text", photoAlt.trim() || photoTitle.trim());
      fd.set("is_published", "true");
      if (dims) {
        fd.set("width", String(dims.width));
        fd.set("height", String(dims.height));
      }

      const res = await fetch("/api/admin/gallery", { method: "POST", body: fd });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        notify("err", json.error ?? "Upload failed.");
        return;
      }

      setPhotos((prev) => [json.photo, ...prev]);
      setPhotoFile(null);
      setPhotoTitle("");
      setPhotoAlt("");
      notify("ok", "Photo uploaded and published to gallery.");
    } finally {
      setUploading(false);
    }
  };

  const togglePhotoPublished = async (photo: GalleryPhotoRow) => {
    const res = await fetch(`/api/admin/gallery/${photo.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ is_published: !photo.is_published }),
    });
    const json = await res.json();
    if (!res.ok || !json.ok) {
      notify("err", json.error ?? "Could not update photo.");
      return;
    }
    setPhotos((prev) =>
      prev.map((row) => (row.id === photo.id ? json.photo : row))
    );
  };

  const deletePhoto = async (id: string) => {
    const res = await fetch(`/api/admin/gallery/${id}`, { method: "DELETE" });
    if (!res.ok) {
      notify("err", "Could not delete photo.");
      return;
    }
    setPhotos((prev) => prev.filter((row) => row.id !== id));
    notify("ok", "Photo deleted from gallery and storage.");
  };

  // --- Blog actions ---
  const handleCreatePost = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSavingPost(true);
    setBanner(null);

    try {
      const res = await fetch("/api/admin/blog", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: postTitle,
          slug: postSlug || slugify(postTitle),
          category: postCategory,
          excerpt: postExcerpt,
          content: postContent || postExcerpt,
          is_published: postPublished,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        notify("err", json.error ?? "Could not create blog post.");
        return;
      }

      setPosts((prev) => [json.post, ...prev]);
      setPostTitle("");
      setPostSlug("");
      setPostExcerpt("");
      setPostContent("");
      notify("ok", "Blog post saved.");
    } finally {
      setSavingPost(false);
    }
  };

  const togglePostPublished = async (post: BlogPostRow) => {
    const res = await fetch(`/api/admin/blog/${post.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ is_published: !post.is_published }),
    });
    const json = await res.json();
    if (!res.ok || !json.ok) {
      notify("err", json.error ?? "Could not update blog post.");
      return;
    }
    setPosts((prev) =>
      prev.map((row) => (row.id === post.id ? json.post : row))
    );
  };

  const deletePost = async (id: string) => {
    const res = await fetch(`/api/admin/blog/${id}`, { method: "DELETE" });
    if (!res.ok) {
      notify("err", "Could not delete post.");
      return;
    }
    setPosts((prev) => prev.filter((row) => row.id !== id));
    notify("ok", "Blog post deleted.");
  };

  // --- Booked dates actions ---
  const handleAddDate = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSavingDate(true);
    setBanner(null);

    try {
      const res = await fetch("/api/admin/booked-dates", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ event_date: newDate, label: newDateLabel }),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        notify("err", json.error ?? "Could not block date.");
        return;
      }
      setDates((prev) => {
        const next = prev.filter((d) => d.event_date !== json.bookedDate.event_date);
        next.push(json.bookedDate);
        return next.sort((a, b) => a.event_date.localeCompare(b.event_date));
      });
      setNewDate("");
      setNewDateLabel("");
      notify("ok", "Date marked as booked. Public calendar updated.");
    } finally {
      setSavingDate(false);
    }
  };

  const deleteDate = async (id: string) => {
    const res = await fetch(`/api/admin/booked-dates/${id}`, { method: "DELETE" });
    if (!res.ok) {
      notify("err", "Could not remove booked date.");
      return;
    }
    setDates((prev) => prev.filter((row) => row.id !== id));
    notify("ok", "Date is now available again.");
  };

  const filteredEnquiries =
    statusFilter === "all"
      ? enquiries
      : enquiries.filter((row) => row.status === statusFilter);

  const tabs: { key: TabKey; label: string; count?: number; icon: typeof Inbox }[] = [
    { key: "enquiries", label: "Enquiries", count: enquiries.length, icon: Inbox },
    { key: "gallery", label: "Portfolio", count: photos.length, icon: Images },
    { key: "clients", label: "Client galleries", icon: Lock },
    { key: "blog", label: "Blog", count: posts.length, icon: BookOpen },
    { key: "dates", label: "Booked dates", count: dates.length, icon: Calendar },
  ];

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-12">
      {/* Header */}
      <div className="flex flex-col gap-4 border-b border-border-soft pb-6 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="font-heading text-xs font-semibold tracking-[0.25em] text-brand-blue uppercase">
            Studio Admin
          </p>
          <h1 className="mt-1 text-2xl text-navy sm:text-3xl">Manage Studio</h1>
          <p className="mt-1 text-sm text-muted">
            Signed in as <strong className="text-navy">{adminEmail}</strong>
          </p>
        </div>
        <LogoutButton />
      </div>

      {/* Feedback banner */}
      {banner && (
        <div
          role={banner.type === "err" ? "alert" : "status"}
          className={`mt-5 flex items-center gap-2.5 rounded-xl border px-4 py-3 text-sm font-medium ${
            banner.type === "err"
              ? "border-red-200 bg-red-50 text-red-900"
              : "border-emerald-200 bg-emerald-50 text-emerald-950"
          }`}
        >
          {banner.type === "err" ? (
            <AlertCircle className="h-4 w-4 shrink-0 text-red-700" aria-hidden="true" />
          ) : (
            <CheckCircle2 className="h-4 w-4 shrink-0 text-[#128c4a]" aria-hidden="true" />
          )}
          <span>{banner.text}</span>
        </div>
      )}

      {/* Tabs */}
      <div
        role="tablist"
        aria-label="Admin sections"
        className="mt-6 flex flex-wrap gap-2"
      >
        {tabs.map(({ key, label, count, icon: Icon }) => {
          const active = tab === key;
          return (
            <button
              key={key}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setTab(key)}
              className={`studio-btn inline-flex min-h-[44px] items-center gap-2 rounded-lg px-4 py-2 font-heading text-sm font-semibold ${
                active
                  ? "bg-navy text-white shadow-sm"
                  : "border border-border-soft bg-white text-navy hover:bg-ice hover:text-brand-blue"
              }`}
            >
              <Icon className="h-4 w-4" aria-hidden="true" />
              <span>{label}</span>
              {typeof count === "number" && (
                <span
                  className={`rounded-full px-2 py-0.5 text-xs ${
                    active ? "bg-white/20 text-white" : "bg-surface text-muted"
                  }`}
                >
                  {count}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {loading ? (
        <div className="mt-12 flex items-center justify-center gap-2 text-sm text-muted">
          <Loader2 className="h-5 w-5 animate-spin text-brand-blue" aria-hidden="true" />
          <span>Loading studio data…</span>
        </div>
      ) : (
        <div className="mt-8">
          {/* ==================== ENQUIRIES TAB ==================== */}
          {tab === "enquiries" && (
            <section>
              <div className="mb-5 flex flex-wrap items-center gap-2">
                {["all", ...ENQUIRY_STATUSES].map((status) => (
                  <button
                    key={status}
                    type="button"
                    onClick={() => setStatusFilter(status)}
                    className={`rounded-full px-3.5 py-1.5 font-heading text-xs font-semibold uppercase ${
                      statusFilter === status
                        ? "bg-brand-blue text-white"
                        : "border border-border-soft bg-white text-navy hover:bg-ice"
                    }`}
                  >
                    {status}
                  </button>
                ))}
              </div>

              {filteredEnquiries.length === 0 ? (
                <p className="rounded-xl border border-border-soft bg-white p-8 text-center text-sm text-muted">
                  No enquiries found for this filter.
                </p>
              ) : (
                <div className="space-y-4">
                  {filteredEnquiries.map((row) => (
                    <article
                      key={row.id}
                      className="rounded-xl border border-border-soft bg-white p-5 shadow-xs"
                    >
                      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                        <div className="min-w-0">
                          <h2 className="font-heading text-lg font-semibold text-navy">
                            {row.name}
                          </h2>
                          <p className="mt-0.5 text-sm text-muted">
                            {row.service} · Event:{" "}
                            <strong className="text-navy">{row.event_date}</strong>
                          </p>
                          <p className="mt-1 text-sm text-ink">
                            Mobile:{" "}
                            <a
                              href={`tel:+91${row.mobile}`}
                              className="font-semibold text-brand-blue hover:underline"
                            >
                              {row.mobile}
                            </a>
                            {row.email ? (
                              <>
                                {" "}· Email:{" "}
                                <a
                                  href={`mailto:${row.email}`}
                                  className="text-brand-blue hover:underline"
                                >
                                  {row.email}
                                </a>
                              </>
                            ) : null}
                          </p>
                          {row.message && (
                            <p className="mt-2 rounded-lg bg-surface p-3 text-sm text-ink">
                              {row.message}
                            </p>
                          )}
                          <p className="mt-2 text-xs text-muted">
                            Studio email:{" "}
                            {row.email_studio_sent ? "Sent" : "Not sent"}
                            {row.email
                              ? ` · Customer email: ${row.email_customer_sent ? "Sent" : "Not sent"}`
                              : ""}
                            {row.email_error ? ` · Note: ${row.email_error}` : ""}
                          </p>
                        </div>

                        <div className="flex flex-wrap items-center gap-2 sm:flex-col sm:items-end">
                          <select
                            aria-label={`Status for ${row.name}`}
                            value={row.status}
                            onChange={(e) =>
                              updateEnquiry(row.id, { status: e.target.value })
                            }
                            className="rounded-md border border-slate-300 bg-white px-3 py-1.5 font-heading text-xs font-semibold text-navy uppercase"
                          >
                            {ENQUIRY_STATUSES.map((s) => (
                              <option key={s} value={s}>
                                {s}
                              </option>
                            ))}
                          </select>

                          <button
                            type="button"
                            onClick={() => markEnquiryDateBooked(row)}
                            className="inline-flex items-center gap-1.5 rounded-md border border-brand-blue px-3 py-1.5 font-heading text-xs font-semibold text-brand-blue hover:bg-brand-blue hover:text-white"
                          >
                            <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Mark date booked</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => deleteEnquiry(row.id)}
                            className="inline-flex items-center gap-1.5 rounded-md border border-red-200 px-3 py-1.5 font-heading text-xs font-semibold text-red-700 hover:bg-red-50"
                          >
                            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Delete</span>
                          </button>
                        </div>
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </section>
          )}

          {/* ==================== GALLERY TAB ==================== */}
          {tab === "gallery" && (
            <section className="space-y-8">
              <form
                onSubmit={handlePhotoUpload}
                className="rounded-2xl border border-border-soft bg-white p-6 shadow-xs"
              >
                <h2 className="font-heading text-lg font-semibold text-navy">
                  Upload portfolio photo
                </h2>
                <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                  <div className="sm:col-span-2 lg:col-span-1">
                    <label className="mb-1 block font-heading text-xs font-semibold text-navy uppercase">
                      Image file *
                    </label>
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp,image/avif"
                      required
                      onChange={(e) => setPhotoFile(e.target.files?.[0] ?? null)}
                      className="block w-full rounded-md border border-slate-300 bg-white p-2 text-xs text-navy"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block font-heading text-xs font-semibold text-navy uppercase">
                      Title *
                    </label>
                    <input
                      type="text"
                      required
                      value={photoTitle}
                      onChange={(e) => setPhotoTitle(e.target.value)}
                      placeholder="e.g. Royal wedding mandap"
                      className="block h-10 w-full rounded-md border border-slate-300 px-3 text-sm text-navy"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block font-heading text-xs font-semibold text-navy uppercase">
                      Category
                    </label>
                    <select
                      value={photoCategory}
                      onChange={(e) => setPhotoCategory(e.target.value)}
                      className="block h-10 w-full rounded-md border border-slate-300 bg-white px-3 text-sm text-navy capitalize"
                    >
                      {GALLERY_DB_CATEGORIES.map((cat) => (
                        <option key={cat} value={cat}>
                          {cat}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block font-heading text-xs font-semibold text-navy uppercase">
                      Alt text
                    </label>
                    <input
                      type="text"
                      value={photoAlt}
                      onChange={(e) => setPhotoAlt(e.target.value)}
                      placeholder="Short description"
                      className="block h-10 w-full rounded-md border border-slate-300 px-3 text-sm text-navy"
                    />
                  </div>
                </div>
                <button
                  type="submit"
                  disabled={uploading}
                  className="studio-btn mt-4 inline-flex min-h-[42px] items-center gap-2 rounded-md bg-brand-blue px-5 py-2 font-heading text-sm font-semibold text-white hover:bg-navy disabled:opacity-60"
                >
                  {uploading ? (
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  ) : (
                    <Upload className="h-4 w-4" aria-hidden="true" />
                  )}
                  <span>{uploading ? "Uploading…" : "Upload & publish"}</span>
                </button>
              </form>

              {photos.length === 0 ? (
                <p className="rounded-xl border border-border-soft bg-white p-8 text-center text-sm text-muted">
                  No uploaded photos yet. Until you upload real photos here, the
                  public gallery displays the placeholder frames.
                </p>
              ) : (
                <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                  {photos.map((photo) => (
                    <div
                      key={photo.id}
                      className="overflow-hidden rounded-xl border border-border-soft bg-white shadow-xs"
                    >
                      <div className="relative aspect-[4/3] w-full bg-surface">
                        <Image
                          src={photo.public_url}
                          alt={photo.alt_text || photo.title}
                          fill
                          sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                          className="object-cover"
                        />
                      </div>
                      <div className="flex items-center justify-between gap-2 p-4">
                        <div className="min-w-0">
                          <p className="truncate font-heading text-sm font-semibold text-navy">
                            {photo.title}
                          </p>
                          <p className="text-xs text-muted capitalize">
                            {photo.category} ·{" "}
                            {photo.is_published ? "Published" : "Hidden"}
                          </p>
                        </div>
                        <div className="flex shrink-0 items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => togglePhotoPublished(photo)}
                            aria-label={
                              photo.is_published ? "Hide photo" : "Publish photo"
                            }
                            className="inline-flex h-9 w-9 items-center justify-center rounded-md border border-border-soft text-navy hover:bg-ice"
                          >
                            {photo.is_published ? (
                              <Eye className="h-4 w-4" aria-hidden="true" />
                            ) : (
                              <EyeOff className="h-4 w-4" aria-hidden="true" />
                            )}
                          </button>
                          <button
                            type="button"
                            onClick={() => deletePhoto(photo.id)}
                            aria-label={`Delete ${photo.title}`}
                            className="inline-flex h-9 w-9 items-center justify-center rounded-md border border-red-200 text-red-700 hover:bg-red-50"
                          >
                            <Trash2 className="h-4 w-4" aria-hidden="true" />
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>
          )}

          {/* ==================== CLIENT GALLERIES TAB ==================== */}
          {tab === "clients" && <ClientGalleriesManager onNotify={notify} />}

          {/* ==================== BLOG TAB ==================== */}
          {tab === "blog" && (
            <section className="space-y-8">
              <form
                onSubmit={handleCreatePost}
                className="rounded-2xl border border-border-soft bg-white p-6 shadow-xs"
              >
                <h2 className="font-heading text-lg font-semibold text-navy">
                  New blog post
                </h2>
                <div className="mt-4 grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block font-heading text-xs font-semibold text-navy uppercase">
                      Title *
                    </label>
                    <input
                      type="text"
                      required
                      value={postTitle}
                      onChange={(e) => {
                        setPostTitle(e.target.value);
                        if (!postSlug) setPostSlug(slugify(e.target.value));
                      }}
                      className="block h-10 w-full rounded-md border border-slate-300 px-3 text-sm text-navy"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block font-heading text-xs font-semibold text-navy uppercase">
                      Slug *
                    </label>
                    <input
                      type="text"
                      required
                      value={postSlug}
                      onChange={(e) => setPostSlug(slugify(e.target.value))}
                      className="block h-10 w-full rounded-md border border-slate-300 px-3 text-sm text-navy"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block font-heading text-xs font-semibold text-navy uppercase">
                      Category *
                    </label>
                    <input
                      type="text"
                      required
                      value={postCategory}
                      onChange={(e) => setPostCategory(e.target.value)}
                      className="block h-10 w-full rounded-md border border-slate-300 px-3 text-sm text-navy"
                    />
                  </div>
                  <div className="flex items-end">
                    <label className="inline-flex min-h-[40px] cursor-pointer items-center gap-2 text-sm text-navy">
                      <input
                        type="checkbox"
                        checked={postPublished}
                        onChange={(e) => setPostPublished(e.target.checked)}
                      />
                      <span>Publish immediately</span>
                    </label>
                  </div>
                  <div className="sm:col-span-2">
                    <label className="mb-1 block font-heading text-xs font-semibold text-navy uppercase">
                      Excerpt / summary *
                    </label>
                    <textarea
                      required
                      rows={2}
                      value={postExcerpt}
                      onChange={(e) => setPostExcerpt(e.target.value)}
                      className="block w-full rounded-md border border-slate-300 px-3 py-2 text-sm text-navy"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="mb-1 block font-heading text-xs font-semibold text-navy uppercase">
                      Full text (optional)
                    </label>
                    <textarea
                      rows={3}
                      value={postContent}
                      onChange={(e) => setPostContent(e.target.value)}
                      className="block w-full rounded-md border border-slate-300 px-3 py-2 text-sm text-navy"
                    />
                  </div>
                </div>
                <button
                  type="submit"
                  disabled={savingPost}
                  className="studio-btn mt-4 inline-flex min-h-[42px] items-center gap-2 rounded-md bg-brand-blue px-5 py-2 font-heading text-sm font-semibold text-white hover:bg-navy disabled:opacity-60"
                >
                  {savingPost ? (
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  ) : (
                    <Plus className="h-4 w-4" aria-hidden="true" />
                  )}
                  <span>Save post</span>
                </button>
              </form>

              <div className="space-y-3">
                {posts.map((post) => (
                  <article
                    key={post.id}
                    className="flex flex-col gap-3 rounded-xl border border-border-soft bg-white p-5 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="min-w-0">
                      <p className="font-heading text-xs font-semibold text-brand-blue uppercase">
                        {post.category} · {post.is_published ? "Published" : "Draft"}
                      </p>
                      <h3 className="mt-0.5 font-heading text-base font-semibold text-navy">
                        {post.title}
                      </h3>
                      <p className="mt-1 text-sm text-muted">{post.excerpt}</p>
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                      <button
                        type="button"
                        onClick={() => togglePostPublished(post)}
                        className="rounded-md border border-border-soft px-3 py-1.5 font-heading text-xs font-semibold text-navy hover:bg-ice"
                      >
                        {post.is_published ? "Unpublish" : "Publish"}
                      </button>
                      <button
                        type="button"
                        onClick={() => deletePost(post.id)}
                        className="rounded-md border border-red-200 px-3 py-1.5 font-heading text-xs font-semibold text-red-700 hover:bg-red-50"
                      >
                        Delete
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            </section>
          )}

          {/* ==================== BOOKED DATES TAB ==================== */}
          {tab === "dates" && (
            <section className="space-y-6">
              <form
                onSubmit={handleAddDate}
                className="flex flex-col gap-3 rounded-2xl border border-border-soft bg-white p-6 shadow-xs sm:flex-row sm:items-end"
              >
                <div>
                  <label className="mb-1 block font-heading text-xs font-semibold text-navy uppercase">
                    Date *
                  </label>
                  <input
                    type="date"
                    required
                    value={newDate}
                    onChange={(e) => setNewDate(e.target.value)}
                    className="block h-10 rounded-md border border-slate-300 px-3 text-sm text-navy"
                  />
                </div>
                <div className="flex-1">
                  <label className="mb-1 block font-heading text-xs font-semibold text-navy uppercase">
                    Internal label (never shown publicly)
                  </label>
                  <input
                    type="text"
                    value={newDateLabel}
                    onChange={(e) => setNewDateLabel(e.target.value)}
                    placeholder="e.g. Patel wedding"
                    className="block h-10 w-full rounded-md border border-slate-300 px-3 text-sm text-navy"
                  />
                </div>
                <button
                  type="submit"
                  disabled={savingDate}
                  className="studio-btn inline-flex h-10 items-center justify-center gap-2 rounded-md bg-brand-blue px-5 font-heading text-sm font-semibold text-white hover:bg-navy disabled:opacity-60"
                >
                  <Plus className="h-4 w-4" aria-hidden="true" />
                  <span>Mark booked</span>
                </button>
              </form>

              {dates.length === 0 ? (
                <p className="rounded-xl border border-border-soft bg-white p-8 text-center text-sm text-muted">
                  No booked dates added yet.
                </p>
              ) : (
                <ul className="divide-y divide-border-soft rounded-xl border border-border-soft bg-white">
                  {dates.map((row) => (
                    <li
                      key={row.id}
                      className="flex flex-wrap items-center justify-between gap-3 px-5 py-4"
                    >
                      <div>
                        <p className="font-heading text-sm font-semibold text-navy">
                          {row.event_date}
                        </p>
                        {row.label && (
                          <p className="text-xs text-muted">{row.label}</p>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => deleteDate(row.id)}
                        className="inline-flex items-center gap-1.5 rounded-md border border-red-200 px-3 py-1.5 font-heading text-xs font-semibold text-red-700 hover:bg-red-50"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Release date</span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          )}
        </div>
      )}
    </div>
  );
}
