"use client";

import Image from "next/image";
import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import {
  ArrowUpRight,
  Clock,
  Github,
  Linkedin,
  Mail,
} from "lucide-react";
import { ArrowButton } from "@/components/signature/ArrowButton";
import { StaggeredHeadline } from "@/components/signature/StaggeredHeadline";
import { ContactForm } from "@/features/about/ContactForm";
import { APP_HIGHLIGHTS, APP_PILLARS, DEVELOPER } from "@/lib/about";
import { APP_NAME, TMDB_ATTRIBUTION } from "@/lib/brand";

export function AboutView() {
  const reduce = useReducedMotion();

  const fadeUp = {
    initial: { opacity: reduce ? 1 : 0, y: reduce ? 0 : 18 },
    whileInView: { opacity: 1, y: 0 },
    viewport: { once: true, amount: 0.2 },
    transition: { duration: reduce ? 0 : 0.45, ease: [0.16, 1, 0.3, 1] as const },
  };

  return (
    <div className="container-reel pb-12 pt-10 md:pt-14">
      {/* Hero */}
      <section className="border-b border-line pb-12 md:pb-16">
        <p className="type-small font-semibold uppercase tracking-[0.12em] text-muted">
          About {APP_NAME}
        </p>

        <StaggeredHeadline
          first="Built for calm"
          second="movie nights."
          aside="A personal watchlist, episode tracker, and planner designed without the noise."
          className="mt-3"
        />

        <div className="mt-8 flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
          <p className="max-w-2xl text-base leading-relaxed text-muted md:text-lg">
            {APP_NAME} is a local-first cinema workspace for keeping every movie
            and series you care about in one place — organize curated lists,
            plan realistic watch deadlines, track streaks and milestones, and
            share snapshots with friends.
          </p>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <ArrowButton label="Get in touch" href="#contact" />
            <Link
              href="/discover"
              className="inline-flex h-11 items-center rounded-full border border-line bg-bg px-5 text-sm font-medium text-text transition-colors hover:border-text"
            >
              Explore catalog
            </Link>
          </div>
        </div>
      </section>

      {/* Highlights strip */}
      <motion.section {...fadeUp} className="mt-10 md:mt-14">
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4 md:gap-4">
          {APP_HIGHLIGHTS.map((item) => (
            <div
              key={item.label}
              className="rounded-[18px] border border-line bg-surface p-5 md:p-6"
            >
              <p className="font-display text-3xl text-text md:text-4xl">
                {item.value}
              </p>
              <p className="mt-2 text-sm font-semibold text-text">
                {item.label}
              </p>
              <p className="mt-0.5 type-small text-muted">{item.desc}</p>
            </div>
          ))}
        </div>
      </motion.section>

      {/* Why it exists + 3 pillars */}
      <motion.section {...fadeUp} className="section-gap">
        <div className="grid gap-10 lg:grid-cols-[1fr_1.15fr] lg:items-start">
          <div>
            <p className="type-small font-semibold uppercase tracking-[0.12em] text-muted">
              Why {APP_NAME}
            </p>
            <h2 className="type-section mt-3 text-text">
              Tired of scattered watchlists and loud feeds.
            </h2>
            <p className="mt-5 text-base leading-relaxed text-muted">
              Recommendations end up buried in chat threads, browser bookmarks,
              and half-forgotten notes apps. Most tracking platforms bury your
              own queue under social feeds, popups, and mandatory accounts.
            </p>
            <p className="mt-4 text-base leading-relaxed text-muted">
              {APP_NAME} flips that around: it treats your watchlist like a
              well-edited shelf. Powered by the TMDB catalog with local-first
              storage, it lets you decide what to watch next, set a pace that
              fits your week, and actually finish what you start.
            </p>
          </div>

          <div className="space-y-3 md:space-y-4">
            {APP_PILLARS.map((pillar) => (
              <div
                key={pillar.number}
                className="rounded-[18px] border border-line bg-surface p-5 transition-colors hover:border-text/30 md:p-6"
              >
                <div className="flex items-baseline gap-3">
                  <span className="font-mono text-xs font-semibold text-accent">
                    {pillar.number}
                  </span>
                  <h3 className="text-lg font-semibold text-text">
                    {pillar.title}
                  </h3>
                </div>
                <p className="mt-2 pl-7 text-sm leading-relaxed text-muted">
                  {pillar.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </motion.section>

      {/* Developer section */}
      <motion.section {...fadeUp} className="section-gap">
        <div className="rounded-[24px] border border-line bg-surface p-6 sm:p-8 lg:p-10">
          <div className="grid gap-8 lg:grid-cols-[240px_1fr] lg:items-start lg:gap-10">
            <div className="relative h-56 w-56 overflow-hidden rounded-[20px] border border-line bg-bg sm:h-60 sm:w-60 lg:h-[240px] lg:w-[240px]">
              <Image
                src={DEVELOPER.avatar}
                alt={DEVELOPER.name}
                fill
                sizes="240px"
                className="object-cover object-top"
                priority={false}
              />
            </div>

            <div className="flex flex-col">
              <p className="type-small font-semibold uppercase tracking-[0.12em] text-muted">
                Meet the developer
              </p>
              <h2 className="type-section mt-2 text-text">
                {DEVELOPER.name}
              </h2>
              <p className="mt-2 text-sm font-medium text-accent">
                {DEVELOPER.role}
              </p>

              <p className="mt-5 text-justify text-base leading-relaxed text-muted">
                {DEVELOPER.bio}
              </p>

              <p className="mt-4 text-sm text-muted">
                <span className="font-medium text-text">My Likes:</span>{" "}
                {DEVELOPER.favoriteGenres.join(", ")}
              </p>

              <div className="mt-7 flex flex-wrap items-center gap-3">
                <ArrowButton
                  label="savindu.site"
                  href={DEVELOPER.website}
                  external
                />
                <a
                  href={DEVELOPER.github}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex h-11 items-center gap-2 rounded-full border border-line bg-bg px-5 text-sm font-medium text-text transition-colors hover:border-text"
                >
                  <Github size={16} aria-hidden="true" />
                  <span>GitHub</span>
                </a>
                <a
                  href={DEVELOPER.linkedin}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex h-11 items-center gap-2 rounded-full border border-line bg-bg px-5 text-sm font-medium text-text transition-colors hover:border-text"
                >
                  <Linkedin size={16} aria-hidden="true" />
                  <span>LinkedIn</span>
                </a>
              </div>
            </div>
          </div>
        </div>
      </motion.section>

      {/* Contact section */}
      <motion.section
        {...fadeUp}
        id="contact"
        className="section-gap scroll-mt-24"
      >
        <div className="grid gap-10 lg:grid-cols-[0.9fr_1.15fr] lg:items-start">
          <div>
            <p className="type-small font-semibold uppercase tracking-[0.12em] text-muted">
              Contact
            </p>
            <h2 className="type-section mt-3 text-text">
              Have feedback or an idea?
            </h2>
            <p className="mt-4 text-base leading-relaxed text-muted">
              Whether you ran into a bug, want to suggest a feature for{" "}
              {APP_NAME}, or want to chat about a software project, I&rsquo;d
              love to hear from you.
            </p>

            <div className="mt-8 space-y-3">
              <a
                href={`mailto:${DEVELOPER.email}`}
                className="flex items-center justify-between gap-3 rounded-[18px] border border-line bg-surface p-4 transition-colors hover:border-text/40"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full border border-line bg-bg text-text">
                    <Mail size={16} aria-hidden="true" />
                  </span>
                  <div className="min-w-0">
                    <p className="type-small text-muted">Email directly</p>
                    <p className="truncate text-sm font-medium text-text">
                      {DEVELOPER.email}
                    </p>
                  </div>
                </div>
                <ArrowUpRight
                  size={16}
                  className="shrink-0 text-muted"
                  aria-hidden="true"
                />
              </a>

              <div className="flex items-center gap-3 rounded-[18px] border border-line bg-surface p-4">
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full border border-line bg-bg text-text">
                  <Clock size={16} aria-hidden="true" />
                </span>
                <div>
                  <p className="type-small text-muted">Response time</p>
                  <p className="text-sm font-medium text-text">
                    Usually within 24 hours
                  </p>
                </div>
              </div>
            </div>

            <div className="mt-8 rounded-[18px] border border-line bg-bg p-4">
              <p className="type-small font-semibold text-text">
                Data attribution
              </p>
              <p className="mt-1 type-small leading-relaxed text-muted">
                {TMDB_ATTRIBUTION.notice} All personal watchlists, plans, and
                preferences are stored locally in your browser.
              </p>
            </div>
          </div>

          <ContactForm />
        </div>
      </motion.section>
    </div>
  );
}
