import { CircleGeometry, Color, DirectionalLight, Fog, HemisphereLight, Mesh, MeshBasicMaterial, PMREMGenerator, PerspectiveCamera, Raycaster, Scene, Vector2, Vector3, WebGLRenderer, type Material, type Object3D, type Plane, type Texture, type WebGLRenderTarget } from "three";
import { onKeys, onPointer, type Point, type PointerKind } from "../input";
import { Effects } from "./effects";
import { gradeColors } from "./grade";
import { Hud } from "./hud";
import { forgetPaints } from "./models";
import { Sky } from "./sky";

/** Gökyüzü ve ışık; oyun ilerledikçe biri diğerine döner. */
export type Mood = {
  sky: string;
  /** Göğün tepesi */
  top: string;
  ground: string;
  sun: string;
  sunPower: number;
  skyPower: number;
  /** Güneşin geldiği yer; gölgeler tersine düşer. */
  from: readonly [number, number, number];
  /** Güneşin çevresindeki parıltı, yıldızlar ve projektörler: 0 ile 1 arası */
  glow: number;
  stars: number;
  lamps: number;
};
export const MOODS = {
  day: { sky: "#bdeaff", top: "#2f9bf0", ground: "#d8cfae", sun: "#fff0dc", sunPower: 2.95, skyPower: 1.35, from: [-8, 12, 8], glow: 0.3, stars: 0, lamps: 0 },
  // Güneş kalenin arkasında alçaktır; gölgeler bize uzanır.
  sunset: { sky: "#ffb765", top: "#a8437f", ground: "#d08a70", sun: "#ff9f4d", sunPower: 4.6, skyPower: 1.75, from: [-9, 7, -11], glow: 1, stars: 0.15, lamps: 0.3 },
  night: { sky: "#3a4796", top: "#070c2c", ground: "#3f5a86", sun: "#eaf2ff", sunPower: 2.9, skyPower: 0.95, from: [6, 14, 5], glow: 0, stars: 1, lamps: 1 },
} satisfies Record<string, Mood>;

/** Parmağın tam hız için gittiği yol (piksel) */
const STICK = 44;

/**
 * Bütün 3 boyutlu oyunların ortak sahnesi: çizici, ışık, gölge, kamera, boyut, dokunma, yazılar ve temizlik.
 * Oyun `build` içinde dünyasını kurar, `frame` içinde her karede ilerletir. 2 boyutlu oyunlardaki `BoardScene`in karşılığıdır.
 */
export abstract class Stage {
  protected readonly scene = new Scene();
  protected readonly camera = new PerspectiveCamera(50, 1, 0.1, 120);
  protected readonly effects: Effects;
  protected readonly hud: Hud;
  protected readonly renderer: WebGLRenderer;
  protected readonly sun = new DirectionalLight();
  private readonly glow = new HemisphereLight();
  private readonly sky = new Sky();
  private readonly parent: HTMLElement;
  private readonly reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  private readonly ray = new Raycaster();
  private cleanUps: (() => void)[] = [];
  private mood: Mood = MOODS.day;
  /** Parlak yüzeylerin yansıttığı gökyüzü */
  private mirror: WebGLRenderTarget | null = null;
  private readonly sunPlace = new Vector3();
  /** Gölgenin düştüğü alanın ortası */
  private readonly shadowAt = new Vector3();
  private reach = 0;
  /** Projektörlerin o anki gücü */
  protected lamps = 0;
  private stars = 0;
  private sharpness = Math.min(window.devicePixelRatio || 1, 2);
  private request = 0;
  private last = 0;
  private slow = 0;
  private simple = false;
  private shake = 0;

  constructor(parent: HTMLElement) {
    this.parent = parent;
    this.renderer = new WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
    gradeColors(this.renderer);
    this.renderer.domElement.className = "stage-canvas";
    parent.append(this.renderer.domElement);
    this.hud = new Hud(parent);
    this.effects = new Effects(this.scene);
  }

  /** Dünyayı bir kez kurar; dinleyiciler de burada bağlanır. */
  protected abstract build(): void;
  protected abstract frame(seconds: number): void;
  /** Kamera açısını tahtanın enine göre ayarlar. */
  protected abstract fit(aspect: number): void;

  protected get calm() {
    return this.reducedMotion.matches;
  }

  /** Oyunu başlatır; dönen işlev her şeyi bırakır. */
  run() {
    this.scene.fog = new Fog(this.mood.sky, 30, 75);
    this.scene.add(this.sky, this.glow, this.sun, this.sun.target);
    this.setMood(this.mood, 1);
    this.build();
    this.resize();
    const observer = new ResizeObserver(() => this.resize());
    observer.observe(this.parent);
    this.onCleanUp(() => observer.disconnect());
    const loop = (now: number) => {
      this.request = requestAnimationFrame(loop);
      const seconds = this.last ? (now - this.last) / 1000 : 0;
      this.last = now;
      this.keepSmooth(seconds);
      this.tick(Math.min(seconds, 0.05));
    };
    this.request = requestAnimationFrame(loop);
    return () => this.dispose();
  }

