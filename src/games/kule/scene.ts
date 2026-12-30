import { Fog, Matrix4, Quaternion, Vector3, type BufferGeometry, type MeshStandardMaterial } from "three";
import { readPick } from "@/lib/picks";
import { playNote, playSound, vibrate } from "@/lib/sound";
import { paletteColors } from "../palette";
import { Stage, type Mood } from "../stage3d/Stage";
import { loadModels, type Models } from "../stage3d/props/load";
import { createPine, createTree } from "../stage3d/props/plants";
import { PropField, propPaint } from "../stage3d/props/PropField";
import { Hook, createArrow } from "./hook";
import { CRANE_KEY, cranes } from "./looks";
import { createRooms } from "./rooms";
import { DEEP, LIFT, LIVES, PERFECT, SAVE_POINTS, TALL, WARN, WIDE } from "./rules";
import { WRECK_SECONDS, type Session, type SessionEvent } from "./session";
import { Street, createCloud } from "./street";
import { createBalloons } from "../stage3d/props/balloons";

/** Kule yükseldikçe hava değişir. */
const SKIES: readonly Mood[] = [
  { sky: "#c9efff", top: "#2f97f2", ground: "#e8dcc0", sun: "#fff0d8", sunPower: 2.7, skyPower: 1.75, from: [-9, 15, 19], glow: 0.3, stars: 0, lamps: 0 },
  { sky: "#ffc08a", top: "#a0457f", ground: "#d9a08c", sun: "#ffb877", sunPower: 3, skyPower: 1.6, from: [-16, 10, 16], glow: 1, stars: 0.12, lamps: 0.55 },
  { sky: "#3c4aa0", top: "#080e34", ground: "#5a66a8", sun: "#b9ceff", sunPower: 1.5, skyPower: 1.25, from: [10, 15, 17], glow: 0.2, stars: 1, lamps: 1 },
  { sky: "#ffd0dc", top: "#6b7be8", ground: "#e6c8d8", sun: "#ffe0c8", sunPower: 2.6, skyPower: 1.7, from: [13, 11, 17], glow: 0.8, stars: 0.25, lamps: 0.2 },
];
const FLOORS_PER_SKY = 14;
/** Düşeceği yeri gösteren şerit yalnızca ilk katlarda yardım eder. */
const GUIDED = 8;
const TUNE = [72, 74, 76, 79, 81, 84, 86, 88, 91, 93, 96];
const PRAISE = ["Tam isabet!", "Harika!", "Usta mimar!", "Milim şaşmadı!"];

class TowerStage extends Stage {
  private readonly session: Session;
  private readonly hook = new Hook();
  private readonly arrow = createArrow();
  private readonly street: Street;
  private readonly props: PropField<string>;
  private readonly cosy = { value: 0 };
  private clock = 0;
  private aspect = 1;
  /** Kameranın baktığı yer */
  private readonly look = new Vector3(0, 3, 0);
  private back = 0;
  private away = 0;

  constructor(parent: HTMLElement, session: Session, models: Models) {
    super(parent);
    this.session = session;
    const shapes = new Map<string, BufferGeometry>(models);
    for (const [name, shape] of createRooms(models)) shapes.set(`room:${name}`, shape);
    shapes.set("tree", createTree()).set("pine", createPine()).set("cloud", createCloud());
    for (const [name, shape] of createBalloons()) shapes.set(name, shape);
    this.props = new PropField(shapes, this.lampLit(propPaint()));
    this.street = new Street(this.props);
    this.onCleanUp(() => shapes.forEach((shape) => shape.dispose()));
  }

