import { Color, DirectionalLight, Fog, Frustum, HemisphereLight, Matrix4, Mesh, PerspectiveCamera, Plane, Quaternion, Scene, Sphere, Vector3, type BufferGeometry } from "three";
import { readPick } from "@/lib/picks";
import { playNote, playSound, vibrate } from "@/lib/sound";
import { paletteColors } from "../palette";
import { provinceOf } from "../turkiye-haritasi/provinces";
import { MOODS, Stage, type Mood } from "../stage3d/Stage";
import { createBalloons } from "../stage3d/props/balloons";
import type { ModelName } from "../stage3d/props/catalog";
import { loadModels, type Models } from "../stage3d/props/load";
import { createFlower, createPine, createTree } from "../stage3d/props/plants";
import { PropField, propPaint } from "../stage3d/props/PropField";
import { Dash } from "./Dash";
import { Land } from "./land";
import { createLandmark } from "./landmarks";
import { RIDE_KEY, SLOTS, rides } from "./looks";
import { along, cities, decor, marks, sails, type Decor, type Spot } from "./map";
import { Beacon, createCart, createHay, createPeak, createPointer, createRock, createSail, createSheep, createSimit } from "./marks";
import { SPEED } from "./rules";
import { Signs } from "./Signs";
import { about, type Flock, type Session, type SessionEvent } from "./session";
import { souvenirOf } from "./souvenirs";

/** Her üç listede hava değişir. */
const SKIES: readonly Mood[] = [
  { ...MOODS.day, sky: "#c2ebff", from: [-15, 27, 13], sunPower: 2.5, skyPower: 1.15 },
  { ...MOODS.sunset, from: [-22, 20, 6], sunPower: 3.6, skyPower: 1.4, lamps: 0 },
  { ...MOODS.night, from: [13, 27, 10], sunPower: 2.1, skyPower: 1.35 },
];
const PER_SKY = 3;
const HOUSES: readonly ModelName[] = ["houseA", "houseB", "houseC", "houseD", "houseE", "houseF", "houseG", "houseH"];
const TUNE = [72, 74, 76, 79, 81, 84, 86, 88, 91, 93, 96];
const CAR_SIZE = 1.35;
/** Bilginin ekranda kaldığı süre */
const FACT_SECONDS = 4;
/** Arabanın, sonra römorkların arası */
const HITCH = 2.05;
const CART = 1.75;
/** Kart resminin eni ve boyu */
const PICTURE = [180, 100] as const;
/** Kapadokya'nın balonları */
const BALLOONS = [[-3.4, 5, -2.5], [3.2, 6.4, -4.5], [5.4, 4.6, 1.4], [-5.8, 6, 2.5], [0.4, 7.5, -7]] as const;
const GROUND = new Plane(new Vector3(0, 1, 0), 0);
/** Sürünün koyunları: yola göre yanı ve ilerisi */
const SHEEP = [[-0.95, 0.1], [-0.35, -0.45], [0.3, 0.35], [0.95, -0.2], [0.1, 1]] as const;

type Cargo = { plate: number; slot: number; at: number; /** Liste bitince uçtuğu an */ gone: number };
const pop = (part: number) => (part >= 1 ? 1 : part <= 0 ? 0 : 1 + 2.4 * (part - 1) ** 3 + 1.4 * (part - 1) ** 2);

class TourStage extends Stage {
  private readonly session: Session;
  private readonly shapes: Map<string, BufferGeometry>;
  private readonly props: PropField<string>;
  private readonly land: Land;
  private readonly signs: Signs;
  private readonly dash: Dash;
  private readonly beacons = SLOTS.map((color) => new Beacon(color));
  private readonly pointer = createPointer();
  private readonly look = new Vector3();
  /** Arabanın çizildiği yer: köşeleri yumuşak döner. */
  private readonly ride = { x: 0, z: 0, angle: 0 };
  /** Römorkların izlediği yol; en yenisi başta */
  private trail: Spot[] = [];
  private cargo: Cargo[] = [];
  private model: ModelName = rides[0].model;
  private clock = 0;
  private aspect = 1;
  private lean = 0;
  private hop = 0;
  private honk = 0;
  private fact = 0;
  private dust = 0;
  private fewer = false;

