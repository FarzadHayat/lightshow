import type { MetadataRoute } from "next";

/**
 * Web app manifest: lets phones and desktop browsers install lightshow as
 * an app. Icons are rendered from app/icon.svg on the dark app background
 * (the maskable one keeps the grid inside the safe zone).
 */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "lightshow",
    short_name: "lightshow",
    description: "Synchronised crowd light shows on phone screens",
    start_url: "/",
    scope: "/",
    display: "standalone",
    orientation: "any",
    background_color: "#0b0b10",
    theme_color: "#000000",
    icons: [
      {
        src: "/icon-192.png",
        sizes: "192x192",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icon-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icon-maskable-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
  };
}
