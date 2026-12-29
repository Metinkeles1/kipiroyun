import { Color, Fog, Vector3 } from "three";
import { readPick } from "@/lib/picks";
import { playSound, vibrate } from "@/lib/sound";
import { paletteColors } from "../palette";
import { Powder } from "../stage3d/Powder";
import { Stage, type Mood } from "../stage3d/Stage";
import { Contact } from "../stage3d/contact";
import { RallyCar } from "./car";
import { PAINT_KEY, paints } from "./looks";
import { part } from "./rules";
import { SLIDE, type Session, type SessionEvent } from "./session";
import { Snowfall } from "./weather";
import { World } from "./world";

/** Karlı günün üç hâli: alçak sabah güneşi, gün batımı, ay ışığı. Her üç kontrol noktasında biri diğerine döner. */
const PLACES: readonly Mood[] = [
  { sky: "#d3e6f6", top: "#3b84cf", ground: "#9db7dd", sun: "#ffe0b0", sunPower: 3.1, skyPower: 0.95, from: [-17, 11, -11], glow: 0.8, stars: 0, lamps: 0 },
  { sky: "#ffb98a", top: "#5b4a9c", ground: "#8d7fb5", sun: "#ff9a55", sunPower: 3.6, skyPower: 0.95, from: [6, 6.5, -21], glow: 1, stars: 0.2, lamps: 0.45 },
  { sky: "#2c4c86", top: "#060d2b", ground: "#2c4a80", sun: "#a9c8ff", sunPower: 1.25, skyPower: 0.75, from: [-12, 16, -10], glow: 0.35, stars: 1, lamps: 1 },
];
const GATES_PER_PLACE = 3;
const BACK = 7.4;
const any = <Item>(list: readonly Item[]) => list[Math.floor(Math.random() * list.length)];

class RallyStage extends Stage {
  private readonly session: Session;
  private readonly world = new World();
  private readonly car = new RallyCar();
  private readonly contact = new Contact(1.75);
  private readonly powder = new Powder(320);
  private readonly fall = new Snowfall(340);
  private touch: number | null = null;
  private readonly keys = new Set<string>();
  private clock = 0;
  /** Kameranın baktığı yön ve yüksekliği */
  private turn = 0;
  private high = 0;
  private readonly before = new Vector3();
  private readonly speed = new Vector3();
  private lean = { roll: 0, pitch: 0, sink: 0, bounce: 0 };
  private lastSpeed = 0;
  private wide = 58;
  private spray = 0;

  constructor(parent: HTMLElement, session: Session) {
    super(parent);
    this.session = session;
  }

  protected build() {
    this.camera.far = 260;
    this.scene.fog = new Fog(PLACES[0].sky, 45, 205);
    this.setMood(PLACES[0], 1);
    this.light(26);
    this.car.dress(readPick(paints, PAINT_KEY));
    this.scene.add(this.world.group, this.car, this.contact, this.powder, this.fall);
    this.reset();
    this.onCleanUp(this.session.subscribe(this.handleSession));
    this.onCleanUp(() => this.world.release());

    const steer = (x: number) => (this.session.steer = Math.max(-1, Math.min(1, (x / this.size.width - 0.5) / 0.3)));
    this.listen("pointerdown", ({ x }, event) => {
      this.renderer.domElement.setPointerCapture(event.pointerId);
      this.touch = event.pointerId;
      steer(x);
    });
    this.listen("pointermove", ({ x }, event) => {
      if (this.touch === event.pointerId) steer(x);
    });
    const release = (_point: unknown, event: PointerEvent) => {
      if (this.touch !== event.pointerId) return;
      this.touch = null;
      this.session.steer = 0;
    };
    this.listen("pointerup", release);
    this.listen("pointercancel", release);
    const press = (event: KeyboardEvent, down: boolean) => {
      const side = { ArrowLeft: "left", a: "left", A: "left", ArrowRight: "right", d: "right", D: "right" }[event.key];
      if (!side) return;
      if (this.session.status.phase === "drive") event.preventDefault();
      if (down) this.keys.add(side);
      else this.keys.delete(side);
      this.session.steer = Number(this.keys.has("right")) - Number(this.keys.has("left"));
    };
    this.listenKeys((event) => press(event, true));
    this.listenKeys((event) => press(event, false), "keyup");
    const drop = () => {
      this.keys.clear();
      this.session.steer = 0;
    };
    window.addEventListener("blur", drop);
    this.onCleanUp(() => window.removeEventListener("blur", drop));
  }

