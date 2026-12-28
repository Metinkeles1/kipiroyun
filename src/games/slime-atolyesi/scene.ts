import type * as Phaser from "phaser";
import { playSound, vibrate } from "@/lib/sound";
import { circle, oval, path } from "../draw";
import { BoardScene, startGame, toNumber, type Point } from "../kit";
import { Gloss } from "./gloss";
import { drawGlass, drawJar, drawRoom, jarPlace } from "./room";
import type { Session, SessionEvent } from "./session";
import { dyes, toolOf, toppings, type ToolId } from "./shelf";
import { ENOUGH, WALL, type Bubble, type Slime, type Topping } from "./slime";

/** Kabın içi yaklaşık bu kadar birim karedir; dar ve geniş ekranda slime aynı irilikte kalır. */
const ROOM = 760;
const NARROWEST = 23;
const STEP = 1000 / 60;
/** Slime görüntüsünün en çok nokta sayısı; yavaş cihazda azaltılır. */
const PIXELS = 120_000;
const SLOW_MS = 9;

/** Şişe kaba doğru eğilince aldığı açı */
const TILT = 2.45;
const SPOON_TILT = 2.75;
/** Üstteki sipariş kartının altında kalan ilk yükseklik */
const CEILING = 7;
/** Bu kadar kısa ve yerinde dokunuş "kendiliğinden dök" demektir. */
const TAP_MS = 240;
const TAP_DISTANCE = 14;
const AUTO_STEPS = 75;

/** Elde tutulan malzeme; target parmağın, x ve y malzemenin ağzının yeridir. */
type Held = { id: ToolId; pointer: number | null; image: Phaser.GameObjects.Image; target: Point; x: number; y: number; tilt: number; steps: number; left: number; full: boolean };

type Mood = "happy" | "wow" | "sleepy" | "strong";

class SlimeScene extends BoardScene {
  private readonly session: Session;
  private readonly slime: Slime;
  private room!: Phaser.GameObjects.Image;
  private stream!: Phaser.GameObjects.Graphics;
  private held: Held | null = null;
  private refreshed = 0;
  private gloss!: Gloss;
  private pixels!: ImageData;
  private surface!: Phaser.Textures.CanvasTexture;
  private pieces = new Map<Topping, Phaser.GameObjects.Image>();
  private shines: Phaser.GameObjects.Image[] = [];
  private face!: { eyes: Phaser.GameObjects.Image[]; pupils: Phaser.GameObjects.Image[]; lids: Phaser.GameObjects.Image[]; cheeks: Phaser.GameObjects.Image[]; mouth: Phaser.GameObjects.Image };
  private faceAt: Point | null = null;
  private wowUntil = 0;
  private unit = 1;
  private sharpness = 1;
  private cost = 0;
  private late = 0;
  private lastSquish = 0;
  private dirty = true;

  constructor(session: Session) {
    super("slime-atolyesi");
    this.session = session;
    this.slime = session.slime;
  }

  protected start() {
    this.onCleanUp(this.session.subscribe(this.handleSession));
    this.followHand();
    this.listen("pointerdown", (point, event) => {
      this.game.canvas.setPointerCapture(event.pointerId);
      const at = this.toRoom(point);
      const popped = this.slime.pop(at);
      if (popped) return this.showPop(popped, true);
      if (this.slime.grab(event.pointerId, at)) this.squish(0.9);
    });
    this.listen("pointermove", (point, event) => this.slime.move(event.pointerId, this.toRoom(point)));
    for (const type of ["pointerup", "pointercancel"] as const) {
      this.listen(type, (_point, event) => {
        this.slime.release(event.pointerId);
        this.dirty = true;
      });
    }
  }

