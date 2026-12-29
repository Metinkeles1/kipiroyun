import type { Pick } from "@/lib/picks";

export type Paint = Pick & { body: string; stripe: string; rim: string };
export const PAINT_KEY = "kar-rallisi:paint";

/** Araç boyaları yalnızca görünüştür, hepsi aynı hızdadır. */
export const paints: readonly Paint[] = [
  { id: "kirmizi", name: "Kırmızı", stars: 0, body: "#e2262b", stripe: "#ffffff", rim: "#ffffff" },
  { id: "mavi", name: "Mavi", stars: 0, body: "#1f6fe0", stripe: "#ffd33d", rim: "#ffd33d" },
  { id: "turuncu", name: "Turuncu", stars: 20, body: "#ff7a1a", stripe: "#23285c", rim: "#e8edf6" },
  { id: "nane", name: "Nane", stars: 50, body: "#16b89a", stripe: "#ffffff", rim: "#ff7a1a" },
  { id: "pembe", name: "Pembe", stars: 90, body: "#ff4f97", stripe: "#3a2f8f", rim: "#ffffff" },
  { id: "gece", name: "Gece", stars: 150, body: "#2a2d57", stripe: "#ffc21f", rim: "#ffc21f" },
];
