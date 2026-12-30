import { Fog, Frustum, Matrix4, Quaternion, Sphere, Vector3, type BufferGeometry, type MeshStandardMaterial } from "three";
import { readPick } from "@/lib/picks";
import { playNote, playSound, vibrate } from "@/lib/sound";
import { paletteColors } from "../palette";
import { Stage, type Mood } from "../stage3d/Stage";
import { loadModels, type Models } from "../stage3d/props/load";
import { createFlower, createPine, createTree } from "../stage3d/props/plants";
import { PropField, propPaint } from "../stage3d/props/PropField";
import { LOOK_KEY, looks } from "./looks";
import { Mouth, type Cut } from "./mouth";
import { SIZES, TILE, HALF, type Thing, type ThingName } from "./rules";
import type { Session, SessionEvent } from "./session";
import { Town, paintRoofs } from "./town";

/** Her mahallede hava değişir. */
const MOODS: readonly Mood[] = [
  { sky: "#c4ecff", top: "#3aa0f0", ground: "#e2d6b4", sun: "#fff0d8", sunPower: 3, skyPower: 1.3, from: [-15, 27, 11], glow: 0.3, stars: 0, lamps: 0 },
  { sky: "#ffc48a", top: "#a8437f", ground: "#c98a86", sun: "#ffab62", sunPower: 3.9, skyPower: 1.25, from: [-22, 19, -7], glow: 1, stars: 0.1, lamps: 0.35 },
  { sky: "#4757a8", top: "#0b1238", ground: "#46558c", sun: "#b9ceff", sunPower: 1.9, skyPower: 1.05, from: [13, 27, 9], glow: 0.2, stars: 1, lamps: 1 },
];
/** Kovalanan lokmaların notaları: beş sesli dizi yükselir */
const TUNE = [72, 74, 76, 79, 81, 84, 86, 88, 91, 93, 96];
/** Yol kaldırımdan bu kadar alçaktır. */
const ROAD_LOW = 0.055;
/** Parmağın tam hız için gittiği yol (piksel) */
const STICK = 44;
const PRAISE = ["Nefis!", "Obur!", "Kıtır kıtır!", "Doymadı!", "Lüp!"];

const pop = (part: number) => (part >= 1 ? 1 : part <= 0 ? 0 : 1 + 2.4 * (part - 1) ** 3 + 1.4 * (part - 1) ** 2);
const onRoad = (value: number) => Math.floor((value + HALF) / TILE) % 4 === 0;

class HoleStage extends Stage {
  private readonly session: Session;
  private readonly cut: Cut = { value: new Vector3() };
  private readonly mouth = new Mouth();
  private readonly town: Town;
  private readonly props: PropField<string>;
  private readonly peek = { value: new Vector3() };
  /** Düşmeye başlayanın deliğe göre yönü; düşerken dönüş yönü değişmez. */
  private readonly tips = new WeakMap<Thing, Vector3>();
  private stick: { id: number; x: number; y: number } | null = null;
  private readonly keys = new Set<string>();
  private readonly eye = new Vector3();
  private clock = 0;
  private aspect = 1;
  private zoom = SIZES[0] as number;
  private shaken: { thing: Thing; left: number } | null = null;

  constructor(parent: HTMLElement, session: Session, models: Models) {
    super(parent);
    this.session = session;
    const shapes = new Map<string, BufferGeometry>(models);
    shapes.set("tree", createTree()).set("pine", createPine());
    shapes.set("flower", createFlower("#ff7fb6")).set("flower1", createFlower("#ffffff")).set("flower2", createFlower("#b18cff"));
    this.props = new PropField(shapes, this.seeThrough(propPaint()));
    this.town = new Town(models, this.cut);
    this.onCleanUp(() => shapes.forEach((shape) => shape.dispose()));
  }

