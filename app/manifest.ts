import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "Gift Voucher Studio",
    short_name: "Gift Voucher",
    description: "Create, edit, and share guest gift vouchers.",
    start_url: "/",
    scope: "/",
    display: "standalone",
    display_override: ["standalone", "minimal-ui"],
    background_color: "#ffffff",
    theme_color: "#ffffff",
    orientation: "portrait",
    icons: [
      { src: "/app-icons/chembarathi-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/app-icons/chembarathi-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/app-icons/chembarathi-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
