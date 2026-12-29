import { formatScore } from "@/lib/score";
import { heart } from "../draw";
import type { Point } from "../input";

/** Sahnenin üstündeki yazılar: puan, canlar ve uçan sözler. Tuvale değil sayfaya yazılır; her ekranda keskin kalır. */
export class Hud {
  private readonly root = document.createElement("div");
  private readonly points = document.createElement("span");
  private readonly lives = document.createElement("span");
  private readonly clock = document.createElement("span");
  private readonly corner = document.createElement("span");
  private shown = -1;

  constructor(parent: HTMLElement) {
    this.root.className = "stage-hud";
    this.points.className = "stage-score";
    this.lives.className = "stage-lives";
    this.clock.className = "stage-clock";
    this.corner.className = "stage-note";
    this.root.append(this.lives, this.clock, this.points, this.corner);
    parent.append(this.root);
  }

  visible(on: boolean) {
    this.root.hidden = !on;
  }

  score(value: number) {
    this.points.textContent = formatScore(value);
  }

  /** Kalan süre; azalınca kırmızı yanıp söner. */
  time(seconds: number) {
    const text = seconds < 5 ? seconds.toFixed(1).replace(".", ",") : String(Math.ceil(seconds));
    if (this.clock.textContent !== text) this.clock.textContent = text;
    this.clock.toggleAttribute("data-low", seconds < 5);
  }

  /** Sağ köşedeki küçük bilgi: hız gibi */
  note(text: string) {
    if (this.corner.textContent !== text) this.corner.textContent = text;
  }

  hearts(count: number, max: number) {
    if (count === this.shown) return;
    const lost = this.shown;
    const fresh = lost < 0 ? " data-new" : "";
    this.shown = count;
    this.lives.innerHTML = Array.from({ length: max }, (_, i) =>
      `<svg viewBox="-.6 -.6 1.2 1.2"${fresh}${i >= count ? ` data-empty${i < lost ? " data-lost" : ""}` : ""}><path d="${heart(0, 0, 0.46)}"/></svg>`).join("");
  }

  /** Yükselip kaybolan söz. `big` sonuç sözüdür. */
  say(text: string, { x, y }: Point, options: { color?: string; big?: boolean } = {}) {
    const label = document.createElement("span");
    label.className = "stage-word";
    if (options.big) {
      // Harfler sırayla girer; uzun söz ekrana sığacak kadar küçülür.
      label.dataset.big = "";
      label.style.setProperty("--fit", `${Math.min(6, (this.root.clientWidth / 16) * (2.05 / text.length)).toFixed(2)}rem`);
      label.append(...[...text].map((letter, i) => {
        const span = document.createElement("span");
        span.textContent = letter;
        span.style.animationDelay = `${i * 28}ms`;
        return span;
      }));
    } else label.textContent = text;
    if (options.color) label.style.color = options.color;
    // Söz kenardan taşmasın diye ortaya doğru çekilir.
    const width = this.root.clientWidth;
    this.root.append(label);
    const half = label.offsetWidth / 2 + 6;
    label.style.left = `${Math.max(half, Math.min(width - half, x))}px`;
    label.style.top = `${Math.max(56, y)}px`;
    window.setTimeout(() => label.remove(), options.big ? 1300 : 950);
  }

  remove() {
    this.root.remove();
  }
}
