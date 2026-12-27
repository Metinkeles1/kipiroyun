import type * as Phaser from "phaser";
import { formatScore } from "@/lib/score";
import { playNote, playSound, vibrate } from "@/lib/sound";
import { box } from "./draw";
import { BoardScene } from "./kit";
import { RIGHT, WRONG, keyColors, paletteColors, streakNote } from "./palette";
import { HEARTS, bonusSeconds, type QuizEvent, type QuizQuestion, type QuizSession } from "./quiz";

type Area = { x: number; y: number; w: number; h: number };
type Part = Phaser.GameObjects.Image | Phaser.GameObjects.Text;
/** alpha: sönük düğmenin içi de sönük çizilir. */
export type KeyDraw = (index: number, key: Area, alpha: number) => void;

/** Dört seçenekli bilmecelerin ortak sahnesi: üst sıra, süre çubuğu, renkli cevaplar, tepkiler. Oyun yalnızca soruyu çizer. */
export abstract class QuizScene<Q extends QuizQuestion, Id extends string | number> extends BoardScene {
  protected session: QuizSession<Q, Id>;
  protected keys: Area[] = [];
  private pauses: { right: number; wrong: number };
  private keyParts: Part[][] = [];
  private stageParts: Part[] = [];
  private scoreText!: Phaser.GameObjects.Text;
  private friend!: ReturnType<BoardScene["addFriend"]>;
  private bar!: Phaser.GameObjects.Rectangle;
  private hearts = HEARTS;
  private askedAt = 0;
  private answeredAt = 0;

  constructor(name: string, session: QuizSession<Q, Id>, pauses: { right: number; wrong: number }) {
    super(name);
    this.session = session;
    this.pauses = pauses;
  }

  protected get unit() {
    return Math.min(this.scale.width, this.scale.height * 0.75);
  }

  protected start() {
    this.askedAt = performance.now();
    this.onCleanUp(this.session.subscribe(this.handleSession));
    this.listen("click", ({ x, y }) => {
      // Cevabı okuyan oyuncu beklemeden geçebilir.
      if (this.session.status.phase === "shown" && performance.now() - this.answeredAt > 500) return this.session.next();
      this.choose(this.optionAt(x, y));
    });
    this.listenKeys(({ key }) => /^[1-4]$/.test(key) && this.choose(Number(key) - 1));
  }

  protected optionAt(x: number, y: number) {
    return this.keys.findIndex((key) => Math.abs(key.x - x) < key.w / 2 && Math.abs(key.y - y) < key.h / 2);
  }

  private choose(option: number) {
    this.session.answer(option, this.timeLeft());
  }

  /** Çubukta kalan pay: 1 dolu, 0 boş */
  private timeLeft() {
    return Math.max(0, 1 - (performance.now() - this.askedAt) / 1000 / bonusSeconds(this.session.status.streak));
  }

  /** Can, arkadaş, puan ve hızlı cevap çubuğu */
  protected addTop() {
    const { unit, session } = this;
    const { width } = this.scale;
    this.addHearts(unit * 0.07, unit * 0.06, unit * 0.078, HEARTS, this.hearts)(session.hearts);
    this.hearts = session.hearts;
    this.scoreText = this.label(width - unit * 0.03, unit * 0.06, formatScore(session.score), unit * 0.1).setOrigin(1, 0.5);
    const mood = session.picked === null ? "happy" : session.picked === session.question.correct ? "wow" : "sad";
    this.friend = this.addFriend(width / 2, unit * 0.068, unit * 0.045, mood);
    this.bar = this.add.rectangle(width * 0.03, unit * 0.124, width * 0.94, unit * 0.014, 0x5fd36a).setOrigin(0, 0.5);
    this.bar.setVisible(session.status.left === 0);
  }

  update() {
    if (!this.bar?.active || this.session.status.phase !== "asking") return;
    const left = this.timeLeft();
    this.bar.setScale(left, 1).setFillStyle(left > 0.5 ? 0x5fd36a : left > 0.25 ? 0xffd33d : 0xff7a4d);
  }

  /** Sorunun resmi ve yazısı; yeni soruda yandan kayarak gelir. */
  protected addStage(draw: () => void) {
    this.stageParts = this.collect(draw);
  }

