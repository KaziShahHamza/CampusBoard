/**
 * Next.js Configuration for CampusBoard Frontend.
 *
 * Configures strict React mode and remote image allowances for user avatars
 * stored in Supabase Storage public buckets.
 */

import type { NextConfig } from "next";

// Base Next.js configuration for CampusBoard web client
const nextConfig: NextConfig = {
  reactStrictMode: true,
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "**.supabase.co",
        pathname: "/storage/v1/object/public/avatars/**",
      },
    ],
  },
};

export default nextConfig;
