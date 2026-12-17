import { cn } from "@/lib/utils";

type BrandLogoProps = {
  className?: string;
};

export function BrandLogo({ className = "h-8 w-auto max-w-[10rem]" }: BrandLogoProps) {
  const imgClass = cn("h-auto w-auto max-w-full object-contain object-left", className);
  return (
    <span className="inline-flex max-w-full">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/brand/logo.svg" alt="Qora Book" className={imgClass} width={120} height={40} />
    </span>
  );
}