import type * as Phaser from "phaser";
import { formatScore, parseBest } from "@/lib/score";
import { playSound, vibrate } from "@/lib/sound";
import { readStored } from "@/lib/storage";
import { circle, star, type Ctx } from "../draw";
import { BoardScene, startGame, type Point } from "../kit";
import { paletteColors } from "../palette";
import { BUS_COLORS, drawBusBack, drawCoinFace, drawHigh, drawKite, drawLow, drawPower, drawProp, drawRunner, drawWall, regions, type Region } from "./art";
import { JUMP_HEIGHT, JUMP_SECONDS, LANE, REGION_LENGTH, SLIDE_SECONDS, type Obstacle } from "./rules";
import { RUNNER_KEY, findRunner, granny, type Pose } from "./runners";
import { KITE_SECONDS, MAGNET_SECONDS, type Move, type Session, type SessionEvent } from "./session";
import { DEPTH, FAR, View, mix } from "./view";

const ROAD = 3.15;
const WALK = 5;
const HOUSE = 7;
/** Kahramanın boyu, dünya biriminde */
const TALL = 2.9;
const STRIDE: Pose[] = ["left", "pass", "right", "pass"];
const WARNINGS = ["Gel buraya!", "Terlik geliyor!", "Yavaş ol yavrum!"];
const hash = (n: number) => Math.abs(Math.sin(n * 91.7 + 3.1) * 43758.5) % 1;

/** Gölgede kalan yüzün rengi */
const darker = (color: string) => `#${[1, 3, 5].map((i) => Math.round(parseInt(color.slice(i, i + 2), 16) * 0.78).toString(16).padStart(2, "0")).join("")}`;

class StreetScene extends BoardScene {
  private session: Session;
  private canvasTexture!: Phaser.Textures.CanvasTexture;
  private ctx!: Ctx;
  private view!: View;
  private sprites = new Map<string, HTMLCanvasElement>();
  private scoreText!: Phaser.GameObjects.Text;
  private coinText!: Phaser.GameObjects.Text;
  private stride = 0;
  private clock = 0;
  private squash = 1;
  private airTime = 0;
  /** Terlik Nine'nin yakınlığı: 0 görünmez, 1 hemen arkada */
  private grannyNear = 0;
  private fallen = 0;
  private best = 0;
  private beaten = true;
  private coinRun = 0;
  private lastCoin = -9;
  private touch: { id: number; from: Point; done: boolean } | null = null;

  constructor(session: Session) {
    super("mahalle-kosusu");
    this.session = session;
  }

