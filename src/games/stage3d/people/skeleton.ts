import { Bone, Quaternion, Vector3 } from "three";
import { BONES, ROOT } from "./moves";

export type BoneName = (typeof BONES)[number][0];
export const boneNames = BONES.map(([name]) => name);
export const boneIndex = Object.fromEntries(boneNames.map((name, i) => [name, i])) as Record<BoneName, number>;

/** Paketin yetişkin iskeleti çocuk ölçüsüne iner; hareketler yalnızca dönüş olduğu için bozulmaz. */
const CHILD: [RegExp, number][] = [[/calf|foot/, 0.74], [/lowerarm|hand/, 0.8], [/spine|neck/, 0.86], [/thigh/, 1.12], [/upperarm/, 0.9]];
export const HIP_SCALE = 0.785;
const HEAD_SIZE = 1.14;

/** Yeni bir kişinin kemikleri; `root` sahneye eklenir, `bones` sırası BONES ile aynıdır. */
export function createBones() {
  const root = new Bone();
  root.quaternion.fromArray(ROOT);
  const bones: Bone[] = [];
  for (const [name, parent, place, turn] of BONES) {
    const bone = new Bone();
    bone.name = name;
    bone.position.fromArray(place).multiplyScalar(name === "pelvis" ? HIP_SCALE : (CHILD.find(([test]) => test.test(name))?.[1] ?? 1));
    bone.quaternion.fromArray(turn);
    if (name === "Head") bone.scale.setScalar(HEAD_SIZE);
    (parent < 0 ? root : bones[parent]).add(bone);
    bones.push(bone);
  }
  root.updateMatrixWorld(true);
  return { root, bones };
}

const rest = createBones();
/** Kolları iki yana açık duruş: her kemiğin kişi içindeki yeri ve dönüşü */
export const restPlaces = Object.fromEntries(rest.bones.map((bone, i) => [boneNames[i], bone.getWorldPosition(new Vector3())])) as Record<BoneName, Vector3>;
export const restTurns = rest.bones.map((bone) => bone.getWorldQuaternion(new Quaternion()));
export const restHip = rest.bones[0].position.clone();
export const rootTurn = rest.root.quaternion.clone();
