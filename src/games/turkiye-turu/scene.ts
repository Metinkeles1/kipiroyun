import { Fog, Frustum, Matrix4, Quaternion, Sphere, Vector3, type BufferGeometry } from "three";
import { readPick } from "@/lib/picks";
import { playNote, playSound, vibrate } from "@/lib/sound";
import { paletteColors } from "../palette";
import { provinceOf } from "../turkiye-haritasi/provinces";
import { MOODS, Stage, type Mood } from "../stage3d/Stage";
import type { ModelName } from "../stage3d/props/catalog";
import { loadModels, type Models } from "../stage3d/props/load";
import { createPine, createTree } from "../stage3d/props/plants";
import { PropField, propPaint } from "../stage3d/props/PropField";
import { Compass } from "./Compass";
import { Land } from "./land";
import { createLandmark } from "./landmarks";
import { RIDE_KEY, rides } from "./looks";
import { cities, decor, marks, type Decor } from "./map";
import { Beacon, createHay, createPeak, createPointer, createRock, createSimit } from "./marks";
import { SPEED, toward } from "./rules";
import { about, type Session, type SessionEvent } from "./session";

/** Her sekiz pakette hava değişir. */
const SKIES: readonly Mood[] = [
  { ...MOODS.day, sky: "#c2ebff", from: [-15, 27, 13], sunPower: 2.5, skyPower: 1.15 },
  { ...MOODS.sunset, from: [-22, 20, 6], sunPower: 3.6, skyPower: 1.4, lamps: 0 },
  { ...MOODS.night, from: [13, 27, 10], sunPower: 2.1, skyPower: 1.35 },
];
const PER_SKY = 8;
const HOUSES: readonly ModelName[] = ["houseA", "houseB", "houseC", "houseD", "houseE", "houseF", "houseG", "houseH"];
const TUNE = [72, 74, 76, 79, 81, 84, 86, 88, 91, 93, 96];
const CAR_SIZE = 1.2;
/** Bilginin ekranda kaldığı süre */
const FACT_SECONDS = 4;

const pop = (part: number) => (part >= 1 ? 1 : part <= 0 ? 0 : 1 + 2.4 * (part - 1) ** 3 + 1.4 * (part - 1) ** 2);

class TourStage extends Stage {
  private readonly session: Session;
  private readonly shapes: Map<string, BufferGeometry>;
  private readonly props: PropField<string>;
  private readonly land: Land;
  private readonly compass: Compass;
  private readonly beacon = new Beacon();
  private readonly pointer = createPointer();
  private readonly look = new Vector3();
  private model: ModelName = rides[0].model;
  private clock = 0;
  private aspect = 1;
  private heading = 0;
  private lean = 0;
  private hop = 0;
  private fact = 0;
  private dust = 0;
  private fewer = false;

  constructor(parent: HTMLElement, session: Session, models: Models) {
    super(parent);
    this.session = session;
    this.shapes = new Map<string, BufferGeometry>(models);
    this.shapes.set("tree", createTree()).set("pine", createPine()).set("rock", createRock()).set("hay", createHay()).set("peak", createPeak()).set("simit", createSimit());
    this.props = new PropField(this.shapes, propPaint());
    this.land = new Land(getComputedStyle(parent).getPropertyValue("--font-display") || "sans-serif");
    this.compass = new Compass(parent);
    this.onCleanUp(() => {
      this.compass.remove();
      this.shapes.forEach((shape) => shape.dispose());
    });
  }

  protected build() {
    this.camera.near = 1;
    this.camera.far = 220;
    this.scene.fog = new Fog(SKIES[0].sky, 45, 120);
    this.light(17);
    this.scene.add(this.land, this.props, this.beacon, this.pointer);
    this.reset();
    this.onCleanUp(this.session.subscribe(this.handleSession));
    this.listenSteer((x, z) => this.pull(x, z), () => this.session.status.phase === "play");
  }

  private pull(x: number, z: number) {
    this.session.pull = { x, z };
  }

  protected fit(aspect: number) {
    this.aspect = aspect;
    this.camera.fov = 40;
  }

  protected simplify() {
    this.fewer = true;
  }

  private get weather() {
    return SKIES[Math.floor(this.session.done / PER_SKY) % SKIES.length];
  }

  private reset() {
    const { car, status } = this.session;
    const playing = status.phase !== "ready";
    this.model = readPick(rides, RIDE_KEY).model;
    this.heading = car.angle;
    this.fact = 0;
    this.compass.tell("");
    this.setMood(this.weather, 1);
    this.watch(1);
    this.hud.visible(playing);
    this.compass.visible(playing);
    this.compass.paint(this.session);
    this.ask();
  }

  private ask() {
    this.compass.ask(`📦 ${toward(provinceOf(this.session.target).name)} götür!`);
  }