  protected simplify() {
    this.world.simplify();
    this.car.hideBeams();
    this.fall.geometry.instanceCount = 140;
  }

  protected fit(aspect: number) {
    // Dar ekranda da yolun iki yanı görünür.
    this.wide = Math.max(50, Math.min(68, (2 * Math.atan(0.36 / aspect) * 180) / Math.PI));
    this.camera.fov = this.wide;
  }

  private get weather() {
    return PLACES[Math.floor(this.session.gates / GATES_PER_PLACE) % PLACES.length];
  }

  /** Yeni oyunda dünya ve kamera başa döner. */
  private reset() {
    this.setMood(this.weather, 1);
    this.turn = 0;
    this.high = 0;
    this.lastSpeed = 0;
    this.lean = { roll: 0, pitch: 0, sink: 0, bounce: 0 };
    this.world.follow(this.session.road, 0);
    this.watch(1);
    this.before.copy(this.camera.position);
    this.hud.visible(this.session.status.phase !== "ready");
  }

  private readonly handleSession = (event: SessionEvent) => {
    const { car } = this.session;
    const at = { x: car.x, y: car.y, z: -car.d };
    const above = this.toScreen(new Vector3(car.x, car.y + 2.6, -car.d));
    const middle = { x: this.size.width / 2, y: this.size.height * 0.3 };
    if (event.type === "start" || (event.type === "phase" && this.session.status.phase === "ready")) {
      this.car.dress(readPick(paints, PAINT_KEY));
      this.reset();
      if (event.type === "start") {
        playSound("turbo");
        this.hud.say("Gazla!", middle, { big: true, color: "#ffd33d" });
      }
    } else if (event.type === "phase" && this.session.status.phase === "stop") {
      this.hud.say("Süre bitti!", middle, { big: true, color: "#ffffff" });
      playSound("wrong");
    } else if (event.type === "gate") {
      this.hud.say(`+${event.seconds} saniye`, middle, { big: true, color: "#8be04e" });
      this.effects.confetti(paletteColors, 46, 9, car.y + 4, -car.d - 9);
      playSound("complete");
      vibrate(20);
    } else if (event.type === "snowman") {
      const { road } = this.session;
      const place = { x: road.at(event.d, event.u), y: car.y + 1, z: -event.d };
      for (let i = 0; i < 16; i++) this.powder.puff(place, { x: (Math.random() - 0.5) * 7, y: 2.5 + Math.random() * 3, z: -car.speed * 0.6 }, 0.7, 0.9, 0.9);
      this.effects.burst(place, ["#ffffff", "#dfeaff", "#ff7a1a", "#23285c"], 20, 5, 0.17);
      this.world.stand(road, car.d);
      this.hud.say("+5", above, { color: "#ffffff" });
      this.lean.bounce -= 0.9;
      this.rock(0.35);
      playSound("pop");
      vibrate(12);
    } else if (event.type === "drift" || event.type === "jump") {
      const words = event.type === "jump" ? ["Uçtun!", "Vay!"] : event.points >= 18 ? ["Usta kayış!", "Buz gibi!"] : ["Güzel kayış!", "Yan yan!"];
      this.hud.say(`${any(words)} +${event.points}`, above, { color: "#ffd33d" });
      playSound("pick");
    } else if (event.type === "land") {
      for (let i = 0; i < 14; i++) this.powder.puff({ ...at, x: at.x + (Math.random() - 0.5) * 2 }, { x: (Math.random() - 0.5) * 8, y: 1.6, z: -car.speed * 0.4 }, 0.9, 0.7, 0.8);
      this.lean.bounce -= 3;
      this.rock(0.6);
      playSound("drop");
    } else if (event.type === "crash") {
      for (let i = 0; i < 26; i++) this.powder.puff({ ...at, y: at.y + 1 + Math.random() * 3 }, { x: (Math.random() - 0.5) * 7, y: 1, z: -3 }, 1, 1.1, 0.9);
      this.hud.say("Ağaç!", above, { color: "#ff6b5a" });
      this.rock(1);
      playSound("smash");
      vibrate([30, 30, 40]);
    } else if (event.type === "tick") playSound("pick");
  };

