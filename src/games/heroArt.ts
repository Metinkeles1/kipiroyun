import { INK, path, type Ctx } from "./draw";
import type { Hero, Ink, Part } from "./heroes";

export type Layer = { parts: Part[]; ink: Ink[] };

/** Katmanları 100x100 birimlik karede arkadan öne çizer. */
export function drawLayers(ctx: Ctx, layers: readonly Layer[]) {
  for (const { parts, ink } of layers) {
    for (const { d, color } of parts) {
      path(ctx, d, color);
      path(ctx, d, INK, 1.1);
    }
    for (const { d, width, color = INK } of ink) path(ctx, d, color, width);
  }
}

export const drawHero = (ctx: Ctx, { parts, ink }: Hero) => drawLayers(ctx, [{ parts, ink }]);

/** Kahramanın tek renk gölgesi */
export function drawShadow(ctx: Ctx, { parts }: Hero, color: string) {
  for (const { d } of parts) {
    path(ctx, d, color);
    path(ctx, d, color, 1.1);
  }
}