  private readonly handleSession = (event: SessionEvent) => {
    const { session } = this;
    const { car } = session;
    const above = this.toScreen(new Vector3(car.x, 1.6, car.z - 0.8));
    const middle = { x: this.size.width / 2, y: this.size.height * 0.33 };
    if (event.type === "start" || (event.type === "phase" && session.status.phase === "ready")) {
      this.reset();
      if (event.type === "start") {
        playSound("grow");
        this.hud.say("Yola çık!", middle, { big: true, color: "#ffd33d" });
      }
    } else if (event.type === "phase" && session.status.phase === "stop") {
      this.pull(0, 0);
      this.hud.say("Süre bitti!", middle, { big: true, color: "#ffffff" });
      playSound("wrong");
    } else if (event.type === "target") {
      this.compass.paint(session);
      this.ask();
    } else if (event.type === "deliver") {
      const { x, z } = cities[event.plate - 1];
      this.hud.say(`${provinceOf(event.plate).name}!`, middle, { big: true, color: "#8be04e" });
      this.hud.say(`+${event.points}   +${event.seconds} sn`, above, { color: "#ffd33d" });
      this.effects.burst({ x, y: 0.8, z }, paletteColors, 60, 6, 0.17);
      this.effects.ring({ x, y: 0.5, z }, "#8be04e", 4);
      this.hop = 1;
      this.fact = FACT_SECONDS;
      this.compass.tell(about(event.plate));
      playSound("win");
      vibrate([20, 30, 40]);
    } else if (event.type === "stamp") {
      this.compass.paint(session);
      if (event.plate === session.target) return;
      this.hud.say("Yeni damga! +5", above, { color: "#ff9fd0" });
      this.effects.burst({ x: car.x, y: 0.8, z: car.z }, ["#ff9fd0", "#ffffff"], 14, 4, 0.13);
      this.fact = FACT_SECONDS / 2;
      this.compass.tell(about(event.plate));
      playSound("complete");
    } else if (event.type === "simit") {
      playNote(TUNE[Math.min(event.chain - 1, TUNE.length - 1)], 0.14);
      this.effects.burst({ x: event.at.x, y: 0.6, z: event.at.z }, ["#ffd33d", "#fff0c4"], 7, 3, 0.1);
      this.hud.say("+1", above, { color: "#ffd33d" });
    } else if (event.type === "knock") {
      const { x, z, name } = event.thing;
      this.effects.burst({ x, y: 0.7, z }, name === "hay" ? ["#f2c64a", "#ffe08a"] : ["#5cc45a", "#8fdc5c"], 12, 4, 0.15);
      this.rock(0.2);
      playSound("pop");
      vibrate(12);
    } else if (event.type === "bump") {
      this.rock(0.35);
      playSound("drop");
      vibrate(16);
    } else if (event.type === "tick") playSound("pick");
  };

  protected frame(seconds: number) {
    const { session } = this;
    const { car } = session;
    this.clock += seconds;
    session.update(seconds);
    this.setMood(this.weather, 1 - Math.exp(-seconds * 1.2));
    this.land.update(this.clock);
    if (this.fact > 0 && (this.fact -= seconds) <= 0) this.compass.tell("");
    this.watch(seconds);
    this.guide(seconds);
    this.drawWorld(seconds);
    this.lightAt(car.x, 0, car.z);
    this.hud.score(session.score);
    this.hud.time(session.seconds);
    this.hud.note(session.here ? provinceOf(session.here).name : "");
    if (session.status.phase !== "ready") this.compass.draw(session, this.clock);
  }

  /** Işık sütunu ve arabanın önündeki ok */
  private guide(seconds: number) {
    const { session, pointer, beacon } = this;
    const { car, target } = session;
    const playing = session.status.phase === "play";
    beacon.visible = playing;
    pointer.visible = playing;
    if (!playing) return;
    const city = cities[target - 1];
    beacon.position.set(city.x, 0, city.z);
    beacon.update(this.clock, this.calm);
    const { ahead } = session;
    const way = Math.atan2(ahead.x - car.x, ahead.z - car.z);
    this.heading += Math.atan2(Math.sin(way - this.heading), Math.cos(way - this.heading)) * (1 - Math.exp(-seconds * 7));
    const far = 2.5 + (this.calm ? 0 : Math.sin(this.clock * 6) * 0.18);
    pointer.position.set(car.x + Math.sin(this.heading) * far, 0.5, car.z + Math.cos(this.heading) * far);
    pointer.rotation.y = this.heading;
    pointer.visible = Math.hypot(city.x - car.x, city.z - car.z) > 5;
  }

  private readonly place = new Matrix4();
  private readonly spin = new Quaternion();
  private readonly tip = new Quaternion();
  private readonly spot = new Vector3();
  private readonly size3 = new Vector3();
  private readonly axis = new Vector3();
  private readonly up = new Vector3(0, 1, 0);
  private readonly view = new Frustum();
  private readonly ball = new Sphere();

  private put(name: string, x: number, y: number, z: number, turn: number, size: number) {
    this.spin.setFromAxisAngle(this.up, turn);
    this.props.put(name, this.place.compose(this.spot.set(x, y, z), this.spin, this.size3.setScalar(size)));
  }

  private sees(x: number, z: number, r: number) {
    return this.view.intersectsSphere(this.ball.set(this.spot.set(x, r * 0.5, z), r));
  }

