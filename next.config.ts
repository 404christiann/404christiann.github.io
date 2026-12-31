import type { NextConfig } from "next";
import path from "path";

/** @type {import('next').NextConfig} */
const nextConfig: NextConfig = {
  // Hides the Next.js badge that `next dev` draws over the demo iframe
  devIndicators: false,
  async rewrites() {
    return {
      beforeFiles: [
        { source: '/', destination: '/founderfolio-apple.html' },
      ],
    };
  },
  turbopack: {
    root: path.resolve(__dirname),
  },
};

export default nextConfig;
