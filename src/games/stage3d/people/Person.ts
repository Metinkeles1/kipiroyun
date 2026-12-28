import { BufferGeometry, Float32BufferAttribute, Group, Matrix4, Mesh, type Material, MeshBasicMaterial, PlaneGeometry, Quaternion, Skeleton, SkinnedMesh, Vector3 } from "three";
import { drawn } from "../models";
import { ink, toon } from "../toon";
import { buildBody, type Look } from "./body";
import { applyFrame, blend, emptyFrame, sample, toFrame, type Frame, type MoveName, type Pose } from "./frames";
import { boneIndex, createBones, restTurns, type BoneName } from "./skeleton";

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
  /** Dış çizgi; kalabalıkta yoktur. */
  private readonly line: SkinnedMesh | null = null;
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
    this.mesh = new SkinnedMesh(buildBody(look, detail), toon({ vertexColors: true }));
    // Kendi gölgesini almaz; yuvarlak gövdede benek benek görünür.
    this.mesh.castShadow = true;
    // Uzanan kol gövdenin ilk ölçüsünden taşar; kenarda kaybolmasın.
    this.mesh.frustumCulled = false;
    this.mesh.add(root);
    this.mesh.bind(new Skeleton(bones), new Matrix4());
    this.add(this.mesh);
    if (detail > 0.5) {
      this.line = new SkinnedMesh(this.mesh.geometry, ink(0.011));
      this.line.frustumCulled = false;
      this.line.bind(this.mesh.skeleton, new Matrix4());
      this.add(this.line);
    }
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
    if (this.line) this.line.geometry = this.mesh.geometry;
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

  /** İki omzunun ortası */
  private chest() {
    return this.place("upperarm_l").add(this.place("upperarm_r")).multiplyScalar(0.5);
  }

  /** Şimdiki duruşunda ellerinde tutacağı yuvarlak şeyin ortası */
  holding(radius: number) {
    this.updateMatrixWorld(true);
    const palms = this.palms();
    const way = palms.clone().sub(this.chest()).normalize();
    const front = new Vector3(0, 0, 1).applyQuaternion(this.getWorldQuaternion(new Quaternion()));
    return palms.addScaledVector(way, radius * BEHIND.way).addScaledVector(front, radius * BEHIND.front);
  }

  /** İki avucunun ortası */
  palms() {
    const middle = new Vector3();
    for (const side of ["l", "r"] as const) {
      const hand = this.bones.bones[boneIndex[`hand_${side}`]];
      middle.add(hand.localToWorld(PALM[side].clone()));
    }
    return middle.multiplyScalar(0.5);
  }

  private turnTo(bone: BoneName, world: Quaternion) {
    const target = this.bones.bones[boneIndex[bone]];
    target.quaternion.copy(target.parent!.getWorldQuaternion(new Quaternion()).invert().multiply(world));
    target.updateWorldMatrix(false, true);
  }

  /**
   * İki eliyle topu veya başka bir yuvarlak şeyi kavrar: dirsekler bükülür, avuçlar iki yanına değer.
   * `strength` 0 ile 1 arasındadır. `update` veya `set` sonrasında çağrılır; yeri kolun boyundan uzaksa kol gerilip orada kalır.
   */
  grab(target: Vector3, radius: number, strength = 1) {
    this.updateMatrixWorld(true);
    const size = this.getWorldScale(new Vector3()).x;
    const front = new Vector3(0, 0, 1).applyQuaternion(this.getWorldQuaternion(new Quaternion()));
    const way = target.clone().sub(this.chest()).normalize();
    // Eller şu an hangi yandaysa topun o yanına gider.
    const across = this.place("hand_l").sub(this.place("hand_r"));
    across.addScaledVector(way, -across.dot(way)).normalize();
    for (const side of ["l", "r"] as const) {
      const [upper, lower, hand] = [`upperarm_${side}`, `lowerarm_${side}`, `hand_${side}`] as const;
      const names = [upper, lower, hand];
      const before = names.map((name) => this.bones.bones[boneIndex[name]].quaternion.clone());
      const out = across.clone().multiplyScalar(side === "l" ? 1 : -1).addScaledVector(way, -BEHIND.way).addScaledVector(front, -BEHIND.front).normalize();
      const fingers = way.clone().addScaledVector(out, -way.dot(out)).normalize();
      const wrist = target.clone().addScaledVector(out, radius + 0.035 * size).addScaledVector(fingers, -0.06 * size);
      const [shoulder, elbow] = [this.place(upper), this.place(lower)];
      const [a, b] = [shoulder.distanceTo(elbow), elbow.distanceTo(this.place(hand))];
      const line = wrist.sub(shoulder);
      const far = Math.max(Math.abs(a - b) + 0.001, Math.min(a + b - 0.001, line.length()));
      line.normalize();
      const along = (a * a - b * b + far * far) / (2 * far);
      const bend = elbow.clone().sub(shoulder);
      bend.addScaledVector(line, -bend.dot(line)).normalize();
      const joint = shoulder.clone().addScaledVector(line, along).addScaledVector(bend, Math.sqrt(Math.max(0, a * a - along * along)));
      const end = shoulder.clone().addScaledVector(line, far);
      const swing = (name: BoneName, from: Vector3, now: Vector3, to: Vector3) => {
        const turn = new Quaternion().setFromUnitVectors(now.clone().sub(from).normalize(), to.clone().sub(from).normalize());
        this.turnTo(name, turn.multiply(this.bones.bones[boneIndex[name]].getWorldQuaternion(new Quaternion())));
      };
      swing(upper, shoulder, elbow, joint);
      swing(lower, joint, this.place(hand), end);
      // Dinlenirken parmaklar yana, avuç aşağı bakar.
      const palm = out.clone().negate();
      const now = new Matrix4().makeBasis(fingers, palm, fingers.clone().cross(palm));
      const [restFingers, restPalm] = [new Vector3(side === "l" ? 1 : -1, 0, 0), new Vector3(0, -1, 0)];
      const rest = new Matrix4().makeBasis(restFingers, restPalm, restFingers.clone().cross(restPalm));
      this.turnTo(hand, new Quaternion().setFromRotationMatrix(now.multiply(rest.transpose())).multiply(restTurns[boneIndex[hand]]));
      if (strength < 1) names.forEach((name, i) => this.bones.bones[boneIndex[name]].quaternion.slerp(before[i], 1 - strength));
    }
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
    (this.mesh.material as Material).dispose();
    (this.line?.material as Material | undefined)?.dispose();
  }
}

const start = createBones().bones;
const inverseOf = (bone: BoneName) => start[boneIndex[bone]].getWorldQuaternion(new Quaternion()).invert();
const headFront = inverseOf("Head");
const chestTurn = inverseOf("spine_03");
/** Avuçlar tutulan şeyin tam yanında değil, biraz gerisinde ve arkasındadır. */
const BEHIND = { way: 0.25, front: 0.45 };
/** Bilekten avucun ortasına giden yol, el kemiğinin kendi yönleriyle */
const PALM = { l: new Vector3(0.06, 0, 0).applyQuaternion(inverseOf("hand_l")), r: new Vector3(-0.06, 0, 0).applyQuaternion(inverseOf("hand_r")) };
