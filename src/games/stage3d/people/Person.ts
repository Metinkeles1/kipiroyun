import { BufferGeometry, Float32BufferAttribute, Group, Matrix4, Mesh, MeshBasicMaterial, MeshLambertMaterial, PlaneGeometry, Quaternion, Skeleton, SkinnedMesh, Vector3 } from "three";
import { drawn } from "../models";
import { buildBody, type Look } from "./body";
import { applyFrame, blend, emptyFrame, sample, toFrame, type Frame, type MoveName, type Pose } from "./frames";
import { boneIndex, createBones, type BoneName } from "./skeleton";

const point = new Vector3();
const frames = new WeakMap<Pose, Frame>();
/** Pozun hazır duruşu; her poz bir kez hesaplanır. */
export function frameOf(pose: Pose) {
  let frame = frames.get(pose);
  if (!frame) frames.set(pose, (frame = toFrame(pose)));
  return frame;
}

/** Elle yazılan hareket: hangi saniyede hangi poz. Son pozda kalır. */
export type Motion = readonly (readonly [at: number, pose: Pose])[];

function motionAt(motion: Motion, time: number, into: Frame) {
  const next = motion.findIndex(([at]) => at >= time);
  if (next <= 0) return frameOf((next === 0 ? motion[0] : motion[motion.length - 1])[1]);
  const [[from, a], [to, b]] = [motion[next - 1], motion[next]];
  return blend(frameOf(a), frameOf(b), (time - from) / (to - from), into);
}

/**
 * İskeletli çocuk karakter: ayakları (0, 0, 0)'da, yüzü +z'ye bakar, boyu yaklaşık 1,35'tir.
 * `play` hazır hareketi yineler, `act` elle yazılan hareketi bir kez oynatır, `show` bir pozda durur; geçişler yumuşaktır.
 * Bunlardan sonra her karede `update` çağrılır. `set` oyunun kendi hesapladığı duruşu o anda verir.
 */
export class Person extends Group {
  private readonly mesh: SkinnedMesh;
  private readonly bones = createBones();
  private readonly current = emptyFrame();
  private readonly before = emptyFrame();
  private readonly goal = emptyFrame();
  private readonly detail: number;
  private doing: MoveName | Pose | Motion | null = null;
  private source: ((seconds: number) => Frame) | null = null;
  private time = Math.random() * 3;
  private speed = 1;
  private fade = 1;
  private fadeSpeed = 0;

  constructor(look: Look, detail = 1) {
    super();
    this.detail = detail;
    const { root, bones } = this.bones;
    this.mesh = new SkinnedMesh(buildBody(look, detail), new MeshLambertMaterial({ vertexColors: true }));
    this.mesh.castShadow = this.mesh.receiveShadow = true;
    // Uzanan kol gövdenin ilk ölçüsünden taşar; kenarda kaybolmasın.
    this.mesh.frustumCulled = false;
    this.mesh.add(root);
    this.mesh.bind(new Skeleton(bones), new Matrix4());
    this.add(this.mesh);
    this.play("idle", { fade: 0 });
    this.update(0);
  }

  private begin(what: MoveName | Pose | Motion, fade: number, source: (seconds: number) => Frame) {
    if (this.doing === what) return;
    blend(this.current, this.current, 0, this.before);
    this.fade = fade > 0 ? 0 : 1;
    this.fadeSpeed = fade > 0 ? 1 / fade : 0;
    this.doing = what;
    this.source = source;
  }

  play(name: MoveName, { fade = 0.2, speed = 1 } = {}) {
    this.speed = speed;
    this.begin(name, fade, (seconds) => sample(name, (this.time += seconds * this.speed), this.goal));
  }

  show(pose: Pose, fade = 0.2) {
    this.begin(pose, fade, () => frameOf(pose));
  }

  act(motion: Motion, fade = 0.1) {
    let time = 0;
    this.begin(motion, fade, (seconds) => motionAt(motion, (time += seconds), this.goal));
  }

  set(frame: Frame) {
    this.doing = this.source = null;
    blend(frame, frame, 0, this.current);
    applyFrame(this.current, this.bones.bones);
  }

