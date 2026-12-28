"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { AlertCircle, ArrowLeft, CheckCircle2, KeyRound, Loader2, Mail, RefreshCw } from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";

export type AuthMode = "login" | "signup";

interface AuthFormProps {
  mode: AuthMode;
  onModeChange?: (mode: AuthMode) => void;
  variant?: "modal" | "page";
  nextPath?: string;
  initialError?: string | null;
  onAuthenticated?: () => void;
}

const RESEND_COOLDOWN_SECONDS = 60;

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

function safeNext(raw?: string): string {
  if (!raw || !raw.startsWith("/") || raw.startsWith("//")) return "/account";
  return raw;
}

function mapOtpSendError(message: string): string {
  const lower = message.toLowerCase();
  if (lower.includes("rate limit") || lower.includes("security purposes")) {
    return "Please wait a minute before requesting another code.";
  }
  if (lower.includes("invalid") && lower.includes("email")) {
    return "Please enter a valid email address.";
  }
  if (lower.includes("error sending")) {
    return "Could not send the email code right now. Verify Resend SMTP is configured in Supabase Auth settings, or use Google sign-in.";
  }
  return message;
}

function mapOtpVerifyError(message: string): string {
  const lower = message.toLowerCase();
  if (lower.includes("expired")) {
    return "That code has expired. Tap “Resend code” below to get a fresh one.";
  }
  if (lower.includes("invalid") || lower.includes("token")) {
    return "That code doesn’t match. Double-check the email and try again.";
  }
  return message;
}

