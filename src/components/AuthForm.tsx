"use client";

import Link from "next/link";
import { Info, Mail } from "lucide-react";
import { useState, type FormEvent } from "react";

export type AuthMode = "login" | "signup";

interface AuthFormProps {
  mode: AuthMode;
  onModeChange?: (mode: AuthMode) => void;
  variant?: "modal" | "page";
}

function GoogleIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      width="18"
      height="18"
      aria-hidden="true"
      className="shrink-0"
    >
      <path
        fill="#4285F4"
        d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47a5.53 5.53 0 0 1-2.4 3.63v3h3.88c2.27-2.09 3.54-5.17 3.54-8.87Z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.09A12 12 0 0 0 12 24Z"
      />
      <path
        fill="#FBBC05"
        d="M5.28 14.29a7.17 7.17 0 0 1 0-4.58V6.62H1.29a12 12 0 0 0 0 10.76l3.99-3.09Z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.29 6.62l3.99 3.09c.95-2.85 3.6-4.96 6.72-4.96Z"
      />
    </svg>
  );
}

export function AuthForm({
  mode,
  onModeChange,
  variant = "page",
}: AuthFormProps) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [notice, setNotice] = useState<string | null>(null);

  const isSignup = mode === "signup";
  const isModal = variant === "modal";

  const handleModeSwitch = (nextMode: AuthMode) => {
    setNotice(null);
    onModeChange?.(nextMode);
  };

  const handleGoogleClick = () => {
    setNotice(
      "Google sign-in is ready in the interface and will be activated once Supabase Auth & Google OAuth credentials are connected in Phase 3."
    );
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setNotice(
      "Passwordless email login codes (sent via Resend SMTP) will be connected to Supabase Auth in Phase 3. No email was sent and no data was stored."
    );
  };

  return (
    <div className="w-full">
      {/* Mode switcher tabs */}
      {isModal ? (
        <div
          role="tablist"
          aria-label="Choose login or sign up"
          className="mb-6 grid grid-cols-2 gap-1 rounded-lg border border-border-soft bg-surface p-1"
        >
          <button
            type="button"
            role="tab"
            aria-selected={!isSignup}
            onClick={() => handleModeSwitch("login")}
            className={`rounded-md px-3 py-2 text-sm font-semibold transition-colors ${
              !isSignup
                ? "bg-white text-navy shadow-sm ring-1 ring-border-soft"
                : "text-muted hover:text-navy"
            }`}
          >
            Log in
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={isSignup}
            onClick={() => handleModeSwitch("signup")}
            className={`rounded-md px-3 py-2 text-sm font-semibold transition-colors ${
              isSignup
                ? "bg-white text-navy shadow-sm ring-1 ring-border-soft"
                : "text-muted hover:text-navy"
            }`}
          >
            Sign up
          </button>
        </div>
      ) : (
        <div className="mb-6 grid grid-cols-2 gap-1 rounded-lg border border-border-soft bg-surface p-1">
          <Link
            href="/login"
            aria-current={!isSignup ? "page" : undefined}
            className={`rounded-md px-3 py-2 text-center text-sm font-semibold transition-colors ${
              !isSignup
                ? "bg-white text-navy shadow-sm ring-1 ring-border-soft"
                : "text-muted hover:text-navy"
            }`}
          >
            Log in
          </Link>
          <Link
            href="/signup"
            aria-current={isSignup ? "page" : undefined}
            className={`rounded-md px-3 py-2 text-center text-sm font-semibold transition-colors ${
              isSignup
                ? "bg-white text-navy shadow-sm ring-1 ring-border-soft"
                : "text-muted hover:text-navy"
            }`}
          >
            Sign up
          </Link>
        </div>
      )}

      <div key={mode} className="animate-studio-fade">
        {/* Heading */}
        <div className="mb-6 text-center">
          <h2
            id={isModal ? "auth-modal-title" : undefined}
            className="font-heading text-2xl font-bold tracking-tight text-navy"
          >
            {isSignup ? "Create your account" : "Welcome back"}
          </h2>
          <p className="mt-1.5 text-sm leading-relaxed text-muted">
            {isSignup
              ? "Use Google or a one-time email code to access your private galleries."
              : "Log in with Google or a one-time email code — no password needed."}
          </p>
        </div>

        {/* Continue with Google */}
        <button
          type="button"
          onClick={handleGoogleClick}
          className="studio-btn inline-flex h-11 w-full items-center justify-center gap-3 rounded-lg border border-slate-300 bg-white px-4 text-sm font-semibold text-navy shadow-xs hover:border-slate-400 hover:bg-surface"
        >
          <GoogleIcon />
          <span>{isSignup ? "Sign up with Google" : "Continue with Google"}</span>
        </button>

        {/* Divider */}
        <div className="my-5 flex items-center gap-3" aria-hidden="true">
          <span className="h-px flex-1 bg-border-soft" />
          <span className="text-[11px] font-semibold tracking-wider text-muted uppercase">
            or email code
          </span>
          <span className="h-px flex-1 bg-border-soft" />
        </div>

        {/* Passwordless Email OTP form */}
        <form onSubmit={handleSubmit} className="space-y-4">
          {isSignup && (
            <div>
              <label
                htmlFor={`${variant}-auth-name`}
                className="mb-1.5 block text-sm font-semibold text-navy"
              >
                Full name
              </label>
              <input
                id={`${variant}-auth-name`}
                name="name"
                type="text"
                autoComplete="name"
                placeholder="Your name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="block h-11 w-full rounded-lg border border-slate-300 bg-white px-3.5 text-base text-navy placeholder:text-slate-400 transition-colors focus:border-brand-blue"
              />
            </div>
          )}

          <div>
            <label
              htmlFor={`${variant}-auth-email`}
              className="mb-1.5 block text-sm font-semibold text-navy"
            >
              Email address <span className="text-brand-blue">*</span>
            </label>
            <input
              id={`${variant}-auth-email`}
              name="email"
              type="email"
              required
              autoComplete="email"
              placeholder="you@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="block h-11 w-full rounded-lg border border-slate-300 bg-white px-3.5 text-base text-navy placeholder:text-slate-400 transition-colors focus:border-brand-blue"
            />
          </div>

          <button
            type="submit"
            className="studio-btn inline-flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-brand-blue px-4 text-sm font-semibold text-white shadow-xs hover:bg-navy"
          >
            <Mail className="h-4 w-4" aria-hidden="true" />
            <span>{isSignup ? "Send sign-up code" : "Send login code"}</span>
          </button>
        </form>
      </div>

      {/* Honest preview notice when interacted with */}
      {notice && (
        <div
          role="status"
          className="mt-4 flex items-start gap-2.5 rounded-lg border border-brand-sky/50 bg-ice p-3.5 text-xs leading-relaxed text-navy"
        >
          <Info
            className="mt-0.5 h-4 w-4 shrink-0 text-brand-blue"
            aria-hidden="true"
          />
          <p>{notice}</p>
        </div>
      )}

      {/* Subtle footer helper */}
      <div className="mt-6 border-t border-border-soft pt-4 text-center text-xs leading-relaxed text-muted">
        <p>
          We use one-time email codes — no passwords are stored.{" "}
          <Link
            href="/privacy"
            className="font-medium text-brand-blue underline underline-offset-2 hover:text-navy"
          >
            Privacy policy
          </Link>
        </p>

        {isModal ? (
          <p className="mt-2">
            Prefer a full page?{" "}
            <Link
              href={isSignup ? "/signup" : "/login"}
              className="font-semibold text-brand-blue underline underline-offset-2 hover:text-navy"
            >
              Open {isSignup ? "sign-up" : "login"} page
            </Link>
          </p>
        ) : (
          <p className="mt-2 text-sm">
            {isSignup ? "Already have an account? " : "New to Jenny Digital Studio? "}
            <Link
              href={isSignup ? "/login" : "/signup"}
              className="font-semibold text-brand-blue underline-offset-4 hover:text-navy hover:underline"
            >
              {isSignup ? "Log in" : "Create an account"}
            </Link>
          </p>
        )}
      </div>
    </div>
  );
}
