import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
      },
    ],
    sitemap: "https://portfolio-seven-henna-jber2tbqry.vercel.app/sitemap.xml",
    host: "https://portfolio-seven-henna-jber2tbqry.vercel.app",
  };
}
