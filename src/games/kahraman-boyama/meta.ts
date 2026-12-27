import type { GameMeta } from "../types";

export const kahramanBoyama = {
  slug: "kahraman-boyama",
  name: "Kahraman Boyama",
  title: "Kahraman Boyama: Karakter Boyama Oyunu",
  tagline: "Kıpır Ekibi'ni istediğin renge boya.",
  description:
    "Ninja kedi, robot, korsan ahtapot, ejderha ve daha fazlası: 10 kahramanı dokunarak boya, resmini kaydet. Çocuklar için ücretsiz, üyelik yok.",
  category: "egitici",
  tags: ["okul-oncesi"],
  aim: "Kahramanı kendi renklerinle boya!",
  levels: 10,
  chapters: ["Kıpır Ekibi"],
  cover: "/kapaklar/kahraman-boyama.svg",
  shareImage: "/paylasim/kahraman-boyama.png",
} as const satisfies GameMeta;
