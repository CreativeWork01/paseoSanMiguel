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
  async headers() {
    return [
      {
        // The image sequence of the dining room: fetched once, then kept by the browser for a month.
        // (Its addresses carry a version, so a new sequence is never mistaken for the old one.)
        source: "/frames/:path*",
        headers: [{ key: "Cache-Control", value: "public, max-age=2592000" }],
      },
    ];
  },
};

export default nextConfig;
