"use client";

import { CheckCircle2, Loader2, MessageCircle, Send } from "lucide-react";
import { useState, type FormEvent } from "react";
import { BookedDatePicker } from "@/components/BookedDatePicker";
import { services } from "@/lib/services";
import { buildWhatsAppUrl } from "@/lib/site";

interface SubmittedState {
  referenceId: string;
  studioEmailSent: boolean;
  customerEmailSent: boolean;
  emailWarning: boolean;
  customerProvidedEmail: boolean;
  whatsappHref: string;
  name: string;
  service: string;
  eventDate: string;
}

export function EnquiryForm() {
  const [name, setName] = useState("");
  const [mobile, setMobile] = useState("");
  const [email, setEmail] = useState("");
  const [eventDate, setEventDate] = useState("");
  const [service, setService] = useState(services[0].title);
  const [message, setMessage] = useState("");
  // Honeypot field — stays empty for real visitors
  const [website, setWebsite] = useState("");
  const [formStartedAt, setFormStartedAt] = useState<number>(() => Date.now());

  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [submitted, setSubmitted] = useState<SubmittedState | null>(null);

  const todayIso = new Date().toLocaleDateString("en-CA");

  const buildCurrentWhatsAppUrl = (refCode?: string) => {
    const lines = [
      refCode ? `Enquiry Ref: #${refCode}` : null,
      `Name: ${name.trim()}`,
      `Mobile: ${mobile.trim()}`,
      email.trim() ? `Email: ${email.trim()}` : null,
      `Date: ${eventDate}`,
      `Service: ${service}`,
      `Message: ${message.trim()}`,
    ].filter(Boolean);

    return buildWhatsAppUrl(lines.join("\n"));
  };

  const handleWhatsAppFallback = () => {
    window.open(buildCurrentWhatsAppUrl(), "_blank", "noopener,noreferrer");
  };

  const handleReset = () => {
    setSubmitted(null);
    setName("");
    setMobile("");
    setEmail("");
    setEventDate("");
    setService(services[0].title);
    setMessage("");
    setWebsite("");
    setFormError(null);
    setFieldErrors({});
    setFormStartedAt(Date.now());
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!eventDate) {
      setFieldErrors({ eventDate: "Please choose an available event date." });
      setFormError("Please check the highlighted fields and try again.");
      return;
    }
    setSubmitting(true);
    setFormError(null);
    setFieldErrors({});

    try {
      const response = await fetch("/api/enquiry", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          mobile,
          email,
          eventDate,
          service,
          message,
          website,
          formStartedAt,
        }),
      });

      const payload = await response.json();

      if (!response.ok || !payload.ok) {
        setFormError(
          payload.error ?? "Something went wrong. Please try again or use WhatsApp."
        );
        if (payload.fieldErrors && typeof payload.fieldErrors === "object") {
          setFieldErrors(payload.fieldErrors);
        }
        return;
      }

      const shortRef = String(payload.referenceId ?? "SAVED")
        .slice(0, 8)
        .toUpperCase();

      setSubmitted({
        referenceId: shortRef,
        studioEmailSent: Boolean(payload.studioEmailSent),
        customerEmailSent: Boolean(payload.customerEmailSent),
        emailWarning: Boolean(payload.emailWarning),
        customerProvidedEmail: email.trim().length > 0,
        whatsappHref: buildCurrentWhatsAppUrl(shortRef),
        name: name.trim(),
        service,
        eventDate,
      });
    } catch {
      setFormError(
        "Unable to reach the server right now. Please try again or send your enquiry on WhatsApp."
      );
    } finally {
      setSubmitting(false);
    }
  };

  if (submitted) {
    return (
      <div
        role="status"
        className="rounded-xl border border-emerald-200 bg-white p-6 shadow-xs"
      >
        <div className="flex items-start gap-3">
          <CheckCircle2
            className="mt-0.5 h-6 w-6 shrink-0 text-[#128c4a]"
            aria-hidden="true"
          />
          <div>
            <h3 className="font-heading text-xl font-bold text-navy">
              Enquiry received — thank you, {submitted.name}!
            </h3>
            <p className="mt-1 text-sm text-muted">
              Reference: <strong className="text-navy">#{submitted.referenceId}</strong>{" "}
              · {submitted.service} on {submitted.eventDate}
            </p>
          </div>
        </div>

        <p className="mt-4 text-sm leading-relaxed text-ink">
          Your enquiry has been safely saved for the studio team.
          {submitted.customerProvidedEmail && submitted.customerEmailSent
            ? " A confirmation email has been sent to your inbox."
            : ""}
          {submitted.emailWarning
            ? " Email delivery is temporarily limited right now, so you can also tap below to share this reference directly on WhatsApp."
            : ""}
        </p>

        <div className="mt-6 flex flex-col gap-3 sm:flex-row">
          <a
            href={submitted.whatsappHref}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center gap-2 rounded-md bg-[#128c4a] px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#0f743d]"
          >
            <MessageCircle className="h-4 w-4" aria-hidden="true" />
            <span>Continue on WhatsApp</span>
          </a>
          <button
            type="button"
            onClick={handleReset}
            className="inline-flex items-center justify-center rounded-md border border-border-soft bg-white px-5 py-3 text-sm font-semibold text-navy hover:bg-ice hover:text-brand-blue"
          >
            Send another enquiry
          </button>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="max-w-lg space-y-5" noValidate={false}>
      {/* Hidden honeypot field — never visible or focusable for real users */}
      <div className="hidden" aria-hidden="true">
        <label htmlFor="enquiry-website">Website</label>
        <input
          id="enquiry-website"
          name="website"
          type="text"
          tabIndex={-1}
          autoComplete="off"
          value={website}
          onChange={(e) => setWebsite(e.target.value)}
        />
      </div>

      {formError && (
        <div
          role="alert"
          className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-900"
        >
          {formError}
        </div>
      )}

      <div>
        <label
          htmlFor="enquiry-name"
          className="mb-1.5 block text-sm font-semibold text-navy"
        >
          Name <span className="text-brand-blue">*</span>
        </label>
        <input
          id="enquiry-name"
          name="name"
          type="text"
          required
          minLength={2}
          maxLength={120}
          autoComplete="name"
          aria-invalid={Boolean(fieldErrors.name)}
          value={name}
          onChange={(e) => setName(e.target.value)}
          className="block w-full rounded-md border border-slate-300 bg-white px-3.5 py-2.5 text-base text-navy placeholder:text-slate-400 focus:border-brand-blue"
        />
        {fieldErrors.name && (
          <p className="mt-1 text-xs font-medium text-red-700">{fieldErrors.name}</p>
        )}
      </div>

      <div>
        <label
          htmlFor="enquiry-mobile"
          className="mb-1.5 block text-sm font-semibold text-navy"
        >
          Mobile number <span className="text-brand-blue">*</span>
        </label>
        <input
          id="enquiry-mobile"
          name="mobile"
          type="tel"
          inputMode="numeric"
          enterKeyHint="next"
          required
          autoComplete="tel"
          pattern="[6-9][0-9]{9}"
          title="Enter a valid 10-digit Indian mobile number"
          placeholder="10-digit mobile number"
          aria-invalid={Boolean(fieldErrors.mobile)}
          value={mobile}
          onChange={(e) => setMobile(e.target.value)}
          className="block min-h-[46px] w-full rounded-md border border-slate-300 bg-white px-3.5 py-2.5 text-base text-navy placeholder:text-slate-400 focus:border-brand-blue"
        />
        {fieldErrors.mobile && (
          <p className="mt-1 text-xs font-medium text-red-700">{fieldErrors.mobile}</p>
        )}
      </div>

      <div>
        <label
          htmlFor="enquiry-email"
          className="mb-1.5 block text-sm font-semibold text-navy"
        >
          Email address{" "}
          <span className="font-normal text-muted">(optional — for confirmation)</span>
        </label>
        <input
          id="enquiry-email"
          name="email"
          type="email"
          autoComplete="email"
          placeholder="you@example.com"
          aria-invalid={Boolean(fieldErrors.email)}
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="block w-full rounded-md border border-slate-300 bg-white px-3.5 py-2.5 text-base text-navy placeholder:text-slate-400 focus:border-brand-blue"
        />
        {fieldErrors.email && (
          <p className="mt-1 text-xs font-medium text-red-700">{fieldErrors.email}</p>
        )}
      </div>

      <div>
        <label
          htmlFor="enquiry-date"
          className="mb-1.5 block text-sm font-semibold text-navy"
        >
          Event date <span className="text-brand-blue">*</span>
        </label>
        <BookedDatePicker
          id="enquiry-date"
          value={eventDate}
          onChange={setEventDate}
          minDate={todayIso}
          invalid={Boolean(fieldErrors.eventDate)}
        />
        {fieldErrors.eventDate && (
          <p className="mt-1 text-xs font-medium text-red-700">
            {fieldErrors.eventDate}
          </p>
        )}
      </div>

      <div>
        <label
          htmlFor="enquiry-service"
          className="mb-1.5 block text-sm font-semibold text-navy"
        >
          Service
        </label>
        <select
          id="enquiry-service"
          name="service"
          aria-invalid={Boolean(fieldErrors.service)}
          value={service}
          onChange={(e) => setService(e.target.value)}
          className="block w-full rounded-md border border-slate-300 bg-white px-3.5 py-2.5 text-base text-navy focus:border-brand-blue"
        >
          {services.map((item) => (
            <option key={item.slug} value={item.title}>
              {item.title}
            </option>
          ))}
        </select>
        {fieldErrors.service && (
          <p className="mt-1 text-xs font-medium text-red-700">
            {fieldErrors.service}
          </p>
        )}
      </div>

      <div>
        <label
          htmlFor="enquiry-message"
          className="mb-1.5 block text-sm font-semibold text-navy"
        >
          Message
        </label>
        <textarea
          id="enquiry-message"
          name="message"
          rows={4}
          maxLength={2000}
          aria-invalid={Boolean(fieldErrors.message)}
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          className="block w-full rounded-md border border-slate-300 bg-white px-3.5 py-2.5 text-base text-navy placeholder:text-slate-400 focus:border-brand-blue"
        />
        {fieldErrors.message && (
          <p className="mt-1 text-xs font-medium text-red-700">
            {fieldErrors.message}
          </p>
        )}
      </div>

      <div className="flex flex-col gap-3 pt-1 sm:flex-row">
        <button
          type="submit"
          disabled={submitting}
          className="studio-btn inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-md bg-brand-blue px-6 py-3 text-base font-semibold text-white hover:bg-navy disabled:cursor-not-allowed disabled:opacity-70 sm:w-auto"
        >
          {submitting ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              <span>Sending…</span>
            </>
          ) : (
            <>
              <Send className="h-4 w-4" aria-hidden="true" />
              <span>Send enquiry</span>
            </>
          )}
        </button>

        <button
          type="button"
          onClick={handleWhatsAppFallback}
          className="studio-btn inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-md border border-[#128c4a] bg-white px-5 py-3 text-base font-semibold text-[#128c4a] hover:bg-[#128c4a] hover:text-white sm:w-auto"
        >
          <MessageCircle className="h-4 w-4" aria-hidden="true" />
          <span>Send on WhatsApp</span>
        </button>
      </div>

      <p className="text-xs leading-relaxed text-muted">
        Your enquiry is saved securely for the studio team. If you add an email
        address, we will send you a confirmation copy. You can also send your
        message directly on WhatsApp.
      </p>
    </form>
  );
}
