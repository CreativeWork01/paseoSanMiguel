import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    // Sources in /public/images are already WebP; next/image serves AVIF/WebP at the
    // size each device asks for.
    formats: ["image/avif", "image/webp"],
    qualities: [75],
    minimumCacheTTL: 60 * 60 * 24 * 30,
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  async redirects() {
    // Where the home page was tried out before it became the home page.
    return [{ source: "/v2/auto", destination: "/", permanent: false }];
  },
  async headers() {
    return [
      {
        // The hero's image sequence: fetched once, then kept by the browser for a month.
        source: "/frames/:path*",
        headers: [{ key: "Cache-Control", value: "public, max-age=2592000" }],
      },
    ];
  },
};

export default nextConfig;