  constructor(parent: HTMLElement, session: Session, models: Models) {
    super(parent);
    this.session = session;
    this.shapes = new Map<string, BufferGeometry>(models);
    this.shapes.set("tree", createTree()).set("pine", createPine()).set("rock", createRock()).set("hay", createHay()).set("peak", createPeak()).set("flower", createFlower("#ff7fb6"));
    this.shapes.set("simit", createSimit()).set("sheep", createSheep()).set("sail", createSail());
    SLOTS.forEach((color, i) => this.shapes.set(`cart${i}`, createCart(color)));
    createBalloons().forEach(([name, shape]) => this.shapes.set(name, shape));
    this.props = new PropField(this.shapes, propPaint());
    const font = getComputedStyle(parent).getPropertyValue("--font-display") || "sans-serif";
    this.land = new Land(font);
    this.signs = new Signs(font);
    this.dash = new Dash(parent, () => this.session.horn());
    this.onCleanUp(() => {
      this.dash.remove();
      this.signs.dispose();
      this.shapes.forEach((shape) => shape.dispose());
    });
  }

  protected build() {
    this.camera.near = 1;
    this.camera.far = 220;
    this.scene.fog = new Fog(SKIES[0].sky, 45, 120);
    this.light(16);
    this.scene.add(this.land, this.props, ...this.beacons, this.pointer, this.signs);
    this.reset();
    this.onCleanUp(this.session.subscribe(this.handleSession));
    const playing = () => this.session.status.phase === "play";
    this.listenSteer((x, z) => this.session.steer(x, z), playing, (at) => {
      const spot = this.toPlane(at, GROUND);
      if (spot) this.session.head(spot);
    });
    this.listenKeys((event) => {
      if (event.key !== " " || !playing()) return;
      event.preventDefault();
      if (!event.repeat) this.session.horn();
    });
  }

  protected fit(aspect: number) {
    this.aspect = aspect;
    this.camera.fov = 40;
  }

  protected simplify() {
    this.fewer = true;
  }

  private get weather() {
    return SKIES[Math.floor(this.session.round / PER_SKY) % SKIES.length];
  }

  private reset() {
    const { car, status } = this.session;
    const playing = status.phase !== "ready";
    this.model = readPick(rides, RIDE_KEY).model;
    Object.assign(this.ride, { x: car.x, z: car.z, angle: car.angle });
    Object.assign(this, { fact: 0, trail: [], cargo: [], hop: 0, honk: 0 });
    this.dash.tell("");
    this.setMood(this.weather, 1);
    this.watch(1);
    this.hud.visible(playing);
    this.dash.visible(playing);
  }

  /** Hatıranın kartındaki resmi: simgenin kendisi ayrı bir sahnede çizilip kopyalanır. */
  private readonly picture = (plate: number, color: string) => {
    const { renderer } = this;
    const scene = new Scene();
    scene.background = new Color(color).lerp(new Color("#ffffff"), 0.55);
    const sun = new DirectionalLight("#fff3dc", 2.4);
    sun.position.set(-3, 6, 5);
    const paint = propPaint();
    scene.add(new HemisphereLight("#ffffff", "#c9c0b0", 1.9), sun, new Mesh(this.landmark(plate), paint));
    const camera = new PerspectiveCamera(29, PICTURE[0] / PICTURE[1], 0.1, 30);
    camera.position.set(0, 4.2, 7);
    camera.lookAt(0, 1.4, 0);
    const [wide, high] = PICTURE;
    renderer.setViewport(0, 0, wide, high);
    renderer.render(scene, camera);
    const card = document.createElement("canvas");
    [card.width, card.height] = PICTURE;
    const { domElement } = renderer;
    const ratio = renderer.getPixelRatio();
    card.getContext("2d")!.drawImage(domElement, 0, domElement.height - high * ratio, wide * ratio, high * ratio, 0, 0, wide, high);
    renderer.setViewport(0, 0, this.size.width, this.size.height);
    paint.dispose();
    return card;
  };

