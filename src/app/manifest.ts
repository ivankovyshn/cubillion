import type { MetadataRoute } from "next";

// Lets the game be added to a phone's home screen and open like an app, without
// the browser bars. Paths are relative to the manifest, so they work both locally
// and under /cubillion on GitHub Pages. There is no start_url on purpose: the app
// opens the page it was added from, so adding it from the ?test link keeps test mode.
// Icons are drawn by scripts/app-icons.sh.

// Built once into out/ (static export has no server to answer it per request).
export const dynamic = "force-static";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Cubillion",
    short_name: "Cubillion",
    description: "Daily cubing trivia. Rare answers solve the cube.",
    scope: "./",
    display: "standalone",
    orientation: "portrait",
    background_color: "#0a0b0d",
    theme_color: "#0a0b0d",
    icons: [
      { src: "icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "icons/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
