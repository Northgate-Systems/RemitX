import type { MetadataRoute } from "next";
import { APP_URL } from "@/lib/app-url";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      // Keep in sync with the `(app)` route group under src/app/(app)/ -
      // every one of those pages sits behind the auth check in src/proxy.ts,
      // so none of them belong in a crawler's index. Missing "/rates" here
      // let it slip through even though the proxy already requires a
      // session for it.
      disallow: ["/api/", "/dashboard", "/send", "/review", "/activity", "/anchors", "/routes", "/support", "/rates"],
    },
    sitemap: `${APP_URL}/sitemap.xml`,
  };
}