export function AuthForm({
  mode,
  onModeChange,
  variant = "page",
  nextPath,
  initialError = null,
  onAuthenticated,
}: AuthFormProps) {
  const router = useRouter();
  const targetNext = safeNext(nextPath);

  const [step, setStep] = useState<"email" | "code">("email");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [otpCode, setOtpCode] = useState("");
  const [cooldown, setCooldown] = useState(0);
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [error, setError] = useState<string | null>(
    initialError === "oauth_failed"
      ? "Google sign-in could not be completed. Please try again or use an email code."
      : initialError
  );
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const isSignup = mode === "signup";
  const isModal = variant === "modal";

  // Resend cooldown countdown timer
  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = window.setInterval(() => {
      setCooldown((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [cooldown]);

  const handleModeSwitch = (nextMode: AuthMode) => {
    setError(null);
    setStatusMessage(null);
    setStep("email");
    setOtpCode("");
    onModeChange?.(nextMode);
  };

  const sendOtpCode = async () => {
    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(cleanEmail)) {
      setError("Please enter a valid email address.");
      return;
    }

    setLoading(true);
    setError(null);
    setStatusMessage(null);

    try {
      const supabase = getSupabaseBrowserClient();
      const { error: sendError } = await supabase.auth.signInWithOtp({
        email: cleanEmail,
        options: {
          shouldCreateUser: true,
          data: isSignup && name.trim() ? { full_name: name.trim() } : undefined,
        },
      });

      if (sendError) {
        setError(mapOtpSendError(sendError.message));
        return;
      }

      setEmail(cleanEmail);
      setStep("code");
      setOtpCode("");
      setCooldown(RESEND_COOLDOWN_SECONDS);
      setStatusMessage(
        `We sent a one-time verification code to ${cleanEmail}. Check your inbox (and spam folder).`
      );
    } catch (err) {
      setError(
        err instanceof Error
          ? mapOtpSendError(err.message)
          : "Could not send code right now. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  const handleEmailSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    await sendOtpCode();
  };

  const handleVerifySubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const cleanedToken = otpCode.replace(/\s+/g, "");
    if (!/^\d{6,8}$/.test(cleanedToken)) {
      setError("Enter the numeric code from your email (6 to 8 digits).");
      return;
    }

    setLoading(true);
    setError(null);
    setStatusMessage(null);

    try {
      const supabase = getSupabaseBrowserClient();
      const { error: verifyError } = await supabase.auth.verifyOtp({
        email: email.trim().toLowerCase(),
        token: cleanedToken,
        type: "email",
      });

      if (verifyError) {
        setError(mapOtpVerifyError(verifyError.message));
        return;
      }

      onAuthenticated?.();
      router.push(targetNext);
      router.refresh();
    } catch (err) {
      setError(
        err instanceof Error
          ? mapOtpVerifyError(err.message)
          : "Verification failed. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleClick = async () => {
    setGoogleLoading(true);
    setError(null);
    setStatusMessage(null);

    try {
      const supabase = getSupabaseBrowserClient();
      const callbackUrl = `${window.location.origin}/auth/callback?next=${encodeURIComponent(
        targetNext
      )}`;
      const { error: oauthError } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo: callbackUrl,
        },
      });

      if (oauthError) {
        setError(
          oauthError.message.toLowerCase().includes("provider is not enabled")
            ? "Google sign-in is not yet enabled in Supabase Auth. Please enable Google under Authentication → Providers, or log in with an email code."
            : oauthError.message
        );
        setGoogleLoading(false);
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not start Google sign-in."
      );
      setGoogleLoading(false);
    }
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
            href={nextPath ? `/login?next=${encodeURIComponent(targetNext)}` : "/login"}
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
            href={nextPath ? `/signup?next=${encodeURIComponent(targetNext)}` : "/signup"}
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

      {step === "email" ? (
        <div key={`${mode}-email`} className="animate-studio-fade">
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

          <button
            type="button"
            disabled={googleLoading || loading}
            onClick={handleGoogleClick}
            className="studio-btn inline-flex h-11 w-full items-center justify-center gap-3 rounded-lg border border-slate-300 bg-white px-4 text-sm font-semibold text-navy shadow-xs hover:border-slate-400 hover:bg-surface disabled:cursor-not-allowed disabled:opacity-70"
          >
            {googleLoading ? (
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            ) : (
              <GoogleIcon />
            )}
            <span>
              {isSignup ? "Sign up with Google" : "Continue with Google"}
            </span>
          </button>

          <div className="my-5 flex items-center gap-3" aria-hidden="true">
            <span className="h-px flex-1 bg-border-soft" />
            <span className="text-[11px] font-semibold tracking-wider text-muted uppercase">
              or email code
            </span>
            <span className="h-px flex-1 bg-border-soft" />
          </div>

          <form onSubmit={handleEmailSubmit} className="space-y-4">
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
              disabled={loading || googleLoading}
              className="studio-btn inline-flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-brand-blue px-4 text-sm font-semibold text-white shadow-xs hover:bg-navy disabled:cursor-not-allowed disabled:opacity-70"
            >
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  <span>Sending code…</span>
                </>
              ) : (
                <>
                  <Mail className="h-4 w-4" aria-hidden="true" />
                  <span>{isSignup ? "Send sign-up code" : "Send login code"}</span>
                </>
              )}
            </button>
          </form>
        </div>
      ) : (
        <div key="otp-code" className="animate-studio-fade">
          <div className="mb-5 text-center">
            <span className="mx-auto mb-3 inline-flex h-11 w-11 items-center justify-center rounded-full bg-ice text-brand-blue">
              <KeyRound className="h-5 w-5" aria-hidden="true" />
            </span>
            <h2
              id={isModal ? "auth-modal-title" : undefined}
              className="font-heading text-2xl font-bold tracking-tight text-navy"
            >
              Enter your code
            </h2>
            <p className="mt-1.5 text-sm leading-relaxed text-muted">
              Sent to <strong className="text-navy">{email}</strong>
            </p>
          </div>

          <form onSubmit={handleVerifySubmit} className="space-y-4">
            <div>
              <label
                htmlFor={`${variant}-auth-otp`}
                className="mb-1.5 block text-sm font-semibold text-navy"
              >
                Verification code
              </label>
              <input
                id={`${variant}-auth-otp`}
                name="token"
                type="text"
                inputMode="numeric"
                autoComplete="one-time-code"
                required
                maxLength={8}
                placeholder="123456"
                value={otpCode}
                onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, ""))}
                className="block h-12 w-full rounded-lg border border-slate-300 bg-white px-4 text-center font-heading text-2xl font-semibold tracking-[0.35em] text-navy placeholder:text-slate-300 focus:border-brand-blue"
              />
            </div>

            <button
              type="submit"
              disabled={loading || otpCode.length < 6}
              className="studio-btn inline-flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-brand-blue px-4 text-sm font-semibold text-white shadow-xs hover:bg-navy disabled:cursor-not-allowed disabled:opacity-70"
            >
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  <span>Verifying…</span>
                </>
              ) : (
                <span>Verify and continue</span>
              )}
            </button>
          </form>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-2 text-xs">
            <button
              type="button"
              onClick={() => {
                setStep("email");
                setOtpCode("");
                setError(null);
                setStatusMessage(null);
              }}
              className="inline-flex items-center gap-1 font-semibold text-muted hover:text-navy"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Change email</span>
            </button>

            <button
              type="button"
              disabled={cooldown > 0 || loading}
              onClick={sendOtpCode}
              className="inline-flex items-center gap-1.5 font-semibold text-brand-blue hover:text-navy disabled:cursor-not-allowed disabled:text-muted"
            >
              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>
                {cooldown > 0 ? `Resend code in ${cooldown}s` : "Resend code"}
              </span>
            </button>
          </div>
        </div>
      )}

      {statusMessage && (
        <div
          role="status"
          className="mt-4 flex items-start gap-2.5 rounded-lg border border-emerald-200 bg-emerald-50 p-3.5 text-xs leading-relaxed text-emerald-950"
        >
          <CheckCircle2
            className="mt-0.5 h-4 w-4 shrink-0 text-[#128c4a]"
            aria-hidden="true"
          />
          <p>{statusMessage}</p>
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="mt-4 flex items-start gap-2.5 rounded-lg border border-red-200 bg-red-50 p-3.5 text-xs leading-relaxed text-red-900"
        >
          <AlertCircle
            className="mt-0.5 h-4 w-4 shrink-0 text-red-700"
            aria-hidden="true"
          />
          <p>{error}</p>
        </div>
      )}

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
