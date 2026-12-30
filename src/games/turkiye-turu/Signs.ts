import { CanvasTexture, Group, SRGBColorSpace, Sprite, SpriteMaterial } from "three";
import { provinceOf } from "../turkiye-haritasi/provinces";
import { SLOTS } from "./looks";
import { along, exits, hop } from "./map";
import { JUNCTION, type Session } from "./session";

const [WIDE, HIGH] = [320, 92];

/** Meydandan çıkan her yolun başındaki il tabelaları; parmağın seçtiği yeşil yanar. */
export class Signs extends Group {
  private readonly font: string;
  private readonly boards = new Map<string, SpriteMaterial>();
  private readonly sprites: Sprite[] = [];

  constructor(font: string) {
    super();
    this.font = font;
  }

  update(session: Session, playing: boolean, clock: number) {
    const { leg, junction, choice } = session;
    const list = playing && (!leg || leg.length - session.gone < JUNCTION * 2.4) ? exits[junction - 1].filter(({ road }) => road !== leg?.road) : [];
    while (this.sprites.length < list.length) {
      const sprite = new Sprite();
      sprite.renderOrder = 5;
      this.sprites.push(sprite);
      this.add(sprite);
    }
    this.sprites.forEach((sprite, i) => {
      const exit = list[i];
      sprite.visible = !!exit;
      if (!exit) return;
      const chosen = choice === exit;
      // İlk listede tabela, hatıranın hangi yönde olduğunu renkli noktayla söyler.
      const dots = session.round ? [] : session.items.filter((item) => !item.got && item.plate !== junction && hop(junction, item.plate) === exit.to).map(({ slot }) => slot);
      sprite.material = this.board(exit.to, chosen, dots);
      // Dar açılı iki yolun tabelaları üst üste binmesin: biri ileride durur.
      const crowded = list.slice(0, i).filter(({ angle }) => Math.cos(angle - exit.angle) > 0.75).length;
      const { x, z } = along(exit.path, Math.min(exit.length * 0.5, 3.5 + crowded * 2.3));
      sprite.position.set(x, 1.3, z);
      const size = chosen ? 1.18 + Math.sin(clock * 9) * 0.03 : 1;
      sprite.scale.set(3.3 * size, ((3.3 * HIGH) / WIDE) * size, 1);
    });
  }

  private board(plate: number, chosen: boolean, dots: number[]) {
    const key = `${plate}|${chosen}|${dots}`;
    const old = this.boards.get(key);
    if (old) return old;
    const canvas = document.createElement("canvas");
    [canvas.width, canvas.height] = [WIDE, HIGH];
    const ctx = canvas.getContext("2d")!;
    ctx.beginPath();
    ctx.roundRect(5, 5, WIDE - 10, HIGH - 10, 20);
    ctx.fillStyle = chosen ? "#12a344" : "#1f5fd0";
    ctx.fill();
    ctx.lineWidth = 7;
    ctx.strokeStyle = "#ffffff";
    ctx.stroke();
    dots.forEach((slot, i) => {
      ctx.beginPath();
      ctx.arc(42 + i * 46, HIGH / 2, 21, 0, Math.PI * 2);
      ctx.fillStyle = SLOTS[slot];
      ctx.fill();
      ctx.lineWidth = 5;
      ctx.stroke();
    });
    const left = dots.length ? 22 + dots.length * 46 : 0;
    ctx.fillStyle = "#ffffff";
    ctx.font = `800 54px ${this.font}`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(provinceOf(plate).name, left + (WIDE - left) / 2, HIGH / 2 + 3, WIDE - left - 36);
    const map = new CanvasTexture(canvas);
    map.colorSpace = SRGBColorSpace;
    const board = new SpriteMaterial({ map, depthTest: false, depthWrite: false, toneMapped: false, fog: false });
    this.boards.set(key, board);
    return board;
  }

  dispose() {
    for (const board of this.boards.values()) {
      board.map?.dispose();
      board.dispose();
    }
  }
}