  protected build() {
    const { width, height } = this.scale;
    this.unit = Math.min(width / NARROWEST, Math.sqrt((width * height) / ROOM));
    this.slime.resize(width / this.unit, height / this.unit);
    this.pieces = new Map();
    this.held = null;
    this.shines = [];
    this.faceAt = null;
    this.room = this.add.image(width / 2, height / 2, this.roomTexture());
    this.stream = this.add.graphics().setDepth(6);

    const scale = Math.min(1, Math.sqrt((PIXELS * this.sharpness) / (width * height)));
    const [columns, rows] = [Math.round(width * scale), Math.round(height * scale)];
    this.gloss = new Gloss(this.slime.width, this.slime.height, columns, rows);
    this.pixels = new ImageData(columns, rows);
    const key = `slime-${columns}-${rows}`;
    this.surface = this.textures.exists(key) ? (this.textures.get(key) as Phaser.Textures.CanvasTexture) : this.textures.createCanvas(key, columns, rows)!;
    this.add.image(width / 2, height / 2, key).setDisplaySize(width, height).setDepth(5);
    this.add.image(width / 2, height / 2, this.glassTexture()).setDepth(30);
    this.buildFace();
    this.dirty = true;
  }

  update(time: number, delta: number) {
    this.late = Math.min(this.late + delta, STEP * 3);
    while (this.late >= STEP) {
      this.useHeld();
      this.slime.step();
      this.late -= STEP;
    }
    for (const bubble of this.slime.popped.splice(0)) this.showPop(bubble, false);
    if (this.slime.grips.size > 0 && this.slime.motion > 0.03) {
      this.squish(this.slime.motion * 8);
      if (this.slime.motion > 0.07) this.wowUntil = time + 350;
    }
    // Duran slime yeniden çizilmez; pil harcamaz.
    if (this.dirty || this.held || this.slime.motion > 0.0012) this.paint();
    this.showHeld();
    this.placePieces(time);
    this.placeFace(time);
    if (time - this.refreshed > 180) {
      this.refreshed = time;
      this.session.refresh();
    }
  }

  private handleSession = (event: SessionEvent) => {
    if (event.type === "take") this.take(event.tool, this.fromPage(event.x, event.y), event.pointer);
    else if (event.type === "auto") this.pourAlone(event.tool);
    else if (event.type === "reset") {
      this.letGo();
      this.faceAt = null;
      this.dirty = true;
      this.room.setTexture(this.roomTexture());
      playSound("boing");
    } else if (event.type === "done") this.celebrate();
  };