  private tick(seconds: number) {
    this.frame(seconds);
    this.effects.update(seconds, this.camera);
    const { position } = this.camera;
    const [x, y] = [position.x, position.y];
    if (this.shake > 0) {
      this.shake = Math.max(0, this.shake - seconds * 1.6);
      position.x += Math.sin(this.last * 0.09) * this.shake * 0.12;
      position.y += Math.sin(this.last * 0.13) * this.shake * 0.12;
    }
    this.sky.position.copy(position);
    this.renderer.render(this.scene, this.camera);
    position.set(x, y, position.z);
  }

  /** Çok yavaş telefonda oyunun vazgeçebileceği süsler burada kapatılır. */
  protected simplify() {}

  /** Yavaş telefonda önce çözünürlük düşer, yetmezse süsler, sonra gölge kapanır. */
  private keepSmooth(seconds: number) {
    if (seconds > 0.25) return;
    this.slow = Math.max(0, this.slow + (seconds > 0.028 ? 1 : -0.5));
    if (this.slow < 45) return;
    this.slow = 0;
    if (this.sharpness > 1) {
      this.sharpness = Math.max(1, this.sharpness - 0.5);
      this.resize();
    } else if (!this.simple) {
      this.simple = true;
      this.simplify();
    } else this.sun.castShadow = false;
  }

  private resize() {
    const { clientWidth: width, clientHeight: height } = this.parent;
    // Sayfadan ayrılırken alan 0 ölçülür.
    if (width === 0 || height === 0) return;
    this.renderer.setPixelRatio(this.sharpness);
    this.renderer.setSize(width, height, false);
    this.camera.aspect = width / height;
    this.fit(this.camera.aspect);
    this.camera.updateProjectionMatrix();
  }

  protected get size() {
    return { width: this.parent.clientWidth, height: this.parent.clientHeight };
  }

  /** Gölgenin düştüğü alanın ortası ve yarıçapı; güneşin yerini hava verir. */
  protected light(reach: number, targetZ = 0) {
    const { sun } = this;
    this.reach = reach;
    this.shadowAt.set(0, 0, targetZ);
    this.renderer.shadowMap.enabled = true;
    sun.position.copy(this.sunPlace).add(this.shadowAt);
    sun.target.position.copy(this.shadowAt);
    sun.castShadow = true;
    sun.shadow.mapSize.set(1024, 1024);
    sun.shadow.normalBias = 0.06;
    sun.shadow.bias = -0.0008;
    sun.shadow.radius = 2.5;
    Object.assign(sun.shadow.camera, { left: -reach, right: reach, top: reach, bottom: -reach, near: 1, far: 60 });
    sun.shadow.camera.updateProjectionMatrix();
  }

  /** Gölgeyi gezen oyuncunun çevresine taşır. Gölge haritasının noktalarına oturur, kenarlar titremez. */
  protected lightAt(x: number, y: number, z: number) {
    const way = this.sunPlace.clone().normalize();
    const right = new Vector3(0, 1, 0).cross(way).normalize();
    const up = way.clone().cross(right);
    const dot = (this.reach * 2) / this.sun.shadow.mapSize.x;
    const place = new Vector3(x, y, z);
    const [a, b] = [right, up].map((axis) => Math.round(place.dot(axis) / dot) * dot);
    this.shadowAt.copy(right).multiplyScalar(a).addScaledVector(up, b).addScaledVector(way, place.dot(way));
    this.sun.target.position.copy(this.shadowAt);
    this.sun.position.copy(this.sunPlace).add(this.shadowAt);
  }

  /** Havayı istenene yaklaştırır; part 1 ise hemen değişir. */
  protected setMood(mood: Mood, part: number) {
    if (this.mood !== mood || !this.mirror) this.reflect(mood);
    this.mood = mood;
    const next = new Color();
    this.sky.horizon.lerp(next.set(mood.sky), part);
    this.sky.top.lerp(next.set(mood.top), part);
    this.glow.color.lerp(next.set(mood.sky).lerp(new Color("#ffffff"), 0.6), part);
    this.glow.groundColor.lerp(next.set(mood.ground), part);
    this.sun.color.lerp(next.set(mood.sun), part);
    this.glow.intensity += (mood.skyPower - this.glow.intensity) * part;
    this.sun.intensity += (mood.sunPower - this.sun.intensity) * part;
    this.sunPlace.lerp(new Vector3(...mood.from), part);
    this.sun.position.copy(this.sunPlace).add(this.shadowAt);
    this.sky.sun.copy(this.sunPlace).normalize();
    this.sky.glow.lerp(next.set(mood.sun).multiplyScalar(mood.glow), part);
    this.sky.stars = this.stars += (mood.stars - this.stars) * part;
    this.lamps += (mood.lamps - this.lamps) * part;
    this.scene.fog?.color.copy(this.sky.horizon);
  }