  protected frame(seconds: number) {
    const { session } = this;
    this.clock += seconds;
    session.update(seconds);
    const { car, road } = session;
    this.world.follow(road, car.d);
    this.drawCar(seconds);
    this.throwSnow(seconds);
    this.watch(seconds);

    this.setMood(this.weather, 1 - Math.exp(-seconds * 0.9));
    // Donmuş göl ve toz, havanın ışığını alır.
    const haze = this.scene.fog!.color;
    const bright = part(this.sun.intensity / 3);
    this.world.ice.mist.copy(haze);
    this.world.ice.light.copy(haze).lerp(new Color("#ffffff"), 0.35).multiplyScalar(0.35 + bright * 0.65);
    this.world.mountains.haze.copy(haze);
    this.powder.tint.copy(haze).lerp(new Color("#ffffff"), 0.55).multiplyScalar(0.55 + bright * 0.5);
    this.fall.tint.copy(this.powder.tint).lerp(new Color("#ffffff"), 0.4);
    this.car.shine(this.lamps, session.status.phase === "stop" ? 1 : 0);
    this.powder.update(seconds);

    this.hud.score(session.score);
    this.hud.time(session.seconds);
    this.hud.note(`${Math.round(car.speed * 3.6)} km/sa`);
  }

  private drawCar(seconds: number) {
    const { car, road } = this.session;
    const model = this.car;
    const flying = car.air > 0.08;
    const slide = car.heading - car.way;
    model.position.set(car.x, car.y, -car.d);
    // Araba yolun eğimine yatar; havadayken burnu hızına göre döner.
    const [ahead, behind] = [1.3, -1.3].map((step) => road.drive(car.d + step, car.x + Math.tan(road.heading(car.d)) * step));
    const slope = flying ? Math.atan2(car.vy, Math.max(8, car.speed)) * 0.6 : Math.atan2(ahead - behind, 2.6);
    const { lean } = this;
    const ease = 1 - Math.exp(-seconds * 9);
    lean.pitch += (slope - lean.pitch) * ease;
    const push = seconds > 0 ? (car.speed - this.lastSpeed) / seconds : 0;
    this.lastSpeed = car.speed;
    lean.roll += (Math.max(-0.13, Math.min(0.13, slide * 0.22 + car.steer * 0.035)) - lean.roll) * ease;
    // Yaylar: iniş ve çarpmadan sonra gövde sallanır.
    lean.bounce += (-lean.sink * 190 - lean.bounce * 11) * seconds;
    lean.sink = Math.max(-0.16, Math.min(0.14, lean.sink + lean.bounce * seconds));
    model.rotation.set(lean.pitch, -car.heading, 0, "YXZ");
    const rough = car.surface === "snow" && !flying ? Math.sin(this.clock * 38) * 0.02 * part(car.speed / 15) : 0;
    model.body.rotation.set(Math.max(-0.05, Math.min(0.04, push * 0.0025)), 0, lean.roll);
    model.body.position.y = lean.sink + rough;
    model.roll(car.speed * seconds, car.steer + slide * -0.9);
    this.contact.under(car.x, -car.d, Math.max(0, car.y - road.drive(car.d, car.x)));
    this.contact.position.y = road.drive(car.d, car.x) + 0.05;
    this.contact.rotation.z = -car.heading;
    this.contact.scale.set(1.45, 2.7, 1);
    this.lightAt(car.x + Math.sin(this.turn) * 13, car.y, -car.d - Math.cos(this.turn) * 13);
  }