  /** Deliğe düşen şey dibe indikçe kararır; önünü kapatan bina delik görünsün diye noktalanıp saydamlaşır. */
  private seeThrough(paint: MeshStandardMaterial) {
    paint.onBeforeCompile = (shader) => {
      Object.assign(shader.uniforms, { cut: this.cut, eye: { value: this.eye }, peek: this.peek });
      shader.vertexShader = shader.vertexShader.replace("void main() {", "varying vec3 vSpot;\nvoid main() {").replace("#include <project_vertex>", "#include <project_vertex>\nvSpot = (modelMatrix * instanceMatrix * vec4(transformed, 1.0)).xyz;");
      shader.fragmentShader = shader.fragmentShader
        .replace("void main() {", `uniform vec3 cut;
uniform vec3 eye;
uniform vec3 peek;
varying vec3 vSpot;
void main() {
  vec3 sight = peek - eye;
  float along = dot(vSpot - eye, sight) / dot(sight, sight);
  float aside = distance(vSpot, eye + sight * along) / (cut.z * 1.25 + 0.5);
  if (vSpot.y > 0.95 && along < 0.995 && aside < 1.0) {
    float grain = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
    if (grain > 0.16 + 0.84 * smoothstep(0.72, 1.0, aside)) discard;
  }`)
        .replace("#include <opaque_fragment>", "outgoingLight *= mix(0.12, 1.0, smoothstep(-2.2 * cut.z - 0.8, 0.0, vSpot.y));\n#include <opaque_fragment>");
    };
    return paint;
  }

  protected build() {
    this.camera.near = 1;
    this.camera.far = 220;
    this.scene.fog = new Fog(MOODS[0].sky, 60, 150);
    this.scene.add(this.town, this.mouth, this.props);
    this.reset();
    this.onCleanUp(this.session.subscribe(this.handleSession));

    const release = (_point: unknown, event: PointerEvent) => {
      if (this.stick?.id !== event.pointerId) return;
      this.stick = null;
      this.pull(0, 0);
    };
    this.listen("pointerdown", ({ x, y }, event) => {
      this.renderer.domElement.setPointerCapture(event.pointerId);
      this.stick = { id: event.pointerId, x, y };
    });
    this.listen("pointermove", ({ x, y }, event) => {
      const { stick } = this;
      if (stick?.id !== event.pointerId) return;
      const [dx, dy] = [x - stick.x, y - stick.y];
      const far = Math.hypot(dx, dy);
      if (far < 5) return;
      this.pull(dx / Math.max(far, STICK), dy / Math.max(far, STICK));
      // Uzaklaşan parmağı başlangıç yeri izler; geri dönüş hemen işler.
      if (far > STICK) Object.assign(stick, { x: x - (dx / far) * STICK, y: y - (dy / far) * STICK });
    });
    this.listen("pointerup", release);
    this.listen("pointercancel", release);

    const press = (event: KeyboardEvent, down: boolean) => {
      const key = event.key.length === 1 ? event.key.toLowerCase() : event.key;
      const side = { ArrowLeft: "left", a: "left", ArrowRight: "right", d: "right", ArrowUp: "up", w: "up", ArrowDown: "down", s: "down" }[key];
      if (!side) return;
      if (this.session.status.phase === "play") event.preventDefault();
      if (down) this.keys.add(side);
      else this.keys.delete(side);
      const { keys } = this;
      this.pull(Number(keys.has("right")) - Number(keys.has("left")), Number(keys.has("down")) - Number(keys.has("up")));
    };
    this.listenKeys((event) => press(event, true));
    this.listenKeys((event) => press(event, false), "keyup");
    const drop = () => {
      this.keys.clear();
      this.stick = null;
      this.pull(0, 0);
    };
    window.addEventListener("blur", drop);
    this.onCleanUp(() => window.removeEventListener("blur", drop));
  }

  private pull(x: number, z: number) {
    this.session.pull = { x, z };
  }

  protected fit(aspect: number) {
    this.aspect = aspect;
    this.camera.fov = 40;
  }

  private get weather() {
    return MOODS[this.session.number % MOODS.length];
  }

  /** Yeni oyunda ve yeni mahallede dünya baştan kurulur. */
  private reset() {
    this.mouth.dress(readPick(looks, LOOK_KEY));
    this.town.lay(this.session.city.tiles);
    this.setMood(this.weather, 1);
    this.zoom = this.session.hole.radius;
    this.watch(1);
    this.spread();
    this.hud.visible(this.session.status.phase !== "ready");
  }

