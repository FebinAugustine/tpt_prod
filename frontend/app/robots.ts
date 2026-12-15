import type { MetadataRoute } from "next";

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || "https://thepowertrainer.cloud";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: [
          "/api/",
          "/admin",
          "/admin-dashboard",
          "/all-users",
          "/all-products",
          "/all-banners",
          "/all-categories",
          "/user-dashboard",
          "/cart",
          "/checkout",
          "/orders",
          "/profile",
          "/settings",
          "/addresses",
          "/wishlist",
          "/reset-password",
          "/not-verified",
        ],
      },
    ],
    sitemap: `${SITE_URL}/sitemap.xml`,
    host: SITE_URL,
  };
}
