import { box, circle, type Ctx } from "../draw";
import { startGame } from "../kit";
import { RIGHT, WRONG, keyColors } from "../palette";
import { QuizScene } from "../QuizScene";
import { REGIONS, REGION_COLORS, provinceOf, provinces } from "./provinces";
import { answerName, type Question } from "./rules";
import { MAP_HEIGHT, MAP_WIDTH } from "./shapes";
import type { Session } from "./session";

const LAND = "#f3efe2";
const TARGET = "#ff8a1f";
const ASPECT = MAP_HEIGHT / MAP_WIDTH;

let outlines: Path2D[] | null = null;

class MapScene extends QuizScene<Question, string> {
  private pins: { x: number; y: number }[] = [];
  private pinSize = 0;

  constructor(session: Session) {
    super("turkiye-haritasi", session, { right: 1500, wrong: 3000 });
  }

  /** Haritadaki numaraya dokunmak da cevaptır; en yakın numara seçilir. */
  protected optionAt(x: number, y: number) {
    const key = super.optionAt(x, y);
    if (key >= 0 || this.pins.length === 0) return key;
    const gaps = this.pins.map((pin) => Math.hypot(pin.x - x, pin.y - y));
    const nearest = Math.min(...gaps);
    return nearest < this.pinSize * 2 ? gaps.indexOf(nearest) : -1;
  }

  protected build() {
    const { width, height } = this.scale;
    const { unit, session: { question, picked } } = this;
    const { kind, options, correct } = question;
    const isShown = picked !== null;
    this.addTop();

    const top = unit * 0.14;
    const isWide = width > height * 1.15;
    const area = isWide
      ? { x: width * 0.03, y: height * 0.76, w: width * 0.94, h: height * 0.22 }
      : { x: width * 0.03, y: height * 0.58, w: width * 0.94, h: height * 0.4 };
    const text = unit * (isWide ? 0.085 : 0.1);
    const room = area.y - top - text * 2.5;
    const mapWidth = Math.min(width * 0.98, room / ASPECT);
    const mapY = top + text * 1.25 + room / 2;

    const title = kind === "find" ? `${answerName(question)} hangisi?` : kind === "region" ? "Bu hangi bölge?" : "Boyalı il hangisi?";
    this.addStage(() => {
      this.fit(this.label(width / 2, top + text * 0.55, title, text), width * 0.94);
      this.addMap(width / 2, mapY, mapWidth, question, picked);
      if (isShown) {
        const province = provinceOf(options[correct]);
        const fact = kind === "region" ? answerName(question) : `${province.name}: ${province.known}`;
        this.fit(this.label(width / 2, area.y - text * 0.6, fact, text * 0.72, { color: "#ffe14d" }), width * 0.94);
      }
    });

    // Cevaptan sonra numaraların hangi iller olduğu da görünür.
    const isNumber = kind === "find" && !isShown;
    this.addKeys(area, isWide ? 4 : 2, (i, { x, y, w }, alpha) => {
      const name = kind === "region" ? REGIONS[options[i]] : isNumber ? String(i + 1) : provinceOf(options[i]).name;
      this.addName(x, y, name, w * 0.88, unit * (isNumber ? 0.13 : 0.082)).setAlpha(alpha);
    });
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
      const color = picked !== null && i === correct ? RIGHT : i === picked ? WRONG : keyColors[i];
      const dot = this.texture(`numara-${color}-${Math.round(pin)}`, pin, pin, (ctx) => {
        circle(ctx, pin / 2, pin / 2, pin / 2, "#ffffff");
        circle(ctx, pin / 2, pin / 2, pin * 0.43, color);
      });
      this.add.image(at.x, at.y, dot);
      this.label(at.x, at.y, String(i + 1), pin * 0.8, { color: "#ffffff" });
    });
  }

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
