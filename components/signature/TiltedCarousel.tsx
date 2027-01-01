"use client";

import { useState, type ReactNode } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";

function getCircularOffset(
  itemIndex: number,
  activeIndex: number,
  count: number,
): number {
  let diff = itemIndex - activeIndex;
  const half = count / 2;
  if (diff > half) diff -= count;
  if (diff < -half) diff += count;
  return diff;
}

export interface TiltedCarouselProps<T extends { id: string }> {
  items: readonly T[];
  renderItem: (item: T, isCenter: boolean) => ReactNode;
  label?: string;
}

export function TiltedCarousel<T extends { id: string }>({
  items,
  renderItem,
  label = "Lists carousel",
}: TiltedCarouselProps<T>) {
  const [index, setIndex] = useState(0);
  const [touchStart, setTouchStart] = useState<number | null>(null);
  const reduce = useReducedMotion();
  const count = items.length;

  if (!count) return null;

  const go = (direction: number) =>
    setIndex((current) => (current + direction + count) % count);

  return (
    <div>
      <div
        className="relative h-[350px] overflow-hidden sm:h-[430px]"
        style={{ perspective: "1200px", transformStyle: "preserve-3d" }}
        role="region"
        aria-roledescription="carousel"
        aria-label={label}
        onKeyDown={(event) => {
          if (event.key === "ArrowLeft") go(-1);
          if (event.key === "ArrowRight") go(1);
        }}
        onTouchStart={(event) => setTouchStart(event.touches[0]?.clientX ?? null)}
        onTouchEnd={(event) => {
          if (touchStart === null) return;
          const endX = event.changedTouches[0]?.clientX ?? touchStart;
          const delta = endX - touchStart;
          if (Math.abs(delta) > 40) go(delta < 0 ? 1 : -1);
          setTouchStart(null);
        }}
      >
        {items.map((item, itemIndex) => {
          const offset = getCircularOffset(itemIndex, index, count);
          const distance = Math.abs(offset);
          const isCenter = offset === 0;
          const isHidden = distance > 2;
          const clampedOffset = Math.max(-2.4, Math.min(2.4, offset));

          return (
            <motion.div
              key={item.id}
              initial={false}
              animate={{
                x: `calc(-50% + ${clampedOffset * 68}%)`,
                y: "-50%",
                z: -Math.min(distance, 3) * 110,
                rotateY: clampedOffset * -22,
                rotateZ: clampedOffset * 6,
                scale: 1 - Math.min(distance, 3) * 0.1,
                opacity: isHidden ? 0 : distance === 2 ? 0.62 : 1,
              }}
              transition={
                reduce
                  ? { duration: 0 }
                  : { type: "spring", stiffness: 260, damping: 28, mass: 0.9 }
              }
              style={{
                zIndex: 10 - distance,
                transformStyle: "preserve-3d",
                pointerEvents: distance >= 2 ? "none" : "auto",
              }}
              className={cn(
                "absolute left-1/2 top-1/2 w-[216px] will-change-transform sm:w-[272px]",
                isHidden && "pointer-events-none",
              )}
              aria-hidden={!isCenter}
            >
              {isCenter ? (
                <div>{renderItem(item, true)}</div>
              ) : (
                <button
                  type="button"
                  tabIndex={-1}
                  onClick={() => go(offset > 0 ? 1 : -1)}
                  aria-label={`Show slide ${itemIndex + 1}`}
                  className="block w-full cursor-pointer rounded-[18px] text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                >
                  {renderItem(item, false)}
                </button>
              )}
            </motion.div>
          );
        })}
      </div>

      <div className="mt-6 flex items-center justify-center gap-3">
        <button
          type="button"
          onClick={() => go(-1)}
          aria-label="Previous list"
          className="grid h-11 w-11 place-items-center rounded-full border border-line bg-bg text-text transition-colors hover:bg-surface"
        >
          <ChevronLeft size={18} strokeWidth={1.8} aria-hidden="true" />
        </button>
        <p className="min-w-[64px] text-center type-small tabular-nums text-muted">
          {index + 1} / {count}
        </p>
        <button
          type="button"
          onClick={() => go(1)}
          aria-label="Next list"
          className="grid h-11 w-11 place-items-center rounded-full border border-line bg-bg text-text transition-colors hover:bg-surface"
        >
          <ChevronRight size={18} strokeWidth={1.8} aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
