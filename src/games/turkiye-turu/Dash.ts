import { MAP_HEIGHT, MAP_WIDTH } from "../turkiye-haritasi/shapes.ts";
import { provinceOf, provinces } from "../turkiye-haritasi/provinces.ts";
import { SLOTS } from "./looks";
import { cities, toMap } from "./map";
import { TURBO_SIMITS } from "./rules";
import type { Session } from "./session";
import { souvenirOf } from "./souvenirs";

const WIDTH = 420;
const ratio = WIDTH / MAP_WIDTH;
const make = <Tag extends keyof HTMLElementTagNameMap>(tag: Tag, name: string, parent?: HTMLElement) => {
  const element = document.createElement(tag);
  element.className = name;
  parent?.append(element);
  return element;
};

/** Oyunun göstergeleri: üstte hatıra listesi, altta küçük Türkiye haritası ve korna */
export class Dash {
  private readonly root = make("div", "tour-hud");
  private readonly list = make("ul", "tour-list", this.root);
  private readonly fact = make("p", "tour-fact", this.root);
  private readonly map = make("canvas", "tour-map", this.root);
  private readonly horn = make("button", "tour-horn", this.root);
  private readonly base = document.createElement("canvas");

  constructor(parent: HTMLElement, honk: () => void) {
    for (const canvas of [this.map, this.base]) [canvas.width, canvas.height] = [WIDTH, Math.ceil(MAP_HEIGHT * ratio)];
    this.map.setAttribute("aria-hidden", "true");
    this.horn.type = "button";
    this.horn.setAttribute("aria-label", "Korna çal");
    this.horn.innerHTML = '<svg viewBox="0 0 48 48" aria-hidden="true" stroke="#23285c" stroke-width="2.500" stroke-linejoin="round" stroke-linecap="round"><path d="M17 19 34 9v30L17 29Z" fill="#ffc21f"/><rect x="11" y="18" width="7" height="12" rx="2" fill="#fff3a0"/><circle cx="8" cy="24" r="5.500" fill="#f0413a"/><path d="M39 17q4 7 0 14M43.500 13q6 11 0 22" fill="none" stroke="#fff"/></svg>';
    // Parmak değer değmez çalar; klavyeyle basınca da çalışır.
    this.horn.addEventListener("pointerdown", honk);
    this.horn.addEventListener("click", (event) => {
      if (event.detail === 0) honk();
      this.horn.blur();
    });
    parent.append(this.root);
  }

  visible(on: boolean) {
    this.root.hidden = !on;
  }

  /** Üç hatıranın kartları; bilmecenin ili yazmaz. */
  show(session: Session, picture: (plate: number, color: string) => HTMLCanvasElement) {
    this.list.replaceChildren(
      ...session.items.map((item) => {
        const card = make("li", "tour-card");
        const text = make("p", "");
        card.style.setProperty("--slot", SLOTS[item.slot]);
        make("strong", "", text);
        make("span", "", text).textContent = souvenirOf(item.plate);
        card.append(picture(item.plate, SLOTS[item.slot]), text);
        return card;
      }),
    );
    this.mark(session);
  }

  /** Alınanları işaretler, ipucu açılınca il adını yazar. */
  mark(session: Session) {
    session.items.forEach((item, i) => {
      const card = this.list.children[i];
      const secret = session.secret(item);
      card.toggleAttribute("data-got", item.got);
      card.toggleAttribute("data-secret", secret);
      card.querySelector("strong")!.textContent = secret ? "Nerede?" : provinceOf(item.plate).name;
    });
    this.paint(session);
  }

  /** Varılan ilin bilgisi kısa süre görünür. */
  tell(text: string) {
    this.fact.textContent = text;
    // Yazı her değişince yeniden zıplar.
    for (const animation of this.fact.getAnimations()) {
      animation.cancel();
      animation.play();
    }
  }

  private paint(session: Session) {
    const ctx = this.base.getContext("2d")!;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, WIDTH, this.base.height);
    ctx.scale(ratio, ratio);
    ctx.lineWidth = 2;
    ctx.strokeStyle = "#5a6fa8";
    for (const { plate, d } of provinces) {
      const path = new Path2D(d);
      const item = session.items.find((one) => one.plate === plate && !one.got && !session.secret(one));
      ctx.fillStyle = item ? SLOTS[item.slot] : "#f4f6ff";
      ctx.fill(path);
      ctx.stroke(path);
    }
  }

  draw(session: Session, clock: number) {
    const ctx = this.map.getContext("2d")!;
    ctx.clearRect(0, 0, WIDTH, this.map.height);
    ctx.drawImage(this.base, 0, 0);
    ctx.lineWidth = 4;
    ctx.strokeStyle = "#23285c";
    ctx.lineJoin = "round";
    for (const item of session.items) {
      if (item.got || session.secret(item)) continue;
      const { x, y } = toMap(cities[item.plate - 1]);
      const lift = Math.abs(Math.sin(clock * 3 + item.slot)) * 5;
      ctx.beginPath();
      ctx.arc(x * ratio, y * ratio - 24 - lift, 12, Math.PI * 0.8, Math.PI * 2.2);
      ctx.lineTo(x * ratio, y * ratio - lift);
      ctx.closePath();
      ctx.fillStyle = SLOTS[item.slot];
      ctx.stroke();
      ctx.fill();
    }
    const { x, y } = toMap(session.car);
    ctx.save();
    ctx.translate(x * ratio, y * ratio);
    ctx.rotate(Math.PI - session.car.angle);
    ctx.beginPath();
    ctx.moveTo(0, -22);
    ctx.lineTo(16, 16);
    ctx.lineTo(0, 8);
    ctx.lineTo(-16, 16);
    ctx.closePath();
    ctx.fillStyle = "#12c24a";
    ctx.stroke();
    ctx.fill();
    ctx.restore();
    this.horn.toggleAttribute("data-now", !!session.danger);
    this.horn.style.setProperty("--fuel", `${Math.round((session.turbo ? 1 : session.fuel / TURBO_SIMITS) * 100)}%`);
  }

  remove() {
    this.root.remove();
  }
}
