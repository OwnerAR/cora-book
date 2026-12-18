export { default as Link } from "next/link";
export {
  usePathname,
  useRouter,
  redirect,
} from "next/navigation";

export function getPathname() {
  if (typeof window === "undefined") return "/";
  return window.location.pathname;
}