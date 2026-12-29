import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Sổ chi tiêu",
    short_name: "Chi tiêu",
    start_url: "/",
    display: "standalone",
    background_color: "#f5f6f3",
    theme_color: "#1d5c48",
    icons: [{ src: "/icon.svg", sizes: "any", type: "image/svg+xml" }],
  };
}