  private drawWorld(seconds: number) {
    const { props, session, camera, place, view, clock } = this;
    camera.updateMatrixWorld();
    view.setFromProjectionMatrix(place.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
    props.begin();
    decor.forEach((thing, i) => {
      if ((this.fewer && i % 3 === 0 && thing.name !== "house" && thing.name !== "peak") || !this.sees(thing.x, thing.z, 3)) return;
      this.drawDecor(thing);
    });
    marks.forEach(({ x, z }, i) => {
      if (!this.sees(x, z, 3.5)) return;
      const name = `mark${i + 1}`;
      if (!this.shapes.has(name)) this.shapes.set(name, createLandmark(i + 1));
      const wanted = i + 1 === session.target && session.status.phase === "play";
      const bounce = wanted && !this.calm ? Math.abs(Math.sin(clock * 4)) * 0.16 : 0;
      this.put(name, x, bounce, z, 0, 1.15);
    });
    session.simits.forEach(({ x, z }, i) => {
      if (this.sees(x, z, 1)) this.put("simit", x, 0.75 + Math.sin(clock * 3 + i) * 0.1, z, clock * 2 + i, 1);
    });
    this.drawCar(seconds);
    props.done();
  }

  private drawDecor(thing: Decor) {
    const { x, z, name, turn, size, pick } = thing;
    const fallen = this.session.knocked.get(thing);
    if (!fallen) return this.put(name === "house" ? HOUSES[pick] : name, x, 0, z, turn, size);
    // Devrilen ağaç arabanın gittiği yöne yatar, sonra küçülüp kaybolur.
    const age = this.session.age - fallen.at;
    if (age > 1.1) return;
    this.axis.set(Math.cos(fallen.angle), 0, -Math.sin(fallen.angle));
    this.spin.setFromAxisAngle(this.up, turn).premultiply(this.tip.setFromAxisAngle(this.axis, Math.min(1.5, age * 6)));
    this.props.put(name, this.place.compose(this.spot.set(x, 0.1, z), this.spin, this.size3.setScalar(size * Math.min(1, (1.1 - age) * 2.5))));
  }

  private drawCar(seconds: number) {
    const { session, model } = this;
    const { car, status } = session;
    const share = car.speed / SPEED;
    const turning = Math.hypot(session.pull.x, session.pull.z) > 0.1 ? Math.sin(Math.atan2(session.pull.x, session.pull.z) - car.angle) : 0;
    this.lean += (turning * share * 0.16 - this.lean) * (1 - Math.exp(-seconds * 8));
    this.hop = Math.max(0, this.hop - seconds * 1.8);
    const jump = this.calm ? 0 : Math.sin(this.hop * Math.PI) * 1.1;
    const shake = this.calm ? 0 : Math.abs(Math.sin(this.clock * 17)) * 0.035 * share;
    const turn = status.phase === "ready" ? this.clock * 0.5 : car.angle;
    this.spin.setFromAxisAngle(this.up, turn).multiply(this.tip.setFromAxisAngle(this.axis.set(0, 0, 1), this.lean));
    const y = 0.05 + jump + shake;
    this.props.put(model, this.place.compose(this.spot.set(car.x, y, car.z), this.spin, this.size3.setScalar(CAR_SIZE)));
    // Paket arabanın üstünde durur.
    const box = 1.7 * pop(1.4 - this.hop * 1.6);
    this.spot.set(0, 0.78 * CAR_SIZE, -0.3).applyQuaternion(this.spin).add(this.axis.set(car.x, y, car.z));
    if (box > 0.05) this.props.put("boxBig", this.place.compose(this.spot, this.spin, this.size3.setScalar(box)));
    if ((this.dust += share * seconds) < 0.07) return;
    this.dust = 0;
    this.effects.burst({ x: car.x - Math.sin(car.angle), y: 0.15, z: car.z - Math.cos(car.angle) }, ["#fff6e0", "#efe0bd"], 1, 1.1, 0.2);
  }

  /** Kamera hep kuzeye bakar; ekran harita gibi okunur. */
  private watch(seconds: number) {
    const { camera, session, look } = this;
    const { car, status } = session;
    const waiting = status.phase === "ready";
    const half = waiting ? 5.6 : 8.2;
    const slope = Math.tan((camera.fov * Math.PI) / 360);
    const away = half / (slope * Math.min(0.78, this.aspect));
    const ease = seconds >= 1 ? 1 : 1 - Math.exp(-seconds * 3.2);
    const lead = waiting ? 0 : (car.speed / SPEED) * 2.4;
    look.x += (car.x + Math.sin(car.angle) * lead - look.x) * ease;
    look.z += (car.z + Math.cos(car.angle) * lead + (waiting ? 4.6 : 0) - look.z) * ease;
    const pitch = waiting ? 0.7 : 0.96;
    camera.position.set(look.x, Math.sin(pitch) * away, look.z + Math.cos(pitch) * away);
    camera.lookAt(look);
  }
}

/** Modelleri indirir; dönen işlev sahneyi kurar. */
export async function prepareGame(session: Session) {
  const models = await loadModels("sehir");
  return (parent: HTMLElement) => new TourStage(parent, session, models).run();
}
