/** Saat, 12:00'den beri geçen dakikadır: 0–719. */
export const DAY = 720;
/** Tam, yarım, çeyrek ve beşer dakikalık saatler */
export const STEPS = [60, 30, 15, 5] as const;
export type Step = (typeof STEPS)[number];

const NAMES = ["on iki", "bir", "iki", "üç", "dört", "beş", "altı", "yedi", "sekiz", "dokuz", "on", "on bir"];
const PAST = ["on ikiyi", "biri", "ikiyi", "üçü", "dördü", "beşi", "altıyı", "yediyi", "sekizi", "dokuzu", "onu", "on biri"];
const TO = ["on ikiye", "bire", "ikiye", "üçe", "dörde", "beşe", "altıya", "yediye", "sekize", "dokuza", "ona", "on bire"];
const MINUTES: Record<number, string> = { 5: "beş", 10: "on", 15: "çeyrek", 20: "yirmi", 25: "yirmi beş" };

const split = (time: number) => [Math.floor(time / 60), time % 60] as const;

/** 3:05 */
export function digital(time: number): string {
  const [hour, minute] = split(time);
  return `${hour || 12}:${String(minute).padStart(2, "0")}`;
}

/** üçü beş geçiyor, dörde çeyrek var */
export function spoken(time: number): string {
  const [hour, minute] = split(time);
  if (minute === 0) return `saat ${NAMES[hour]}`;
  // 12:30 için "yarım" da denir; çocuk iki söyleyişi karıştırmasın diye biri kullanılır.
  if (minute === 30) return `${NAMES[hour]} buçuk`;
  return minute < 30 ? `${PAST[hour]} ${MINUTES[minute]} geçiyor` : `${TO[(hour + 1) % 12]} ${MINUTES[60 - minute]} var`;
}

export const timesOf = (step: Step) => Array.from({ length: DAY / step }, (_, i) => i * step);

/** Çocukların sık yaptığı yanlışlar: komşu saat, komşu dakika ve kolları karıştırmak. En az üç tane döner. */
export function mistakes(time: number, step: Step): number[] {
  const [hour, minute] = split(time);
  const swapped = (minute / 5) * 60 + hour * 5;
  const near = step === 60 ? [time + 60, time - 60, time + 120, time - 120, time + 360] : [time + 60, time - 60, time + step, time - step, time + 30, swapped];
  return [...new Set(near.map((other) => (other + DAY) % DAY))].filter((other) => other !== time && other % step === 0);
}
