import { Helmet } from "react-helmet-async";
import { useLocation } from "react-router-dom";

const SITE = "https://craftech26.lovable.app";
const PRIVATE = ["/admin", "/auth", "/profile", "/build-requests", "/block-test", "/mc-demo"];

/** Per-page title, description, canonical and social tags. */
export const Seo = ({ title, description, path }: { title: string; description: string; path: string }) => {
  const url = `${SITE}${path}`;
  return (
    <Helmet>
      <title>{title}</title>
      <meta name="description" content={description} />
      <link rel="canonical" href={url} />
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
  if (!PRIVATE.some((p) => pathname === p || pathname.startsWith(p + "/"))) return null;
  return (
    <Helmet>
      <meta name="robots" content="noindex, nofollow" />
    </Helmet>
  );
};