  private landmark(plate: number) {
    const name = `mark${plate}`;
    if (!this.shapes.has(name)) this.shapes.set(name, createLandmark(plate));
    return this.shapes.get(name)!;
  }

  private tell(text: string, seconds = FACT_SECONDS) {
    this.fact = seconds;
    this.dash.tell(text);
  }

  private readonly handleSession = (event: SessionEvent) => {
    const { session } = this;
    const { car } = session;
    const above = this.toScreen(new Vector3(car.x, 1.8, car.z - 1));
    const middle = { x: this.size.width / 2, y: this.size.height * 0.4 };
    if (event.type === "start" || (event.type === "phase" && session.status.phase === "ready")) {
      this.reset();
      if (event.type === "start") playSound("grow");
    } else if (event.type === "phase" && session.status.phase === "stop") {
      this.hud.say("Süre bitti!", middle, { big: true, color: "#ffffff" });
      playSound("wrong");
    } else if (event.type === "list") {
      this.dash.show(session, this.picture);
      if (session.items.some((item) => session.secret(item))) this.tell("Bilmece: bu hatıra hangi ilden? Bulursan +15");
      else if (!session.round) this.tell("Üç hatırayı topla. Sırayı sen seç!", 6);
    } else if (event.type === "item") {
      const { plate, slot } = event.item;
      const { x, z } = cities[plate - 1];
      this.dash.mark(session);
      this.cargo.push({ plate, slot, at: session.age, gone: 0 });
      this.hud.say(`+${event.points}   +${event.seconds} sn`, above, { color: "#ffd33d" });
      if (event.riddle) this.hud.say("Bilmeceyi bildin!", { x: middle.x, y: middle.y - 20 }, { color: "#ff9fd0" });
      this.effects.burst({ x, y: 0.8, z }, [SLOTS[slot], "#ffffff", "#ffd33d"], 60, 6, 0.17);
      this.effects.ring({ x, y: 0.5, z }, SLOTS[slot], 4);
      this.hop = 1;
      this.tell(about(plate));
      playSound("complete");
      vibrate([20, 30, 40]);
    } else if (event.type === "done") {
      for (const item of this.cargo) item.gone ||= session.age + 0.7;
      this.hud.say(`Liste tamam! +${event.points}`, { x: middle.x, y: middle.y + 24 }, { color: "#ffd33d" });
      this.effects.burst({ x: car.x, y: 1.6, z: car.z }, paletteColors, 90, 8, 0.2);
      playSound("win", 250);
    } else if (event.type === "reveal") {
      this.dash.mark(session);
      this.tell(`İpucu: ${souvenirOf(event.item.plate)} için ${provinceOf(event.item.plate).name}!`);
      playSound("pop");
    } else if (event.type === "stamp") {
      if (session.items.some(({ plate, got }) => plate === event.plate && !got)) return;
      if (!session.moved) return;
      this.hud.say("Yeni damga! +5", above, { color: "#ff9fd0" });
      this.tell(about(event.plate), FACT_SECONDS / 2);
      playSound("pop");
    } else if (event.type === "simit") {
      playNote(TUNE[Math.min(event.chain - 1, TUNE.length - 1)], 0.14);
      this.effects.burst({ x: event.at.x, y: 0.6, z: event.at.z }, ["#ffd33d", "#fff0c4"], 7, 3, 0.1);
    } else if (event.type === "turbo") {
      this.hud.say("Turbo!", above, { color: "#ff9f1a" });
      playSound("turbo");
      vibrate(30);
    } else if (event.type === "horn") {
      this.honk = 1;
      playNote(65, 0.2);
      playNote(69, 0.2);
    } else if (event.type === "flee") {
      const { x, z } = event.flock;
      this.hud.say(`Meee! +${event.points}`, this.toScreen(new Vector3(x, 1.6, z)), { color: "#ffffff" });
      this.effects.burst({ x, y: 0.7, z }, ["#ffffff", "#f3ead8"], 16, 4, 0.16);
      playSound("boing");
    } else if (event.type === "crash") {
      this.hud.say("Dur, koyun var!", middle, { color: "#ffffff" });
      this.tell("Koyun görünce kornaya bas!");
      this.rock(0.35);
      playSound("drop");
      vibrate(40);
    } else if (event.type === "turn") playSound("pick");
    else if (event.type === "tick") playSound("pick");
  };