  /** Raftan alınan malzeme parmak bırakılana kadar izlenir; parmak düğmeden çıktığı için sayfa dinlenir. */
  private followHand() {
    let began = { x: 0, y: 0, time: 0 };
    const move = (event: PointerEvent) => {
      if (this.held?.pointer === event.pointerId) this.held.target = this.fromPage(event.clientX, event.clientY);
    };
    const down = (event: PointerEvent) => {
      began = { x: event.clientX, y: event.clientY, time: event.timeStamp };
    };
    const up = (event: PointerEvent) => {
      if (this.held?.pointer !== event.pointerId) return;
      const { id } = this.held;
      this.letGo();
      if (event.type === "pointerup" && event.timeStamp - began.time < TAP_MS && Math.hypot(event.clientX - began.x, event.clientY - began.y) < TAP_DISTANCE) this.pourAlone(id);
    };
    window.addEventListener("pointerdown", down, true);
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);
    this.onCleanUp(() => {
      window.removeEventListener("pointerdown", down, true);
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
    });
  }

  private fromPage(x: number, y: number): Point {
    const box = this.game.canvas.getBoundingClientRect();
    return this.toRoom({ x: ((x - box.left) * this.scale.width) / box.width, y: ((y - box.top) * this.scale.height) / box.height });
  }

  private take(id: ToolId, target: Point, pointer: number | null) {
    this.letGo();
    const image = this.add.image(0, 0, this.toolTexture(id)).setOrigin(22 / 44, 2 / 64).setDepth(id === "spoon" ? 4 : 28);
    this.held = { id, pointer, image, target, x: target.x, y: Math.min(target.y, this.slime.height + 2), tilt: 0.3, steps: 0, left: pointer === null ? AUTO_STEPS : Infinity, full: false };
    playSound("pick");
  }

  /** Kısa dokunuş veya klavye: malzeme kabın ortasına gelir, biraz döker ve gider. */
  private pourAlone(id: ToolId) {
    this.take(id, { x: this.slime.width / 2, y: this.slime.height * 0.4 }, null);
  }

  private letGo() {
    const image = this.held?.image;
    this.held = null;
    this.stream.clear();
    if (!image) return;
    if (this.calm) return image.destroy();
    this.tweens.add({ targets: image, alpha: 0, scale: 0.7, duration: 160, onComplete: () => image.destroy() });
  }

  /** Her fizik adımında: malzeme parmağa yetişir, kabın üstündeyse döker. */
  private useHeld() {
    const { held, slime } = this;
    if (!held) return;
    held.steps++;
    if (--held.left <= 0) return this.letGo();
    const inside = held.target.y < slime.height - 0.5;
    if (held.id === "spoon") return this.stir(held, inside);

    const x = Math.max(WALL + 1.2, Math.min(slime.width - WALL - 1.2, held.target.x));
    const lowest = Math.max(CEILING, Math.min(slime.top(held.x) - 2.5, slime.height * 0.62));
    const y = inside ? Math.max(CEILING, Math.min(lowest, held.target.y - 2)) : slime.height + 1;
    held.x += (x - held.x) * 0.3;
    held.y += (y - held.y) * 0.3;
    held.tilt += ((inside ? TILT : 0.3) - held.tilt) * 0.2;
    if (!inside || held.tilt < TILT - 0.35 || held.y > slime.height * 0.7) return;
    this.pour(held);
  }

  private stir(held: Held, inside: boolean) {
    const { slime } = this;
    const around = held.pointer === null ? held.steps / 7 : null;
    const goal = around === null ? held.target : { x: slime.width / 2 + Math.cos(around) * slime.width * 0.27, y: slime.height - 6 + Math.sin(around) * 2.6 };
    const x = Math.max(WALL + 0.8, Math.min(slime.width - WALL - 0.8, goal.x));
    const y = Math.max(CEILING, Math.min(slime.height - WALL - 1.6, inside ? goal.y : slime.height - 5));
    const [dx, dy] = [(x - held.x) * 0.3, (y - held.y) * 0.3];
    held.x += dx;
    held.y += dy;
    held.tilt += (SPOON_TILT + Math.max(-0.35, Math.min(0.35, dx * 0.5)) - held.tilt) * 0.2;
    slime.stir(held.x, held.y, dx, dy);
    if (Math.hypot(dx, dy) > 0.12 && slime.count > 0) this.squish(1.2);
  }

  private pour(held: Held) {
    const { id, x, y, steps } = held;
    const { slime } = this;
    const beat = steps % 16 === 0;
    if (id === "glue" || id === "water") {
      const flowing = id === "glue" ? slime.glue(x, y + 0.3) : slime.water(x, y + 0.3);
      if (!flowing && !held.full) {
        held.full = true;
        if (id === "glue") this.floatText(x * this.unit, (y + 3) * this.unit, "Kap doldu!", this.unit * 1.7);
      }
      if (beat && (flowing || id === "water")) playSound(id === "glue" ? "squish" : "drop");
    } else if (id === "starch") {
      slime.starch();
      if (steps % 2 === 0) this.fall(x, y, ["#ffffff", "#fff3d6", "#ffe9b8"], 0.26, 1.6);
      if (beat) playSound("pick");
    } else if (id === "fluff") {
      slime.fluff();
      if (steps % 6 === 0) this.fall(x, y, ["#ffffff", "#f2f7ff"], 0.95, 1.4);
      if (beat) playSound("squish");
    } else if (id.startsWith("dye-")) {
      const { color, pigment } = dyes[Number(id.slice(4))];
      slime.tint(x, pigment);
      if (steps % 5 === 0) this.burst(x * this.unit, slime.top(x) * this.unit, [color], 2, this.unit * 0.16, { up: this.unit });
      if (beat) playSound("drop");
    } else {
      if (steps % 6 === 0) slime.sprinkle(Number(id.slice(8)), x, y + 0.4);
      if (beat) playSound("pick");
    }
  }

  private showHeld() {
    const { held, unit, slime, stream } = this;
    stream.clear();
    if (!held) return;
    const shaker = held.id === "starch" || held.id.startsWith("topping-");
    const shake = shaker && !this.calm && held.tilt > 2 ? Math.sin(held.steps * 0.9) * 0.14 : 0;
    held.image.setPosition(held.x * unit, held.y * unit).setRotation(held.tilt + shake);
    if (!held.id.startsWith("dye-") || held.tilt < TILT - 0.35) return;
    const { color, dark } = dyes[Number(held.id.slice(4))];
    const end = slime.count > 0 ? slime.top(held.x) + 0.5 : slime.height - WALL;
    const wave = Math.sin(held.steps * 0.35) * 0.08;
    for (const [tint, wide, shift] of [[dark, 0.62, 0], [color, 0.44, -0.04]] as const) {
      stream.lineStyle(wide * unit, toNumber(tint), 1);
      stream.lineBetween(held.x * unit, held.y * unit, (held.x + wave + shift) * unit, end * unit);
      stream.fillStyle(toNumber(tint), 1).fillEllipse((held.x + wave) * unit, end * unit, wide * 3.4 * unit, wide * 1.3 * unit);
    }
  }

  /** Şişeden dökülen toz veya köpük, slime'a konunca erir. */
  private fall(x: number, y: number, colors: string[], size: number, spread: number) {
    if (this.calm) return;
    const at = x + (Math.random() - 0.5) * spread;
    const grain = this.add.image((x + (at - x) * 0.4) * this.unit, y * this.unit, this.grainTexture(colors[Math.floor(Math.random() * colors.length)])).setScale(size * (0.6 + Math.random() * 0.8)).setDepth(6);
    const end = this.slime.count > 0 ? this.slime.top(at) + 0.5 : this.slime.height - WALL;
    this.tweens.add({
      targets: grain, x: at * this.unit, y: end * this.unit, duration: 160 + (end - y) * 16, ease: "Quad.easeIn",
      onComplete: () => this.tweens.add({ targets: grain, alpha: 0, scaleX: grain.scaleX * 1.7, scaleY: grain.scaleY * 0.4, duration: 320, onComplete: () => grain.destroy() }),
    });
  }

  /** Teslim: slime kavanoza girer, kavanoz rafa uçar. */
  private celebrate() {
    this.letGo();
    playSound("win");
    vibrate([30, 40, 60]);
    this.wowUntil = this.time.now + 900;
    const { width, height } = this.scale;
    this.confetti([...dyes.slice(0, 3).map(({ color }) => color), "#ffffff", "#ff8ac0"]);
    const { jars } = this.session;
    const place = jarPlace(this.view, jars.length);
    const settle = () => this.room.setTexture(this.roomTexture());
    if (this.calm) return settle();
    const u = this.unit;
    const jar = this.add
      .image(width / 2, height * 0.7, this.texture(`jar-${jars.length}-${JSON.stringify(jars.at(-1))}-${u.toFixed(1)}`, u * 3.4, u * 4.4, (ctx) => {
        ctx.scale(u, u);
        ctx.translate(0.2, 4.2);
        drawJar(ctx, jars.at(-1)!);
      }))
      .setDepth(50)
      .setScale(0);
    this.tweens.add({ targets: jar, scale: 2.2, duration: 380, ease: "Back.easeOut" });
    this.tweens.add({
      targets: jar, x: place.x, y: place.y, scale: 1, delay: 800, duration: 520, ease: "Quad.easeInOut",
      onComplete: () => {
        jar.destroy();
        settle();
        this.burst(place.x, place.y, ["#ffd84a", "#ffffff"], 14, u * 0.24);
        playSound("complete");
      },
    });
  }

  private get view() {
    return { width: this.scale.width, height: this.scale.height, unit: this.unit };
  }

  private toRoom({ x, y }: Point): Point {
    return { x: x / this.unit, y: y / this.unit };
  }

  private showPop({ x, y, size }: Bubble, touched: boolean) {
    playSound("pop");
    this.burst(x * this.unit, y * this.unit, ["#ffffff", "#bff4ff", "#ffd6f0"], touched ? 14 : 6, this.unit * 0.2 * (0.6 + size));
    if (!touched) return;
    vibrate(25);
    this.floatText(x * this.unit, y * this.unit, "Pıt!", this.unit * 1.8);
  }

  private squish(strength: number) {
    if (this.time.now - this.lastSquish < 420 / Math.max(0.7, Math.min(2, strength))) return;
    this.lastSquish = this.time.now;
    playSound("squish");
  }

  private paint() {
    const began = performance.now();
    this.gloss.draw(this.slime, this.pixels.data);
    this.surface.getContext().putImageData(this.pixels, 0, 0);
    this.surface.refresh();
    this.dirty = false;
    this.cost += (performance.now() - began - this.cost) * 0.05;
    if (this.cost > SLOW_MS && this.sharpness > 0.3) {
      this.sharpness *= 0.6;
      this.cost = 0;
      this.rebuild();
    }
  }

  private buildFace() {
    const image = (key: string, depth: number) => this.add.image(0, 0, key).setDepth(depth);
    const eye = this.faceTexture("eye", (ctx) => {
      oval(ctx, 0, 0.1, 1.02, 1.16, "rgb(60 10 60 / 0.25)");
      oval(ctx, 0, 0, 0.98, 1.12, "#ffffff");
    });
    const pupil = this.faceTexture("pupil", (ctx) => {
      circle(ctx, 0, 0, 0.62, "#2a1a3e");
      circle(ctx, -0.2, -0.24, 0.22, "#ffffff");
      circle(ctx, 0.2, 0.22, 0.1, "#ffffff");
    });
    const lid = this.faceTexture("lid", (ctx) => path(ctx, "M-.95 .05Q0 .75 .95 .05", "#2a1a3e", 0.26));
    const cheek = this.faceTexture("cheek", (ctx) => oval(ctx, 0, 0, 0.75, 0.45, "rgb(255 90 140 / 0.38)"));
    this.face = {
      cheeks: [image(cheek, 13), image(cheek, 13)],
      eyes: [image(eye, 14), image(eye, 14)],
      pupils: [image(pupil, 15), image(pupil, 15)],
      lids: [image(lid, 15), image(lid, 15)],
      mouth: image(this.mouthTexture("happy"), 15),
    };
  }

  /** Yüz, slime'ın elde tutulmayan kalın yerinde durur ve çekilen yere bakar. */
  private placeFace(time: number) {
    const { slime, unit, face } = this;
    const held = new Set([...slime.grips.values()].flatMap(({ members }) => members.map(({ index }) => index)));
    let sx = 0;
    let sy = 0;
    let n = 0;
    for (let i = 0; i < slime.count; i++) {
      if (held.has(i)) continue;
      sx += slime.x[i];
      sy += slime.y[i];
      n++;
    }
    // Kapta yeterince slime birikince yüzü belirir.
    const awake = n > 0 && slime.count >= ENOUGH * 0.7;
    for (const part of [...face.eyes, ...face.pupils, ...face.lids, ...face.cheeks, face.mouth]) part.setVisible(awake);
    if (!awake) return;
    sx /= n;
    sy /= n;
    // Ağırlık merkezi boşa denk gelirse en yakın parçaya geçer.
    let best = Infinity;
    let home = { x: sx, y: sy };
    for (let i = 0; i < slime.count; i++) {
      const far = Math.hypot(slime.x[i] - sx, slime.y[i] - sy);
      if (far < best) {
        best = far;
        if (far > 1) home = { x: slime.x[i], y: slime.y[i] };
        else home = { x: sx, y: sy };
      }
    }
    this.faceAt ??= home;
    this.faceAt.x += (home.x - this.faceAt.x) * 0.16;
    this.faceAt.y += (home.y - this.faceAt.y) * 0.16;

    const mood: Mood = time < this.wowUntil ? "wow" : slime.firm < 0.2 ? "sleepy" : slime.firm > 0.8 ? "strong" : "happy";
    const grip = [...slime.grips.values()][0];
    const look = grip ?? { x: this.faceAt.x + Math.sin(time / 1700) * 4, y: this.faceAt.y + 1 };
    const [lx, ly] = [look.x - this.faceAt.x, look.y - this.faceAt.y];
    const reach = Math.max(4, Math.hypot(lx, ly));
    const bob = this.calm ? 0 : Math.sin(time / 520) * 0.08;
    const [x, y] = [this.faceAt.x * unit, (this.faceAt.y - 0.3 + bob) * unit];
    const blink = mood === "sleepy" || (!this.calm && time % 3600 < 130);
    [-1, 1].forEach((side, i) => {
      const ex = x + side * 1.75 * unit;
      face.eyes[i].setPosition(ex, y).setVisible(!blink).setScale(mood === "wow" ? 1.18 : 1);
      face.pupils[i].setPosition(ex + (lx / reach) * 0.36 * unit, y + (ly / reach) * 0.42 * unit).setVisible(!blink);
      face.lids[i].setPosition(ex, y).setVisible(blink);
    });
    face.cheeks.forEach((cheek, i) => cheek.setPosition(x + (i ? 3 : -3) * unit, y + 1.35 * unit));
    face.mouth.setTexture(this.mouthTexture(mood)).setPosition(x, y + 1.75 * unit);
  }

  private placePieces(time: number) {
    const { slime, unit, pieces } = this;
    if (pieces.size > slime.toppings.length || slime.toppings.length === 0) {
      const kept = new Set(slime.toppings);
      for (const [topping, piece] of pieces) {
        if (kept.has(topping)) continue;
        piece.destroy();
        pieces.delete(topping);
      }
    }
    for (const topping of slime.toppings) {
      const { kind, x, y, angle, seed } = topping;
      let piece = pieces.get(topping);
      if (!piece) pieces.set(topping, (piece = this.add.image(0, 0, this.pieceTexture(kind, seed)).setDepth(10)));
      piece.setPosition(x * unit, y * unit).setRotation(angle);
      // Sim, ışık vurdukça parıldar.
      if (kind === 0 && !this.calm) piece.setAlpha(0.4 + 0.6 * Math.abs(Math.sin(time / 420 + seed * 40 + angle * 3)));
    }
    while (this.shines.length < slime.bubbles.length) this.shines.push(this.add.image(0, 0, this.bubbleTexture()).setDepth(12));
    this.shines.forEach((shine, i) => {
      const bubble = slime.bubbles[i];
      shine.setVisible(bubble !== undefined);
      if (bubble) shine.setPosition(bubble.x * unit, bubble.y * unit).setScale(bubble.size * bubble.grown);
    });
  }

  private sized(name: string) {
    return `${name}-${this.unit.toFixed(1)}`;
  }

  private faceTexture(name: string, draw: (ctx: CanvasRenderingContext2D) => void) {
    return this.unitTexture(this.sized(`face-${name}`), this.unit, 3, 3, 1.5, 1.5, draw);
  }

  private mouthTexture(mood: Mood) {
    return this.faceTexture(`mouth-${mood}`, (ctx) => {
      const ink = "#4a1238";
      if (mood === "wow") {
        oval(ctx, 0, 0.1, 0.55, 0.72, ink);
        oval(ctx, 0, 0.42, 0.34, 0.3, "#ff7d9c");
      } else if (mood === "sleepy") path(ctx, "M-.75 0Q-.38 .4 0 0T.75 0", ink, 0.24);
      else if (mood === "strong") {
        path(ctx, "M-.8 -.25H.8V.1Q.8 .45 .45 .45H-.45Q-.8 .45 -.8 .1Z", ink, 0.2);
        path(ctx, "M-.8 -.25H.8V.1Q.8 .45 .45 .45H-.45Q-.8 .45 -.8 .1Z", "#ffffff");
        path(ctx, "M0 -.25V.45M-.8 .1H.8", ink, 0.1);
      } else {
        path(ctx, "M-.95 -.3Q0 -.05 .95 -.3Q.8 .8 0 .8T-.95 -.3Z", ink);
        path(ctx, "M-.5 .5Q0 .1 .5 .5Q.25 .78 0 .78T-.5 .5Z", "#ff7d9c");
      }
    });
  }

  private pieceTexture(kind: number, seed: number) {
    const { size, colors, d, shine } = toppings[kind];
    const color = colors[Math.floor(seed * colors.length)];
    return this.unitTexture(this.sized(`piece-${kind}-${color}`), (this.unit * size) / 24, 30, 32, 3, 3, (ctx) => {
      if (kind > 0) {
        ctx.fillStyle = "rgb(60 10 60 / 0.28)";
        ctx.translate(0, 2.5);
        ctx.fill(new Path2D(d));
        ctx.translate(0, -2.5);
      }
      ctx.fillStyle = color;
      ctx.fill(new Path2D(d));
      if (!shine) return;
      ctx.fillStyle = kind === 4 ? "#ffb300" : "rgb(255 255 255 / 0.75)";
      ctx.fill(new Path2D(shine));
    });
  }

  private grainTexture(color: string) {
    return this.unitTexture(this.sized(`grain-${color}`), this.unit, 2, 2, 1, 1, (ctx) => {
      circle(ctx, 0, 0, 0.95, color);
      oval(ctx, 0.15, 0.4, 0.6, 0.35, "rgb(120 150 220 / 0.16)");
    });
  }

  private bubbleTexture() {
    return this.unitTexture(this.sized("bubble"), this.unit, 2.4, 2.4, 1.2, 1.2, (ctx) => {
      circle(ctx, 0, 0, 1, "rgb(255 255 255 / 0.2)");
      ctx.lineWidth = 0.14;
      ctx.strokeStyle = "rgb(255 255 255 / 0.65)";
      ctx.beginPath();
      ctx.arc(0, 0, 0.93, 0, Math.PI * 2);
      ctx.stroke();
      oval(ctx, -0.38, -0.42, 0.28, 0.16, "rgb(255 255 255 / 0.95)", -0.7);
    });
  }

  private toolTexture(id: ToolId) {
    const tall = id === "spoon" ? 11 : 9;
    return this.unitTexture(this.sized(`tool-${id}`), (this.unit * tall) / 60, 44, 64, 2, 2, (ctx) => {
      ctx.lineJoin = "round";
      // Bütün çizimin çevresinde beyaz kenar: arka plandan ayrılır.
      for (const { d } of toolOf(id).shapes) path(ctx, d, "#ffffff", 3);
      for (const { d, fill } of toolOf(id).shapes) path(ctx, d, fill);
    });
  }

  private roomTexture() {
    const { width, height } = this.scale;
    const { jars } = this.session;
    return this.texture(`room-${width}-${height}-${JSON.stringify(jars)}`, width, height, (ctx) => drawRoom(ctx, this.view, jars));
  }

  private glassTexture() {
    const { width, height } = this.scale;
    return this.texture(`glass-${width}-${height}`, width, height, (ctx) => drawGlass(ctx, this.view));
  }
}

export const createGame = (parent: HTMLElement, session: Session) => startGame(parent, new SlimeScene(session), 2);
