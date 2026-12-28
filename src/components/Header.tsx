"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BookOpen,
  CalendarCheck,
  Camera,
  ChevronRight,
  Home,
  Images,
  Info,
  Instagram,
  LogIn,
  Mail,
  MapPin,
  Menu,
  Phone,
  ShieldCheck,
  UserCircle2,
  X,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { type AuthMode } from "@/components/AuthForm";
import { AuthModal } from "@/components/AuthModal";
import { ScrollProgress } from "@/components/ScrollProgress";
import { siteConfig } from "@/lib/site";

interface HeaderUser {
  id: string;
  email: string;
  role: "customer" | "admin";
}

const navIcons: Record<string, typeof Home> = {
  "/": Home,
  "/about": Info,
  "/services": Camera,
  "/gallery": Images,
  "/blog": BookOpen,
  "/booking": CalendarCheck,
  "/contact": Mail,
};

export function Header() {
  const pathname = usePathname();
  const [openPath, setOpenPath] = useState<string | null>(null);
  const [authModalOpenPath, setAuthModalOpenPath] = useState<string | null>(null);
  const [authMode, setAuthMode] = useState<AuthMode>("login");
  const [user, setUser] = useState<HeaderUser | null>(null);
  const signInButtonRef = useRef<HTMLButtonElement | null>(null);
  const menuButtonRef = useRef<HTMLButtonElement | null>(null);
  const closeMenuButtonRef = useRef<HTMLButtonElement | null>(null);

  const menuOpen = openPath === pathname;
  const authModalOpen = authModalOpenPath === pathname;

  useEffect(() => {
    let active = true;
    fetch("/api/auth/me", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : { user: null }))
      .then((data: { user?: HeaderUser | null }) => {
        if (active) setUser(data.user ?? null);
      })
      .catch(() => {
        if (active) setUser(null);
      });
    return () => {
      active = false;
    };
  }, [pathname]);

  const openAuthModal = (mode: AuthMode) => {
    setAuthMode(mode);
    setOpenPath(null);
    setAuthModalOpenPath(pathname);
  };

  const closeMenu = () => {
    setOpenPath(null);
    requestAnimationFrame(() => menuButtonRef.current?.focus());
  };

  useEffect(() => {
    if (!menuOpen) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeMenuButtonRef.current?.focus();

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpenPath(null);
        requestAnimationFrame(() => menuButtonRef.current?.focus());
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [menuOpen]);

  return (
    <>
      <header className="sticky top-0 z-40 border-b border-border-soft bg-paper/95 pt-[env(safe-area-inset-top)] backdrop-blur-sm">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-2 px-3 py-2.5 sm:gap-4 sm:px-6 sm:py-3">
          <Link
            href="/"
            className="inline-flex min-w-0 shrink items-center rounded py-0.5"
            aria-label={`${siteConfig.name} — Home`}
          >
            <Image
              src="/images/logo.png"
              alt={siteConfig.name}
              width={220}
              height={52}
              priority
              className="h-8 w-auto max-w-[148px] object-contain mix-blend-multiply sm:h-10 sm:max-w-none xl:h-11"
            />
          </Link>

          {/* Compact mobile / tablet controls */}
          <div className="flex shrink-0 items-center gap-2 xl:hidden">
            {user ? (
              <Link
                href={user.role === "admin" ? "/admin" : "/account"}
                className="studio-btn inline-flex min-h-[42px] items-center gap-1.5 rounded-full bg-navy px-3.5 py-2 text-sm font-semibold whitespace-nowrap text-white shadow-xs hover:bg-brand-blue sm:px-4"
              >
                {user.role === "admin" ? (
                  <ShieldCheck className="h-4 w-4 shrink-0 text-brand-sky" aria-hidden="true" />
                ) : (
                  <UserCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                )}
                <span>{user.role === "admin" ? "Admin" : "Account"}</span>
              </Link>
            ) : (
              <button
                type="button"
                onClick={() => openAuthModal("login")}
                className="studio-btn inline-flex min-h-[42px] items-center gap-1.5 rounded-full bg-brand-blue px-3.5 py-2 text-sm font-semibold whitespace-nowrap text-white shadow-xs hover:bg-navy sm:px-4"
              >
                <LogIn className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>Log in</span>
              </button>
            )}

            <button
              ref={menuButtonRef}
              type="button"
              onClick={() =>
                setOpenPath((prev) => (prev === pathname ? null : pathname))
              }
              aria-expanded={menuOpen}
              aria-controls="primary-navigation"
              aria-label={menuOpen ? "Close navigation menu" : "Open navigation menu"}
              className="studio-btn inline-flex min-h-[42px] min-w-[42px] items-center justify-center gap-1.5 rounded-full border border-border-soft bg-surface px-2.5 py-2 text-sm font-semibold whitespace-nowrap text-navy hover:bg-ice sm:px-3.5"
            >
              <Menu className="h-5 w-5 shrink-0" aria-hidden="true" />
              <span className="hidden sm:inline">Menu</span>
            </button>
          </div>

          {/* Full single-line desktop navigation (1280px+) */}
          <div className="hidden shrink-0 items-center gap-2 xl:flex">
            <nav aria-label="Primary" className="flex items-center gap-1">
              {siteConfig.navLinks.map((link) => {
                const isActive =
                  link.href === "/"
                    ? pathname === "/"
                    : pathname.startsWith(link.href);
                return (
                  <Link
                    key={link.href}
                    href={link.href}
                    aria-current={isActive ? "page" : undefined}
                    className={`rounded-md px-3 py-2 text-sm font-medium whitespace-nowrap transition-colors ${
                      isActive
                        ? "bg-ice font-semibold text-brand-blue"
                        : "text-navy hover:bg-surface hover:text-brand-blue"
                    }`}
                  >
                    {link.label}
                  </Link>
                );
              })}
            </nav>

            {user ? (
              <div className="ml-2 flex items-center gap-2">
                {user.role === "admin" && (
                  <Link
                    href="/admin"
                    className="studio-btn inline-flex min-h-[42px] shrink-0 items-center gap-1.5 rounded-md bg-navy px-4 py-2 text-sm font-semibold whitespace-nowrap text-white hover:bg-brand-blue"
                  >
                    <ShieldCheck className="h-4 w-4 text-brand-sky" aria-hidden="true" />
                    <span>Admin</span>
                  </Link>
                )}
                <Link
                  href="/account"
                  className="studio-btn inline-flex min-h-[42px] shrink-0 items-center gap-1.5 rounded-md border border-border-soft bg-white px-3.5 py-2 text-sm font-semibold whitespace-nowrap text-navy hover:bg-ice hover:text-brand-blue"
                >
                  <UserCircle2 className="h-4 w-4 text-brand-blue" aria-hidden="true" />
                  <span>Account</span>
                </Link>
              </div>
            ) : (
              <button
                ref={signInButtonRef}
                type="button"
                onClick={() => openAuthModal("login")}
                className="studio-btn ml-2 inline-flex min-h-[42px] shrink-0 items-center gap-1.5 rounded-md bg-brand-blue px-4 py-2 text-sm font-semibold whitespace-nowrap text-white hover:bg-navy"
              >
                <LogIn className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>Log in</span>
              </button>
            )}
          </div>
        </div>
        <ScrollProgress />
      </header>

      {/* Slide-over mobile / tablet drawer sheet */}
      {menuOpen && (
        <div
          className="fixed inset-0 z-50 flex justify-end xl:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Site navigation"
        >
          <div
            aria-hidden="true"
            onClick={closeMenu}
            className="animate-studio-backdrop fixed inset-0 bg-navy/55 backdrop-blur-[2px]"
          />

          <nav
            id="primary-navigation"
            aria-label="Mobile navigation"
            className="animate-studio-sheet relative flex h-dvh w-[86vw] max-w-[340px] flex-col border-t-4 border-t-brand-sky bg-white shadow-2xl"
          >
            <div className="flex items-center justify-between gap-3 border-b border-border-soft px-5 pt-[max(1rem,env(safe-area-inset-top))] pb-3.5">
              <Image
                src="/images/logo.png"
                alt={siteConfig.name}
                width={150}
                height={36}
                className="h-7 w-auto object-contain mix-blend-multiply"
              />
              <button
                ref={closeMenuButtonRef}
                type="button"
                onClick={closeMenu}
                aria-label="Close navigation menu"
                className="studio-btn inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-surface text-navy hover:bg-ice hover:text-brand-blue"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto px-3 py-4">
              <ul className="space-y-1">
                {siteConfig.navLinks.map((link, index) => {
                  const isActive =
                    link.href === "/"
                      ? pathname === "/"
                      : pathname.startsWith(link.href);
                  const Icon = navIcons[link.href] ?? Home;

                  return (
                    <li
                      key={link.href}
                      style={{ animationDelay: `${index * 32}ms` }}
                      className="animate-studio-rise"
                    >
                      <Link
                        href={link.href}
                        aria-current={isActive ? "page" : undefined}
                        onClick={() => setOpenPath(null)}
                        className={`group relative flex min-h-[48px] items-center justify-between gap-3 rounded-xl px-3.5 py-2.5 text-[15px] font-medium transition-colors ${
                          isActive
                            ? "bg-ice font-semibold text-brand-blue"
                            : "text-navy hover:bg-surface hover:text-brand-blue"
                        }`}
                      >
                        {isActive && (
                          <span
                            aria-hidden="true"
                            className="absolute top-2.5 bottom-2.5 left-0 w-1 rounded-r-full bg-brand-sky"
                          />
                        )}
                        <span className="flex items-center gap-3">
                          <span
                            className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg transition-colors ${
                              isActive
                                ? "bg-brand-blue text-white"
                                : "bg-surface text-brand-blue group-hover:bg-ice"
                            }`}
                          >
                            <Icon className="h-4 w-4" aria-hidden="true" />
                          </span>
                          <span>{link.label}</span>
                        </span>
                        <ChevronRight
                          className={`h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5 ${
                            isActive ? "text-brand-blue" : "text-slate-400"
                          }`}
                          aria-hidden="true"
                        />
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>

            <div className="border-t border-border-soft bg-surface px-4 pt-4 pb-[max(1.25rem,env(safe-area-inset-bottom))]">
              {user ? (
                <div className="grid grid-cols-1 gap-2">
                  {user.role === "admin" && (
                    <Link
                      href="/admin"
                      onClick={() => setOpenPath(null)}
                      className="studio-btn flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-navy px-4 py-2.5 text-sm font-semibold text-white hover:bg-brand-blue"
                    >
                      <ShieldCheck className="h-4 w-4 text-brand-sky" aria-hidden="true" />
                      <span>Open Admin Panel</span>
                    </Link>
                  )}
                  <Link
                    href="/account"
                    onClick={() => setOpenPath(null)}
                    className="studio-btn flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-border-soft bg-white px-4 py-2.5 text-sm font-semibold text-navy hover:bg-ice hover:text-brand-blue"
                  >
                    <UserCircle2 className="h-4 w-4 text-brand-blue" aria-hidden="true" />
                    <span>My Account</span>
                  </Link>
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => openAuthModal("login")}
                    className="studio-btn min-h-[44px] rounded-xl bg-brand-blue px-4 py-2.5 text-center text-sm font-semibold text-white shadow-xs hover:bg-navy"
                  >
                    Log in
                  </button>
                  <button
                    type="button"
                    onClick={() => openAuthModal("signup")}
                    className="studio-btn min-h-[44px] rounded-xl border border-border-soft bg-white px-4 py-2.5 text-center text-sm font-semibold text-navy hover:bg-ice hover:text-brand-blue"
                  >
                    Sign up
                  </button>
                </div>
              )}

              <div className="mt-3.5 grid grid-cols-3 gap-2">
                <a
                  href={siteConfig.phoneHref}
                  className="flex min-h-[40px] flex-col items-center justify-center gap-0.5 rounded-lg border border-border-soft bg-white px-2 py-2 text-[11px] font-semibold text-navy transition-colors hover:border-brand-sky hover:text-brand-blue"
                >
                  <Phone className="h-4 w-4 text-brand-blue" aria-hidden="true" />
                  <span>Call</span>
                </a>
                <a
                  href={siteConfig.mapsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex min-h-[40px] flex-col items-center justify-center gap-0.5 rounded-lg border border-border-soft bg-white px-2 py-2 text-[11px] font-semibold text-navy transition-colors hover:border-brand-sky hover:text-brand-blue"
                >
                  <MapPin className="h-4 w-4 text-brand-blue" aria-hidden="true" />
                  <span>Map</span>
                </a>
                <a
                  href={siteConfig.instagramUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex min-h-[40px] flex-col items-center justify-center gap-0.5 rounded-lg border border-border-soft bg-white px-2 py-2 text-[11px] font-semibold text-navy transition-colors hover:border-brand-sky hover:text-brand-blue"
                >
                  <Instagram className="h-4 w-4 text-brand-blue" aria-hidden="true" />
                  <span>Insta</span>
                </a>
              </div>
            </div>
          </nav>
        </div>
      )}

      <AuthModal
        open={authModalOpen}
        mode={authMode}
        onModeChange={setAuthMode}
        onClose={() => setAuthModalOpenPath(null)}
        triggerRef={signInButtonRef}
      />
    </>
  );
}