  protected addKeys(area: Area, columns: number, draw: KeyDraw) {
    const { unit, session: { question: { options, correct }, picked, status } } = this;
    const [cw, ch] = [area.w / columns, area.h / (options.length / columns)];
    this.keys = options.map((_, i) => ({ x: area.x + cw * ((i % columns) + 0.5), y: area.y + ch * (Math.floor(i / columns) + 0.5), w: cw * 0.95, h: ch * 0.92 }));
    this.keyParts = this.keys.map((key, i) => {
      const color = picked !== null && i === correct ? RIGHT : i === picked ? WRONG : keyColors[i];
      const alpha = picked !== null && i !== correct && i !== picked ? 0.35 : 1;
      const back = this.texture(`cevap-${color}-${Math.round(key.w)}-${Math.round(key.h)}`, key.w, key.h, (ctx) => {
        const edge = unit * 0.018;
        box(ctx, 0, 0, key.w, key.h, unit * 0.045, color);
        box(ctx, 0, 0, key.w, key.h, unit * 0.045, "rgb(10 12 50 / 0.4)");
        box(ctx, 0, 0, key.w, key.h - edge, unit * 0.045, color);
        box(ctx, unit * 0.03, edge * 0.5, key.w - unit * 0.06, edge * 0.45, edge * 0.2, "rgb(255 255 255 / 0.35)");
      });
      return this.collect(() => {
        this.add.image(key.x, key.y, back).setAlpha(alpha);
        draw(i, { ...key, y: key.y - unit * 0.007 }, alpha);
      });
    });
    if (status.phase === "shown") this.time.delayedCall(picked === correct ? this.pauses.right : this.pauses.wrong, () => this.session.next());
  }

  private collect(draw: () => void) {
    const before = this.children.length;
    draw();
    return this.children.list.slice(before) as Part[];
  }

  protected fit(text: Phaser.GameObjects.Text, width: number) {
    return text.width > width ? text.setScale(width / text.width) : text;
  }

  /** Uzun ad iki satıra bölünür. */
  protected addName(x: number, y: number, name: string, width: number, size: number) {
    const text = this.label(x, y, name, size, { color: "#ffffff" }).setAlign("center");
    if (text.width > width) text.setText(name.replace(" ", "\n"));
    return this.fit(text, width);
  }

  /** Yeni soru gelince; oyun kendi hareketini yapıyorsa resim kaydırılmaz. */
  protected enter() {
    if (this.calm) return;
    for (const part of this.stageParts) {
      this.tweens.add({ targets: part, x: { from: part.x + this.scale.width * 0.5, to: part.x }, duration: 320, ease: "Back.easeOut", easeParams: [1.1] });
    }
  }

  private dropKeys() {
    if (this.calm) return;
    this.keyParts.forEach((parts, i) => {
      for (const part of parts) {
        this.tweens.add({ targets: part, y: { from: part.y + this.unit * 0.25, to: part.y }, alpha: { from: 0, to: part.alpha }, delay: i * 45, duration: 280, ease: "Back.easeOut" });
      }
    });
  }

  private pulse(option: number, repeat = 0) {
    if (this.calm) return;
    for (const part of this.keyParts[option]) {
      this.tweens.add({ targets: part, scaleX: part.scaleX * 1.08, scaleY: part.scaleY * 1.08, duration: 130, yoyo: true, repeat, ease: "Sine.easeOut" });
    }
  }

  private handleSession = (event: QuizEvent) => {
    this.rebuild();
    if (event.type === "question") {
      this.askedAt = performance.now();
      this.enter();
      return this.dropKeys();
    }
    if (event.type !== "answer") return;
    this.answeredAt = performance.now();
    this.bar.setVisible(false);
    const { unit, calm } = this;
    const { x, y, w, h } = this.keys[event.picked];
    if (event.points === 0) {
      playSound("wrong");
      vibrate(40);
      this.friend.react("sad");
      this.pulse(this.session.question.correct, 2);
      if (calm) return;
      this.cameras.main.shake(200, 0.006);
      for (const part of this.keyParts[event.picked]) this.tweens.add({ targets: part, x: part.x + w * 0.04, duration: 45, yoyo: true, repeat: 3 });
      return;
    }
    const { streak } = this.session.status;
    playSound("complete");
    playNote(streakNote(streak), 0.25);
    const praise = event.heart ? "Bir can!" : streak % 5 === 0 ? `${streak} doğru!` : event.bonus >= 6 ? `Hızlısın! +${event.points}` : `+${event.points}`;
    this.friend.react("wow");
    this.pulse(event.picked);
    this.floatText(x, y - h * 0.5, praise, unit * 0.1, "#ffe14d");
    this.burst(x, y, paletteColors, 18, unit * 0.02);
    this.ripple(x, y, w * 0.4, 0xffffff);
    if (streak % 5 === 0) for (const key of this.keys) this.burst(key.x, key.y, paletteColors, 14, unit * 0.024);
    if (!calm) this.tweens.add({ targets: this.scoreText, scale: 1.3, duration: 120, yoyo: true });
  };
}
