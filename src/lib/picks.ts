import { readStored } from "./storage";
import { readTotalStars } from "./useStars";

/** Yıldızla açılan görünüş seçenekleri: top, forma, araç rengi. İlk seçenek herkese açıktır. */
export type Pick = { id: string; name: string; stars: number };

export const findPick = <Item extends Pick>(list: readonly Item[], id: unknown, total: number) =>
  list.find((item) => item.id === id && item.stars <= total) ?? list[0];

/** Sahnenin okuduğu, kilidi açık seçim */
export const readPick = <Item extends Pick>(list: readonly Item[], key: string) => findPick(list, readStored(key), readTotalStars());