  /** Gökyüzünün küçük bir resmini çıkarır; top ve direk gibi parlak şeyler onu yansıtır. */
  private reflect(mood: Mood) {
    const world = new Scene();
    const sky = new Sky();
    sky.top.set(mood.top);
    sky.horizon.set(mood.sky);
    sky.glow.set(mood.sun).multiplyScalar(mood.glow);
    sky.sun.set(...mood.from).normalize();
    const ground = new Mesh(new CircleGeometry(90, 24), new MeshBasicMaterial({ color: mood.ground }));
    ground.rotation.x = -Math.PI / 2;
    ground.position.y = -1;
    world.add(sky, ground);
    const maker = new PMREMGenerator(this.renderer);
    const mirror = maker.fromScene(world, 0.02);
    this.scene.environment = mirror.texture;
    this.mirror?.dispose();
    this.mirror = mirror;
    maker.dispose();
    for (const { geometry, material } of [sky, ground]) {
      geometry.dispose();
      material.dispose();
    }
  }

  protected rock(strength: number) {
    if (!this.calm) this.shake = Math.max(this.shake, strength);
  }

  protected onCleanUp(run: () => void) {
    this.cleanUps.push(run);
  }

  protected listen(type: PointerKind, handler: (point: Point, event: PointerEvent) => void) {
    this.onCleanUp(onPointer(this.renderer.domElement, type, () => this.size, handler));
  }

  protected listenKeys(handler: (event: KeyboardEvent) => void, type?: "keydown" | "keyup") {
    this.onCleanUp(onKeys(handler, type));
  }

  /**
   * Yönlendirme: parmak nereye kayarsa oraya; bilgisayarda ok tuşları veya W, A, S, D.
   * `pull` en çok bir uzunluğunda yön alır, bırakılınca sıfır gelir. Kaydırmadan dokunulan yer `tap`e gider.
   */
  protected listenSteer(pull: (x: number, z: number) => void, playing: () => boolean, tap?: (at: Point) => void) {
    let stick: { id: number; x: number; y: number; moved: boolean } | null = null;
    const keys = new Set<string>();
    const release = (at: Point, event: PointerEvent) => {
      if (stick?.id !== event.pointerId) return;
      const { moved } = stick;
      stick = null;
      if (moved || !tap) pull(0, 0);
      else if (event.type === "pointerup") tap(at);
    };
    this.listen("pointerdown", ({ x, y }, event) => {
      this.renderer.domElement.setPointerCapture(event.pointerId);
      stick = { id: event.pointerId, x, y, moved: false };
    });
    this.listen("pointermove", ({ x, y }, event) => {
      if (stick?.id !== event.pointerId) return;
      const [dx, dy] = [x - stick.x, y - stick.y];
      const far = Math.hypot(dx, dy);
      if (far < 5) return;
      stick.moved = true;
      pull(dx / Math.max(far, STICK), dy / Math.max(far, STICK));
      // Uzaklaşan parmağı başlangıç yeri izler; geri dönüş hemen işler.
      if (far > STICK) stick = { ...stick, x: x - (dx / far) * STICK, y: y - (dy / far) * STICK };
    });
    this.listen("pointerup", release);
    this.listen("pointercancel", release);

    const press = (event: KeyboardEvent, down: boolean) => {
      const key = event.key.length === 1 ? event.key.toLowerCase() : event.key;
      const side = { ArrowLeft: "left", a: "left", ArrowRight: "right", d: "right", ArrowUp: "up", w: "up", ArrowDown: "down", s: "down" }[key];
      if (!side) return;
      if (playing()) event.preventDefault();
      if (down) keys.add(side);
      else keys.delete(side);
      pull(Number(keys.has("right")) - Number(keys.has("left")), Number(keys.has("down")) - Number(keys.has("up")));
    };
    this.listenKeys((event) => press(event, true));
    this.listenKeys((event) => press(event, false), "keyup");
    const drop = () => {
      keys.clear();
      stick = null;
      pull(0, 0);
    };
    window.addEventListener("blur", drop);
    this.onCleanUp(() => window.removeEventListener("blur", drop));
  }

  /** Dünyadaki noktanın tahtadaki yeri */
  protected toScreen(place: Vector3): Point {
    const { width, height } = this.size;
    const { x, y } = place.clone().project(this.camera);
    return { x: ((x + 1) / 2) * width, y: ((1 - y) / 2) * height };
  }

  /** Dokunulan yerin verilen düzlemdeki karşılığı */
  protected toPlane({ x, y }: Point, plane: Plane) {
    const { width, height } = this.size;
    this.ray.setFromCamera(new Vector2((x / width) * 2 - 1, 1 - (y / height) * 2), this.camera);
    return this.ray.ray.intersectPlane(plane, new Vector3());
  }

  private dispose() {
    cancelAnimationFrame(this.request);
    for (const run of this.cleanUps.splice(0)) run();
    this.scene.traverse((object: Object3D) => {
      if (!(object instanceof Mesh)) return;
      object.geometry.dispose();
      for (const material of [object.material].flat() as (Material & { map?: Texture | null })[]) {
        material.map?.dispose();
        material.dispose();
      }
    });
    forgetPaints();
    this.sun.dispose();
    this.mirror?.dispose();
    this.renderer.dispose();
    this.renderer.forceContextLoss();
    this.renderer.domElement.remove();
    this.hud.remove();
  }
}
