import Image from "next/image";
import logoDark from "@/public/brand/logo-dark.png";
import logoLight from "@/public/brand/logo-light.png";
import markDark from "@/public/brand/mark-dark.png";
import markLight from "@/public/brand/mark-light.png";

/**
 * Flex Media logo, from public/brand/ (cut from flexmedia-logo-original.jpg).
 * - variant "mark": the FM monogram alone, for small places like the header.
 * - variant "full": monogram with FLEX MEDIA beneath, for larger places.
 * - tone "ink": black logo for light backgrounds; "night": white logo for dark ones.
 */
const files = {
  mark: { ink: markDark, night: markLight },
  full: { ink: logoDark, night: logoLight },
} as const;

export function Logo({
  tone = "ink",
  variant = "mark",
  height = 40,
  className = "",
  priority = false,
}: {
  tone?: "ink" | "night";
  variant?: "mark" | "full";
  /** Rendered height in CSS pixels; width follows the logo's proportions. */
  height?: number;
  className?: string;
  priority?: boolean;
}) {
  const file = files[variant][tone];
  const width = Math.round((file.width / file.height) * height);

  return (
    <Image
      src={file}
      alt="Flex Media"
      width={width}
      height={height}
      preload={priority}
      className={`block h-auto max-w-none ${className}`}
      style={{ width, height }}
    />
  );
}
