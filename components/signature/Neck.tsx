export interface NeckProps {
  className?: string;
  width?: number;
}

/**
 * Curved SVG neck joining two outlined pills into one continuous shape.
 * Used exclusively inside LinkedPillNav and ArrowButton.
 */
export function Neck({ className = "", width = 16 }: NeckProps) {
  return (
    <svg
      viewBox="0 0 16 44"
      width={width}
      height="44"
      aria-hidden="true"
      focusable="false"
      className={className}
      preserveAspectRatio="none"
    >
      <path
        d="M0 0.5 C4 0.5 4 9 8 9 C12 9 12 0.5 16 0.5"
        fill="none"
        stroke="currentColor"
        strokeWidth="1"
        vectorEffect="non-scaling-stroke"
      />
      <path
        d="M0 43.5 C4 43.5 4 35 8 35 C12 35 12 43.5 16 43.5"
        fill="none"
        stroke="currentColor"
        strokeWidth="1"
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  );
}
