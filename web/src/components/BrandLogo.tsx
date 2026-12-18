import { BrandMark } from "@/components/BrandMark";
import { cn } from "@/lib/utils";

type BrandLogoProps = {
  className?: string;
  showWordmark?: boolean;
  /** Penjajaran gambar wordmark dalam batas lebar parent */
  align?: "center" | "start";
};

/** Ganti `/brand/logo.svg` (+ `logo-dark.svg`) di public untuk logo produksi. */
export function BrandLogo({
  className = "h-8 w-auto",
  showWordmark = true,
  align = "center",
}: BrandLogoProps) {
  if (!showWordmark) {
    return <BrandMark className={className} />;
  }

  const objectPosition = align === "start" ? "object-left" : "object-center";

  const imgClass = cn(
    "h-auto w-auto max-w-full object-contain",
    objectPosition,
    className,
  );

  return (
    <span className="inline-flex max-w-full">
      {/* Logo file di-replace manual di public — hindari optimasi Next yang meng-cache SVG dev */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/brand/logo.svg"
        alt="Qora Book"
        className={cn(imgClass, "dark:hidden")}
        width={168}
        height={40}
      />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/brand/logo-dark.svg"
        alt=""
        aria-hidden
        className={cn(imgClass, "hidden dark:block")}
        width={168}
        height={40}
      />
    </span>
  );
}