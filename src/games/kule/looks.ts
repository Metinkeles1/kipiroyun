import type { Pick } from "@/lib/picks";

export type Crane = Pick & { body: string; stripe: string };
export const CRANE_KEY = "kule:crane";

/** Vinç renkleri yalnızca görünüştür. */
export const cranes: readonly Crane[] = [
  { id: "sari", name: "Sarı", stars: 0, body: "#ffc21f", stripe: "#23285c" },
  { id: "kirmizi", name: "Kırmızı", stars: 0, body: "#f0413a", stripe: "#ffffff" },
  { id: "nane", name: "Nane", stars: 20, body: "#16b89a", stripe: "#fff3a0" },
  { id: "pembe", name: "Pembe", stars: 50, body: "#ff5f9e", stripe: "#ffffff" },
  { id: "mor", name: "Mor", stars: 90, body: "#8b4dff", stripe: "#ffd33d" },
  { id: "gece", name: "Gece", stars: 150, body: "#2a2d57", stripe: "#5fe3cc" },
];