  protected start() {
    this.onCleanUp(this.session.subscribe(this.handleSession));
    this.listen("pointerdown", (from, event) => {
      this.touch = { id: event.pointerId, from, done: false };
      this.game.canvas.setPointerCapture(event.pointerId);
    });
    this.listen("pointermove", ({ x, y }, event) => {
      const { touch } = this;
      if (!touch || touch.id !== event.pointerId) return;
      const [dx, dy] = [x - touch.from.x, y - touch.from.y];
      if (Math.max(Math.abs(dx), Math.abs(dy)) < this.view.unit * 0.42) return;
      this.session.move(Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? "left" : "right") : dy < 0 ? "up" : "down");
      // Parmak kalkmadan ikinci kaydırma da yapılabilir.
      this.touch = { ...touch, from: { x, y }, done: true };
    });
    this.listen("pointerup", () => {
      // Kaydırmadan dokunan zıplar.
      if (this.touch && !this.touch.done) this.session.move("up");
      this.touch = null;
    });
    this.listen("pointercancel", () => (this.touch = null));
    const keys: Record<string, Move> = { ArrowLeft: "left", a: "left", ArrowRight: "right", d: "right", ArrowUp: "up", w: "up", " ": "up", ArrowDown: "down", s: "down" };
    this.listenKeys((event) => {
      const move = keys[event.key];
      if (!move || this.session.status.phase !== "running") return;
      event.preventDefault();
      if (!event.repeat) this.session.move(move);
    });
  }

  protected build() {
    const { width, height } = this.scale;
    const key = `sokak-${width}-${height}`;
    this.canvasTexture = this.textures.exists(key) ? (this.textures.get(key) as Phaser.Textures.CanvasTexture) : this.textures.createCanvas(key, width, height)!;
    this.ctx = this.canvasTexture.getContext();
    this.view = new View(this.ctx, width, height);
    this.sprites.clear();
    this.add.image(0, 0, key).setOrigin(0);
    const size = Math.min(width / 8, height / 12);
    this.scoreText = this.label(width / 2, size * 0.75, "", size * 1.15, { color: "#ffffff" }).setDepth(51).setStroke("#23285c", size * 0.24);
    this.coinText = this.label(width - size * 1.15, size * 0.75, "", size * 0.8, { color: "#ffde6b" }).setOrigin(1, 0.5).setDepth(51).setStroke("#23285c", size * 0.2);
    this.draw();
  }

  update(_time: number, delta: number) {
    const seconds = Math.min(delta, 50) / 1000;
    const { session } = this;
    const { phase } = session.status;
    this.clock += seconds;
    if (phase === "running") {
      session.update(delta / 1000);
      this.stride += seconds * session.speed * 0.62;
      this.airTime = session.y > 0 ? this.airTime + seconds : 0;
    } else if (phase === "over") this.fallen = Math.min(1, this.fallen + seconds * 2.6);
    const near = phase === "over" ? 1 : phase === "running" && session.chase > 0 ? Math.min(1, session.chase / 1.5) * 0.75 : 0;
    this.grannyNear += (near - this.grannyNear) * Math.min(1, seconds * 5);
    this.squash += (1 - this.squash) * Math.min(1, seconds * 9);
    this.draw();
  }

  // ---- Çizim ----

  private sprite(key: string, width: number, height: number, draw: (ctx: Ctx) => void) {
    const found = this.sprites.get(key);
    if (found) return found;
    const canvas = document.createElement("canvas");
    const scale = Math.max(1, (this.view.unit * 3.2) / 100);
    canvas.width = Math.ceil(width * scale);
    canvas.height = Math.ceil(height * scale);
    const ctx = canvas.getContext("2d")!;
    ctx.scale(scale, scale);
    draw(ctx);
    this.sprites.set(key, canvas);
    return canvas;
  }

  private draw() {
    const { session, view, ctx } = this;
    const { width, height } = this.scale;
    const { z } = session;
    const region = regions[Math.floor(z / REGION_LENGTH) % regions.length];
    view.camera = session.x * 0.6;
    view.lift = Math.max(0, session.y - JUMP_HEIGHT) * 0.85;
    this.drawHeaven(region);
    this.drawStreet(region);
    this.drawSides(region);

    // Yoldaki her şey uzaktan yakına çizilir.
    type Item = { z: number; draw: () => void };
    const items: Item[] = [];
    const add = (at: number, draw: () => void) => at > -DEPTH + 1.2 && at < FAR && items.push({ z: at, draw });
    for (const obstacle of session.street.obstacles) {
      const from = obstacle.z - z;
      if (from + obstacle.length > -DEPTH + 1.2 && from < FAR) items.push({ z: Math.max(from, obstacle.kind === "bus" && from < 0 ? -0.01 : from), draw: () => this.drawObstacle(obstacle, from, region) });
    }
    for (const coin of session.street.coins) add(coin.z - z, () => this.drawCoin(coin.lane * LANE, coin.y, coin.z - z));
    for (const power of session.street.powers) {
      add(power.z - z, () => {
        const image = this.sprite(`guc-${power.kind}`, 100, 100, (c) => {
          c.translate(50, 50);
          c.scale(48, 48);
          drawPower(c, power.kind);
        });
        const bob = this.calm ? 0 : Math.sin(this.clock * 5) * 0.12;
        view.sprite(image, power.lane * LANE, 0.6 + bob, power.z - z, 1.5, 1.5);
      });
    }
    add(0, () => this.drawHero());
    if (this.grannyNear > 0.03) add(-0.2 - (1 - this.grannyNear) * 3.4 - 0.9, () => this.drawGranny());
    items.sort((a, b) => b.z - a.z);
    for (const item of items) item.draw();
    if (region.snow && !this.calm) this.drawSnow(width, height);
    this.drawSpeedLines(width, height);
    this.drawPanel(width);
    ctx.globalAlpha = 1;
    this.canvasTexture.refresh();
  }

  private drawHeaven({ sky, lit }: Region) {
    const { ctx, view } = this;
    const { width } = this.scale;
    const gradient = ctx.createLinearGradient(0, 0, 0, view.horizon);
    gradient.addColorStop(0, sky[0]);
    gradient.addColorStop(1, sky[1]);
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, width, view.horizon + 2);
    const size = view.unit;
    if (lit) {
      for (let i = 0; i < 26; i++) star(ctx, hash(i) * width, hash(i + 50) * view.horizon * 0.8, size * (0.04 + hash(i + 9) * 0.07), "#ffffff", 4, 0.35);
      circle(ctx, width * 0.62, view.horizon * 0.45, size * 0.5, "#fdf6d8");
      return;
    }
    circle(ctx, width * 0.6, view.horizon * 0.5, size * 0.55, "#fff3b8");
    ctx.fillStyle = "rgb(255 255 255 / 0.85)";
    for (const [x, y, s] of [[0.2, 0.42, 0.42], [0.86, 0.3, 0.34], [0.5, 0.2, 0.28]]) {
      const cx = ((x * width + this.clock * size * 0.12) % (width * 1.2)) - width * 0.1;
      ctx.beginPath();
      ctx.arc(cx, view.horizon * y, s * size, 0, Math.PI * 2);
      ctx.arc(cx + s * size * 1.2, view.horizon * y - s * size * 0.4, s * size * 1.25, 0, Math.PI * 2);
      ctx.arc(cx + s * size * 2.5, view.horizon * y, s * size, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  private drawStreet({ ground, walk, road, dash, haze }: Region) {
    const { view, ctx } = this;
    const { width, height } = this.scale;
    const { z } = this.session;
    ctx.fillStyle = ground;
    ctx.fillRect(0, view.horizon, width, height);
    view.floor(walk, -WALK - 3, WALK + 3, -DEPTH, FAR);
    view.floor(mix(road, "#000000", 0.3), -ROAD - 0.22, ROAD + 0.22, -DEPTH, FAR);
    view.floor(road, -ROAD, ROAD, -DEPTH, FAR);
    // Kaldırım taşları ve şerit çizgileri hız duygusu verir.
    for (let at = -DEPTH - ((z + DEPTH) % 3.5); at < 48; at += 3.5) {
      for (const side of [-1, 1]) {
        view.floor(mix(walk, "#000000", 0.13), side * (ROAD + 0.25), side * WALK, at, at + 0.14);
        view.floor(dash, side * 1 - 0.05, side * 1 + 0.05, at, at + 1.7);
      }
    }
    const fog = ctx.createLinearGradient(0, view.horizon, 0, view.horizon + height * 0.1);
    fog.addColorStop(0, haze);
    fog.addColorStop(1, "rgb(255 255 255 / 0)");
    ctx.fillStyle = fog;
    ctx.fillRect(0, view.horizon, width, height * 0.1);
  }

  private drawSides(region: Region) {
    const { z } = this.session;
    const first = Math.floor((z - DEPTH) / HOUSE);
    for (let index = first + Math.ceil(FAR / HOUSE); index >= first; index--) {
      const at = index * HOUSE - z;
      for (const side of [-1, 1] as const) {
        const kind = side === -1 ? region.left : region.right;
        if (kind === "sea") this.drawSea(side, at, index);
        else if (kind === "trees") {
          for (const [dx, dz] of [[9.5, 5], [7, 3]]) this.drawProp("pine", side * dx, at + dz, 3.2, region);
        } else this.drawHouse(side, at, index, region, kind === "stalls");
        if (index % 2 === (side === 1 ? 0 : 1)) this.drawProp(kind === "sea" ? "umbrella" : index % 4 < 2 ? "lamp" : "tree", side * (WALK - 0.75), at + 1, kind === "sea" ? 2 : 2.2, region);
      }
      // Sokağın üstünden geçen bayraklar
      if (index % 5 === 0 && at > -1) this.drawFlags(at, region);
    }
  }

  private drawHouse(side: 1 | -1, at: number, index: number, region: Region, isStall: boolean) {
    const { view } = this;
    const seed = index * 2 + (side === 1 ? 1 : 0);
    const fade = Math.min(0.92, Math.max(0, (at - 6) / 62) ** 0.8);
    const tint = (color: string) => mix(color, region.haze, fade);
    const color = region.walls[Math.floor(hash(seed) * region.walls.length)];
    const [z1, z2] = [Math.max(at, -DEPTH + 1.3), at + HOUSE - 0.15];
    if (z2 <= z1) return;
    const x = side * (WALK + 0.1);
    const tall = isStall ? 3 : 5.4 + Math.floor(hash(seed + 7) * 3) * 1.5;
    // Kameraya bakan yan duvar, sonra sokağa bakan cephe
    if (at > -DEPTH + 1.3) view.quad(tint(darker(color)), [x, 0, at], [x, tall, at], [side * 14, tall, at], [side * 14, 0, at]);
    view.wall(tint(color), x, 0, tall, z1, z2);
    if (isStall) {
      // Tezgâh: çizgili tente, altında meyveler
      const colors = ["#ff5f6d", "#ffffff"];
      for (let i = 0; i < 6; i++) {
        const [a, b] = [at + i * 1.14, at + (i + 1) * 1.14];
        if (a < -DEPTH + 1.3) continue;
        view.quad(tint(colors[i % 2]), [x, 3.3, a], [x, 3.3, b], [side * (WALK - 1.5), 2.5, b], [side * (WALK - 1.5), 2.5, a]);
      }
      if (at > -DEPTH + 1.3) {
        view.wall(tint("#b9773f"), side * (WALK - 1), 0, 0.9, at + 0.4, at + 6);
        view.floor(tint("#d99a55"), side * (WALK - 1), x, at + 0.4, at + 6, 0.9);
        const fruit = ["#ff7a1f", "#e8433c", "#a6e077", "#ffd33d"];
        for (let i = 5; i >= 0; i--) for (const dx of [0.35, 0.8]) {
          const scale = view.scale(at + 0.9 + i * 0.85);
          const [px, py] = view.at(side * (WALK - 1 + dx), 1.1, at + 0.9 + i * 0.85);
          circle(this.ctx, px, py, scale * 0.24, tint(fruit[(i + index) & 3]));
        }
      }
      return;
    }
    view.wall(tint(region.roof), side * (WALK - 0.15), tall - 0.35, tall + 0.1, z1, z2);
    const glass = region.lit ? "#ffe07a" : "#d3f1ff";
    for (let floor = 0; 2.9 + floor * 1.6 < tall - 0.9; floor++) {
      for (const dz of [1, 4]) {
        const from = at + dz;
        if (from < -DEPTH + 1.3) continue;
        const y = 2.7 + floor * 1.6;
        const isLit = !region.lit || hash(seed + floor * 3 + dz) > 0.35;
        view.wall(tint("#ffffff"), x - side * 0.02, y - 0.12, y + 1.12, from - 0.15, from + 1.75);
        view.wall(tint(isLit ? glass : "#3b3570"), x - side * 0.04, y, y + 1, from, from + 1.6);
        view.wall(tint("#ffffff"), x - side * 0.05, y, y + 1, from + 0.74, from + 0.86);
        if ((seed + floor + dz) % 3 === 0) {
          view.wall(tint("#c96f4a"), side * (WALK - 0.25), y - 0.42, y - 0.1, from, from + 1.6);
          view.wall(tint("#4db05a"), side * (WALK - 0.25), y - 0.12, y + 0.16, from + 0.1, from + 1.5);
        }
      }
    }
    if (at + 1 > -DEPTH + 1.3) {
      view.wall(tint("#7a4a33"), x - side * 0.02, 0, 1.9, at + 4.4, at + 5.7);
      view.wall(tint(region.lit ? "#ffe9a0" : "#eafaff"), x - side * 0.02, 0.6, 1.8, at + 0.8, at + 3.7);
      const awning = ["#e8433c", "#2f7de1", "#2fae55"][seed % 3];
      view.quad(tint(awning), [x, 2.35, at + 0.6], [x, 2.35, at + 3.9], [side * (WALK - 0.9), 1.95, at + 3.9], [side * (WALK - 0.9), 1.95, at + 0.6]);
    }
  }

  private drawSea(side: 1 | -1, at: number, index: number) {
    const { view, clock } = this;
    const z1 = Math.max(at, -DEPTH + 0.4);
    if (at + HOUSE <= z1) return;
    view.floor("#ffe7a8", side * (WALK - 0.1), side * 9, z1, at + HOUSE + 0.2);
    view.floor("#3fc1e0", side * 8.2, side * 60, z1, at + HOUSE + 0.2);
    const wave = this.calm ? 0 : Math.sin(clock * 2 + index) * 0.3;
    view.floor("#ffffff", side * (8 + wave), side * (8.35 + wave), z1, at + HOUSE);
    view.floor("#8fe3f2", side * (11 + wave * 2), side * (14 + wave * 2), at + 2, at + 2.5);
    if (index % 3 === 0 && at > 0) {
      const [x, y] = view.at(side * 17, 0, at);
      const s = view.scale(at);
      const { ctx } = this;
      ctx.fillStyle = "#e8433c";
      ctx.beginPath();
      ctx.moveTo(x - s * 1.6, y - s * 0.6);
      ctx.lineTo(x + s * 1.6, y - s * 0.6);
      ctx.lineTo(x + s, y);
      ctx.lineTo(x - s, y);
      ctx.fill();
      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.moveTo(x, y - s * 3.4);
      ctx.lineTo(x + s * 1.4, y - s * 0.8);
      ctx.lineTo(x, y - s * 0.8);
      ctx.fill();
    }
  }

  private drawProp(kind: Parameters<typeof drawProp>[1], x: number, at: number, width: number, { lit = false }: Region) {
    if (at < -DEPTH + 2 || at > 55) return;
    const image = this.sprite(`sus-${kind}-${lit}`, 100, 200, (ctx) => drawProp(ctx, kind, lit));
    this.ctx.globalAlpha = Math.min(1, (55 - at) / 14);
    this.view.sprite(image, x, 0, at, width, width * 2);
    this.ctx.globalAlpha = 1;
  }

  private drawFlags(at: number, region: Region) {
    const { view, ctx } = this;
    const scale = view.scale(at);
    const y = (part: number) => 5.6 - Math.sin(part * Math.PI) * 0.9;
    ctx.globalAlpha = Math.min(1, (at + 1) / 4, (FAR - at) / 20);
    for (let i = 0; i < 12; i++) {
      const [a, b] = [i / 12, (i + 1) / 12];
      const [x1, y1] = view.at(-WALK + a * WALK * 2, y(a), at);
      const [x2, y2] = view.at(-WALK + b * WALK * 2, y(b), at);
      const swing = this.calm ? 0 : Math.sin(this.clock * 4 + i) * scale * 0.08;
      ctx.fillStyle = region.lit ? ["#ffe07a", "#ff9fd0", "#8fe3f2"][i % 3] : ["#e8433c", "#ffd33d", "#2f7de1", "#4db05a"][i % 4];
      ctx.beginPath();
      if (region.lit) ctx.arc((x1 + x2) / 2, (y1 + y2) / 2 + scale * 0.15, scale * 0.16, 0, Math.PI * 2);
      else {
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.lineTo((x1 + x2) / 2 + swing, (y1 + y2) / 2 + scale * 0.62);
      }
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  private shadow(x: number, at: number, size: number, alpha = 0.25) {
    const scale = this.view.scale(at);
    const [px, py] = this.view.at(x, 0, at);
    this.ctx.fillStyle = `rgb(20 16 50 / ${alpha})`;
    this.ctx.beginPath();
    this.ctx.ellipse(px, py, scale * size, scale * size * 0.26, 0, 0, Math.PI * 2);
    this.ctx.fill();
  }

  private drawObstacle({ kind, lane, length, look }: Obstacle, at: number, region: Region) {
    const { view, ctx } = this;
    const x = lane * LANE;
    // Uzaktaki engel sisten yavaşça çıkar.
    ctx.globalAlpha = Math.min(1, (FAR - at) / 14);
    if (kind === "bus") {
      const [, dark, light] = BUS_COLORS[look];
      const [from, to] = [Math.max(at, -DEPTH + 1.3), at + length];
      const inner = x > view.camera + 0.9 ? -1 : x < view.camera - 0.9 ? 1 : 0;
      view.floor("rgb(20 16 50 / 0.25)", x - 1.05, x + 1.05, from, to);
      if (inner) {
        const side = x + inner * 0.9;
        view.wall(dark, side, 0.25, 2.5, from, to);
        for (let i = 0; i < 3; i++) if (at + 0.7 + i * 2.1 > -DEPTH + 1.3) view.wall("#a9def5", side, 1.35, 2.1, at + 0.7 + i * 2.1, at + 2.3 + i * 2.1);
        for (const dz of [1.2, 5.2]) if (at + dz > -DEPTH + 1.3) view.wall("#23285c", side, 0, 0.55, at + dz, at + dz + 0.9);
      }
      view.floor(region.snow ? "#ffffff" : light, x - 0.88, x + 0.88, from, to, 2.5);
      if (at > -DEPTH + 1.3) view.sprite(this.sprite(`dolmus-${look}`, 100, 135, (c) => drawBusBack(c, look)), x, 0, at, 1.88, 2.54);
    } else {
      this.shadow(x, at, 0.95);
      if (kind === "low") view.sprite(this.sprite(`alcak-${look}`, 100, 50, (c) => drawLow(c, look)), x, 0, at, 1.86, 0.93);
      if (kind === "high") view.sprite(this.sprite(`ip-${look}`, 100, 150, (c) => drawHigh(c, look)), x, 0, at, 2, 3);
      if (kind === "wall") view.sprite(this.sprite(`engel-${look}`, 100, 140, (c) => drawWall(c, look)), x, 0, at, 1.84, 2.58);
    }
    ctx.globalAlpha = 1;
  }

  private drawCoin(x: number, y: number, at: number) {
    const image = this.sprite("altin", 60, 60, (ctx) => {
      ctx.translate(30, 30);
      ctx.scale(29, 29);
      drawCoinFace(ctx);
    });
    const turn = this.calm ? 1 : Math.max(0.16, Math.abs(Math.cos(this.clock * 4 + (at + this.session.z) * 0.25)));
    this.ctx.globalAlpha = Math.min(1, (FAR - at) / 14);
    // Mıknatıs altını kahramana çeker.
    const pull = this.session.magnet > 0 ? Math.max(0, 1 - at / 9) : 0;
    this.view.sprite(image, x + (this.session.x - x) * pull, y - 0.36 + (this.session.y + 0.8 - y) * pull, at, 0.76 * turn, 0.76);
    this.ctx.globalAlpha = 1;
  }

  private drawHero() {
    const { session, view, ctx } = this;
    const { phase } = session.status;
    const runner = findRunner(readStored(RUNNER_KEY));
    const { x, y } = session;
    const flying = session.kite > 0;
    const inAir = y > 0.05;
    const pose: Pose = phase === "ready" ? "pass" : flying || inAir ? "jump" : phase === "over" ? "pass" : STRIDE[Math.floor(this.stride) % 4];
    const image = this.sprite(`kosucu-${runner.id}-${pose}`, 100, 100, (c) => drawRunner(c, runner, pose));
    const scale = view.scale(0);
    const [px, py] = view.at(x, y, 0);
    const size = TALL * scale;
    this.shadow(x, 0, Math.max(0.35, 0.8 - y * 0.08), 0.3);
    // Çarpınca kısa süre yanıp söner.
    if (session.safe > 0 && phase === "running" && !flying && Math.floor(this.clock * 12) % 2 === 0) ctx.globalAlpha = 0.45;
    ctx.save();
    ctx.translate(px, py);
    if (flying) {
      const sway = this.calm ? 0 : Math.sin(this.clock * 3) * 0.12;
      ctx.save();
      ctx.translate(sway * size, -size * 1.22);
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = size * 0.018;
      ctx.beginPath();
      ctx.moveTo(0, size * 0.3);
      ctx.lineTo(-size * 0.29 - sway * size, size * 0.72);
      ctx.moveTo(0, size * 0.3);
      ctx.lineTo(size * 0.29 - sway * size, size * 0.72);
      ctx.stroke();
      ctx.rotate(sway);
      ctx.scale(size, size);
      drawKite(ctx, 0.46);
      ctx.restore();
    }
    const lean = Math.max(-0.28, Math.min(0.28, (session.lane * LANE - x) * 0.2));
    if (session.slide > 0) {
      // Kayarken yuvarlanır.
      ctx.translate(0, -size * 0.27);
      ctx.rotate(this.calm ? 0 : -(1 - session.slide / SLIDE_SECONDS) * Math.PI * 2);
      ctx.scale(0.62, 0.55);
      ctx.drawImage(image, -size / 2, -size / 2, size, size);
    } else {
      const hop = inAir || phase !== "running" || this.calm ? 0 : Math.abs(Math.sin((this.stride * Math.PI) / 2)) * size * 0.05;
      const spin = inAir && !flying && !this.calm ? Math.sin(Math.min(1, this.airTime / JUMP_SECONDS) * Math.PI) * 0.12 : 0;
      ctx.translate(0, -hop);
      ctx.rotate(lean + spin + (phase === "over" ? this.fallen * 0.35 : 0));
      ctx.scale(2 - this.squash, this.squash);
      ctx.drawImage(image, -size / 2, -size * 0.96, size, size);
    }
    ctx.restore();
    ctx.globalAlpha = 1;
    if (session.shield) {
      ctx.strokeStyle = "rgb(120 215 255 / 0.95)";
      ctx.fillStyle = "rgb(120 215 255 / 0.22)";
      ctx.lineWidth = size * 0.03;
      ctx.beginPath();
      ctx.arc(px, py - size * 0.47, size * 0.58, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    if (session.magnet > 0 && !this.calm) {
      ctx.strokeStyle = "rgb(255 111 145 / 0.6)";
      ctx.lineWidth = size * 0.02;
      ctx.beginPath();
      ctx.arc(px, py - size * 0.4, size * (0.9 - ((this.clock * 1.4) % 1) * 0.45), 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  /** Terlik Nine koşucunun arkasında, kameraya daha yakındır. */
  private drawGranny() {
    const { session, view, ctx } = this;
    const at = -0.5 - (1 - this.grannyNear) * 3.4;
    const isOver = session.status.phase === "over";
    const pose: Pose = isOver ? "throw" : Math.floor(this.clock * 9) % 2 ? "left" : "right";
    const image = this.sprite(`nine-${pose}`, 100, 100, (c) => drawRunner(c, granny, pose));
    const size = TALL * 1.04 * view.scale(at);
    const side = session.x > 0.5 ? -1 : 1;
    const [px, py] = view.at(session.x + side * 1.35, 0, at);
    const shake = this.calm ? 0 : Math.sin(this.clock * (isOver ? 22 : 14)) * 0.07;
    ctx.save();
    ctx.translate(px, py + (1 - this.grannyNear) * size * 0.4);
    ctx.rotate(shake);
    ctx.scale(session.x > 0.5 ? 1 : -1, 1);
    ctx.drawImage(image, -size / 2, -size * 0.96, size, size);
    ctx.restore();
  }

  private drawSnow(width: number, height: number) {
    const { ctx, view } = this;
    ctx.fillStyle = "rgb(255 255 255 / 0.85)";
    ctx.beginPath();
    for (let i = 0; i < 40; i++) {
      const [x, y] = [(hash(i) * width + Math.sin(this.clock + i) * view.unit * 0.4 + width) % width, (hash(i + 70) * height + this.clock * view.unit * (1.2 + hash(i + 20) * 2)) % height];
      const size = view.unit * (0.03 + hash(i + 5) * 0.05);
      ctx.moveTo(x + size, y);
      ctx.arc(x, y, size, 0, Math.PI * 2);
    }
    ctx.fill();
  }

  private drawSpeedLines(width: number, height: number) {
    const { session, ctx, view } = this;
    const power = (session.speed - 17) / 10 + (session.kite > 0 ? 0.6 : 0);
    if (this.calm || power <= 0 || session.status.phase !== "running") return;
    ctx.strokeStyle = `rgb(255 255 255 / ${Math.min(0.5, power * 0.45)})`;
    ctx.lineWidth = view.unit * 0.05;
    ctx.beginPath();
    for (let i = 0; i < 12; i++) {
      const angle = hash(i) * Math.PI * 2;
      const from = 0.5 + ((this.clock * 1.6 + hash(i + 4)) % 1) * 0.5;
      const [cx, cy, reach] = [width / 2, height * 0.42, Math.hypot(width, height) * 0.62];
      ctx.moveTo(cx + Math.cos(angle) * reach * from, cy + Math.sin(angle) * reach * from);
      ctx.lineTo(cx + Math.cos(angle) * reach * (from + 0.12), cy + Math.sin(angle) * reach * (from + 0.12));
    }
    ctx.stroke();
  }

  private drawPanel(width: number) {
    const { session, ctx } = this;
    const running = session.status.phase !== "ready";
    this.scoreText.setText(running ? formatScore(session.score) : "");
    this.coinText.setText(running ? String(session.coins) : "");
    if (!running) return;
    const size = Math.min(width / 8, this.scale.height / 12);
    ctx.save();
    ctx.translate(width - size * 0.65, size * 0.75);
    ctx.scale(size * 0.34, size * 0.34);
    drawCoinFace(ctx);
    ctx.restore();
    // Çalışan güçlerin kalan süresi
    const powers = [["magnet", session.magnet / MAGNET_SECONDS], ["kite", session.kite / KITE_SECONDS], ["shield", session.shield ? 1 : 0]] as const;
    powers.filter(([, part]) => part > 0).forEach(([kind, part], i) => {
      const [x, y, r] = [size * 0.8, size * (0.85 + i * 1.35), size * 0.46];
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(r, r);
      drawPower(ctx, kind);
      ctx.restore();
      ctx.strokeStyle = "#ffde6b";
      ctx.lineWidth = size * 0.11;
      ctx.beginPath();
      ctx.arc(x, y, r * 1.12, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * part);
      ctx.stroke();
    });
  }

  // ---- Olaylar ----

  private handleSession = (event: SessionEvent) => {
    const { session, view } = this;
    const { width, height } = this.scale;
    const { unit } = view;
    const [x, y] = view.at(session.x, session.y, 0);
    const middle = y - unit * 1.3;
    if (event.type === "phase") {
      const { phase } = session.status;
      this.fallen = 0;
      if (phase === "running") {
        this.best = parseBest(readStored("mahalle-kosusu:best"));
        this.beaten = this.best === 0;
        this.grannyNear = 1;
        playSound("turbo");
        this.floatText(width / 2, height * 0.34, "Koş!", unit * 1.5, "#ffde6b");
      } else if (phase === "over") {
        playSound("smash");
        playSound("wrong", 220);
        vibrate([60, 40, 90]);
        this.floatText(width / 2, height * 0.3, "Yakaladım!", unit * 1.2, "#ffb8dc");
        this.burst(x, middle, ["#ffde6b", "#ffffff", "#ff86b8"], 26, unit * 0.16);
        if (!this.calm) this.cameras.main.shake(320, 0.014);
      }
      return;
    }
    if (event.type === "shift") return playSound("pick");
    if (event.type === "jump") {
      this.squash = 1.22;
      return playSound("boing");
    }
    if (event.type === "slide") return playSound("slice");
    if (event.type === "land") {
      this.squash = 0.78;
      return this.burst(x, y, ["#ffffff", "#e8d3b0"], 6, unit * 0.09, { up: unit * 0.2 });
    }
    if (event.type === "coin") {
      this.coinRun = this.clock - this.lastCoin < 0.8 ? this.coinRun + 1 : 1;
      this.lastCoin = this.clock;
      playSound("pick");
      this.burst(x, middle, ["#ffc928", "#fff3b0"], 3, unit * 0.09);
      if (this.coinRun % 25 === 0) this.floatText(width / 2, height * 0.3, `${this.coinRun} altın!`, unit, "#ffde6b");
    } else if (event.type === "power") {
      playSound("complete");
      this.floatText(x, middle - unit, { magnet: "Mıknatıs!", shield: "Kalkan!", kite: "Uçuyorsun!" }[event.kind], unit * 0.95, "#ffffff");
      this.ripple(x, middle, unit * 1.6, 0xffde6b);
    } else if (event.type === "shield") {
      playSound("smash");
      this.floatText(x, middle - unit, "Kalkan kurtardı!", unit * 0.8, "#a8e4ff");
      this.burst(x, middle, ["#78d7ff", "#ffffff"], 22, unit * 0.14);
    } else if (event.type === "crash") {
      playSound("smash");
      vibrate(50);
      this.squash = 0.65;
      if (!this.calm) this.cameras.main.shake(200, 0.01);
      this.burst(x, middle, ["#ffde6b", "#ffffff", "#ff9440"], 18, unit * 0.15);
      this.floatText(width / 2, height * 0.34, WARNINGS[Math.floor(session.z) % WARNINGS.length], unit * 0.95, "#ffb8dc");
    } else if (event.type === "region") {
      playSound("win");
      this.confetti(paletteColors);
      this.floatText(width / 2, height * 0.26, regions[Math.floor(session.z / REGION_LENGTH) % regions.length].name, unit * 1.05, "#ffde6b");
    }
    if (this.beaten || session.score <= this.best) return;
    this.beaten = true;
    playSound("win");
    this.confetti(paletteColors);
    this.floatText(width / 2, height * 0.22, "Yeni rekor!", unit * 1.2, "#ffde6b");
  };
}

export const createGame = (parent: HTMLElement, session: Session) => startGame(parent, new StreetScene(session), 2);