  /** Gölge alanı görünen yer kadardır; delik büyüdükçe genişler. */
  private spread() {
    this.light(9 + SIZES[this.session.size] * 5.2);
  }

  private readonly handleSession = (event: SessionEvent) => {
    const { hole } = this.session;
    const above = this.toScreen(new Vector3(hole.x, hole.radius, hole.z - hole.radius * 1.4));
    const middle = { x: this.size.width / 2, y: this.size.height * 0.26 };
    if (event.type === "start" || (event.type === "phase" && this.session.status.phase === "ready")) {
      this.reset();
      if (event.type === "start") {
        playSound("grow");
        this.hud.say("Afiyet olsun!", middle, { big: true, color: "#ffd33d" });
      }
    } else if (event.type === "phase" && this.session.status.phase === "stop") {
      this.pull(0, 0);
      this.hud.say("Süre bitti!", middle, { big: true, color: "#ffffff" });
      playSound("wrong");
    } else if (event.type === "eat") {
      const { thing, chain } = event;
      this.tips.set(thing, new Vector3(hole.x - thing.x, 0, hole.z - thing.z).normalize());
      this.mouth.chew(0.35 + thing.fit * 0.4);
      const heavy = thing.points >= 12;
      if (thing.points >= 3) this.hud.say(`+${thing.points}`, above, { color: heavy ? "#ffd33d" : "#ffffff" });
      if (chain % 12 === 0) this.hud.say(PRAISE[(chain / 12 - 1) % PRAISE.length], { ...above, y: above.y - 34 }, { color: "#8be04e" });
      if (heavy) {
        playSound("gulp");
        this.rock(0.5);
        vibrate(22);
        this.effects.burst({ x: thing.x, y: 0.4, z: thing.z }, ["#ffffff", "#e8d6b8", "#c9b89a"], 26, 4.5, 0.2);
      } else {
        playNote(TUNE[Math.min(chain - 1, TUNE.length - 1)], 0.12);
        if (thing.points >= 3) this.effects.burst({ x: thing.x, y: 0.3, z: thing.z }, ["#ffffff", "#ffd33d"], 7, 2.6, 0.1);
      }
    } else if (event.type === "grow") {
      this.spread();
      this.hud.say(`Büyüdün! +${event.seconds} sn`, middle, { big: true, color: "#8be04e" });
      this.effects.burst({ x: hole.x, y: 0.4, z: hole.z }, paletteColors, 40, 3 + hole.radius * 2, 0.1 + hole.radius * 0.06);
      this.mouth.chew(1);
      playSound("grow");
      vibrate(30);
    } else if (event.type === "city") {
      this.reset();
      this.hud.say(`${event.number}. mahalle! +${event.seconds} sn`, middle, { big: true, color: "#ffd33d" });
      this.effects.burst({ x: 0, y: 3, z: 0 }, paletteColors, 90, 6, 0.16);
      playSound("win");
      vibrate([30, 40, 60]);
    } else if (event.type === "big") {
      this.shaken = { thing: event.thing, left: 0.45 };
      this.hud.say("Önce büyü!", above, { color: "#ffffff" });
      playSound("drop");
    } else if (event.type === "tick") playSound("pick");
  };

  protected frame(seconds: number) {
    const { session, scene } = this;
    this.clock += seconds;
    session.update(seconds);
    const { hole } = session;
    this.cut.value.set(hole.x, hole.z, hole.radius * 1.01);
    this.peek.value.set(hole.x, 0, hole.z);
    this.setMood(this.weather, 1 - Math.exp(-seconds * 2));
    this.town.tint(scene.fog!.color, 0.35 + Math.min(1, this.sun.intensity / 3) * 0.65);
    this.town.shine(session.city.things, this.lamps);
    this.watch(seconds);
    this.mouth.update(seconds, this.clock, hole, session.growth, this.camera.position);
    if (this.shaken && (this.shaken.left -= seconds) <= 0) this.shaken = null;
    this.drawThings();
    this.lightAt(hole.x, 0, hole.z);

    this.hud.score(session.score);
    this.hud.time(session.seconds);
    this.hud.note(`%${Math.floor(session.share * 100)} bitti`);
  }

