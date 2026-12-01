import type { NextConfig } from "next";

// The game needs no server yet, so it is built as static files (`out/`) and
// hosted on GitHub Pages. Pages serves it under /<repo>, which the deploy
// workflow passes in as PAGES_BASE_PATH; locally it stays at /.
// Static export can't use Cache Components (partial prerendering), so they are off
// until the game moves to a host with a server.
const basePath = process.env.PAGES_BASE_PATH ?? "";

const nextConfig: NextConfig = {
  output: "export",
  basePath,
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
