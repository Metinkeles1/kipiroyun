import { Euler, Quaternion, Vector3, type Bone } from "three";
import { BONES, MOVES } from "./moves";
import { HIP_SCALE, boneIndex, boneNames, restHip, restPlaces, restTurns, rootTurn, type BoneName } from "./skeleton";

/** Bir andaki duruş: kalçanın yeri ve bütün kemiklerin dönüşü. Hazır hareketler ve elle yazılan pozlar buna çevrilir, birbirine karışır. */
export type Frame = { hip: Vector3; turns: Quaternion[] };
export type MoveName = keyof typeof MOVES;
type Triple = readonly [number, number, number];

/**
 * Elle yazılan poz, kişinin kendi yönleriyle: +x solu, +y yukarısı, +z önü.
 * `pelvis` ve `Head` dönüştür (radyan), diğer kemikler bakacakları yöndür. Yazılmayan kemik bağlı olduğuna uyar. `at` kalçayı kaydırır.
 */
export type Pose = Partial<Record<BoneName, Triple>> & { at?: Triple };

const parents = BONES.map(([, parent]) => parent as number);
const localRest = restTurns.map((turn, i) => (parents[i] < 0 ? rootTurn : restTurns[parents[i]]).clone().invert().multiply(turn));

export const emptyFrame = (): Frame => ({ hip: restHip.clone(), turns: boneNames.map(() => new Quaternion()) });

const AFTER: Record<string, string> = {
  spine_01: "spine_02", spine_02: "spine_03", spine_03: "neck_01", neck_01: "Head", clavicle: "upperarm", upperarm: "lowerarm", lowerarm: "hand", thigh: "calf", calf: "foot", foot: "ball",
};
/** Kemiğin kollar açıkken baktığı yön */
const restWay = (name: BoneName) => {
  const [, kind, side] = /^(.+?)(_[lr])?$/.exec(name)!;
  const next = AFTER[kind];
  if (!next) return new Vector3(side === "_r" ? -1 : 1, 0, 0);
  return restPlaces[(next + (side ?? "")) as BoneName].clone().sub(restPlaces[name]).normalize();
};

/** Sağı sola çevirir; tek yana yazılan poz iki yana da kullanılır. */
export function mirror(pose: Pose): Pose {
  return Object.fromEntries(
    Object.entries(pose).map(([name, [x, y, z]]) => {
      const other = name.replace(/_([lr])$/, (_, side) => (side === "l" ? "_r" : "_l"));
      return [other, name === "pelvis" || name === "Head" ? [x, -y, -z] : [-x, y, z]];
    }),
  );
}

export function toFrame(pose: Pose): Frame {
  const world: Quaternion[] = [];
  const frame = emptyFrame();
  boneNames.forEach((name, i) => {
    const parent = parents[i];
    const above = parent < 0 ? rootTurn : world[parent];
    const value = pose[name];
    let turn: Quaternion;
    if (!value) turn = above.clone().multiply(localRest[i]);
    else if (name === "pelvis" || name === "Head") turn = new Quaternion().setFromEuler(new Euler(...value)).multiply(restTurns[i]);
    else turn = new Quaternion().setFromUnitVectors(restWay(name), new Vector3(...value).normalize()).multiply(restTurns[i]);
    world.push(turn);
    frame.turns[i].copy(above).invert().multiply(turn);
  });
  if (pose.at) frame.hip.add(new Vector3(...pose.at).applyQuaternion(rootTurn.clone().invert()));
  return frame;
}

const WIDTH = 3 + boneNames.length * 4;
const decoded = new Map<MoveName, Int16Array>();
function numbers(name: MoveName) {
  let data = decoded.get(name);
  if (!data) {
    const bytes = Uint8Array.from(atob(MOVES[name].data), (letter) => letter.charCodeAt(0));
    decoded.set(name, (data = new Int16Array(bytes.buffer)));
  }
  return data;
}

const [turnA, turnB] = [new Quaternion(), new Quaternion()];
/** Hazır hareketin `time` anı; hareket kendini yineler. */
export function sample(name: MoveName, time: number, into = emptyFrame()): Frame {
  const { seconds, frames } = MOVES[name];
  const data = numbers(name);
  const at = ((((time / seconds) % 1) + 1) % 1) * (frames - 1);
  const [from, part] = [Math.floor(at), at % 1];
  const [a, b] = [from * WIDTH, Math.min(frames - 1, from + 1) * WIDTH];
  const place = (axis: number) => ((data[a + axis] + (data[b + axis] - data[a + axis]) * part) / 8000) * HIP_SCALE;
  into.hip.set(place(0), place(1), place(2));
  into.turns.forEach((turn, i) => {
    const start = 3 + i * 4;
    turnA.fromArray(data, a + start).normalize();
    turnB.fromArray(data, b + start).normalize();
    turn.slerpQuaternions(turnA, turnB, part);
  });
  return into;
}

/** İki duruşun karışımı: part 0 ise ilki, 1 ise ikincisi */
export function blend(from: Frame, to: Frame, part: number, into = emptyFrame()): Frame {
  into.hip.lerpVectors(from.hip, to.hip, part);
  into.turns.forEach((turn, i) => turn.slerpQuaternions(from.turns[i], to.turns[i], part));
  return into;
}

export function applyFrame(frame: Frame, bones: Bone[]) {
  bones[boneIndex.pelvis].position.copy(frame.hip);
  bones.forEach((bone, i) => bone.quaternion.copy(frame.turns[i]));
}
