/** Halaman demo TailAdmin — aktif jika env true atau super_admin (di sidebar). */
export function showTailAdminDemos(): boolean {
  return process.env.NEXT_PUBLIC_SHOW_TAILADMIN_DEMOS === "true";
}

export const TAILADMIN_DEMO_PREFIX = "/tailadmin-demo";