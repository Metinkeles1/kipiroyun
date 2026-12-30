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
/** Dengeye en üstteki bu kadar kat bakar; daha alttakiler sağlamlaşmıştır. */
export const LOOSE = 8;
/** Ağırlık kenara bu kadar yaklaşınca kule eğilir ve uyarır. */
export const WARN = 0.6;
export const LIVES = 3;
/** Art arda bu kadar tam isabet bir can geri verir. */
export const HEAL = 4;

export const ROOMS = ["bedroom", "living", "kitchen", "cafe", "market", "garage", "garden", "library"] as const;
export type RoomName = (typeof ROOMS)[number];

/**
 * Kulenin dengesi: bir katın üstündekilerin ağırlık ortası o katın kenarına ne kadar yakın?
 * `lean` 0 düz, 1 veya -1 tam kenardır; aşınca `joint` katının üstü devrilir.
 */
export function balance(places: readonly number[]) {
  let [lean, joint, sum] = [0, 0, 0];
  const top = places.length - 1;
  for (let i = top - 1; i >= Math.max(0, top - LOOSE); i--) {
    sum += places[i + 1];
    const share = (sum / (top - i) - places[i]) / HOLD;
    if (Math.abs(share) > Math.abs(lean)) [lean, joint] = [share, i];
  }
  return { lean, joint };
}

/** Vincin salınma hızı (radyan/saniye); kule yükseldikçe durmadan artar. */
export const swingSpeed = (floors: number) => 1.15 + floors * 0.021;
export const PERFECT_POINTS = 10;
export const FLOOR_POINTS = 5;
/** Eğilen kuleyi düzeltmenin ödülü */
export const SAVE_POINTS = 15;
/** Kule eğilince vinç yavaşlar, çocuk düzeltecek zaman bulur. */
export const CALM = 0.6;
export const landPoints = (streak: number) => (streak ? PERFECT_POINTS + Math.min(5, streak - 1) * 2 : FLOOR_POINTS);
