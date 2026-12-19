/** Dipanggil dari api() saat 401 agar shell bisa logout tanpa loop di /login. */
export const AUTH_UNAUTHORIZED_EVENT = "qora:unauthorized";

export function notifyUnauthorized() {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent(AUTH_UNAUTHORIZED_EVENT));
  }
}