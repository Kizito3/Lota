import type { MetadataRoute } from "next";
import { APP_NAME, SITE_DESCRIPTION } from "@/constants";

/** Lets phones add LOTA to the home screen with its own icon and open it like an app. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: APP_NAME,
    short_name: APP_NAME,
    description: SITE_DESCRIPTION,
    start_url: "/app",
    display: "standalone",
    background_color: "#f5f7f3",
    theme_color: "#114637",
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icon.svg", sizes: "any", type: "image/svg+xml" },
    ],
  };
}
