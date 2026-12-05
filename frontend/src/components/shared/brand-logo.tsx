import { useId } from "react";
import { cn } from "@/lib/utils/cn";

interface BrandMarkProps {
  className?: string;
}

export function BrandMark({ className }: BrandMarkProps) {
  const gradId = useId();

  return (
    <svg
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className={cn("h-8 w-8 shrink-0", className)}
    >
      <defs>
        <linearGradient
          id={gradId}
          x1="4"
          y1="2"
          x2="28"
          y2="30"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#3D3DD8" />
          <stop offset="100%" stopColor="#1D1D82" />
        </linearGradient>
      </defs>

      <rect width="32" height="32" rx="8.5" fill={`url(#${gradId})`} />
      <rect
        x="0.5"
        y="0.5"
        width="31"
        height="31"
        rx="8"
        stroke="white"
        strokeOpacity="0.16"
      />

      {/* Precision J-Path */}
      <path
        d="M14.75 8.75V19.25A3.25 3.25 0 0 1 8.25 19.25"
        stroke="#FFFFFF"
        strokeWidth="2.65"
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      {/* Forward K-Chevron / Career Ascent */}
      <path
        d="M23.5 9L17.75 16L23.5 22.5"
        stroke="#C7D2FE"
        strokeWidth="2.55"
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      {/* Summit Milestone Node */}
      <circle cx="23.5" cy="9" r="1.45" fill="#FFFFFF" />
    </svg>
  );
}

interface BrandLogoProps {
  size?: "sm" | "md" | "lg";
  showText?: boolean;
  className?: string;
}

export function BrandLogo({
  size = "md",
  showText = true,
  className,
}: BrandLogoProps) {
  const markSize =
    size === "sm" ? "h-7 w-7" : size === "lg" ? "h-11 w-11" : "h-8 w-8";
  const textSize =
    size === "sm"
      ? "text-base"
      : size === "lg"
      ? "text-xl"
      : "text-base";

  return (
    <span className={cn("inline-flex items-center gap-2.5", className)}>
      <BrandMark className={markSize} />
      {showText ? (
        <span
          className={cn(
            "font-semibold tracking-tight text-on-surface",
            textSize
          )}
        >
          Jejak Karir
        </span>
      ) : null}
    </span>
  );
}
