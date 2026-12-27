import type * as Phaser from "phaser";
import { formatScore } from "@/lib/score";
import { playSound, vibrate } from "@/lib/sound";
import { box, circle, type Ctx } from "../draw";
import { BoardScene, startGame } from "../kit";
import { paletteColors } from "../palette";
import { HEARTS, type QuizEvent } from "../quiz";
import { REGIONS, REGION_COLORS, provinceOf, provinces } from "./provinces";
import { answerName, type Question } from "./rules";
import { MAP_HEIGHT, MAP_WIDTH } from "./shapes";
import type { Session } from "./session";

const INK = "#23285c";
const RIGHT = "#2fa84f";
const WRONG = "#d8343c";
const LAND = "#f3efe2";
const TARGET = "#ff8a1f";
const RIGHT_MS = 1500;
const WRONG_MS = 3000;
const ASPECT = MAP_HEIGHT / MAP_WIDTH;

let outlines: Path2D[] | null = null;

class MapScene extends BoardScene {
  private session: Session;
  private keys: { x: number; y: number; w: number; h: number }[] = [];
  private pins: { x: number; y: number }[] = [];
  private pinSize = 0;
  private showHearts!: (count: number) => void;
  private scoreText!: Phaser.GameObjects.Text;
  private answeredAt = 0;

  constructor(session: Session) {
    super("turkiye-haritasi");
    this.session = session;
  }

  protected start() {
    this.onCleanUp(this.session.subscribe(this.handleSession));
    this.listen("click", ({ x, y }) => {
      // Cevabı okuyan oyuncu beklemeden geçebilir.
      if (this.session.status.phase === "shown" && performance.now() - this.answeredAt > 500) return this.session.next();
      const key = this.keys.findIndex((area) => Math.abs(area.x - x) < area.w / 2 && Math.abs(area.y - y) < area.h / 2);
      if (key >= 0) return this.session.answer(key);
      // Haritadaki numaraya dokunmak da cevaptır; en yakın numara seçilir.
      const gaps = this.pins.map((pin) => Math.hypot(pin.x - x, pin.y - y));
      const nearest = Math.min(...gaps);
      if (nearest < this.pinSize * 2) this.session.answer(gaps.indexOf(nearest));
    });
    this.listenKeys(({ key }) => /^[1-4]$/.test(key) && this.session.answer(Number(key) - 1));
  }

  protected build() {
    const { width, height } = this.scale;
    const { session } = this;
    const { question, picked } = session;
    const { kind, options, correct } = question;
    const unit = Math.min(width, height * 0.75);
    const isShown = picked !== null;

    this.showHearts = this.addHearts(unit * 0.07, unit * 0.06, unit * 0.078, HEARTS);
    this.showHearts(session.hearts);
    this.scoreText = this.label(width - unit * 0.03, unit * 0.06, formatScore(session.score), unit * 0.1).setOrigin(1, 0.5);

    const top = unit * 0.13;
    const isWide = width > height * 1.15;
    const area = isWide
      ? { x: width * 0.03, y: height * 0.76, w: width * 0.94, h: height * 0.22 }
      : { x: width * 0.03, y: height * 0.58, w: width * 0.94, h: height * 0.4 };
    const text = unit * (isWide ? 0.085 : 0.1);
    const room = area.y - top - text * 2.5;
    const mapWidth = Math.min(width * 0.98, room / ASPECT);
    const mapY = top + text * 1.25 + room / 2;

    const title = kind === "find" ? `${answerName(question)} hangisi?` : kind === "region" ? "Bu hangi bölge?" : "Boyalı il hangisi?";
    this.fit(this.label(width / 2, top + text * 0.55, title, text), width * 0.94);
    this.addMap(width / 2, mapY, mapWidth, question, picked);
    if (isShown) {
      const province = provinceOf(options[correct]);
      const fact = kind === "region" ? answerName(question) : `${province.name}: ${province.known}`;
      this.fit(this.label(width / 2, area.y - text * 0.6, fact, text * 0.72, { color: "#ffe14d" }), width * 0.94);
    }

    const columns = isWide ? 4 : 2;
    const [cw, ch] = [area.w / columns, area.h / (4 / columns)];
    this.keys = options.map((_, i) => ({ x: area.x + cw * ((i % columns) + 0.5), y: area.y + ch * (Math.floor(i / columns) + 0.5), w: cw * 0.95, h: ch * 0.9 }));
    options.forEach((option, i) => {
      const { x, y, w, h } = this.keys[i];
      const color = !isShown ? this.theme.paperUnder : i === correct ? RIGHT : i === picked ? WRONG : this.theme.paperUnder;
      const isColored = color === RIGHT || color === WRONG;
      const back = this.texture(`cevap-${color}-${Math.round(w)}-${Math.round(h)}`, w, h, (ctx) => {
        box(ctx, 0, 0, w, h, unit * 0.045, "rgb(35 40 92 / 0.3)");
        box(ctx, 0, 0, w, h - unit * 0.014, unit * 0.045, color);
      });
      this.add.image(x, y, back).setAlpha(isShown && !isColored ? 0.55 : 1);
      // Cevaptan sonra numaraların hangi iller olduğu da görünür.
      const name = kind === "region" ? REGIONS[option] : kind === "find" && !isShown ? String(i + 1) : provinceOf(option).name;
      this.addName(x, y - unit * 0.007, name, w * 0.88, kind === "find" && !isShown ? unit * 0.13 : unit * 0.082, isColored ? "#ffffff" : this.theme.ink);
    });
    if (isShown && session.status.phase === "shown") {
      this.time.delayedCall(picked === correct ? RIGHT_MS : WRONG_MS, () => session.next());
    }
  }

