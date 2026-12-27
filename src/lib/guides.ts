import { races } from "@/games/race/info";
import { gradePath, grades } from "./grades";

/** Öğretmen, veli ve öğrencilerin aradığı sayfalar. Alt menü, ana sayfa ve site haritası bu listeyi kullanır. */
export const guides: { path: string; name: string; image: string }[] = [
  ...races.map(({ path, guide, image }) => ({ path, name: guide, image })),
  { path: "/akilli-tahta-oyunlari", name: "Akıllı tahta oyunları", image: "carpim-yarisi" },
  { path: "/calisma-kagidi", name: "Çalışma kâğıdı hazırla", image: "matematik" },
  { path: "/carpim-tablosu", name: "Çarpım tablosu", image: "carpim-yolu" },
  { path: "/turkiye-haritasi", name: "Boş Türkiye haritası", image: "turkiye-haritasi" },
  { path: "/ulke-bayraklari", name: "Ülke bayrakları", image: "bayrak-bilmece" },
  ...grades.map((grade) => ({ path: gradePath(grade), name: `${grade.name} oyunları`, image: grade.image })),
  { path: "/ogretmenler", name: "Öğretmenler için", image: "egitici" },
];