  /** Hava karardıkça odaların içi sıcak ışıkla aydınlanır. */
  private lampLit(paint: MeshStandardMaterial) {
    paint.onBeforeCompile = (shader) => {
      shader.uniforms.cosy = this.cosy;
      shader.vertexShader = shader.vertexShader.replace("void main() {", "varying vec3 vSpot;\nvoid main() {").replace("#include <project_vertex>", "#include <project_vertex>\nvSpot = (modelMatrix * instanceMatrix * vec4(transformed, 1.0)).xyz;");
      shader.fragmentShader = shader.fragmentShader
        .replace("void main() {", "uniform float cosy;\nvarying vec3 vSpot;\nvoid main() {")
        .replace("#include <emissivemap_fragment>", `#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * vec3(1.0, 0.74, 0.42) * cosy * smoothstep(-6.0, -4.0, vSpot.z) * (1.0 - smoothstep(${(DEEP / 2 - 0.25).toFixed(2)}, ${(DEEP / 2 + 0.05).toFixed(2)}, vSpot.z));`);
    };
    return paint;
  }

  protected build() {
    this.camera.near = 1;
    this.camera.far = 260;
    this.scene.fog = new Fog(SKIES[0].sky, 42, 110);
    this.light(15);
    this.scene.add(this.street, this.props, this.hook, this.hook.guide, this.arrow);
    this.reset();
    this.onCleanUp(this.session.subscribe(this.handleSession));
    this.listen("pointerdown", () => this.session.drop());
    this.listenKeys((event) => {
      if (![" ", "Enter", "ArrowDown"].includes(event.key) || this.session.status.phase !== "play") return;
      event.preventDefault();
      if (!event.repeat) this.session.drop();
    });
  }

  protected fit(aspect: number) {
    this.aspect = aspect;
    this.camera.fov = 36;
  }

  private get weather() {
    return SKIES[Math.floor(this.session.peak / FLOORS_PER_SKY) % SKIES.length];
  }

  private reset() {
    this.hook.dress(readPick(cranes, CRANE_KEY));
    this.setMood(this.weather, 1);
    this.away = 0;
    this.watch(1);
    this.hud.visible(this.session.status.phase !== "ready");
  }

  private readonly handleSession = (event: SessionEvent) => {
    const { session } = this;
    const { floors, height, top } = session;
    const x = floors.at(-1)!.x + session.swayAt(height);
    const above = this.toScreen(new Vector3(x, top + 0.6, 0));
    const middle = { x: this.size.width / 2, y: this.size.height * 0.24 };
    if (event.type === "start" || (event.type === "phase" && session.status.phase === "ready")) {
      this.reset();
      if (event.type === "start") {
        playSound("grow");
        this.hud.say("Göğe kadar!", middle, { big: true, color: "#ffd33d" });
      }
    } else if (event.type === "phase" && session.status.phase === "stop") {
      this.hud.say(`${session.peak} kat!`, middle, { big: true, color: "#ffd33d" });
      playSound("complete");
    } else if (event.type === "drop") {
      this.away = 0.01;
      playSound("pick");
    } else if (event.type === "land") {
      const base = top - TALL;
      for (const side of [-1, 1]) this.effects.burst({ x: x + (side * WIDE) / 2, y: base + 0.1, z: DEEP / 2 }, ["#ffffff", "#f1e3c8"], 7, 2.4, 0.13);
      if (event.streak) {
        playNote(TUNE[Math.min(event.streak - 1, TUNE.length - 1)], 0.35);
        this.effects.ring({ x, y: base, z: DEEP / 2 + 0.3 }, "#ffe27a", 3.4);
        this.effects.burst({ x, y: base + 0.3, z: DEEP / 2 }, ["#ffd33d", "#fff3a0", "#ffffff"], 18, 5, 0.15);
        this.hud.say(`${PRAISE[(event.streak - 1) % PRAISE.length]} +${event.points}`, above, { color: "#ffd33d" });
        vibrate(18);
      } else {
        playSound("drop");
        this.hud.say(`+${event.points}`, above, { color: "#ffffff" });
        this.rock(0.3);
      }
      if (height % 10 === 0) {
        this.hud.say(`${height}. kat!`, middle, { big: true, color: "#8be04e" });
        for (const side of [-1, 0, 1]) this.effects.burst({ x: x + side * 2.5, y: top + 1.5, z: 1 }, paletteColors, 26, 6, 0.16);
        playSound("win");
      }
    } else if (event.type === "lean") {
      this.hud.say(event.side > 0 ? "Eğiliyor! Sola koy" : "Eğiliyor! Sağa koy", middle, { color: "#ffb84a" });
      playSound("wrong");
      vibrate(25);
    } else if (event.type === "save") {
      this.hud.say(`Kurtardın! +${SAVE_POINTS}`, middle, { big: true, color: "#8be04e" });
      this.effects.burst({ x, y: top, z: DEEP / 2 }, paletteColors, 24, 5, 0.15);
      playSound("complete");
    } else if (event.type === "crack") {
      this.hud.say("Yıkılıyor!", middle, { big: true, color: "#ff6b5a" });
      this.rock(0.6);
      playSound("wrong");
    } else if (event.type === "crash") {
      for (const { x: at, y } of session.wrecks) this.effects.burst({ x: at, y, z: DEEP / 2 }, ["#ffffff", "#f1e3c8", "#d9b98c"], 9, 4, 0.2);
      this.rock(1.1);
      playSound("smash");
      vibrate([60, 40, 90]);
    } else if (event.type === "miss") {
      this.hud.say(event.edge ? "Az kaldı!" : "Kaçtı!", above, { color: "#ff6b5a" });
      this.rock(0.7);
      playSound("smash");
      vibrate([30, 30, 40]);
    } else if (event.type === "heal") {
      this.hud.say("+1 can!", { ...above, y: above.y - 40 }, { color: "#ff7fb6" });
      playSound("complete");
    }
  };

