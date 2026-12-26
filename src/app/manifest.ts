import type { MetadataRoute } from "next";
import { site } from "@/lib/site";

export const dynamic = "force-static";

/** Site telefonun ana ekranına eklenince görünen ad ve simge. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: site.name,
    short_name: site.name,
    description: site.description,
    lang: "tr",
    start_url: "/",
    display: "standalone",
    background_color: "#bfe7ff",
    theme_color: "#bfe7ff",
    icons: [
      { src: "/simge-192.png", sizes: "192x192", type: "image/png" },
      { src: "/simge-512.png", sizes: "512x512", type: "image/png" },
      { src: "/simge-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
