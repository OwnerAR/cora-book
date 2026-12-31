import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { Suspense } from "react";
import { Providers } from "./providers";
import { DocumentTitle } from "@/components/DocumentTitle";
import "./globals.css";

// Default terang untuk kenyamanan mata operator; dark hanya jika user memilih di toggle.
const themeBootScript = `(function(){try{var k="qora-theme",t=localStorage.getItem(k);if(t==="dark")document.documentElement.classList.add("dark")}catch(e){}})();`;

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Qora Book",
  description: "Pembukuan konter pulsa yang mudah dipakai",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="id"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeBootScript }} />
      </head>
      <body className="min-h-full bg-background text-foreground">
        <Providers>{children}</Providers>
        <Suspense fallback={null}>
          <DocumentTitle />
        </Suspense>
      </body>
    </html>
  );
}
