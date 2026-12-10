import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  // The Lineups tab used to live at /tonight.
  redirects() {
    return [
      { source: "/tonight", destination: "/lineups", permanent: true },
      // The chat used to be its own page; it now opens from the corner button.
      { source: "/ask", destination: "/", permanent: false },
    ];
  },
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