  /** Arka tekerleklerin yeri */
  private get wheels() {
    const { car, road } = this.session;
    const [sin, cos] = [Math.sin(car.heading), Math.cos(car.heading)];
    return [-1, 1].map((side) => {
      const [x, d] = [car.x + side * 0.8 * cos - 1.22 * sin, car.d - side * 0.8 * sin - 1.22 * cos];
      return new Vector3(x, Math.abs(car.y - road.drive(car.d, car.x)) < 0.1 ? Math.max(car.y - 0.3, road.drive(d, x)) : car.y, -d);
    });
  }

  private throwSnow(seconds: number) {
    const { car } = this.session;
    const { wheels } = this;
    const flying = car.air > 0.05;
    const slide = car.heading - car.way;
    const moved = car.speed * seconds;
    if (moved > 0) {
      const deep = { road: 0.75, snow: 1, ice: 0.3 }[car.surface];
      this.world.tracks.press(wheels, { x: Math.cos(car.heading), z: Math.sin(car.heading) }, moved, flying ? 0 : deep);
    }
    if (flying || car.speed < 5 || this.calm) return;
    // Hızlandıkça, yan gittikçe ve derin karda daha çok kar savrulur.
    const amount = (car.speed / 27) * (car.surface === "ice" ? 0.35 : car.surface === "snow" ? 1.7 : 0.75) + Math.min(1.6, Math.abs(slide) * 4);
    this.spray += seconds * amount * 150;
    while (this.spray > 1) {
      this.spray--;
      const wheel = wheels[Math.random() < 0.5 + Math.sign(slide) * 0.2 ? 0 : 1];
      const aside = -Math.sin(slide) * car.speed * 0.42;
      this.powder.puff(
        { x: wheel.x, y: wheel.y + 0.12, z: wheel.z + 0.2 },
        { x: Math.sin(car.way) * car.speed * 0.62 + Math.cos(car.heading) * aside, y: 1.1 + Math.abs(slide) * 3.4, z: -Math.cos(car.way) * car.speed * 0.62 + Math.sin(car.heading) * aside },
        0.42 + Math.min(0.5, Math.abs(slide) * 0.9), 0.6, 0.36,
      );
    }
  }

  /** Kamera arabanın gittiği yöne biraz geç döner; kayan arabanın yanı görünür. */
  private watch(seconds: number) {
    const { car, road, status } = this.session;
    const { camera } = this;
    const waiting = status.phase === "ready";
    const snap = seconds >= 1 ? 1 : 1 - Math.exp(-seconds * 5);
    this.turn += (car.way * 0.8 + road.heading(car.d + 14) * 0.2 - this.turn) * snap;
    this.high += (car.y - this.high) * (seconds >= 1 ? 1 : 1 - Math.exp(-seconds * 8));
    const swing = waiting ? 0.62 + Math.sin(this.clock * 0.35) * 0.3 : 0;
    const back = waiting ? 6.6 : BACK;
    const angle = this.turn + swing;
    const place = { x: car.x - Math.sin(angle) * back, d: car.d - Math.cos(angle) * back };
    const ground = Math.max(road.ground(place.d, place.x), road.drive(place.d, place.x));
    camera.position.set(place.x, Math.max(this.high + (waiting ? 2 : 3), ground + 1.1), -place.d);
    // Seçim ekranında düğmeler altı kaplar, araba yukarıda durur.
    camera.lookAt(car.x + Math.sin(this.turn) * (waiting ? 0 : 6), this.high + (waiting ? -0.9 : 1.05), -car.d - Math.cos(this.turn) * (waiting ? 0 : 6));
    const fast = this.calm ? 0 : part((car.speed - 14) / 24);
    camera.fov = this.wide * (1 + fast * 0.16);
    camera.updateProjectionMatrix();
    if (seconds > 0 && seconds < 1) this.speed.copy(camera.position).sub(this.before).divideScalar(seconds).clampLength(0, 45);
    this.before.copy(camera.position);
    this.world.mountains.mesh.position.set(camera.position.x, camera.position.y - 3, camera.position.z);
    this.fall.update(this.clock, camera.position, this.calm ? this.speed.clone().setScalar(0) : this.speed);
  }
}

export function createGame(parent: HTMLElement, session: Session) {
  return new RallyStage(parent, session).run();
}