  private readonly place = new Matrix4();
  private readonly spin = new Quaternion();
  private readonly tilt = new Quaternion();
  private readonly spot = new Vector3();
  private readonly size3 = new Vector3();
  private readonly axis = new Vector3();
  private readonly up = new Vector3(0, 1, 0);
  private readonly view = new Frustum();
  private readonly ball = new Sphere();

  private drawThings() {
    const { props, session, place, spin, tilt, spot, axis, view, ball, camera } = this;
    const { hole, city, age } = session;
    camera.updateMatrixWorld();
    view.setFromProjectionMatrix(place.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
    props.begin();
    for (const thing of city.things) {
      const { x, z, tall, fall, lean } = thing;
      // Gölgesi görünen yere düşebilecek şey de çizilir.
      ball.set(spot.set(x, thing.y + tall / 2, z), tall * 0.8 + thing.fit + 0.6);
      if (!view.intersectsSphere(ball)) continue;
      // Mahalle kurulurken her şey ortadan dışa doğru yerden biter.
      const grown = this.calm ? 1 : pop((age - Math.hypot(x, z) * 0.018) * 2.4);
      if (grown <= 0) continue;
      spin.setFromAxisAngle(this.up, thing.turn);
      const tip = this.tips.get(thing);
      const angle = Math.min(1.25, lean * 0.3 + Math.max(0, fall) * 2.6);
      if (angle > 0.01) {
        if (tip) axis.set(tip.z, 0, -tip.x);
        else axis.set(hole.z - z, 0, x - hole.x).normalize();
        spin.premultiply(tilt.setFromAxisAngle(axis, angle));
      }
      if (this.shaken?.thing === thing) spin.premultiply(tilt.setFromAxisAngle(axis.set(0, 0, 1), Math.sin(this.shaken.left * 40) * this.shaken.left * 0.12));
      spot.set(x, thing.y - (onRoad(x) || onRoad(z) ? ROAD_LOW : 0), z);
      props.put(this.shapeOf(thing), place.compose(spot, spin, this.size3.set(grown, grown, grown)));
    }
    props.done();
  }

  /** Çiçekler üç renktir. */
  private shapeOf({ name, turn }: Thing): ThingName | "flower1" | "flower2" {
    if (name !== "flower") return name;
    return (["flower", "flower1", "flower2"] as const)[Math.floor(turn * 10) % 3];
  }

  /** Kamera deliğin arkasından yukarıdan bakar; delik büyüdükçe uzaklaşır. */
  private watch(seconds: number) {
    const { camera, session } = this;
    const { hole, status } = session;
    const waiting = status.phase === "ready";
    this.zoom += (hole.radius - this.zoom) * (seconds >= 1 ? 1 : 1 - Math.exp(-seconds * 2.4));
    // Tahta ister dar ister geniş olsun, deliğin çevresinde aynı kadar yer görünür.
    const half = waiting ? 2.7 : 3 + this.zoom * 2.15;
    const slope = Math.tan((camera.fov * Math.PI) / 360);
    const away = half / (slope * Math.min(0.78, this.aspect));
    const pitch = waiting ? 0.72 : 1.02;
    const turn = waiting ? Math.sin(this.clock * 0.3) * 0.35 : 0;
    const target = new Vector3(hole.x, 0, hole.z);
    // Seçim ekranında düğmeler altı kaplar, delik yukarıda durur.
    if (waiting) target.z += half * 0.95;
    else target.z -= half * 0.12;
    camera.position.set(target.x + Math.sin(turn) * Math.cos(pitch) * away, Math.sin(pitch) * away, target.z + Math.cos(turn) * Math.cos(pitch) * away);
    camera.lookAt(target);
    this.eye.copy(camera.position);
  }
}

/** Modelleri indirir; dönen işlev sahneyi kurar. */
export async function prepareGame(session: Session) {
  const models = await loadModels("sehir", "yemek", "ev");
  paintRoofs(models);
  return (parent: HTMLElement) => new HoleStage(parent, session, models).run();
}
