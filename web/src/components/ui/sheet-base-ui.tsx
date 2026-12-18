"use client";

import { Dialog as SheetPrimitive } from "@base-ui/react/dialog";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

function Sheet({ ...props }: SheetPrimitive.Root.Props) {
  return <SheetPrimitive.Root {...props} />;
}

function SheetPortal({ ...props }: SheetPrimitive.Portal.Props) {
  return <SheetPrimitive.Portal {...props} />;
}

function SheetBackdrop({ className, ...props }: SheetPrimitive.Backdrop.Props) {
  return (
    <SheetPrimitive.Backdrop
      className={cn(
        "fixed inset-0 z-40 bg-black/50 data-ending-style:opacity-0 data-starting-style:opacity-0 transition-opacity duration-200",
        className,
      )}
      {...props}
    />
  );
}

type SheetContentProps = SheetPrimitive.Popup.Props & {
  side?: "left" | "right";
  children: ReactNode;
};

function SheetContent({
  className,
  children,
  side = "left",
  ...props
}: SheetContentProps) {
  return (
    <SheetPortal>
      <SheetBackdrop />
      <SheetPrimitive.Popup
        className={cn(
          "fixed z-50 flex h-full flex-col border-border bg-surface shadow-xl outline-none transition-transform duration-200",
          side === "left" &&
            "inset-y-0 start-0 w-[min(16rem,85vw)] border-e data-ending-style:-translate-x-full data-starting-style:-translate-x-full",
          side === "right" &&
            "inset-y-0 end-0 w-[min(16rem,85vw)] border-s data-ending-style:translate-x-full data-starting-style:translate-x-full",
          className,
        )}
        {...props}
      >
        {children}
      </SheetPrimitive.Popup>
    </SheetPortal>
  );
}

export { Sheet, SheetContent };