  private addMap(x: number, y: number, width: number, { kind, options, correct }: Question, picked: number | null) {
    const scale = width / MAP_WIDTH;
    const height = width * ASPECT;
    const pin = Math.max(17, width * 0.028);
    this.pinSize = pin;
    const colorOf = (plate: number, region: number) => {
      if (kind === "region") return region === options[correct] ? (picked === null ? TARGET : RIGHT) : picked === null ? LAND : REGION_COLORS[region];
      if (plate === options[correct] && (kind === "name" || picked !== null)) return picked === null ? TARGET : RIGHT;
      if (picked !== null && plate === options[picked]) return WRONG;
      return kind === "find" && options.includes(plate) ? "#ffd166" : LAND;
    };
    const key = this.texture(`harita-${kind}-${options.join("-")}-${correct}-${picked}-${Math.round(width)}`, width, height, (ctx) => {
      ctx.save();
      ctx.scale(scale, scale);
      ctx.lineJoin = "round";
      ctx.lineWidth = 1 / scale;
      ctx.strokeStyle = "#7d86ad";
      outlines ??= provinces.map(({ d }) => new Path2D(d));
      outlines.forEach((outline, i) => {
        ctx.fillStyle = colorOf(i + 1, provinces[i].region);
        ctx.fill(outline);
        ctx.stroke(outline);
      });
      ctx.restore();
      if (kind === "name") {
        // Küçük illeri göstermek için boyalı ilin çevresinde halka vardır.
        const { x: px, y: py } = provinceOf(options[correct]);
        ring(ctx, px * scale, py * scale, Math.max(20, width * 0.045));
      }
    });
    this.add.image(x, y, key);
    this.pins = [];
    if (kind !== "find") return;
    options.forEach((plate, i) => {
      const { x: px, y: py } = provinceOf(plate);
      const at = { x: x - width / 2 + px * scale, y: y - height / 2 + py * scale };
      this.pins.push(at);
      const color = picked === null ? INK : i === correct ? RIGHT : i === picked ? WRONG : INK;
      const dot = this.texture(`numara-${color}-${Math.round(pin)}`, pin, pin, (ctx) => {
        circle(ctx, pin / 2, pin / 2, pin / 2, "#ffffff");
        circle(ctx, pin / 2, pin / 2, pin * 0.43, color);
      });
      this.add.image(at.x, at.y, dot);
      this.label(at.x, at.y, String(i + 1), pin * 0.8, { color: "#ffffff" });
    });
  }

  private fit(text: Phaser.GameObjects.Text, width: number) {
    return text.width > width ? text.setScale(width / text.width) : text;
  }

  private addName(x: number, y: number, name: string, width: number, size: number, color: string) {
    const text = this.label(x, y, name, size, { color }).setAlign("center");
    if (text.width > width) text.setText(name.replace(" ", "\n"));
    return this.fit(text, width);
  }

  private handleSession = (event: QuizEvent) => {
    this.rebuild();
    if (event.type !== "answer") return;
    this.answeredAt = performance.now();
    const { x, y } = this.keys[event.picked];
    const unit = Math.min(this.scale.width, this.scale.height * 0.75);
    if (event.points === 0) {
      playSound("wrong");
      vibrate(40);
      return;
    }
    playSound("complete");
    const { streak } = this.session.status;
    this.floatText(x, y - unit * 0.05, event.heart ? "Bir can!" : streak >= 3 && streak % 3 === 0 ? `${streak} doğru!` : `+${event.points}`, unit * 0.1, "#ffe14d");
    this.burst(x, y, paletteColors, 16, unit * 0.02);
    if (!this.calm) this.tweens.add({ targets: this.scoreText, scale: 1.25, duration: 120, yoyo: true });
  };
}

function ring(ctx: Ctx, x: number, y: number, radius: number) {
  for (const [color, line] of [["#ffffff", 5], ["#d8343c", 2.5]] as const) {
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.strokeStyle = color;
    ctx.lineWidth = line;
    ctx.stroke();
  }
}

export const createGame = (parent: HTMLElement, session: Session) => startGame(parent, new MapScene(session));
