// App Router manifest route — Next serves this at /manifest.webmanifest.
// Colours are the light "Aviary" theme from lib/theme.ts (the default theme),
// so the install splash and the Android status bar match the app on first paint.
import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "Aviary — play online",
    short_name: "Aviary",
    description:
      "A distraction-free bird engine-builder you can play with friends across phones.",
    start_url: "/",
    scope: "/",
    display: "standalone",
    background_color: "#FBFAF7",
    theme_color: "#FBFAF7",
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      {
        src: "/icons/icon-maskable-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
  };
}
