import type * as Phaser from "phaser";
import { playSound, vibrate } from "@/lib/sound";
import type { VersusEvent, VersusSession } from "@/lib/versus";
import { box, circle, star } from "../draw";
import { BoardScene, startGame } from "../kit";
import { paletteColors } from "../palette";
import { COLUMNS, ROWS, landing, winningLine, type Move, type State } from "./rules";

const COMPUTER_WAIT_MS = 450;

class FourScene extends BoardScene {
  private session: VersusSession<State, Move>;
  private grid = { left: 0, top: 0, cell: 1 };
  private arrow!: Phaser.GameObjects.Image;
  private busy = false;

  constructor(session: VersusSession<State, Move>) {
    super("dortlu");
    this.session = session;
  }

  protected start() {
    this.onCleanUp(this.session.subscribe(this.handleSession));
    const columnAt = (x: number) => Math.floor((x - this.grid.left) / this.grid.cell);
    this.listen("click", ({ x }) => this.drop(columnAt(x)));
    this.listen("pointermove", ({ x }, event) => event.pointerType === "mouse" && this.point(columnAt(x)));
    this.listenKeys(({ key }) => /^[1-7]$/.test(key) && this.drop(Number(key) - 1));
  }

  private drop(column: number) {
    const { status } = this.session;
    if (this.busy || status.computerTurn || status.winner !== null || column < 0 || column >= COLUMNS) return;
    if (!this.session.play(column)) playSound("wrong");
  }

  protected build() {
    const { width, height } = this.scale;
    const cell = Math.min((width * 0.97) / COLUMNS, (height * 0.95) / (ROWS + 1));
    const [w, h] = [cell * COLUMNS, cell * ROWS];
    this.grid = { left: (width - w) / 2, top: (height - h - cell) / 2 + cell, cell };
    this.busy = false;
    const { left, top } = this.grid;

    this.add.rectangle(width / 2, top + h / 2, w * 0.98, h * 0.98, 0x12418f);
    this.session.state.board.forEach((piece, at) => piece !== 0 && this.addPiece(at, piece));
    const front = this.texture(`dortlu-${Math.round(cell)}`, w, h, (ctx) => {
      box(ctx, 0, 0, w, h, cell * 0.24, "#c98500");
      box(ctx, 0, 0, w, h - cell * 0.07, cell * 0.24, "#ffc21a");
      const each = (draw: (x: number, y: number) => void) => {
        for (let i = 0; i < COLUMNS * ROWS; i++) draw(((i % COLUMNS) + 0.5) * cell, (Math.floor(i / COLUMNS) + 0.5) * cell);
      };
      each((x, y) => circle(ctx, x, y, cell * 0.44, "#e0a200"));
      ctx.globalCompositeOperation = "destination-out";
      each((x, y) => circle(ctx, x, y, cell * 0.39, "#000000"));
    });
    this.add.image(left, top, front).setOrigin(0).setDepth(2);
    this.arrow = this.add.image(0, top - cell * 0.5, this.pieceKey(1)).setVisible(false).setAlpha(0.75);
    this.showWinner();
    this.nextTurn();
  }

  /** Renk ayırt etmeyenler için kırmızıda yıldız, mavide halka vardır. */
  private pieceKey(piece: number) {
    return this.unitTexture(`dortlu-tas-${piece}`, this.grid.cell * 0.42, 2, 2, 1, 1, (ctx) => {
      const [color, dark] = piece === 1 ? ["#e8433c", "#b92a24"] : ["#3c8bf0", "#1b5fd0"];
      circle(ctx, 0, 0, 0.98, dark);
      circle(ctx, 0, -0.04, 0.8, color);
      if (piece === 1) return star(ctx, 0, 0, 0.5, "#ffffff");
      circle(ctx, 0, 0, 0.44, "#ffffff");
      circle(ctx, 0, 0, 0.22, color);
    });
  }

  private place(at: number) {
    const { left, top, cell } = this.grid;
    return { x: left + ((at % COLUMNS) + 0.5) * cell, y: top + (ROWS - 0.5 - Math.floor(at / COLUMNS)) * cell };
  }

  private addPiece(at: number, piece: number) {
    const { x, y } = this.place(at);
    return this.add.image(x, y, this.pieceKey(piece)).setDepth(1);
  }

  private point(column: number) {
    const { computerTurn, winner, turn } = this.session.status;
    const isOpen = !this.busy && !computerTurn && winner === null && column >= 0 && column < COLUMNS && landing(this.session.state.board, column) !== -1;
    this.arrow.setVisible(isOpen).setTexture(this.pieceKey(turn + 1)).setX(this.grid.left + (column + 0.5) * this.grid.cell);
  }

  private showWinner() {
    const line = winningLine(this.session.state);
    if (!line) return;
    const rings = line.map((at) => {
      const { x, y } = this.place(at);
      return this.add.circle(x, y, this.grid.cell * 0.41).setStrokeStyle(this.grid.cell * 0.09, 0xffffff).setDepth(3);
    });
    if (!this.calm) this.tweens.add({ targets: rings, scale: 1.14, duration: 380, yoyo: true, repeat: 5, ease: "Sine.easeInOut" });
  }

  private nextTurn() {
    if (this.session.status.computerTurn) this.time.delayedCall(COMPUTER_WAIT_MS, () => this.session.playComputer());
  }

  private handleSession = (event: VersusEvent<State, Move>) => {
    if (event.type === "reset") return this.rebuild();
    this.arrow.setVisible(false);
    const at = landing(event.before.board, event.move);
    const piece = this.addPiece(at, event.before.turn + 1);
    const { y } = piece;
    this.busy = true;
    const finish = () => {
      this.busy = false;
      playSound("drop");
      vibrate(12);
      const { winner, mode } = this.session.status;
      this.showWinner();
      if (winner === 0 || (winner === 1 && mode === "friend")) {
        playSound("win");
        this.confetti(paletteColors);
      }
      this.nextTurn();
    };
    if (this.calm) return finish();
    piece.setY(this.grid.top - this.grid.cell * 0.5);
    const rows = ROWS - Math.floor(at / COLUMNS);
    this.tweens.add({ targets: piece, y, duration: 170 + rows * 55, ease: "Bounce.easeOut", onComplete: finish });
  };
}

export const createGame = (parent: HTMLElement, session: VersusSession<State, Move>) => startGame(parent, new FourScene(session));
