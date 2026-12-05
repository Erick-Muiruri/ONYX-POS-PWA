import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "ONYX Beauty Shop Cyber — Inventory & POS",
    short_name: "ONYX POS",
    description: "Point of Sale & Inventory Management for ONYX Beauty Shop & Cyber",
    start_url: "/pos",
    display: "standalone",
    background_color: "#0c0c0f",
    theme_color: "#eab308",
    orientation: "portrait-primary",
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
      {
        src: "/icons/icon-512-maskable.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
  };
}