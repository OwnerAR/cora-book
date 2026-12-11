import { BrandMark } from "@/components/BrandMark";
import { cn } from "@/lib/utils";

type BrandLogoProps = {
  className?: string;
  showWordmark?: boolean;
};

/** Ganti `/brand/logo.svg` (+ `logo-dark.svg`) di public untuk logo produksi. */
export function BrandLogo({
  className = "h-8 w-auto",
  showWordmark = true,
}: BrandLogoProps) {
  if (!showWordmark) {
    return <BrandMark className={className} />;
  }

  const imgClass = cn(className);

  return (
    <>
      {/* Logo file di-replace manual di public — hindari optimasi Next yang meng-cache SVG dev */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/brand/logo.svg"
        alt="Qora Book"
        className={cn(imgClass, "dark:hidden")}
        width={120}
        height={40}
      />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/brand/logo-dark.svg"
        alt=""
        aria-hidden
        className={cn(imgClass, "hidden dark:block")}
        width={120}
        height={40}
      />
    </>
  );
}