  protected frame(seconds: number) {
    const { session, props } = this;
    this.clock += seconds;
    session.update(seconds);
    this.setMood(this.weather, 1 - Math.exp(-seconds * 0.8));
    this.cosy.value = this.lamps * 0.55;
    this.watch(seconds);
    const [low, high] = this.span;
    props.begin();
    this.street.draw(this.clock, low, high, this.fewer);
    this.drawTower(low, high);
    this.drawHook(seconds);
    props.done();
    this.lightAt(this.look.x, this.look.y, 0);
    this.hud.score(session.score);
    this.hud.hearts(session.lives, LIVES);
    this.hud.note(`${session.height}. kat`);
  }

  private fewer = false;
  protected simplify() {
    this.fewer = true;
  }

  /** Ekranda görünen en alçak ve en yüksek yer */
  private get span() {
    const half = this.back * Math.tan((this.camera.fov * Math.PI) / 360) * 1.25 + 3;
    return [this.look.y - half, this.look.y + half + 3] as const;
  }

  private readonly place = new Matrix4();
  private readonly spin = new Quaternion();
  private readonly front = new Vector3(0, 0, 1);

  /** Oda tabanının ortasından döner; `squash` konunca hafifçe basılmasıdır. */
  private put(name: string, x: number, y: number, z: number, tilt: number, squash = 1, size = 1) {
    this.spin.setFromAxisAngle(this.front, tilt);
    this.props.put(`room:${name}`, this.place.compose(new Vector3(x, y, z), this.spin, new Vector3(2 - squash, squash, 2 - squash).multiplyScalar(size)));
  }

  private drawTower(low: number, high: number) {
    const { session } = this;
    const { floors, load, wrecks, topple } = session;
    const landed = floors.at(-1)!.age;
    floors.forEach(({ name, x }, i) => {
      const y = i * TALL;
      if (y + TALL < low || y > high) return;
      if (topple && i > topple.joint) {
        const place = session.toppled(i, topple);
        this.put(name, place.x, place.y, 0, place.tilt);
        return;
      }
      // Yeni kat konunca üstteki birkaç oda yay gibi ezilip açılır.
      const depth = floors.length - 1 - i;
      const time = landed - depth * 0.035;
      const squash = this.calm || time < 0 || depth > 4 ? 1 : 1 - Math.sin(time * 26) * Math.exp(-time * 9) * 0.11 * 0.7 ** depth;
      const lean = i ? (session.swayAt(i - 1) - session.swayAt(i)) / TALL : 0;
      this.put(name, x + session.swayAt(i), y, 0, lean, squash);
    });
    if (!topple && (session.status.phase === "play" || session.status.phase === "ready")) this.put(load.name, load.x, load.y, 0, load.tilt);
    for (const { name, x, y, z, tilt, age } of wrecks) {
      // Kendi ortasından döner.
      const [sin, cos] = [Math.sin(tilt), Math.cos(tilt)];
      this.put(name, x + (sin * TALL) / 2, y + (TALL / 2) * (1 - cos), z, tilt, 1, Math.min(1, (WRECK_SECONDS - age) / 0.35));
    }
  }

