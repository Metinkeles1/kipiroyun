import type { Point } from "../input.ts";
import { BALL, GOAL, type Shot, type Spot } from "./rules.ts";

export type Step = Point & { at: number };
/** Ekrandaki noktanın kale düzlemindeki yeri */
type Project = (point: Point) => Spot | null;

/** Fiske sayılan en uzun süre (ms); daha yavaş kaydıran nişan alıyordur. */
const FLICK = 300;
/** Falso yalnızca bir çırpıda çizilen kıvrımdan alınır; nişan ararken gezinen parmak topu eğmez. */
const SWEEP = 700;
/** Yavaş nişan alanın vuruşu da kaleciyi geçecek kadar serttir. */
const CALM_POWER = 0.55;
/** Kalenin dibinden aşağıda kalan parmak bu yüksekliğe nişan alır. */
const LOW = 0.9;

/** Kenarı biraz aşan parmak kaleyi kaçırmaz, çok aşan kaçırır. */
const soften = (value: number, edge: number) => (value > edge ? edge + (value - edge) * 0.4 : value);

/** Parmağın çizdiği yoldan atış. Parmak neredeyse top oraya gider; hiç yer göstermiyorsa null döner. */
export function aimFrom(path: readonly Step[], height: number, project: Project): Shot | null {
  const [start, end] = [path[0], path[path.length - 1]];
  const [dx, dy] = [end.x - start.x, end.y - start.y];
  const [length, took] = [Math.hypot(dx, dy), end.at - start.at];
  let hit = project(end);
  if (!hit) return null;
  const still = length < height * 0.025;
  if (hit.y >= 0.3) {
    // Kaydırmadan dokunan, yalnızca kalenin içini seçebilir.
    if (still && (Math.abs(hit.x) > GOAL.wide / 2 + 0.3 || hit.y > GOAL.tall + 0.3)) return null;
  } else {
    if (still || dy > height * 0.12) return null;
    // Fiske kendi yönünde, yavaş parmak dümdüz yukarı uzatılır.
    const slope = took < FLICK && dy < -length * 0.25 ? dx / dy : 0;
    for (let up = 0; hit && hit.y < LOW && up < height; up += height * 0.01) hit = project({ x: end.x - slope * up, y: end.y - up });
    if (!hit) return null;
  }
  let curve = 0;
  if (took < SWEEP && dy < -length * 0.25 && !still) {
    let bend = 0;
    for (const { x, y } of path) {
      const away = (-(x - start.x) * dy + (y - start.y) * dx) / length;
      if (Math.abs(away) > Math.abs(bend)) bend = away;
    }
    if (Math.abs(bend / length) > 0.05) curve = Math.max(-1, Math.min(1, bend / length / 0.24));
  }
  const speed = took < SWEEP ? length / height / Math.max(0.05, took / 1000) : 0;
  return {
    x: Math.sign(hit.x) * soften(Math.abs(hit.x), GOAL.wide / 2 - 0.3),
    y: Math.max(BALL, soften(hit.y, GOAL.tall - 0.4)),
    curve,
    power: CALM_POWER + (1 - CALM_POWER) * Math.max(0, Math.min(1, (speed - 0.8) / 2)),
  };
}
