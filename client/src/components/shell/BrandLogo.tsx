/**
 * Shared CampusBoard Brand Logo Component.
 *
 * Renders the custom CampusBoard rounded-square graduation cap SVG mark with
 * optional wordmark in default (blue tile) or inverted (white tile) variants.
 */

// Props configuring the BrandLogo size, variant, and wordmark visibility
interface BrandLogoProps {
  variant?: "default" | "inverted";
  size?: "sm" | "md" | "lg";
  showText?: boolean;
  className?: string;
}

// Dimension tokens mapped by BrandLogo size
const SIZE_CLASSES = {
  sm: { box: "h-8 w-8 rounded-lg", icon: "h-5 w-5", text: "text-base" },
  md: { box: "h-9 w-9 rounded-xl", icon: "h-5 w-5", text: "text-lg" },
  lg: { box: "h-10 w-10 rounded-xl", icon: "h-6 w-6", text: "text-xl" },
} as const;

// Custom CampusBoard brand icon + wordmark reused across TopNavbar and Auth
export function BrandLogo({
  variant = "default",
  size = "md",
  showText = true,
  className = "",
}: BrandLogoProps) {
  const dims = SIZE_CLASSES[size];
  const isInverted = variant === "inverted";

  return (
    <span className={`inline-flex shrink-0 items-center gap-2.5 ${className}`}>
      <span
        className={`flex items-center justify-center shadow-xs transition-transform duration-200 group-hover:scale-105 ${dims.box} ${
          isInverted
            ? "bg-white text-[#2563EB]"
            : "bg-gradient-to-br from-[#2563EB] to-[#1D4ED8] text-white"
        }`}
      >
        <svg
          viewBox="0 0 64 64"
          fill="none"
          aria-hidden="true"
          className={dims.icon}
        >
          <path d="M32 14L10 25L32 36L54 25L32 14Z" fill="currentColor" />
          <path
            d="M18 31V42C18 46.2 24.3 49.5 32 49.5C39.7 49.5 46 46.2 46 42V31L32 38L18 31Z"
            fill="currentColor"
            fillOpacity="0.9"
          />
          <path
            d="M52 26.5V40"
            stroke="currentColor"
            strokeWidth="3.5"
            strokeLinecap="round"
          />
          <circle cx="52" cy="42.5" r="2.8" fill="currentColor" />
        </svg>
      </span>
      {showText && (
        <span
          className={`font-bold tracking-tight ${dims.text} ${
            isInverted ? "text-white" : "text-[#111827] dark:text-slate-100"
          }`}
        >
          CampusBoard
        </span>
      )}
    </span>
  );
}
