import type { Pose } from "./frames";

/** Her oyunun kullanabileceği pozlar. Yalnızca bir oyuna ait olanlar o oyunun klasöründe durur. */
export const cheer: Pose = {
  at: [0, 0, 0], spine_01: [0, 1, -0.1], spine_03: [0, 1, -0.1], Head: [-0.2, 0, 0],
  thigh_l: [0.16, -1, 0.1], calf_l: [0.03, -1, -0.1], thigh_r: [-0.16, -1, 0.1], calf_r: [-0.03, -1, -0.1], foot_l: [0.15, -0.4, 0.9], foot_r: [-0.15, -0.4, 0.9],
  upperarm_l: [0.55, 0.85, 0.1], lowerarm_l: [0.2, 1, 0.1], hand_l: [0.1, 1, 0], upperarm_r: [-0.55, 0.85, 0.1], lowerarm_r: [-0.2, 1, 0.1], hand_r: [-0.1, 1, 0],
};
/** Havadayken: bir bacak karna çekik */
export const leap: Pose = {
  ...cheer, thigh_l: [0.2, -0.75, 0.6], calf_l: [0.05, -0.6, -0.8], foot_l: [0, -0.9, 0.1], thigh_r: [-0.15, -1, 0], calf_r: [-0.05, -0.85, -0.5], foot_r: [0, -0.9, 0.3],
};
/** Başını ellerinin arasına alır. */
export const sad: Pose = {
  at: [0, -0.03, 0], spine_01: [0, 1, 0.08], spine_02: [0, 1, 0.2], spine_03: [0, 1, 0.3], neck_01: [0, 1, 0.45], Head: [0.42, 0, 0],
  thigh_l: [0.14, -1, 0.12], calf_l: [0.02, -1, -0.12], thigh_r: [-0.14, -1, 0.12], calf_r: [-0.02, -1, -0.12], foot_l: [0.2, -0.4, 0.9], foot_r: [-0.2, -0.4, 0.9],
  upperarm_l: [0.85, 0.35, 0.35], lowerarm_l: [-0.5, 0.85, 0.05], hand_l: [-0.6, 0.6, 0], upperarm_r: [-0.85, 0.35, 0.35], lowerarm_r: [0.5, 0.85, 0.05], hand_r: [0.6, 0.6, 0],
};
/** Bir elini sallar. */
export const wave: Pose = { ...cheer, Head: [-0.05, 0, 0.12], upperarm_l: [0.35, -0.95, 0.1], lowerarm_l: [0.3, -0.7, 0.65], hand_l: [0.1, -0.5, 0.8] };
/** Tek dizinin üstünde, elleri yüzünün önünde: fotoğrafçı */
export const kneel: Pose = {
  at: [0, -0.33, 0], spine_01: [0, 1, 0.15], spine_03: [0, 1, 0.2], Head: [0.05, 0, 0],
  thigh_l: [0.2, -0.1, 1], calf_l: [0, -1, 0], foot_l: [0, -0.4, 0.9], thigh_r: [-0.15, -1, 0.05], calf_r: [0, -0.12, -1], foot_r: [0, -0.9, -0.4],
  upperarm_l: [0.6, -0.35, 0.7], lowerarm_l: [-0.45, 0.75, 0.5], hand_l: [-0.4, 0.5, 0.5], upperarm_r: [-0.6, -0.35, 0.7], lowerarm_r: [0.45, 0.75, 0.5], hand_r: [0.4, 0.5, 0.5],
};
/** İki eliyle göğsünün önünde bir şey tutar; yeri `Person.holding` ile bulunur. */
export const hug: Pose = {
  spine_01: [0, 1, 0.02], spine_03: [0, 1, 0.05], Head: [0.12, 0, 0], thigh_l: [0.14, -1, 0.03], calf_l: [0.02, -1, -0.06], thigh_r: [-0.14, -1, 0.03], calf_r: [-0.02, -1, -0.06], foot_l: [0.2, -0.4, 0.9], foot_r: [-0.2, -0.4, 0.9],
  upperarm_l: [0.6, -0.8, 0.15], lowerarm_l: [-0.2, 0.5, 0.85], hand_l: [-0.1, 0.5, 0.85], upperarm_r: [-0.6, -0.8, 0.15], lowerarm_r: [0.2, 0.5, 0.85], hand_r: [0.1, 0.5, 0.85],
};
