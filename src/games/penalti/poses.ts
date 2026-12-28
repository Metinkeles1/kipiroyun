import { mirror, type Pose } from "../stage3d/people/frames";
import type { Motion } from "../stage3d/people/Person";

/** Kalecinin bekleyişi: dizleri bükük, elleri önde */
export const ready: Pose = {
  at: [0, -0.13, -0.02], pelvis: [0.35, 0, 0], spine_01: [0, 1, 0.35], spine_02: [0, 1, 0.35], spine_03: [0, 1, 0.3], neck_01: [0, 1, 0.15], Head: [-0.02, 0, 0],
  thigh_l: [0.42, -0.8, 0.62], calf_l: [0.12, -0.9, -0.5], foot_l: [0.25, -0.35, 0.9], thigh_r: [-0.42, -0.8, 0.62], calf_r: [-0.12, -0.9, -0.5], foot_r: [-0.25, -0.35, 0.9],
  upperarm_l: [0.75, -0.65, 0.25], lowerarm_l: [0.35, 0.1, 0.95], hand_l: [0.25, 0.75, 0.6], upperarm_r: [-0.75, -0.65, 0.25], lowerarm_r: [-0.35, 0.1, 0.95], hand_r: [-0.25, 0.75, 0.6],
};
/** Yana kayarken kalkan ayak */
export const stepLeft: Pose = { ...ready, at: [0, -0.1, -0.02], thigh_l: [0.62, -0.6, 0.75], calf_l: [0.2, -0.85, -0.6] };
export const stepRight = mirror(stepLeft);
/** Ortaya gelen alçak topa çöker. */
export const crouch: Pose = {
  ...ready, at: [0, -0.27, -0.05], pelvis: [0.6, 0, 0], spine_01: [0, 1, 0.75], spine_02: [0, 1, 0.75], spine_03: [0, 1, 0.65], Head: [-0.1, 0, 0],
  thigh_l: [0.6, -0.35, 0.8], calf_l: [0.05, -0.8, -0.7], thigh_r: [-0.6, -0.35, 0.8], calf_r: [-0.05, -0.8, -0.7],
  upperarm_l: [0.25, -0.8, 0.6], lowerarm_l: [-0.15, -0.75, 0.6], hand_l: [-0.1, -0.7, 0.7], upperarm_r: [-0.25, -0.8, 0.6], lowerarm_r: [0.15, -0.75, 0.6], hand_r: [0.1, -0.7, 0.7],
};
/** Ortaya gelen yüksek topa sıçrar. */
export const jump: Pose = {
  spine_01: [0, 1, -0.05], spine_03: [0, 1, -0.05], Head: [-0.35, 0, 0],
  thigh_l: [0.2, -0.85, 0.5], calf_l: [0.05, -0.7, -0.7], foot_l: [0, -0.9, 0.2], thigh_r: [-0.15, -1, 0], calf_r: [-0.05, -0.9, -0.4], foot_r: [0, -0.9, 0.3],
  upperarm_l: [0.35, 0.95, 0.15], lowerarm_l: [-0.05, 1, 0.12], hand_l: [-0.1, 1, 0.05], upperarm_r: [-0.35, 0.95, 0.15], lowerarm_r: [0.05, 1, 0.12], hand_r: [0.1, 1, 0.05],
};
/** Soluna uçar: üst köşe ve alt köşe. Sağı için `mirror` kullanılır. */
export const diveHigh: Pose = {
  pelvis: [0, 0, -0.95], spine_01: [0.8, 0.6, 0], spine_02: [0.78, 0.63, 0], spine_03: [0.75, 0.66, 0.05], neck_01: [0.65, 0.75, 0.1], Head: [0, 0.2, -0.6],
  thigh_l: [-0.1, -0.95, 0.35], calf_l: [-0.85, -0.4, -0.35], foot_l: [-0.7, -0.6, 0.2], thigh_r: [-0.8, -0.6, 0.1], calf_r: [-0.85, -0.5, -0.1], foot_r: [-0.7, -0.7, 0.2],
  upperarm_l: [0.82, 0.55, 0.2], lowerarm_l: [0.78, 0.62, 0.1], hand_l: [0.65, 0.75, 0], upperarm_r: [0.45, 0.95, 0.2], lowerarm_r: [0.78, 0.62, 0.1], hand_r: [0.7, 0.7, 0],
};
export const diveLow: Pose = {
  pelvis: [0, 0, -1.42], spine_01: [1, 0.12, 0], spine_02: [1, 0.12, 0], spine_03: [0.99, 0.14, 0.05], neck_01: [0.9, 0.35, 0.1], Head: [0, 0.2, -0.95],
  thigh_l: [-0.75, -0.25, 0.6], calf_l: [-0.85, -0.1, -0.5], foot_l: [-0.9, -0.2, 0.2], thigh_r: [-1, 0.05, 0.1], calf_r: [-1, -0.05, -0.1], foot_r: [-0.9, -0.2, 0.2],
  upperarm_l: [0.97, -0.05, 0.25], lowerarm_l: [1, 0, 0.1], hand_l: [0.95, 0.25, 0], upperarm_r: [0.8, 0.5, 0.3], lowerarm_r: [0.98, -0.15, 0.1], hand_r: [0.95, -0.1, 0],
};

