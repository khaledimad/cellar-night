import type { MetadataRoute } from "next";

// Lets a phone save the site to its home screen and open it like an app.
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Who's at the Cellar",
    short_name: "Cellar",
    description:
      "Follow your favourite comedians and get an email when they are added to a Comedy Cellar lineup.",
    start_url: "/",
    display: "standalone",
    background_color: "#fbf7f2",
    theme_color: "#1b1b1b",
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
  };
}
