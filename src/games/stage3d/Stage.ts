import { Color, DirectionalLight, Fog, HemisphereLight, Mesh, PerspectiveCamera, Raycaster, Scene, Vector2, Vector3, WebGLRenderer, type Material, type Object3D, type Plane, type Texture } from "three";
import { onKeys, onPointer, type Point, type PointerKind } from "../input";
import { Effects } from "./effects";
import { Hud } from "./hud";
import { forgetPaints } from "./models";
import { Sky } from "./sky";

/** Gökyüzü ve ışık; oyun ilerledikçe biri diğerine döner. */
export type Mood = { sky: string; /** Göğün tepesi */ top: string; ground: string; sun: string; sunPower: number; skyPower: number };
export const MOODS = {
  day: { sky: "#bdeaff", top: "#2f9bf0", ground: "#a8e07a", sun: "#ffe9bd", sunPower: 3, skyPower: 1.6 },
  sunset: { sky: "#ffc27d", top: "#d9527e", ground: "#c99a6a", sun: "#ffd09a", sunPower: 2.4, skyPower: 1.8 },
  night: { sky: "#4a4fa8", top: "#121a4a", ground: "#46558f", sun: "#dfe8ff", sunPower: 2.3, skyPower: 1.7 },
} satisfies Record<string, Mood>;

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
  private sharpness = Math.min(window.devicePixelRatio || 1, 2);
  private request = 0;
  private last = 0;
  private slow = 0;
  private shake = 0;

  constructor(parent: HTMLElement) {
    this.parent = parent;
    this.renderer = new WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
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
    this.renderer.render(this.scene, this.camera);
    position.set(x, y, position.z);
  }

  /** Yavaş telefonda önce çözünürlük düşer, yetmezse gölge kapanır. */
  private keepSmooth(seconds: number) {
    if (seconds > 0.25) return;
    this.slow = Math.max(0, this.slow + (seconds > 0.028 ? 1 : -0.5));
    if (this.slow < 45) return;
    this.slow = 0;
    if (this.sharpness > 1) {
      this.sharpness = Math.max(1, this.sharpness - 0.5);
      this.resize();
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

  /** Güneşin yeri ve gölgenin düştüğü alanın yarıçapı */
  protected light(x: number, y: number, z: number, reach: number, targetZ = 0) {
    const { sun } = this;
    this.renderer.shadowMap.enabled = true;
    sun.position.set(x, y, z + targetZ);
    sun.target.position.set(0, 0, targetZ);
    sun.castShadow = true;
    sun.shadow.mapSize.set(1024, 1024);
    sun.shadow.normalBias = 0.03;
    Object.assign(sun.shadow.camera, { left: -reach, right: reach, top: reach, bottom: -reach, near: 1, far: 60 });
    sun.shadow.camera.updateProjectionMatrix();
  }

  /** Havayı istenene yaklaştırır; part 1 ise hemen değişir. */
  protected setMood(mood: Mood, part: number) {
    this.mood = mood;
    const next = new Color();
    this.sky.horizon.lerp(next.set(mood.sky), part);
    this.sky.top.lerp(next.set(mood.top), part);
    this.glow.color.lerp(next.set(mood.sky).lerp(new Color("#ffffff"), 0.6), part);
    this.glow.groundColor.lerp(next.set(mood.ground), part);
    this.sun.color.lerp(next.set(mood.sun), part);
    this.glow.intensity += (mood.skyPower - this.glow.intensity) * part;
    this.sun.intensity += (mood.sunPower - this.sun.intensity) * part;
    this.scene.fog?.color.copy(this.sky.horizon);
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

  protected listenKeys(handler: (event: KeyboardEvent) => void) {
    this.onCleanUp(onKeys(handler));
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
    this.renderer.dispose();
    this.renderer.forceContextLoss();
    this.renderer.domElement.remove();
    this.hud.remove();
  }
}