  protected frame(seconds: number) {
    const { session, ride } = this;
    const { car } = session;
    this.clock += seconds;
    session.update(seconds);
    this.setMood(this.weather, 1 - Math.exp(-seconds * 1.2));
    this.land.update(this.clock);
    if (this.fact > 0 && (this.fact -= seconds) <= 0) this.dash.tell("");
    this.follow(seconds);
    this.watch(seconds);
    this.guide();
    this.drawWorld(seconds);
    this.lightAt(ride.x, 0, ride.z);
    this.hud.score(session.score);
    this.hud.time(session.seconds);
    this.hud.note(session.here ? provinceOf(session.here).name : "");
    if (session.status.phase !== "ready") this.dash.draw(session, this.clock);
  }

  private follow(seconds: number) {
    const { ride, trail } = this;
    const { car, status } = this.session;
    const ease = 1 - Math.exp(-seconds * 16);
    ride.x += (car.x - ride.x) * ease;
    ride.z += (car.z - ride.z) * ease;
    const turn = status.phase === "ready" ? this.clock * 0.5 : car.angle;
    const swing = Math.atan2(Math.sin(turn - ride.angle), Math.cos(turn - ride.angle));
    ride.angle += swing * (1 - Math.exp(-seconds * 11));
    this.lean += (Math.max(-1, Math.min(1, swing)) * 0.2 - this.lean) * (1 - Math.exp(-seconds * 8));
    const newest = trail[0];
    if (!newest || Math.hypot(newest.x - ride.x, newest.z - ride.z) > 0.18) trail.unshift({ x: ride.x, z: ride.z });
    if (trail.length > 90) trail.pop();
  }

  /** Arabanın `d` birim gerisindeki yer */
  private behind(d: number) {
    const { ride, trail } = this;
    let [left, last]: [number, Spot] = [d, ride];
    for (const spot of trail) {
      const gap = Math.hypot(spot.x - last.x, spot.z - last.z);
      if (gap >= left && gap > 0) return { x: last.x + ((spot.x - last.x) * left) / gap, z: last.z + ((spot.z - last.z) * left) / gap };
      left -= gap;
      last = spot;
    }
    return { x: last.x - Math.sin(ride.angle) * left, z: last.z - Math.cos(ride.angle) * left };
  }

