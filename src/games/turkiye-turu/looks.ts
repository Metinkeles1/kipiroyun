import type { Pick } from "@/lib/picks";
import type { ModelName } from "../stage3d/props/catalog";

export type Ride = Pick & { model: ModelName; paint: string };
export const RIDE_KEY = "turkiye-turu:car";
export const PASSPORT_KEY = "turkiye-turu:passport";

/** Arabalar yalnızca görünüşte farklıdır, hızları aynıdır. */
export const rides: readonly Ride[] = [
  { id: "taksi", name: "Taksi", stars: 0, model: "taxi", paint: "#ffb21f" },
  { id: "aile", name: "Aile arabası", stars: 0, model: "sedan", paint: "#3f86d8" },
  { id: "gezgin", name: "Gezgin", stars: 25, model: "wagon", paint: "#8a94ad" },
  { id: "minik", name: "Minik", stars: 60, model: "hatchback", paint: "#e2574c" },
  { id: "polis", name: "Polis", stars: 120, model: "police", paint: "#2f3550" },
];

/** Kayıttan yalnızca geçerli plakalar okunur. */
export const parsePassport = (value: unknown) => (Array.isArray(value) ? [...new Set(value.filter((plate): plate is number => Number.isInteger(plate) && plate >= 1 && plate <= 81))] : []);

/** Listedeki üç hatıranın renkleri: kart, harita iğnesi, ışık sütunu ve römork aynı renktir. */
export const SLOTS = ["#ff4f8b", "#ff9f1a", "#8b4dff"] as const;