  update(seconds: number) {
    if (!this.source) return;
    this.fade = Math.min(1, this.fade + seconds * this.fadeSpeed);
    blend(this.before, this.source(seconds), this.fade * this.fade * (3 - 2 * this.fade), this.current);
    applyFrame(this.current, this.bones.bones);
  }

  /** Kıyafetini ve görünüşünü değiştirir; duruşu bozulmaz. */
  dress(look: Look) {
    this.mesh.geometry.dispose();
    this.mesh.geometry = buildBody(look, this.detail);
  }

  /** En alttaki kemiğin yerden yüksekliği; yatan veya uçan kişi yere batmasın diye kullanılır. */
  lowest() {
    this.updateMatrixWorld(true);
    return Math.min(...this.bones.bones.map((bone) => bone.getWorldPosition(point).y));
  }

  /** Kemiğin dünyadaki yeri */
  place(bone: BoneName, into = new Vector3()) {
    return this.bones.bones[boneIndex[bone]].getWorldPosition(into);
  }

  /** Başını verilen noktaya çevirir; boynunun döneceği kadar. `update` veya `set` sonrasında çağrılır. */
  look(target: Vector3, strength = 1) {
    this.updateMatrixWorld(true);
    const head = this.bones.bones[boneIndex.Head];
    const turn = head.getWorldQuaternion(new Quaternion());
    const above = head.parent!.getWorldQuaternion(new Quaternion());
    // Dinlenirken başın önü +z'dir; kemiğin kendi yönünden öne giden dönüş bir kez hesaplanır.
    const front = new Vector3(0, 0, 1).applyQuaternion(headFront).applyQuaternion(turn);
    const wanted = target.clone().sub(this.place("Head")).normalize();
    const needed = new Quaternion().setFromUnitVectors(front, wanted);
    const angle = 2 * Math.acos(Math.min(1, Math.abs(needed.w)));
    const part = angle === 0 ? 0 : Math.min(1, 0.9 / angle) * strength;
    head.quaternion.copy(above.invert().multiply(new Quaternion().slerp(needed, part).multiply(turn)));
  }

  /** Sırta yazı: forma numarası */
  badge(text: string, color: string) {
    const map = drawn(128, 128, (ctx) => {
      ctx.fillStyle = color;
      ctx.font = "900 112px sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(text, 64, 70);
    });
    const badge = new Mesh(new PlaneGeometry(0.2, 0.2), new MeshBasicMaterial({ map, transparent: true, polygonOffset: true, polygonOffsetFactor: -2 }));
    badge.rotation.y = Math.PI;
    const holder = new Group();
    const bone = this.bones.bones[boneIndex.spine_03];
    holder.quaternion.copy(chestTurn);
    badge.position.set(0, -0.02, -0.142);
    holder.add(badge);
    bone.add(holder);
  }

  /** Kişinin bir duruştaki hareketsiz kopyası; kalabalık ve dekor için. */
  bake(frame: Frame) {
    this.set(frame);
    this.updateMatrixWorld(true);
    const { geometry } = this.mesh;
    const { count } = geometry.attributes.position;
    const places = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) this.mesh.getVertexPosition(i, point).toArray(places, i * 3);
    const still = new BufferGeometry();
    still.setAttribute("position", new Float32BufferAttribute(places, 3));
    still.setAttribute("color", geometry.attributes.color.clone());
    still.setIndex(geometry.index!.clone());
    still.computeVertexNormals();
    return still;
  }

  /** Sahneden çıkarılan kişinin belleğini bırakır. */
  dispose() {
    this.removeFromParent();
    this.mesh.geometry.dispose();
    this.mesh.skeleton.dispose();
    (this.mesh.material as MeshLambertMaterial).dispose();
  }
}

const start = createBones().bones;
const inverseOf = (bone: BoneName) => start[boneIndex[bone]].getWorldQuaternion(new Quaternion()).invert();
const headFront = inverseOf("Head");
const chestTurn = inverseOf("spine_03");