  /** Hatıraların ışığı, yol tabelaları ve parmağın seçtiği yolun oku */
  private guide() {
    const { session, pointer } = this;
    const playing = session.status.phase === "play";
    this.beacons.forEach((beacon, i) => {
      const item = session.items[i];
      beacon.visible = playing && !item.got && !session.secret(item);
      const { x, z } = cities[item.plate - 1];
      beacon.position.set(x, 0, z);
      beacon.update(this.clock + i, this.calm);
    });
    this.signs.update(session, playing, this.calm ? 0 : this.clock);
    const { choice } = session;
    pointer.visible = playing && !!choice;
    if (!choice) return;
    const { x, z, angle } = along(choice.path, 1.5 + (this.calm ? 0 : Math.sin(this.clock * 8) * 0.12));
    pointer.position.set(x, 0.35, z);
    pointer.rotation.y = angle;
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
      this.landmark(i + 1);
      const wanted = session.status.phase === "play" && session.items.some((item) => item.plate === i + 1 && !item.got && !session.secret(item));
      const bounce = wanted && !this.calm ? Math.abs(Math.sin(clock * 4)) * 0.2 : 0;
      this.put(`mark${i + 1}`, x, bounce, z, 0, 1.2);
    });
    for (const road of session.simits) {
      road.forEach((simit, i) => {
        const back = simit.eaten < 0 ? 1 : pop((session.age - simit.eaten - 50) * 3);
        if (back > 0 && this.sees(simit.x, simit.z, 1)) this.put("simit", simit.x, 0.72 + Math.sin(clock * 3 + i) * 0.1, simit.z, clock * 2 + i, back);
      });
    }
    for (const flock of session.flocks) this.drawFlock(flock);
    sails.forEach(({ x, z }, i) => {
      const drift = this.calm ? 0 : Math.sin(clock * 0.25 + i) * 0.8;
      if (this.sees(x, z, 2)) this.put("sail", x + drift, -0.35 + Math.sin(clock * 1.6 + i) * 0.05, z, i % 2 ? 0.3 : Math.PI - 0.3, 0.95);
    });
    const { x, z } = cities[49];
    BALLOONS.forEach(([dx, y, dz], i) => {
      if (this.sees(x + dx, z + dz, 9)) this.put(`balloon${i % 3}`, x + dx + Math.sin(clock * 0.2 + i) * 0.6, y + Math.sin(clock * 0.5 + i * 2) * 0.4, z + dz, i, 0.9);
    });
    this.drawRide(seconds);
    props.done();
  }

  private drawDecor({ x, z, name, turn, size, pick }: Decor) {
    if (name !== "flower") return this.put(name === "house" ? HOUSES[pick] : name, x, 0, z, turn, size);
    for (let i = 0; i < 4; i++) this.put("flower", x + Math.sin(turn + i * 1.7) * 0.42, 0, z + Math.cos(turn + i * 1.7) * 0.42, turn + i, size * 1.5);
  }

  /** Duran sürü yolu kapatır; korna çalınca iki yana kaçışır. */
  private drawFlock({ x, z, angle, born, fled }: Flock) {
    if (!this.sees(x, z, 6)) return;
    const { age } = this.session;
    const run = fled ? age - fled : 0;
    const grow = pop((age - born) * 2) * (run > 1.1 ? Math.max(0, 1 - (run - 1.1) * 2.5) : 1);
    SHEEP.forEach(([side, ahead], i) => {
      const way = side < 0.2 ? -1 : 1;
      const out = side + way * run * 4.2;
      const [sx, sz] = [Math.cos(angle), -Math.sin(angle)];
      const jump = this.calm ? 0 : fled ? Math.abs(Math.sin(run * 13 + i)) * 0.6 : Math.abs(Math.sin(this.clock * 2.4 + i * 1.9)) ** 6 * 0.18;
      this.put("sheep", x + sx * out + Math.sin(angle) * ahead, 0.05 + jump, z + sz * out + Math.cos(angle) * ahead, fled ? angle + (way * Math.PI) / 2 : angle + (i % 2 ? 1.4 : -1.2) + Math.sin(this.clock + i) * 0.3, grow);
    });
  }

  private drawRide(seconds: number) {
    const { session, model, ride, clock } = this;
    const { car, dizzy, turbo } = session;
    const share = car.speed / SPEED;
    this.hop = Math.max(0, this.hop - seconds * 1.8);
    this.honk = Math.max(0, this.honk - seconds * 4);
    const jump = this.calm ? 0 : Math.sin(this.hop * Math.PI) * 1.1;
    const shake = this.calm ? 0 : Math.abs(Math.sin(clock * 17)) * 0.035 * share;
    const wobble = dizzy && !this.calm ? Math.sin(clock * 22) * 0.16 * dizzy : 0;
    this.spin.setFromAxisAngle(this.up, ride.angle + wobble).multiply(this.tip.setFromAxisAngle(this.axis.set(0, 0, 1), this.lean));
    const y = 0.05 + jump + shake;
    const puff = this.calm ? 0 : Math.sin(this.honk * Math.PI) * 0.12;
    this.size3.set(CAR_SIZE * (1 + puff), CAR_SIZE * (1 + puff), CAR_SIZE * (turbo && !this.calm ? 1.1 : 1));
    this.props.put(model, this.place.compose(this.spot.set(ride.x, y, ride.z), this.spin, this.size3));

    this.cargo = this.cargo.filter(({ gone }) => !gone || session.age - gone < 1);
    // Biten listenin römorkları uçarken yenisi hemen arabaya bağlanır.
    let row = 0;
    for (const { plate, slot, at, gone } of this.cargo) {
      const back = HITCH + row++ * CART;
      const [here, front] = [this.behind(back), this.behind(back - 0.6)];
      const turn = Math.hypot(front.x - here.x, front.z - here.z) > 0.01 ? Math.atan2(front.x - here.x, front.z - here.z) : ride.angle;
      const fly = Math.max(0, gone ? session.age - gone : 0);
      const size = pop((session.age - at) * 2.5) * (1 - fly);
      const lift = this.calm ? 0 : fly * fly * 7 + Math.abs(Math.sin(clock * 15 + row)) * 0.04 * share;
      if (size <= 0) continue;
      this.put(`cart${slot}`, here.x, 0.05 + lift, here.z, turn, size);
      this.put(`mark${plate}`, here.x, 0.05 + lift + 0.45 * size, here.z, turn + (this.calm ? 0 : fly * 6), size * 0.5);
    }

    if ((this.dust += share * seconds) < (turbo ? 0.03 : 0.07)) return;
    this.dust = 0;
    this.effects.burst({ x: ride.x - Math.sin(ride.angle) * 1.2, y: 0.2, z: ride.z - Math.cos(ride.angle) * 1.2 }, turbo ? ["#ffd33d", "#ff7a1a"] : ["#fff6e0", "#efe0bd"], 1, 1.1, turbo ? 0.28 : 0.2);
  }

  /** Kamera hep kuzeye bakar; ekran harita gibi okunur. */
  private watch(seconds: number) {
    const { camera, session, look, ride } = this;
    const { car, status, turbo } = session;
    const waiting = status.phase === "ready";
    const half = waiting ? 5.6 : 7.7 + (turbo ? 0.9 : 0);
    const slope = Math.tan((camera.fov * Math.PI) / 360);
    const away = half / (slope * Math.min(0.78, this.aspect));
    const ease = seconds >= 1 ? 1 : 1 - Math.exp(-seconds * 3);
    const lead = waiting ? 0 : (car.speed / SPEED) * 3;
    look.x += (ride.x + Math.sin(car.angle) * lead - look.x) * ease;
    look.y += (away - look.y) * ease;
    // Kartlar üstü kapladığı için araba ortanın biraz altında durur.
    look.z += (ride.z + Math.cos(car.angle) * lead + (waiting ? 4.6 : -1.2) - look.z) * ease;
    const pitch = waiting ? 0.7 : 0.88;
    camera.position.set(look.x, Math.sin(pitch) * look.y, look.z + Math.cos(pitch) * look.y);
    camera.lookAt(look.x, 0, look.z);
  }
}

/** Modelleri indirir; dönen işlev sahneyi kurar. */
export async function prepareGame(session: Session) {
  const models = await loadModels("sehir");
  return (parent: HTMLElement) => new TourStage(parent, session, models).run();
}
