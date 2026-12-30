import { MAP_HEIGHT, MAP_WIDTH } from "../turkiye-haritasi/shapes.ts";
import { REGION_COLORS, provinces } from "../turkiye-haritasi/provinces.ts";
import { cities, toMap } from "./map";
import type { Session } from "./session";

const WIDTH = 330;
const ratio = WIDTH / MAP_WIDTH;

/** Köşedeki küçük Türkiye haritası ve üstteki görev yazısı */
export class Compass {
  private readonly root = document.createElement("div");
  private readonly task = document.createElement("p");
  private readonly fact = document.createElement("p");
  private readonly canvas = document.createElement("canvas");
  private readonly base = document.createElement("canvas");

  constructor(parent: HTMLElement) {
    this.root.className = "tour-hud";
    this.task.className = "tour-task";
    this.fact.className = "tour-fact";
    const lines = document.createElement("div");
    lines.className = "tour-lines";
    lines.append(this.task, this.fact);
    this.canvas.className = "tour-map";
    this.task.setAttribute("aria-live", "polite");
    for (const canvas of [this.canvas, this.base]) [canvas.width, canvas.height] = [WIDTH, Math.ceil(MAP_HEIGHT * ratio)];
    this.root.append(lines, this.canvas);
    parent.append(this.root);
  }

  visible(on: boolean) {
    this.root.hidden = !on;
  }

  /** Üstte paketin gideceği yer durur. */
  ask(text: string) {
    this.write(this.task, text);
  }

  /** Altında, varılan ilin bilgisi kısa süre görünür. */
  tell(text: string) {
    this.write(this.fact, text);
  }

  private write(line: HTMLElement, text: string) {
    line.textContent = text;
    // Yazı her değişince yeniden zıplar.
    for (const animation of line.getAnimations()) {
      animation.cancel();
      animation.play();
    }
  }

  /** Damgası olan iller renklidir. */
  paint({ stamps, target }: Session) {
    const ctx = this.base.getContext("2d")!;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, WIDTH, this.base.height);
    ctx.scale(ratio, ratio);
    ctx.lineWidth = 2.2;
    ctx.strokeStyle = "#23285c";
    for (const { plate, region, d } of provinces) {
      const path = new Path2D(d);
      ctx.fillStyle = plate === target ? "#2fe05f" : stamps.has(plate) ? REGION_COLORS[region] : "#f4f6ff";
      ctx.fill(path);
      ctx.stroke(path);
    }
  }

  draw({ car, target }: Session, clock: number) {
    const ctx = this.canvas.getContext("2d")!;
    ctx.clearRect(0, 0, WIDTH, this.canvas.height);
    ctx.drawImage(this.base, 0, 0);
    const dot = ({ x, y }: { x: number; y: number }, r: number, color: string) => {
      ctx.beginPath();
      ctx.arc(x * ratio, y * ratio, r, 0, Math.PI * 2);
      ctx.fillStyle = color;
      ctx.fill();
      ctx.lineWidth = 3;
      ctx.strokeStyle = "#ffffff";
      ctx.stroke();
    };
    dot(toMap(cities[target - 1]), 8 + Math.sin(clock * 6) * 2, "#0f9a3a");
    dot(toMap(car), 7.5, "#e8322c");
  }

  remove() {
    this.root.remove();
  }
}