const back: Pose = {
  at: [0, -0.04, 0], pelvis: [0.1, -0.45, 0], spine_01: [0, 1, -0.12], spine_02: [0, 1, -0.05], spine_03: [0, 1, 0.05], neck_01: [0, 1, 0.3], Head: [0.3, 0, 0],
  thigh_l: [0.1, -0.95, 0.35], calf_l: [0.05, -1, -0.2], foot_l: [0, -0.3, 1], thigh_r: [-0.12, -0.8, -0.6], calf_r: [-0.05, 0.1, -1], foot_r: [0, 0.4, -0.9],
  upperarm_l: [0.9, 0.15, 0.2], lowerarm_l: [0.8, 0.2, 0.5], upperarm_r: [-0.8, -0.4, -0.35], lowerarm_r: [-0.6, -0.5, 0.2],
};
const hit: Pose = {
  ...back, pelvis: [0, 0.15, 0], spine_01: [0, 1, 0.1], spine_02: [0, 1, 0.15], spine_03: [0, 1, 0.2], thigh_l: [0.05, -1, 0], calf_l: [0.05, -1, -0.15],
  thigh_r: [-0.02, -0.95, 0.3], calf_r: [0.02, -0.95, 0.2], foot_r: [0, -0.5, 0.85], upperarm_l: [0.8, -0.1, 0.45], upperarm_r: [-0.75, -0.4, -0.5],
};
const follow: Pose = {
  at: [0, -0.01, 0], pelvis: [-0.12, 0.5, 0.1], spine_01: [0.08, 1, -0.12], spine_02: [0.1, 1, 0], spine_03: [0.1, 1, 0.12], neck_01: [0, 1, 0.2], Head: [0.1, 0, 0],
  thigh_l: [0.05, -1, -0.05], calf_l: [0.08, -1, -0.18], foot_l: [0, -0.3, 1], thigh_r: [0.05, -0.5, 0.85], calf_r: [0.05, -0.3, 0.95], foot_r: [0, 0.1, 1],
  upperarm_l: [0.8, -0.1, 0.6], lowerarm_l: [0.55, 0.3, 0.8], upperarm_r: [-0.75, -0.35, -0.6], lowerarm_r: [-0.6, -0.5, -0.6], hand_r: [-0.7, -0.6, -0.3],
};
/** Topa vuruş; ayak topa `KICK_AT` saniyede değer. */
export const KICK_AT = 0.28;
export const kick: Motion = [[0.13, back], [KICK_AT, hit], [0.4, follow], [0.6, follow]];

/** Barajdaki oyuncu: elleri önünde bağlı */
export const guard: Pose = {
  spine_01: [0, 1, 0.05], spine_03: [0, 1, 0.12], neck_01: [0, 1, 0.1], thigh_l: [0.08, -1, 0], calf_l: [0.02, -1, -0.03], thigh_r: [-0.08, -1, 0], calf_r: [-0.02, -1, -0.03],
  upperarm_l: [0.4, -0.9, 0.2], lowerarm_l: [-0.65, -0.65, 0.45], hand_l: [-0.6, -0.7, 0.2], upperarm_r: [-0.4, -0.9, 0.2], lowerarm_r: [0.65, -0.65, 0.45], hand_r: [0.6, -0.7, 0.2],
};
