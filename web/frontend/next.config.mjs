import { existsSync } from "node:fs";


const staticExport = process.env.RESEARCH_EXPORT === "1";
const basePath = staticExport ? (process.env.RESEARCH_BASE_PATH ?? "/sam") : "";
const camelWeights = [100, 200, 300, 400, 500, 800, 900].filter(weight =>
  existsSync(new URL(`./public/research/fonts/camel-${weight}.otf`, import.meta.url)));

/** @type {import('next').NextConfig} */
const nextConfig = {
  basePath,
  trailingSlash: true,
  env: {
    NEXT_PUBLIC_RESEARCH_MODE: staticExport ? "demo" : "local",
    NEXT_PUBLIC_RESEARCH_BASE_PATH: basePath,
    RESEARCH_CAMEL_WEIGHTS: camelWeights.join(","),
  },
  ...(staticExport ? { output: "export" } : {
    async rewrites() {
      const origin = process.env.RESEARCH_BACKEND_ORIGIN || "http://127.0.0.1:8000";
      return [{ source: "/api/:path*", destination: `${origin}/api/:path*` }];
    },
  }),
  reactStrictMode: true,
};

export default nextConfig;
