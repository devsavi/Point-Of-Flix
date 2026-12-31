import { cn } from "@/lib/utils";

const REPEAT = 5;

function MarqueeRow({
  words,
  reverse = false,
  faded = false,
}: {
  words: readonly string[];
  reverse?: boolean;
  faded?: boolean;
}) {
  const sequence = Array.from({ length: REPEAT }).flatMap(() => words);

  return (
    <div className={cn("w-full", reverse ? "-rotate-[1.5deg]" : "rotate-[1.5deg]")}>
      <div className="flex w-max">
        <div
          className={cn(
            "flex w-max items-center",
            reverse ? "marquee-track--reverse" : "marquee-track",
          )}
        >
          {[0, 1].map((copy) => (
            <div key={copy} className="flex items-center" aria-hidden={copy === 1}>
              {sequence.map((word, index) => (
                <span key={`${copy}-${index}`} className="flex items-center">
                  <span
                    className={cn(
                      "whitespace-nowrap px-4 font-display text-3xl sm:text-5xl",
                      faded
                        ? index % 2 === 1
                          ? "text-muted opacity-45"
                          : "text-text"
                        : index % 2 === 0
                          ? "text-text"
                          : "text-muted opacity-45",
                    )}
                  >
                    {word}
                  </span>
                  <span
                    aria-hidden="true"
                    className="h-2 w-2 shrink-0 rounded-full bg-accent"
                  />
                </span>
              ))}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export interface MarqueeBandProps {
  words?: readonly string[];
  className?: string;
}

/**
 * The only continuous motion in the app. Pauses on hover and respects prefers-reduced-motion.
 */
export function MarqueeBand({
  words = [
    "Every episode counts",
    "Plan what you watch",
    "No spoilers, just progress",
    "Six-day streak alive",
  ],
  className,
}: MarqueeBandProps) {
  return (
    <div className={cn("marquee-band overflow-hidden py-8", className)}>
      <MarqueeRow words={words} />
      <div className="mt-3">
        <MarqueeRow words={[...words].reverse()} reverse faded />
      </div>
    </div>
  );
}
