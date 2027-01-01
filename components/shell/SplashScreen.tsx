"use client";

import { useId } from "react";
import { cn } from "@/lib/utils";

export function SplashMark({ className }: { className?: string }) {
  const rawId = useId();
  const clipId = `pof-reveal-${rawId.replace(/:/g, "")}`;

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="259 395 360 360"
      aria-hidden="true"
      className={cn("h-24 w-24 shrink-0 sm:h-28 sm:w-28", className)}
    >
      <defs>
        <clipPath id={clipId}>
          <rect
            className="pof-splash-a pof-splash-bowl"
            x="308"
            y="409"
            width="263"
            height="252"
          />
        </clipPath>
      </defs>

      <g className="pof-splash-mark">
        <path
          clipPath={`url(#${clipId})`}
          className="fill-[#17171A] dark:fill-[#F6F5F1]"
          d="M308 409H450C519 409 571 466 571 536C571 606 519 661 450 661H403V606H450C486 606 515 575 515 535C515 495 486 465 450 465H364Z"
        />
        <path
          className="pof-splash-a pof-splash-moon fill-[#7F45D8] dark:fill-[#B28DF7]"
          d="M450 465C503 466 546 494 571 535C546 577 508 605 456 606H450C486 606 515 575 515 535C515 495 486 465 450 465Z"
        />
        <path
          className="pof-splash-a pof-splash-tail fill-[#17171A] dark:fill-[#F6F5F1]"
          d="M308 661L363 606V696C363 722 339 742 308 742Z"
        />
        <path
          className="pof-splash-a pof-splash-play fill-[#17171A] stroke-[#17171A] dark:fill-[#F6F5F1] dark:stroke-[#F6F5F1]"
          strokeWidth="12"
          strokeLinejoin="round"
          d="M409 502L466 535L409 569Z"
        />
        <circle
          className="pof-splash-a pof-splash-dot fill-[#7F45D8] dark:fill-[#B28DF7]"
          cx="335.5"
          cy="535.5"
          r="28"
        />
      </g>
    </svg>
  );
}

export function LoadingDots({
  className,
  label = "Loading",
}: {
  className?: string;
  label?: string;
}) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 40 12"
      width="40"
      height="12"
      role="img"
      aria-label={label}
      className={cn("h-3 w-10 shrink-0", className)}
    >
      <g className="pof-dots fill-[#7F45D8] dark:fill-[#B28DF7]">
        <circle cx="6" cy="6" r="4" />
        <circle cx="20" cy="6" r="4" />
        <circle cx="34" cy="6" r="4" />
      </g>
    </svg>
  );
}

export function SplashScreen({
  label = "Loading Point Of Flix",
  className,
}: {
  label?: string;
  className?: string;
}) {
  return (
    <div
      role="status"
      aria-busy="true"
      aria-label={label}
      className={cn(
        "fixed inset-0 z-50 flex items-center justify-center bg-bg",
        className,
      )}
    >
      <SplashMark className="h-24 w-24 sm:h-28 sm:w-28" />
    </div>
  );
}

export function LoadingState({
  label = "Loading",
  className,
}: {
  label?: string;
  className?: string;
}) {
  return (
    <div
      role="status"
      aria-busy="true"
      aria-label={label}
      className={cn(
        "flex min-h-[320px] w-full flex-col items-center justify-center gap-5 py-12",
        className,
      )}
    >
      <SplashMark className="h-20 w-20 sm:h-24 sm:w-24" />
      <LoadingDots label={label} />
    </div>
  );
}
