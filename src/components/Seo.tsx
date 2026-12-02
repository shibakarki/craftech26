import { Helmet } from "react-helmet-async";
import { useLocation } from "react-router-dom";

import { SITE_URL as SITE, isPrivateRoute } from "@/lib/siteRoutes";

/** Per-page title, description, canonical and social tags. */
export const Seo = ({ title, description, path }: { title: string; description: string; path: string }) => {
  const url = `${SITE}${path}`;
  return (
    <Helmet>
      <title>{title}</title>
      <meta name="description" content={description} />
      <link rel="canonical" href={url} />
      <meta property="og:type" content="website" />
      <meta property="og:title" content={title} />
      <meta property="og:description" content={description} />
      <meta property="og:url" content={url} />
      <meta name="twitter:title" content={title} />
      <meta name="twitter:description" content={description} />
    </Helmet>
  );
};

/** Keeps private/admin/test pages out of search results. */
export const PrivateRouteNoindex = () => {
  const { pathname } = useLocation();
  if (!isPrivateRoute(pathname)) return null;
  const label = pathname.startsWith("/admin") ? "Admin" : pathname === "/auth" ? "Sign in" : pathname === "/profile" ? "Your profile" : pathname === "/build-requests" ? "Build requests" : "Preview tools";
  return (
    <Helmet>
      <title>{label} — Craft &amp; Build</title>
      <meta name="description" content={`${label} on Craft & Build.`} />
      <link rel="canonical" href={`${SITE}${pathname}`} />
      <meta property="og:url" content={`${SITE}${pathname}`} />
      <meta property="og:title" content={`${label} — Craft & Build`} />
      <meta property="og:description" content={`${label} on Craft & Build.`} />
      <meta name="robots" content="noindex, nofollow" />
    </Helmet>
  );
};
