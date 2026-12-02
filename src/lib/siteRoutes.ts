export const SITE_URL = "https://craftech26.lovable.app";
export const publicRoutes = ["/", "/builds", "/assets", "/community-builds", "/litematica-guide", "/3d-view", "/mobs", "/armor", "/trims", "/privacy", "/terms"] as const;
export function isPrivateRoute(path: string) {
  return ["/admin", "/auth", "/profile", "/build-requests", "/block-test", "/mc-demo"].some(prefix => path === prefix || path.startsWith(`${prefix}/`));
}
export function isActiveRoute(path: string, href: string) {
  return path === href || (href === "/builds" && path.startsWith("/build/")) || (href !== "/" && path.startsWith(`${href}/`));
}
