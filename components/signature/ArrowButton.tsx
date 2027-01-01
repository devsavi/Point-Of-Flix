import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { Neck } from "@/components/signature/Neck";
import { cn } from "@/lib/utils";

export interface ArrowButtonProps {
  label: string;
  href?: string;
  external?: boolean;
  onClick?: () => void;
  className?: string;
  type?: "button" | "submit" | "reset";
  disabled?: boolean;
}

export function ArrowButton({
  label,
  href,
  external = false,
  onClick,
  className = "",
  type = "button",
  disabled = false,
}: ArrowButtonProps) {
  const content = (
    <>
      <span className="flex h-11 items-center rounded-full border border-line bg-bg px-5 text-sm font-medium whitespace-nowrap transition-colors duration-200 group-hover:border-text">
        {label}
      </span>
      <span className="-mx-px flex text-line transition-colors duration-200 group-hover:text-text">
        <Neck />
      </span>
      <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-solid text-on-solid">
        <ArrowUpRight
          size={17}
          strokeWidth={1.9}
          aria-hidden="true"
          className="transition-transform duration-300 ease-out group-hover:rotate-45 motion-reduce:transition-none"
        />
      </span>
    </>
  );

  const wrapperClass = cn(
    "group inline-flex items-center rounded-full text-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-bg",
    className,
  );

  if (href) {
    if (external) {
      return (
        <a
          href={href}
          target="_blank"
          rel="noopener noreferrer"
          className={wrapperClass}
        >
          {content}
        </a>
      );
    }
    return (
      <Link href={href} className={wrapperClass}>
        {content}
      </Link>
    );
  }

  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      className={cn(
        wrapperClass,
        "disabled:cursor-not-allowed disabled:opacity-50",
      )}
    >
      {content}
    </button>
  );
}
