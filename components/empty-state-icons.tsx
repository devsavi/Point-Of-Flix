import type { SVGProps } from "react";

export function ContinueWatchingIcon({
  className,
  ...props
}: SVGProps<SVGSVGElement>) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 96 80"
      width={96}
      height={80}
      fill="none"
      stroke="currentColor"
      strokeWidth={2.5}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
      {...props}
    >
      <rect x="14" y="10" width="68" height="48" rx="12" fill="var(--surface)" />
      <path d="M42 24v20l17-10z" fill="var(--accent)" stroke="var(--accent)" />
      <path d="M20 70h56" opacity=".2" strokeWidth="5" />
      <path d="M20 70h22" stroke="var(--accent)" strokeWidth="5" />
      <circle cx="42" cy="70" r="5" fill="var(--surface)" stroke="var(--accent)" />
    </svg>
  );
}

export function WatchlistsIcon({
  className,
  ...props
}: SVGProps<SVGSVGElement>) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 96 80"
      width={96}
      height={80}
      fill="none"
      stroke="currentColor"
      strokeWidth={2.5}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
      {...props}
    >
      <rect
        x="14"
        y="18"
        width="34"
        height="48"
        rx="8"
        fill="var(--surface)"
        transform="rotate(-10 31 42)"
      />
      <rect
        x="48"
        y="18"
        width="34"
        height="48"
        rx="8"
        fill="var(--surface)"
        transform="rotate(10 65 42)"
      />
      <rect x="30" y="10" width="36" height="54" rx="8" fill="var(--surface)" />
      <circle cx="48" cy="37" r="11" fill="var(--accent)" stroke="var(--accent)" />
      <path d="M48 32v10M43 37h10" stroke="var(--on-accent)" />
    </svg>
  );
}

export function NoMatchFoundIcon({
  className,
  ...props
}: SVGProps<SVGSVGElement>) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 96 80"
      width={96}
      height={80}
      fill="none"
      stroke="currentColor"
      strokeWidth={2.5}
      strokeLinecap="round"
      strokeLinejoin="round"
      role="img"
      aria-label="No match found"
      className={className}
      {...props}
    >
      <rect x="17" y="8" width="44" height="58" rx="10" fill="var(--surface)" />
      <path d="M34 20v14l12-7z" opacity=".2" />
      <path d="M27 48h10M27 57h8" opacity=".2" strokeWidth="5" />
      <circle cx="58" cy="50" r="18" fill="var(--surface)" />
      <circle cx="58" cy="50" r="11" fill="var(--accent)" stroke="var(--accent)" />
      <path d="M54.5 46.5l7 7M61.5 46.5l-7 7" stroke="var(--on-accent)" />
      <path d="M71.5 63.5L79 71" strokeWidth="5" />
    </svg>
  );
}

export function NoPlansIcon({
  className,
  ...props
}: SVGProps<SVGSVGElement>) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 96 80"
      width={96}
      height={80}
      fill="none"
      stroke="currentColor"
      strokeWidth={2.5}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
      {...props}
    >
      <path
        d="M20 30c-5-7 2-15 9-11 0-9 13-12 16-4 5-7 17-3 15 5 8-2 12 7 6 11z"
        fill="var(--surface)"
      />
      <path d="M19 31h48l-7 43H26z" fill="var(--surface)" />
      <path d="M31 37l3 31M43 37v31M55 37l-3 31" stroke="var(--accent)" strokeWidth={5} />
      <circle cx="67" cy="57" r="18" fill="var(--surface)" stroke="none" />
      <circle cx="67" cy="57" r="13" fill="var(--accent)" stroke="var(--accent)" />
      <path d="M67 50v7l5 4" stroke="var(--on-accent)" />
    </svg>
  );
}

export function NoListToShareIcon({
  className,
  ...props
}: SVGProps<SVGSVGElement>) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 96 80"
      width={96}
      height={80}
      fill="none"
      stroke="currentColor"
      strokeWidth={2.5}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
      {...props}
    >
      <rect x="17" y="8" width="46" height="60" rx="10" fill="var(--surface)" />
      <path d="M27 23h1M27 35h1M27 47h1" opacity=".35" strokeWidth={5} />
      <path d="M36 23h17M36 35h17M36 47h5" opacity=".2" strokeWidth={5} />
      <circle cx="64" cy="56" r="18" fill="var(--surface)" stroke="none" />
      <circle cx="64" cy="56" r="13" fill="var(--accent)" stroke="var(--accent)" />
      <g stroke="var(--on-accent)" strokeWidth={2}>
        <path d="M59.5 56L68 51M59.5 56L68 61" />
        <g fill="var(--on-accent)">
          <circle cx="59.5" cy="56" r="2.2" />
          <circle cx="68" cy="51" r="2.2" />
          <circle cx="68" cy="61" r="2.2" />
        </g>
      </g>
    </svg>
  );
}

export function NoNotesIcon({
  className,
  ...props
}: SVGProps<SVGSVGElement>) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 96 80"
      width={96}
      height={80}
      fill="none"
      stroke="currentColor"
      strokeWidth={2.5}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
      {...props}
    >
      <path
        d="M25 8h26l12 12v40a8 8 0 0 1-8 8H25a8 8 0 0 1-8-8V16a8 8 0 0 1 8-8z"
        fill="var(--surface)"
      />
      <path d="M51 8v8a4 4 0 0 0 4 4h8" />
      <path d="M27 30h25M27 42h20M27 54h8" opacity=".2" strokeWidth={5} />
      <circle cx="64" cy="56" r="18" fill="var(--surface)" stroke="none" />
      <circle cx="64" cy="56" r="13" fill="var(--accent)" stroke="var(--accent)" />
      <path
        d="M58 62l1.5-5 8-8 3.5 3.5-8 8z M65 51.5l3.5 3.5"
        stroke="var(--on-accent)"
        strokeWidth={2}
      />
    </svg>
  );
}
