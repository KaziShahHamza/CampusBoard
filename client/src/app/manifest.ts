/**
 * Web App Manifest for CampusBoard (Next.js App Router).
 *
 * Exposes PWA metadata, brand theme colors, and the custom CampusBoard SVG
 * icon for browser tabs, bookmarks, and home-screen installs.
 */

import type { MetadataRoute } from "next";

// Generate the CampusBoard web application manifest
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "CampusBoard — University Community",
    short_name: "CampusBoard",
    description:
      "Single campus-wide university community for discussions, anonymous complaints, upcoming events, and real-time student chat.",
    start_url: "/",
    display: "standalone",
    background_color: "#F3F4F6",
    theme_color: "#2563EB",
    icons: [
      {
        src: "/icon.svg",
        sizes: "any",
        type: "image/svg+xml",
        purpose: "any",
      },
    ],
  };
}
