"use client";

import { useEffect, useRef, useState } from "react";
import { Check, Copy, RotateCcw } from "lucide-react";
import { toast } from "sonner";
import { ArrowButton } from "@/components/signature/ArrowButton";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { CONTACT_AREAS, CONTACT_TOPICS } from "@/lib/about";
import { cn } from "@/lib/utils";

const DRAFT_KEY = "pof-contact-draft";
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

interface FormErrors {
  name?: string;
  email?: string;
  customTopic?: string;
  customArea?: string;
  message?: string;
}

export function ContactForm() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [topic, setTopic] = useState("");
  const [customTopic, setCustomTopic] = useState("");
  const [area, setArea] = useState("");
  const [customArea, setCustomArea] = useState("");
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");

  const [errors, setErrors] = useState<FormErrors>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [isSent, setIsSent] = useState(false);
  const [copied, setCopied] = useState(false);
  const [lockedHeight, setLockedHeight] = useState<number | null>(null);
  const formRef = useRef<HTMLFormElement>(null);
  const draftLoadedRef = useRef(false);

  // Load saved draft from localStorage on mount
  useEffect(() => {
    try {
      const raw = localStorage.getItem(DRAFT_KEY);
      if (raw) {
        const draft = JSON.parse(raw) as Record<string, string>;
        if (draft.name) setName(draft.name);
        if (draft.email) setEmail(draft.email);
        if (draft.topic) setTopic(draft.topic);
        if (draft.customTopic) setCustomTopic(draft.customTopic);
        if (draft.area) setArea(draft.area);
        if (draft.customArea) setCustomArea(draft.customArea);
        if (draft.subject) setSubject(draft.subject);
        if (draft.message) setMessage(draft.message);
      }
    } catch {
      // Ignore storage read errors
    } finally {
      draftLoadedRef.current = true;
    }
  }, []);

  // Persist draft whenever fields change
  useEffect(() => {
    if (!draftLoadedRef.current || isSent) return;
    try {
      localStorage.setItem(
        DRAFT_KEY,
        JSON.stringify({
          name,
          email,
          topic,
          customTopic,
          area,
          customArea,
          subject,
          message,
        }),
      );
    } catch {
      // Ignore storage write errors
    }
  }, [name, email, topic, customTopic, area, customArea, subject, message, isSent]);

  const resolvedTopic =
    topic === "Other"
      ? customTopic.trim()
        ? `Other: ${customTopic.trim()}`
        : "Other"
      : topic;

  const resolvedArea =
    area === "Other"
      ? customArea.trim()
        ? `Other: ${customArea.trim()}`
        : "Other"
      : area;

  const validate = (): boolean => {
    const next: FormErrors = {};

    if (name.trim().length < 2) {
      next.name = "Please enter your name.";
    }
    if (!EMAIL_RE.test(email.trim())) {
      next.email = "Enter a valid email address (e.g. you@example.com).";
    }
    if (topic === "Other" && customTopic.trim().length < 2) {
      next.customTopic = "Please specify what you'd like to discuss.";
    }
    if (area === "Other" && customArea.trim().length < 2) {
      next.customArea = "Please specify the area or feature.";
    }
    if (message.trim().length < 10) {
      next.message = "Please enter a brief message (at least 10 characters).";
    }

    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const composeSummary = () => {
    const lines = [
      `Name: ${name.trim()}`,
      `Email: ${email.trim()}`,
      resolvedTopic ? `Topic: ${resolvedTopic}` : "",
      resolvedArea ? `Area: ${resolvedArea}` : "",
      subject.trim() ? `Subject: ${subject.trim()}` : "",
      "",
      "Message:",
      message.trim(),
    ];
    return lines.filter((line, idx) => line !== "" || idx === 5).join("\n");
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!validate() || isSubmitting) return;

    setIsSubmitting(true);
    setSubmitError(null);

    try {
      const response = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          email: email.trim(),
          topic: resolvedTopic,
          category: resolvedArea,
          subject: subject.trim(),
          message: message.trim(),
        }),
      });

      const data = (await response.json().catch(() => ({}))) as {
        error?: string;
      };

      if (!response.ok) {
        const messageText =
          typeof data.error === "string"
            ? data.error
            : "Failed to send your message. Please try again.";
        setSubmitError(messageText);
        toast.error(messageText);
        return;
      }

      const savedScrollY = window.scrollY;
      if (formRef.current) {
        setLockedHeight(formRef.current.offsetHeight);
      }
      setIsSent(true);
      requestAnimationFrame(() => {
        window.scrollTo({ top: savedScrollY, behavior: "instant" as ScrollBehavior });
      });
      toast.success("Message sent! Thanks for reaching out.");
      try {
        localStorage.removeItem(DRAFT_KEY);
      } catch {
        // Ignore storage errors
      }
    } catch {
      const messageText =
        "Network error. Please check your connection and try again.";
      setSubmitError(messageText);
      toast.error(messageText);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleReset = () => {
    setName("");
    setEmail("");
    setTopic("");
    setCustomTopic("");
    setArea("");
    setCustomArea("");
    setSubject("");
    setMessage("");
    setErrors({});
    setSubmitError(null);
    setLockedHeight(null);
    setCopied(false);
    setIsSent(false);
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(composeSummary());
      setCopied(true);
      toast.success("Message copied to clipboard");
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error("Copy is blocked here. Select the text and copy it.");
    }
  };

  if (isSent) {
    return (
      <div
        className="flex flex-col gap-5 rounded-[24px] border border-line bg-surface p-6 sm:p-8"
        style={{ minHeight: lockedHeight ? `${lockedHeight}px` : undefined }}
      >
        <div className="inline-flex h-11 w-11 items-center justify-center rounded-full bg-status-ahead-bg text-status-ahead">
          <Check size={20} strokeWidth={2.2} aria-hidden="true" />
        </div>

        <div>
          <h3 className="font-display text-3xl text-text">
            Message sent.
          </h3>
          <p className="mt-2 text-sm leading-relaxed text-muted">
            Thanks for reaching out about Point Of Flix. Your message has been
            delivered and I&rsquo;ll get back to you as soon as possible.
          </p>
        </div>

        <pre className="max-h-[260px] overflow-auto whitespace-pre-wrap break-words rounded-[18px] border border-line bg-bg p-4 font-sans text-sm leading-relaxed text-text">
          {composeSummary()}
        </pre>

        <div className="flex flex-wrap items-center gap-3 pt-1">
          <button
            type="button"
            onClick={handleReset}
            className="inline-flex h-11 items-center gap-2 rounded-full bg-solid px-5 text-sm font-medium text-on-solid transition-opacity hover:opacity-90"
          >
            <RotateCcw size={15} aria-hidden="true" />
            <span>Send another message</span>
          </button>
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex h-11 items-center gap-2 rounded-full border border-line bg-bg px-5 text-sm font-medium text-text transition-colors hover:border-text"
          >
            {copied ? (
              <Check size={15} aria-hidden="true" />
            ) : (
              <Copy size={15} aria-hidden="true" />
            )}
            <span>{copied ? "Copied" : "Copy message"}</span>
          </button>
        </div>
      </div>
    );
  }

  return (
    <form
      ref={formRef}
      noValidate
      onSubmit={handleSubmit}
      className="rounded-[24px] border border-line bg-surface p-6 sm:p-8"
    >
      <div>
        <h3 className="font-display text-2xl text-text sm:text-3xl">
          Send a message
        </h3>
        <p className="mt-1.5 text-sm leading-relaxed text-muted">
          Spot a bug, have a feature idea, or just want to connect? Drop a note
          below — your draft is saved automatically while you type.
        </p>
      </div>

      <div className="mt-6 grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="contact-name">
            Full name <span className="text-accent">*</span>
          </Label>
          <Input
            id="contact-name"
            name="name"
            autoComplete="name"
            placeholder="Your name"
            value={name}
            onChange={(e) => {
              setName(e.target.value);
              if (errors.name) setErrors((prev) => ({ ...prev, name: undefined }));
            }}
            aria-invalid={!!errors.name}
            className={cn(
              "bg-bg",
              errors.name && "border-status-danger focus-visible:border-status-danger",
            )}
          />
          {errors.name ? (
            <p className="text-xs text-status-danger">{errors.name}</p>
          ) : null}
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="contact-email">
            Email address <span className="text-accent">*</span>
          </Label>
          <Input
            id="contact-email"
            name="email"
            type="email"
            autoComplete="email"
            placeholder="you@example.com"
            value={email}
            onChange={(e) => {
              setEmail(e.target.value);
              if (errors.email) setErrors((prev) => ({ ...prev, email: undefined }));
            }}
            aria-invalid={!!errors.email}
            className={cn(
              "bg-bg",
              errors.email && "border-status-danger focus-visible:border-status-danger",
            )}
          />
          {errors.email ? (
            <p className="text-xs text-status-danger">{errors.email}</p>
          ) : null}
        </div>
      </div>

      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="contact-topic">Topic</Label>
          <Select
            value={topic}
            onValueChange={(value) => {
              setTopic(value);
              if (errors.customTopic) {
                setErrors((prev) => ({ ...prev, customTopic: undefined }));
              }
            }}
          >
            <SelectTrigger id="contact-topic" className="bg-bg">
              <SelectValue placeholder="Choose a topic..." />
            </SelectTrigger>
            <SelectContent>
              {CONTACT_TOPICS.map((item) => (
                <SelectItem key={item} value={item}>
                  {item}
                </SelectItem>
              ))}
              <SelectItem value="Other">Other</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="contact-area">App area</Label>
          <Select
            value={area}
            onValueChange={(value) => {
              setArea(value);
              if (errors.customArea) {
                setErrors((prev) => ({ ...prev, customArea: undefined }));
              }
            }}
          >
            <SelectTrigger id="contact-area" className="bg-bg">
              <SelectValue placeholder="Which part of the app?" />
            </SelectTrigger>
            <SelectContent>
              {CONTACT_AREAS.map((item) => (
                <SelectItem key={item} value={item}>
                  {item}
                </SelectItem>
              ))}
              <SelectItem value="Other">Other</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {topic === "Other" ? (
        <div className="mt-4 space-y-1.5">
          <Label htmlFor="contact-custom-topic">
            Specify your topic <span className="text-accent">*</span>
          </Label>
          <Input
            id="contact-custom-topic"
            placeholder="What would you like to talk about?"
            value={customTopic}
            onChange={(e) => {
              setCustomTopic(e.target.value);
              if (errors.customTopic) {
                setErrors((prev) => ({ ...prev, customTopic: undefined }));
              }
            }}
            aria-invalid={!!errors.customTopic}
            className={cn(
              "bg-bg",
              errors.customTopic &&
                "border-status-danger focus-visible:border-status-danger",
            )}
          />
          {errors.customTopic ? (
            <p className="text-xs text-status-danger">{errors.customTopic}</p>
          ) : null}
        </div>
      ) : null}

      {area === "Other" ? (
        <div className="mt-4 space-y-1.5">
          <Label htmlFor="contact-custom-area">
            Specify app area <span className="text-accent">*</span>
          </Label>
          <Input
            id="contact-custom-area"
            placeholder="e.g. Mobile layout, Search dialog, Theme..."
            value={customArea}
            onChange={(e) => {
              setCustomArea(e.target.value);
              if (errors.customArea) {
                setErrors((prev) => ({ ...prev, customArea: undefined }));
              }
            }}
            aria-invalid={!!errors.customArea}
            className={cn(
              "bg-bg",
              errors.customArea &&
                "border-status-danger focus-visible:border-status-danger",
            )}
          />
          {errors.customArea ? (
            <p className="text-xs text-status-danger">{errors.customArea}</p>
          ) : null}
        </div>
      ) : null}

      <div className="mt-4 space-y-1.5">
        <Label htmlFor="contact-subject">
          Subject <span className="font-normal text-muted">(optional)</span>
        </Label>
        <Input
          id="contact-subject"
          name="subject"
          placeholder="Short summary of your message"
          value={subject}
          onChange={(e) => setSubject(e.target.value)}
          className="bg-bg"
        />
      </div>

      <div className="mt-4 space-y-1.5">
        <Label htmlFor="contact-message">
          Message <span className="text-accent">*</span>
        </Label>
        <Textarea
          id="contact-message"
          name="message"
          rows={5}
          placeholder="Share feedback, steps to reproduce a bug, or your idea..."
          value={message}
          onChange={(e) => {
            setMessage(e.target.value);
            if (errors.message) {
              setErrors((prev) => ({ ...prev, message: undefined }));
            }
          }}
          aria-invalid={!!errors.message}
          className={cn(
            "bg-bg",
            errors.message && "border-status-danger focus-visible:border-status-danger",
          )}
        />
        {errors.message ? (
          <p className="text-xs text-status-danger">{errors.message}</p>
        ) : null}
      </div>

      {submitError ? (
        <div
          role="alert"
          className="mt-4 rounded-[14px] border border-status-danger/30 bg-status-danger-bg px-4 py-3 text-sm text-status-danger"
        >
          {submitError}
        </div>
      ) : null}

      <div className="mt-6 flex flex-wrap items-center justify-between gap-4">
        <span className="type-small text-muted tabular-nums">
          {message.length} {message.length === 1 ? "character" : "characters"}
        </span>
        <ArrowButton
          type="submit"
          label={isSubmitting ? "Sending..." : "Send message"}
          disabled={isSubmitting}
        />
      </div>
    </form>
  );
}
