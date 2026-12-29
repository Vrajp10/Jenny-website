"use client";

import Image from "next/image";
import Link from "next/link";
import {
  AlertCircle,
  BookOpen,
  Calendar,
  CheckCircle2,
  ExternalLink,
  Eye,
  EyeOff,
  Images,
  Inbox,
  LayoutDashboard,
  Loader2,
  Lock,
  Mail,
  MessageCircle,
  Pencil,
  Phone,
  Plus,
  RefreshCw,
  Save,
  Search,
  Trash2,
  Upload,
  Users,
  X,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import { ClientGalleriesManager } from "@/components/admin/ClientGalleriesManager";
import { LogoutButton } from "@/components/LogoutButton";
import { buildWhatsAppUrl } from "@/lib/site";
import { ENQUIRY_STATUSES, GALLERY_DB_CATEGORIES } from "@/lib/validation/admin";

type TabKey =
  | "overview"
  | "enquiries"
  | "gallery"
  | "clients"
  | "blog"
  | "dates"
  | "users";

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

interface ClientGallerySummary {
  id: string;
  title: string;
  status: string;
  photo_count: number;
  selection_count: number;
}

interface UserProfileRow {
  id: string;
  email: string;
  full_name: string | null;
  role: string;
  created_at: string;
}

const STATUS_BADGE: Record<string, string> = {
  new: "bg-sky-50 text-sky-900 border-sky-200",
  quoted: "bg-amber-50 text-amber-900 border-amber-200",
  booked: "bg-emerald-50 text-emerald-900 border-emerald-200",
  closed: "bg-slate-100 text-slate-700 border-slate-200",
};

function slugify(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .slice(0, 80);
}

function formatDateTime(iso: string): string {
  try {
    return new Intl.DateTimeFormat("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric",
      hour: "numeric",
      minute: "2-digit",
    }).format(new Date(iso));
  } catch {
    return iso;
  }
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
  const [tab, setTab] = useState<TabKey>("overview");
  const [banner, setBanner] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  const [enquiries, setEnquiries] = useState<EnquiryRow[]>([]);
  const [photos, setPhotos] = useState<GalleryPhotoRow[]>([]);
  const [posts, setPosts] = useState<BlogPostRow[]>([]);
  const [dates, setDates] = useState<BookedDateRow[]>([]);
  const [clientGalleries, setClientGalleries] = useState<ClientGallerySummary[]>([]);
  const [users, setUsers] = useState<UserProfileRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  // Filters & search
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [enquiryQuery, setEnquiryQuery] = useState("");
  const [galleryFilter, setGalleryFilter] = useState<string>("all");
  const [noteDrafts, setNoteDrafts] = useState<Record<string, string>>({});
  const [savingNoteId, setSavingNoteId] = useState<string | null>(null);

  // Portfolio upload form
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [photoTitle, setPhotoTitle] = useState("");
  const [photoCategory, setPhotoCategory] = useState<string>("wedding");
  const [photoAlt, setPhotoAlt] = useState("");
  const [uploading, setUploading] = useState(false);

  // Blog create/edit form
  const [editingPostId, setEditingPostId] = useState<string | null>(null);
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

  const notify = useCallback((type: "ok" | "err", text: string) => {
    setBanner({ type, text });
  }, []);

  const loadAll = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    try {
      const [enqRes, galRes, blogRes, dateRes, cgRes, userRes] = await Promise.all([
        fetch("/api/admin/enquiries"),
        fetch("/api/admin/gallery"),
        fetch("/api/admin/blog"),
        fetch("/api/admin/booked-dates"),
        fetch("/api/admin/client-galleries"),
        fetch("/api/admin/users"),
      ]);

      const [enqJson, galJson, blogJson, dateJson, cgJson, userJson] =
        await Promise.all([
          enqRes.json(),
          galRes.json(),
          blogRes.json(),
          dateRes.json(),
          cgRes.json(),
          userRes.json(),
        ]);

      if (!enqRes.ok) {
        notify("err", enqJson.error ?? "Failed to load admin data.");
        return;
      }

      const enqList: EnquiryRow[] = enqJson.enquiries ?? [];
      setEnquiries(enqList);
      setNoteDrafts(
        Object.fromEntries(enqList.map((row) => [row.id, row.admin_notes ?? ""]))
      );
      setPhotos(galJson.photos ?? []);
      setPosts(blogJson.posts ?? []);
      setDates(dateJson.bookedDates ?? []);
      setClientGalleries(cgJson.galleries ?? []);
      setUsers(userJson.users ?? []);
    } catch {
      notify("err", "Network error loading admin panel.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [notify]);

  useEffect(() => {
    const id = requestAnimationFrame(() => {
      void loadAll(false);
    });
    return () => cancelAnimationFrame(id);
  }, [loadAll]);

  // Derived real stats (zero invented numbers)
  const todayIso = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());

  const stats = useMemo(() => {
    const newEnquiries = enquiries.filter((e) => e.status === "new").length;
    const bookedEnquiries = enquiries.filter((e) => e.status === "booked").length;
    const publishedPhotos = photos.filter((p) => p.is_published).length;
    const publishedPosts = posts.filter((p) => p.is_published).length;
    const upcomingDates = dates.filter((d) => d.event_date >= todayIso).length;
    const submittedGalleries = clientGalleries.filter(
      (g) => g.status === "selection_submitted"
    ).length;
    return {
      newEnquiries,
      bookedEnquiries,
      publishedPhotos,
      publishedPosts,
      upcomingDates,
      submittedGalleries,
    };
  }, [enquiries, photos, posts, dates, clientGalleries, todayIso]);

  const filteredEnquiries = useMemo(() => {
    const q = enquiryQuery.trim().toLowerCase();
    return enquiries.filter((row) => {
      if (statusFilter !== "all" && row.status !== statusFilter) return false;
      if (!q) return true;
      return (
        row.name.toLowerCase().includes(q) ||
        row.mobile.toLowerCase().includes(q) ||
        (row.email ?? "").toLowerCase().includes(q) ||
        row.service.toLowerCase().includes(q) ||
        row.event_date.includes(q)
      );
    });
  }, [enquiries, statusFilter, enquiryQuery]);

  const filteredPhotos = useMemo(() => {
    if (galleryFilter === "all") return photos;
    return photos.filter((p) => p.category === galleryFilter);
  }, [photos, galleryFilter]);

  const upcomingDatesList = useMemo(
    () => dates.filter((d) => d.event_date >= todayIso),
    [dates, todayIso]
  );
  const pastDatesList = useMemo(
    () => dates.filter((d) => d.event_date < todayIso),
    [dates, todayIso]
  );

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

  const saveEnquiryNote = async (id: string) => {
    setSavingNoteId(id);
    try {
      await updateEnquiry(id, { admin_notes: noteDrafts[id] ?? "" });
    } finally {
      setSavingNoteId(null);
    }
  };

  const deleteEnquiry = async (row: EnquiryRow) => {
    if (
      typeof window !== "undefined" &&
      !window.confirm(`Delete enquiry from "${row.name}"? This cannot be undone.`)
    ) {
      return;
    }
    const res = await fetch(`/api/admin/enquiries/${row.id}`, { method: "DELETE" });
    if (!res.ok) {
      notify("err", "Could not delete enquiry.");
      return;
    }
    setEnquiries((prev) => prev.filter((item) => item.id !== row.id));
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

  // --- Portfolio actions ---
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
      notify("ok", "Photo uploaded and published to public gallery.");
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

  const deletePhoto = async (photo: GalleryPhotoRow) => {
    if (
      typeof window !== "undefined" &&
      !window.confirm(`Delete "${photo.title}" from the public gallery and storage?`)
    ) {
      return;
    }
    const res = await fetch(`/api/admin/gallery/${photo.id}`, { method: "DELETE" });
    if (!res.ok) {
      notify("err", "Could not delete photo.");
      return;
    }
    setPhotos((prev) => prev.filter((row) => row.id !== photo.id));
    notify("ok", "Photo deleted from gallery and storage.");
  };

  // --- Blog actions ---
  const resetBlogForm = () => {
    setEditingPostId(null);
    setPostTitle("");
    setPostSlug("");
    setPostCategory("Weddings");
    setPostExcerpt("");
    setPostContent("");
    setPostPublished(true);
  };

  const startEditPost = (post: BlogPostRow) => {
    setEditingPostId(post.id);
    setPostTitle(post.title);
    setPostSlug(post.slug);
    setPostCategory(post.category);
    setPostExcerpt(post.excerpt);
    setPostContent(post.content);
    setPostPublished(post.is_published);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleSavePost = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSavingPost(true);
    setBanner(null);

    try {
      const payload = {
        title: postTitle,
        slug: postSlug || slugify(postTitle),
        category: postCategory,
        excerpt: postExcerpt,
        content: postContent || postExcerpt,
        is_published: postPublished,
      };

      const url = editingPostId
        ? `/api/admin/blog/${editingPostId}`
        : "/api/admin/blog";
      const method = editingPostId ? "PATCH" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        notify("err", json.error ?? "Could not save blog post.");
        return;
      }

      if (editingPostId) {
        setPosts((prev) =>
          prev.map((row) => (row.id === editingPostId ? json.post : row))
        );
        notify("ok", "Blog post updated.");
      } else {
        setPosts((prev) => [json.post, ...prev]);
        notify("ok", "Blog post created.");
      }
      resetBlogForm();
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

  const deletePost = async (post: BlogPostRow) => {
    if (
      typeof window !== "undefined" &&
      !window.confirm(`Delete blog post "${post.title}"?`)
    ) {
      return;
    }
    const res = await fetch(`/api/admin/blog/${post.id}`, { method: "DELETE" });
    if (!res.ok) {
      notify("err", "Could not delete post.");
      return;
    }
    setPosts((prev) => prev.filter((row) => row.id !== post.id));
    if (editingPostId === post.id) resetBlogForm();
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

  const deleteDate = async (row: BookedDateRow) => {
    const res = await fetch(`/api/admin/booked-dates/${row.id}`, { method: "DELETE" });
    if (!res.ok) {
      notify("err", "Could not remove booked date.");
      return;
    }
    setDates((prev) => prev.filter((item) => item.id !== row.id));
    notify("ok", `${row.event_date} is now available again.`);
  };

  const navItems: {
    key: TabKey;
    label: string;
    count?: number;
    highlight?: boolean;
    icon: typeof Inbox;
  }[] = [
    { key: "overview", label: "Overview", icon: LayoutDashboard },
    {
      key: "enquiries",
      label: "Enquiries",
      count: enquiries.length,
      highlight: stats.newEnquiries > 0,
      icon: Inbox,
    },
    { key: "gallery", label: "Portfolio", count: photos.length, icon: Images },
    {
      key: "clients",
      label: "Client galleries",
      count: clientGalleries.length,
      highlight: stats.submittedGalleries > 0,
      icon: Lock,
    },
    { key: "dates", label: "Booked dates", count: upcomingDatesList.length, icon: Calendar },
    { key: "blog", label: "Blog", count: posts.length, icon: BookOpen },
    { key: "users", label: "Accounts", count: users.length, icon: Users },
  ];

  const activeNavLabel = navItems.find((n) => n.key === tab)?.label ?? "Admin";

  return (
    <div className="mx-auto max-w-[1400px] px-4 py-6 sm:px-6 sm:py-8">
      <div className="grid gap-6 lg:grid-cols-[260px_1fr] lg:items-start">
        {/* ==================== SIDEBAR (Desktop) ==================== */}
        <aside className="hidden overflow-hidden rounded-2xl border border-navy/10 bg-navy text-white shadow-lg lg:sticky lg:top-24 lg:block">
          <div className="border-b border-white/10 px-5 py-5">
            <p className="font-heading text-[11px] font-semibold tracking-[0.26em] text-brand-sky uppercase">
              Jenny Digital Studio
            </p>
            <h2 className="mt-1 font-heading text-lg font-semibold text-white">
              Admin Console
            </h2>
            <p className="mt-1 truncate text-xs text-slate-300">{adminEmail}</p>
          </div>

          <nav aria-label="Admin sections" className="p-3">
            <ul className="space-y-1">
              {navItems.map(({ key, label, count, highlight, icon: Icon }) => {
                const active = tab === key;
                return (
                  <li key={key}>
                    <button
                      type="button"
                      onClick={() => setTab(key)}
                      aria-current={active ? "page" : undefined}
                      className={`flex min-h-[44px] w-full items-center justify-between gap-2 rounded-xl px-3.5 py-2.5 text-left font-heading text-sm font-medium transition-colors ${
                        active
                          ? "bg-brand-blue text-white shadow-sm"
                          : "text-slate-200 hover:bg-white/10 hover:text-white"
                      }`}
                    >
                      <span className="flex items-center gap-3">
                        <Icon
                          className={`h-4 w-4 ${active ? "text-brand-sky" : "text-slate-300"}`}
                          aria-hidden="true"
                        />
                        <span>{label}</span>
                      </span>
                      {typeof count === "number" && (
                        <span
                          className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                            highlight
                              ? "bg-brand-sky text-navy"
                              : active
                                ? "bg-white/20 text-white"
                                : "bg-white/10 text-slate-200"
                          }`}
                        >
                          {count}
                        </span>
                      )}
                    </button>
                  </li>
                );
              })}
            </ul>
          </nav>

          <div className="space-y-2 border-t border-white/10 p-4">
            <Link
              href="/"
              className="flex min-h-[40px] w-full items-center justify-center gap-2 rounded-lg border border-white/15 px-3 py-2 font-heading text-xs font-semibold text-white transition-colors hover:bg-white/10"
            >
              <ExternalLink className="h-3.5 w-3.5 text-brand-sky" aria-hidden="true" />
              <span>View live site</span>
            </Link>
            <LogoutButton className="w-full border-white/15 bg-white/10 text-white hover:border-red-300 hover:bg-red-500/20 hover:text-white" />
          </div>
        </aside>

        {/* ==================== MAIN WORKSPACE ==================== */}
        <div className="min-w-0 space-y-6">
          {/* Top bar */}
          <div className="flex flex-col gap-4 rounded-2xl border border-border-soft bg-white p-5 shadow-xs sm:flex-row sm:items-center sm:justify-between sm:p-6">
            <div className="min-w-0">
              <p className="font-heading text-xs font-semibold tracking-[0.22em] text-brand-blue uppercase">
                Studio Dashboard
              </p>
              <h1 className="mt-1 text-2xl text-navy sm:text-3xl">
                {activeNavLabel}
              </h1>
              <p className="mt-1 truncate text-xs text-muted sm:text-sm">
                Signed in as <strong className="text-navy">{adminEmail}</strong>
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => loadAll(true)}
                disabled={refreshing}
                className="studio-btn inline-flex min-h-[40px] items-center gap-2 rounded-lg border border-border-soft bg-surface px-3.5 py-2 font-heading text-xs font-semibold text-navy hover:bg-ice hover:text-brand-blue disabled:opacity-60"
              >
                <RefreshCw
                  className={`h-3.5 w-3.5 ${refreshing ? "animate-spin" : ""}`}
                  aria-hidden="true"
                />
                <span>Refresh</span>
              </button>
              <LogoutButton className="lg:hidden" />
            </div>
          </div>

          {/* Mobile horizontal navigation bar */}
          <div className="flex gap-2 overflow-x-auto pb-1 lg:hidden">
            {navItems.map(({ key, label, count, icon: Icon }) => {
              const active = tab === key;
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => setTab(key)}
                  className={`inline-flex min-h-[42px] shrink-0 items-center gap-2 rounded-full px-4 py-2 font-heading text-xs font-semibold whitespace-nowrap transition-colors ${
                    active
                      ? "bg-navy text-white shadow-xs"
                      : "border border-border-soft bg-white text-navy hover:bg-ice"
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{label}</span>
                  {typeof count === "number" && (
                    <span className={active ? "text-brand-sky" : "text-muted"}>
                      ({count})
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {/* Feedback banner */}
          {banner && (
            <div
              role={banner.type === "err" ? "alert" : "status"}
              className="flex items-center justify-between gap-3 rounded-xl border px-4 py-3 text-sm font-medium shadow-xs"
              style={{
                backgroundColor: banner.type === "err" ? "#fef2f2" : "#ecfdf5",
                borderColor: banner.type === "err" ? "#fecaca" : "#a7f3d0",
                color: banner.type === "err" ? "#7f1d1d" : "#064e3b",
              }}
            >
              <div className="flex items-center gap-2.5">
                {banner.type === "err" ? (
                  <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                ) : (
                  <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                )}
                <span>{banner.text}</span>
              </div>
              <button
                type="button"
                onClick={() => setBanner(null)}
                aria-label="Dismiss message"
                className="rounded p-1 hover:bg-black/5"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          )}

          {loading ? (
            <div className="flex items-center justify-center gap-2 rounded-2xl border border-border-soft bg-white py-20 text-sm text-muted">
              <Loader2 className="h-5 w-5 animate-spin text-brand-blue" aria-hidden="true" />
              <span>Loading studio data…</span>
            </div>
          ) : (
            <>
              {/* ==================== OVERVIEW TAB ==================== */}
              {tab === "overview" && (
                <section className="space-y-6">
                  {/* Live KPI grid */}
                  <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                    <button
                      type="button"
                      onClick={() => setTab("enquiries")}
                      className="studio-card rounded-2xl border border-border-soft bg-white p-5 text-left shadow-xs"
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-heading text-xs font-semibold text-muted uppercase">
                          Enquiries
                        </span>
                        <Inbox className="h-5 w-5 text-brand-blue" aria-hidden="true" />
                      </div>
                      <p className="mt-3 font-heading text-3xl font-bold text-navy">
                        {enquiries.length}
                      </p>
                      <p className="mt-1 text-xs text-muted">
                        {stats.newEnquiries} new · {stats.bookedEnquiries} booked
                      </p>
                    </button>

                    <button
                      type="button"
                      onClick={() => setTab("dates")}
                      className="studio-card rounded-2xl border border-border-soft bg-white p-5 text-left shadow-xs"
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-heading text-xs font-semibold text-muted uppercase">
                          Upcoming dates
                        </span>
                        <Calendar className="h-5 w-5 text-brand-blue" aria-hidden="true" />
                      </div>
                      <p className="mt-3 font-heading text-3xl font-bold text-navy">
                        {stats.upcomingDates}
                      </p>
                      <p className="mt-1 text-xs text-muted">
                        Blocked on public picker
                      </p>
                    </button>

                    <button
                      type="button"
                      onClick={() => setTab("gallery")}
                      className="studio-card rounded-2xl border border-border-soft bg-white p-5 text-left shadow-xs"
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-heading text-xs font-semibold text-muted uppercase">
                          Portfolio photos
                        </span>
                        <Images className="h-5 w-5 text-brand-blue" aria-hidden="true" />
                      </div>
                      <p className="mt-3 font-heading text-3xl font-bold text-navy">
                        {stats.publishedPhotos}
                      </p>
                      <p className="mt-1 text-xs text-muted">
                        {photos.length} total uploaded
                      </p>
                    </button>

                    <button
                      type="button"
                      onClick={() => setTab("clients")}
                      className="studio-card rounded-2xl border border-border-soft bg-white p-5 text-left shadow-xs"
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-heading text-xs font-semibold text-muted uppercase">
                          Client galleries
                        </span>
                        <Lock className="h-5 w-5 text-brand-blue" aria-hidden="true" />
                      </div>
                      <p className="mt-3 font-heading text-3xl font-bold text-navy">
                        {clientGalleries.length}
                      </p>
                      <p className="mt-1 text-xs text-muted">
                        {stats.submittedGalleries} selection(s) submitted
                      </p>
                    </button>
                  </div>

                  {/* Quick actions */}
                  <div className="rounded-2xl border border-border-soft bg-white p-6 shadow-xs">
                    <h2 className="font-heading text-base font-semibold text-navy">
                      Quick actions
                    </h2>
                    <div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
                      <button
                        type="button"
                        onClick={() => setTab("gallery")}
                        className="studio-btn inline-flex min-h-[46px] items-center justify-center gap-2 rounded-xl bg-brand-blue px-4 py-2.5 font-heading text-xs font-semibold text-white hover:bg-navy"
                      >
                        <Upload className="h-4 w-4" aria-hidden="true" />
                        <span>Upload portfolio photo</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setTab("clients")}
                        className="studio-btn inline-flex min-h-[46px] items-center justify-center gap-2 rounded-xl bg-navy px-4 py-2.5 font-heading text-xs font-semibold text-white hover:bg-brand-blue"
                      >
                        <Lock className="h-4 w-4 text-brand-sky" aria-hidden="true" />
                        <span>Create client gallery</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setTab("dates")}
                        className="studio-btn inline-flex min-h-[46px] items-center justify-center gap-2 rounded-xl border border-border-soft bg-surface px-4 py-2.5 font-heading text-xs font-semibold text-navy hover:bg-ice"
                      >
                        <Calendar className="h-4 w-4 text-brand-blue" aria-hidden="true" />
                        <span>Block booked date</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setTab("blog")}
                        className="studio-btn inline-flex min-h-[46px] items-center justify-center gap-2 rounded-xl border border-border-soft bg-surface px-4 py-2.5 font-heading text-xs font-semibold text-navy hover:bg-ice"
                      >
                        <Plus className="h-4 w-4 text-brand-blue" aria-hidden="true" />
                        <span>Write blog post</span>
                      </button>
                    </div>
                  </div>

                  {/* Recent enquiries snapshot */}
                  <div className="rounded-2xl border border-border-soft bg-white p-6 shadow-xs">
                    <div className="flex items-center justify-between gap-2">
                      <h2 className="font-heading text-base font-semibold text-navy">
                        Recent enquiries
                      </h2>
                      <button
                        type="button"
                        onClick={() => setTab("enquiries")}
                        className="font-heading text-xs font-semibold text-brand-blue hover:text-navy"
                      >
                        View all →
                      </button>
                    </div>

                    {enquiries.length === 0 ? (
                      <p className="mt-4 text-sm text-muted">
                        No enquiries yet. New submissions from{" "}
                        <Link href="/contact" className="text-brand-blue underline">
                          /contact
                        </Link>{" "}
                        will appear here automatically.
                      </p>
                    ) : (
                      <ul className="mt-4 divide-y divide-border-soft">
                        {enquiries.slice(0, 5).map((row) => (
                          <li
                            key={row.id}
                            className="flex flex-wrap items-center justify-between gap-3 py-3"
                          >
                            <div className="min-w-0">
                              <p className="font-heading text-sm font-semibold text-navy">
                                {row.name}
                              </p>
                              <p className="text-xs text-muted">
                                {row.service} · Event {row.event_date}
                              </p>
                            </div>
                            <span
                              className={`rounded-full border px-2.5 py-0.5 font-heading text-[11px] font-semibold uppercase ${STATUS_BADGE[row.status] ?? STATUS_BADGE.closed}`}
                            >
                              {row.status}
                            </span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                </section>
              )}

              {/* ==================== ENQUIRIES TAB ==================== */}
              {tab === "enquiries" && (
                <section className="space-y-5">
                  <div className="flex flex-col gap-3 rounded-2xl border border-border-soft bg-white p-4 shadow-xs sm:flex-row sm:items-center sm:justify-between">
                    <div className="relative flex-1">
                      <Search
                        className="absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted"
                        aria-hidden="true"
                      />
                      <input
                        type="search"
                        value={enquiryQuery}
                        onChange={(e) => setEnquiryQuery(e.target.value)}
                        placeholder="Search by name, mobile, email, service, or date…"
                        className="block h-10 w-full rounded-lg border border-slate-300 bg-surface py-2 pr-3 pl-9 text-sm text-navy"
                      />
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {["all", ...ENQUIRY_STATUSES].map((status) => (
                        <button
                          key={status}
                          type="button"
                          onClick={() => setStatusFilter(status)}
                          className={`rounded-full px-3.5 py-1.5 font-heading text-xs font-semibold uppercase transition-colors ${
                            statusFilter === status
                              ? "bg-brand-blue text-white"
                              : "border border-border-soft bg-white text-navy hover:bg-ice"
                          }`}
                        >
                          {status}
                        </button>
                      ))}
                    </div>
                  </div>

                  {filteredEnquiries.length === 0 ? (
                    <p className="rounded-2xl border border-border-soft bg-white p-10 text-center text-sm text-muted">
                      No enquiries match your current filter.
                    </p>
                  ) : (
                    <div className="space-y-4">
                      {filteredEnquiries.map((row) => (
                        <article
                          key={row.id}
                          className="rounded-2xl border border-border-soft bg-white p-5 shadow-xs sm:p-6"
                        >
                          <div className="flex flex-col gap-4 xl:flex-row xl:items-start xl:justify-between">
                            <div className="min-w-0 flex-1 space-y-2">
                              <div className="flex flex-wrap items-center gap-2.5">
                                <h2 className="font-heading text-lg font-bold text-navy">
                                  {row.name}
                                </h2>
                                <span
                                  className={`rounded-full border px-2.5 py-0.5 font-heading text-[11px] font-semibold uppercase ${STATUS_BADGE[row.status] ?? STATUS_BADGE.closed}`}
                                >
                                  {row.status}
                                </span>
                              </div>

                              <p className="text-sm text-muted">
                                <strong className="text-navy">{row.service}</strong> ·
                                Event date:{" "}
                                <strong className="text-navy">{row.event_date}</strong> ·
                                Received {formatDateTime(row.created_at)}
                              </p>

                              {/* Quick contact pills */}
                              <div className="flex flex-wrap gap-2 pt-1">
                                <a
                                  href={`tel:+91${row.mobile}`}
                                  className="inline-flex items-center gap-1.5 rounded-full border border-border-soft bg-surface px-3 py-1 text-xs font-semibold text-navy hover:border-brand-blue hover:text-brand-blue"
                                >
                                  <Phone className="h-3.5 w-3.5 text-brand-blue" aria-hidden="true" />
                                  {row.mobile}
                                </a>
                                <a
                                  href={buildWhatsAppUrl(
                                    `Hello ${row.name}, regarding your ${row.service} enquiry for ${row.event_date} at Jenny Digital Studio.`
                                  )}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-semibold text-[#128c4a] hover:bg-[#128c4a] hover:text-white"
                                >
                                  <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
                                  WhatsApp
                                </a>
                                {row.email && (
                                  <a
                                    href={`mailto:${row.email}`}
                                    className="inline-flex items-center gap-1.5 rounded-full border border-border-soft bg-surface px-3 py-1 text-xs font-semibold text-navy hover:border-brand-blue hover:text-brand-blue"
                                  >
                                    <Mail className="h-3.5 w-3.5 text-brand-blue" aria-hidden="true" />
                                    {row.email}
                                  </a>
                                )}
                              </div>

                              {row.message && (
                                <p className="rounded-xl bg-surface p-3.5 text-sm leading-relaxed text-ink">
                                  {row.message}
                                </p>
                              )}

                              {/* Editable internal admin note */}
                              <div className="flex flex-col gap-2 pt-2 sm:flex-row">
                                <input
                                  type="text"
                                  aria-label={`Internal note for ${row.name}`}
                                  value={noteDrafts[row.id] ?? ""}
                                  onChange={(e) =>
                                    setNoteDrafts((prev) => ({
                                      ...prev,
                                      [row.id]: e.target.value,
                                    }))
                                  }
                                  placeholder="Internal note (quote amount, follow-up, venue…)"
                                  className="block h-9 flex-1 rounded-lg border border-slate-300 px-3 text-xs text-navy"
                                />
                                <button
                                  type="button"
                                  disabled={savingNoteId === row.id}
                                  onClick={() => saveEnquiryNote(row.id)}
                                  className="inline-flex h-9 items-center justify-center gap-1.5 rounded-lg border border-border-soft bg-surface px-3 font-heading text-xs font-semibold text-navy hover:bg-ice disabled:opacity-60"
                                >
                                  <Save className="h-3.5 w-3.5" aria-hidden="true" />
                                  <span>{savingNoteId === row.id ? "Saving…" : "Save note"}</span>
                                </button>
                              </div>

                              <p className="text-[11px] text-muted">
                                Studio email:{" "}
                                {row.email_studio_sent ? "Sent" : "Not sent"}
                                {row.email
                                  ? ` · Customer email: ${row.email_customer_sent ? "Sent" : "Not sent"}`
                                  : ""}
                                {row.email_error ? ` · ${row.email_error}` : ""}
                              </p>
                            </div>

                            <div className="flex flex-wrap items-center gap-2 xl:w-44 xl:flex-col xl:items-stretch">
                              <select
                                aria-label={`Status for ${row.name}`}
                                value={row.status}
                                onChange={(e) =>
                                  updateEnquiry(row.id, { status: e.target.value })
                                }
                                className="h-9 rounded-lg border border-slate-300 bg-white px-3 font-heading text-xs font-semibold text-navy uppercase"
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
                                className="inline-flex h-9 items-center justify-center gap-1.5 rounded-lg border border-brand-blue px-3 font-heading text-xs font-semibold text-brand-blue hover:bg-brand-blue hover:text-white"
                              >
                                <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
                                <span>Book date</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => deleteEnquiry(row)}
                                className="inline-flex h-9 items-center justify-center gap-1.5 rounded-lg border border-red-200 px-3 font-heading text-xs font-semibold text-red-700 hover:bg-red-50"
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

              {/* ==================== PORTFOLIO TAB ==================== */}
              {tab === "gallery" && (
                <section className="space-y-6">
                  <form
                    onSubmit={handlePhotoUpload}
                    className="rounded-2xl border border-border-soft bg-white p-6 shadow-xs"
                  >
                    <h2 className="font-heading text-lg font-semibold text-navy">
                      Upload portfolio photo
                    </h2>
                    <div className="mt-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                      <div>
                        <label className="mb-1 block font-heading text-xs font-semibold text-navy uppercase">
                          Image file *
                        </label>
                        <input
                          type="file"
                          accept="image/jpeg,image/png,image/webp,image/avif"
                          required
                          onChange={(e) => setPhotoFile(e.target.files?.[0] ?? null)}
                          className="block w-full rounded-lg border border-slate-300 bg-white p-2 text-xs text-navy"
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
                          placeholder="e.g. Vadodara wedding ceremony"
                          className="block h-10 w-full rounded-lg border border-slate-300 px-3 text-sm text-navy"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block font-heading text-xs font-semibold text-navy uppercase">
                          Category
                        </label>
                        <select
                          value={photoCategory}
                          onChange={(e) => setPhotoCategory(e.target.value)}
                          className="block h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-navy capitalize"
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
                          className="block h-10 w-full rounded-lg border border-slate-300 px-3 text-sm text-navy"
                        />
                      </div>
                    </div>
                    <button
                      type="submit"
                      disabled={uploading}
                      className="studio-btn mt-4 inline-flex min-h-[42px] items-center gap-2 rounded-lg bg-brand-blue px-5 py-2 font-heading text-sm font-semibold text-white hover:bg-navy disabled:opacity-60"
                    >
                      {uploading ? (
                        <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                      ) : (
                        <Upload className="h-4 w-4" aria-hidden="true" />
                      )}
                      <span>{uploading ? "Uploading…" : "Upload & publish"}</span>
                    </button>
                  </form>

                  {photos.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {["all", ...GALLERY_DB_CATEGORIES].map((cat) => (
                        <button
                          key={cat}
                          type="button"
                          onClick={() => setGalleryFilter(cat)}
                          className={`rounded-full px-3.5 py-1.5 font-heading text-xs font-semibold capitalize ${
                            galleryFilter === cat
                              ? "bg-navy text-white"
                              : "border border-border-soft bg-white text-navy hover:bg-ice"
                          }`}
                        >
                          {cat}
                        </button>
                      ))}
                    </div>
                  )}

                  {filteredPhotos.length === 0 ? (
                    <p className="rounded-2xl border border-border-soft bg-white p-10 text-center text-sm text-muted">
                      No uploaded portfolio photos yet. Until you upload real
                      photos here, the public gallery displays placeholder frames.
                    </p>
                  ) : (
                    <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
                      {filteredPhotos.map((photo) => (
                        <div
                          key={photo.id}
                          className="overflow-hidden rounded-2xl border border-border-soft bg-white shadow-xs"
                        >
                          <div className="relative aspect-[4/3] w-full bg-surface">
                            <Image
                              src={photo.public_url}
                              alt={photo.alt_text || photo.title}
                              fill
                              sizes="(max-width: 640px) 100vw, (max-width: 1280px) 50vw, 33vw"
                              className="object-cover"
                            />
                            <span
                              className={`absolute top-2.5 left-2.5 rounded-full px-2.5 py-0.5 font-heading text-[10px] font-semibold uppercase ${
                                photo.is_published
                                  ? "bg-[#128c4a] text-white"
                                  : "bg-navy/80 text-white"
                              }`}
                            >
                              {photo.is_published ? "Live" : "Hidden"}
                            </span>
                          </div>
                          <div className="flex items-center justify-between gap-2 p-4">
                            <div className="min-w-0">
                              <p className="truncate font-heading text-sm font-semibold text-navy">
                                {photo.title}
                              </p>
                              <p className="text-xs text-muted capitalize">
                                {photo.category}
                                {photo.width && photo.height
                                  ? ` · ${photo.width}×${photo.height}`
                                  : ""}
                              </p>
                            </div>
                            <div className="flex shrink-0 items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => togglePhotoPublished(photo)}
                                aria-label={
                                  photo.is_published ? "Hide photo" : "Publish photo"
                                }
                                className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-border-soft text-navy hover:bg-ice"
                              >
                                {photo.is_published ? (
                                  <Eye className="h-4 w-4" aria-hidden="true" />
                                ) : (
                                  <EyeOff className="h-4 w-4" aria-hidden="true" />
                                )}
                              </button>
                              <button
                                type="button"
                                onClick={() => deletePhoto(photo)}
                                aria-label={`Delete ${photo.title}`}
                                className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-red-200 text-red-700 hover:bg-red-50"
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
                <section className="space-y-6">
                  <form
                    onSubmit={handleSavePost}
                    className="rounded-2xl border border-border-soft bg-white p-6 shadow-xs"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <h2 className="font-heading text-lg font-semibold text-navy">
                        {editingPostId ? "Edit blog post" : "New blog post"}
                      </h2>
                      {editingPostId && (
                        <button
                          type="button"
                          onClick={resetBlogForm}
                          className="font-heading text-xs font-semibold text-muted hover:text-navy"
                        >
                          Cancel edit
                        </button>
                      )}
                    </div>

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
                            if (!editingPostId && !postSlug) {
                              setPostSlug(slugify(e.target.value));
                            }
                          }}
                          className="block h-10 w-full rounded-lg border border-slate-300 px-3 text-sm text-navy"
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
                          className="block h-10 w-full rounded-lg border border-slate-300 px-3 text-sm text-navy"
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
                          className="block h-10 w-full rounded-lg border border-slate-300 px-3 text-sm text-navy"
                        />
                      </div>
                      <div className="flex items-end">
                        <label className="inline-flex min-h-[40px] cursor-pointer items-center gap-2 text-sm text-navy">
                          <input
                            type="checkbox"
                            checked={postPublished}
                            onChange={(e) => setPostPublished(e.target.checked)}
                          />
                          <span>Published on website</span>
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
                          className="block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-navy"
                        />
                      </div>
                      <div className="sm:col-span-2">
                        <label className="mb-1 block font-heading text-xs font-semibold text-navy uppercase">
                          Full text (optional)
                        </label>
                        <textarea
                          rows={4}
                          value={postContent}
                          onChange={(e) => setPostContent(e.target.value)}
                          className="block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-navy"
                        />
                      </div>
                    </div>
                    <button
                      type="submit"
                      disabled={savingPost}
                      className="studio-btn mt-4 inline-flex min-h-[42px] items-center gap-2 rounded-lg bg-brand-blue px-5 py-2 font-heading text-sm font-semibold text-white hover:bg-navy disabled:opacity-60"
                    >
                      {savingPost ? (
                        <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                      ) : (
                        <Save className="h-4 w-4" aria-hidden="true" />
                      )}
                      <span>{editingPostId ? "Update post" : "Save post"}</span>
                    </button>
                  </form>

                  <div className="space-y-3">
                    {posts.map((post) => (
                      <article
                        key={post.id}
                        className="flex flex-col gap-3 rounded-2xl border border-border-soft bg-white p-5 shadow-xs sm:flex-row sm:items-center sm:justify-between"
                      >
                        <div className="min-w-0">
                          <p className="font-heading text-xs font-semibold text-brand-blue uppercase">
                            {post.category} ·{" "}
                            {post.is_published ? "Published" : "Draft"}
                          </p>
                          <h3 className="mt-0.5 font-heading text-base font-semibold text-navy">
                            {post.title}
                          </h3>
                          <p className="mt-1 text-sm text-muted">{post.excerpt}</p>
                        </div>
                        <div className="flex shrink-0 flex-wrap items-center gap-2">
                          <button
                            type="button"
                            onClick={() => startEditPost(post)}
                            className="inline-flex items-center gap-1 rounded-lg border border-border-soft px-3 py-1.5 font-heading text-xs font-semibold text-navy hover:bg-ice"
                          >
                            <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Edit</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => togglePostPublished(post)}
                            className="rounded-lg border border-border-soft px-3 py-1.5 font-heading text-xs font-semibold text-navy hover:bg-ice"
                          >
                            {post.is_published ? "Unpublish" : "Publish"}
                          </button>
                          <button
                            type="button"
                            onClick={() => deletePost(post)}
                            className="rounded-lg border border-red-200 px-3 py-1.5 font-heading text-xs font-semibold text-red-700 hover:bg-red-50"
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
                        className="block h-10 rounded-lg border border-slate-300 px-3 text-sm text-navy"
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
                        className="block h-10 w-full rounded-lg border border-slate-300 px-3 text-sm text-navy"
                      />
                    </div>
                    <button
                      type="submit"
                      disabled={savingDate}
                      className="studio-btn inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-brand-blue px-5 font-heading text-sm font-semibold text-white hover:bg-navy disabled:opacity-60"
                    >
                      <Plus className="h-4 w-4" aria-hidden="true" />
                      <span>Mark booked</span>
                    </button>
                  </form>

                  <div className="grid gap-5 lg:grid-cols-2">
                    <div className="rounded-2xl border border-border-soft bg-white p-5 shadow-xs">
                      <h2 className="font-heading text-sm font-semibold text-navy uppercase">
                        Upcoming ({upcomingDatesList.length})
                      </h2>
                      {upcomingDatesList.length === 0 ? (
                        <p className="mt-4 text-sm text-muted">
                          No upcoming dates blocked.
                        </p>
                      ) : (
                        <ul className="mt-3 divide-y divide-border-soft">
                          {upcomingDatesList.map((row) => (
                            <li
                              key={row.id}
                              className="flex flex-wrap items-center justify-between gap-3 py-3"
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
                                onClick={() => deleteDate(row)}
                                className="inline-flex items-center gap-1 rounded-lg border border-red-200 px-3 py-1.5 font-heading text-xs font-semibold text-red-700 hover:bg-red-50"
                              >
                                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                                <span>Release</span>
                              </button>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>

                    <div className="rounded-2xl border border-border-soft bg-white p-5 shadow-xs">
                      <h2 className="font-heading text-sm font-semibold text-muted uppercase">
                        Past ({pastDatesList.length})
                      </h2>
                      {pastDatesList.length === 0 ? (
                        <p className="mt-4 text-sm text-muted">No past dates.</p>
                      ) : (
                        <ul className="mt-3 divide-y divide-border-soft">
                          {pastDatesList.map((row) => (
                            <li
                              key={row.id}
                              className="flex flex-wrap items-center justify-between gap-3 py-3 text-muted"
                            >
                              <div>
                                <p className="font-heading text-sm font-medium">
                                  {row.event_date}
                                </p>
                                {row.label && <p className="text-xs">{row.label}</p>}
                              </div>
                              <button
                                type="button"
                                onClick={() => deleteDate(row)}
                                className="text-xs font-semibold text-red-700 hover:underline"
                              >
                                Remove
                              </button>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  </div>
                </section>
              )}

              {/* ==================== ACCOUNTS TAB ==================== */}
              {tab === "users" && (
                <section className="rounded-2xl border border-border-soft bg-white p-6 shadow-xs">
                  <div className="mb-4">
                    <h2 className="font-heading text-lg font-semibold text-navy">
                      Signed-up accounts
                    </h2>
                    <p className="mt-1 text-xs text-muted">
                      Roles are read-only here for security. Only the project owner
                      can grant or revoke <code>admin</code> via{" "}
                      <code>ADMIN_EMAILS</code> or the Supabase SQL Editor.
                    </p>
                  </div>

                  {users.length === 0 ? (
                    <p className="text-sm text-muted">No accounts yet.</p>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full min-w-[520px] text-left text-sm">
                        <thead>
                          <tr className="border-b border-border-soft font-heading text-xs font-semibold text-muted uppercase">
                            <th className="py-2.5 pr-4">Name</th>
                            <th className="py-2.5 pr-4">Email</th>
                            <th className="py-2.5 pr-4">Role</th>
                            <th className="py-2.5">Joined</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-border-soft">
                          {users.map((u) => (
                            <tr key={u.id}>
                              <td className="py-3 pr-4 font-medium text-navy">
                                {u.full_name || "—"}
                              </td>
                              <td className="py-3 pr-4 break-all text-ink">
                                {u.email}
                              </td>
                              <td className="py-3 pr-4">
                                <span
                                  className={`rounded-full px-2.5 py-0.5 font-heading text-[11px] font-semibold uppercase ${
                                    u.role === "admin"
                                      ? "bg-navy text-white"
                                      : "bg-ice text-brand-blue"
                                  }`}
                                >
                                  {u.role}
                                </span>
                              </td>
                              <td className="py-3 text-xs text-muted">
                                {formatDateTime(u.created_at)}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </section>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
