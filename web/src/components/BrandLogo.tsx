type BrandLogoProps = {
  className?: string;
  showWordmark?: boolean;
};

/** Ganti `/brand/logo.svg` di public untuk logo produksi. */
export function BrandLogo({
  className = "h-8 w-auto",
  showWordmark = true,
}: BrandLogoProps) {
  if (showWordmark) {
    return (
      // Logo file di-replace manual di public — hindari optimasi Next yang meng-cache SVG dev
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src="/brand/logo.svg"
        alt="Qora Book"
        className={className}
        width={120}
        height={40}
      />
    );
  }
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src="/brand/logo.svg"
      alt=""
      aria-hidden
      className={`${className} max-w-[2.5rem] object-left object-contain`}
      width={40}
      height={40}
    />
  );
}