  private drawHook(seconds: number) {
    const { session, hook } = this;
    const { load, floors, top, height } = session;
    const playing = !session.topple && (session.status.phase === "play" || session.status.phase === "ready");
    const swinging = load.state === "swing";
    hook.visible = playing;
    if (swinging) this.away = 0;
    else this.away += seconds;
    // Oda düşerken kanca bırakıldığı yerde yükselir.
    hook.carry(load.x, swinging ? load.y : top + LIFT, load.tilt, swinging, this.away);
    const { arrow } = this;
    arrow.visible = session.status.phase === "play" && playing && Math.abs(session.lean) >= WARN;
    if (arrow.visible) {
      const bounce = this.calm ? 0.2 : Math.abs(Math.sin(this.clock * 5)) * 0.45;
      arrow.position.set(floors.at(-1)!.x + session.swayAt(height) - Math.sign(session.lean) * 1.1, top + 0.2 + bounce, DEEP / 2);
    }
    const { guide } = hook;
    guide.visible = session.status.phase === "play" && playing && swinging && height < GUIDED;
    if (!guide.visible) return;
    const target = floors.at(-1)!.x + session.swayAt(height);
    const near = Math.abs(load.x - target) < PERFECT * 1.6;
    guide.scale.set(WIDE, load.y - top, 1);
    guide.position.set(load.x, (load.y + top) / 2, 0);
    guide.material.color.set(near ? "#6dff7a" : "#ffffff");
    guide.material.opacity = near ? 0.6 : 0.3;
  }

  /** Kamera kulenin tepesini izler; oyun bitince geri çekilip bütün kuleyi gösterir. */
  private watch(seconds: number) {
    const { camera, session, look } = this;
    const { phase } = session.status;
    const slope = Math.tan((camera.fov * Math.PI) / 360);
    const ending = phase === "stop" || phase === "over";
    const waiting = phase === "ready";
    // Salınan oda iki yandan taşmaz; geniş ekranda kanca üstten taşmaz.
    const near = Math.max(5.75 / (slope * this.aspect), 7.2 / slope);
    const { top } = session;
    const far = Math.min(150, Math.max(near, (top * 0.7 + 2) / slope));
    const wanted = ending ? far : near;
    const goal = ending ? top * 0.57 : waiting ? (this.aspect > 0.9 ? 2.4 : 1.2) : top + 1.1;
    const ease = seconds >= 1 ? 1 : 1 - Math.exp(-seconds * (ending ? 1.9 : 3.4));
    this.back += (wanted - this.back) * ease;
    look.y += (goal - look.y) * ease;
    look.x += ((ending ? 0 : session.floors.at(-1)!.x) - look.x) * ease;
    const turn = waiting ? Math.sin(this.clock * 0.35) * 0.3 : 0;
    camera.position.set(look.x + Math.sin(turn) * this.back, Math.max(1.5, look.y + this.back * 0.13), Math.cos(turn) * this.back);
    camera.lookAt(look);
    const fog = this.scene.fog as Fog;
    fog.near = this.back + 18;
    fog.far = this.back + 90;
  }
}

/** Modelleri indirir; dönen işlev sahneyi kurar. */
export async function prepareGame(session: Session) {
  const models = await loadModels("sehir", "yemek", "ev");
  return (parent: HTMLElement) => new TowerStage(parent, session, models).run();
}
