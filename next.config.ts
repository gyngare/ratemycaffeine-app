import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    // Cafe photos go through our own proxy so the Google key never reaches the browser.
    localPatterns: [{ pathname: "/api/photo/**" }, { pathname: "/assets/**" }],
    remotePatterns: [{ protocol: "https", hostname: "*.googleusercontent.com" }],
  },
  async redirects() {
    return [{ source: "/listing", destination: "/cafes", permanent: true }];
  },
};

export default nextConfig;
