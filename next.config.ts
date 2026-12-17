import type { NextConfig } from "next";

// Product photos are served from the R2 bucket's public address.
const storageHost = process.env.R2_PUBLIC_URL ? new URL(process.env.R2_PUBLIC_URL).hostname : null;

const nextConfig: NextConfig = {
  /* config options here */
  reactCompiler: true,

  /* external image domains */
  images: {
    remotePatterns: [
      ...(storageHost ? [{ protocol: "https" as const, hostname: storageHost }] : []),
      {
        protocol: "https",
        hostname: "res.cloudinary.com",
      },
      {
        protocol: "https",
        hostname: "images.unsplash.com",
      },
    ],
  },
};

export default nextConfig;
