/** Odanın eni, boyu ve derinliği */
export const WIDE = 4;
export const TALL = 2.1;
export const DEEP = 2.8;
/** Sallanan odanın kulenin tepesinden yüksekliği */
export const LIFT = 4.2;
export const GRAVITY = 26;
export const REACH = 3.1;
/** Ortadan en çok bu kadar kayan oda tam isabettir. */
export const PERFECT = 0.34;
/** Ortası alttaki odanın dışında kalan oda devrilir. */
export const HOLD = WIDE / 2;
export const LIVES = 3;
/** Art arda bu kadar tam isabet bir can geri verir. */
export const HEAL = 4;

export const ROOMS = ["bedroom", "living", "kitchen", "cafe", "market", "garage", "garden", "library"] as const;
export type RoomName = (typeof ROOMS)[number];

/** Vincin salınma hızı (radyan/saniye); kule yükseldikçe durmadan artar. */
export const swingSpeed = (floors: number) => 1.15 + floors * 0.021;
export const PERFECT_POINTS = 10;
export const FLOOR_POINTS = 5;
export const landPoints = (streak: number) => (streak ? PERFECT_POINTS + Math.min(5, streak - 1) * 2 : FLOOR_POINTS);
