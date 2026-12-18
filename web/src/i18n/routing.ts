export type Locale = "en" | "id";

export const routing = {
  locales: ["en", "id"] as const,
  defaultLocale: "id" as const,
};