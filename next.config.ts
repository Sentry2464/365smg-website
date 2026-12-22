import type { NextConfig } from "next";

// For GitHub Pages project sites the app is served under /<repo>.
// CI sets PAGES_BASE_PATH=/365smg-website; local builds leave it empty.
// (Clear it / set a custom domain later to serve from the root.)
const basePath = process.env.PAGES_BASE_PATH || "";

const nextConfig: NextConfig = {
  output: "export",
  images: { unoptimized: true },
  basePath,
  assetPrefix: basePath || undefined,
  trailingSlash: true,
};

export default nextConfig;
