import { raceInfo } from "@/games/carpim-yolu/race-info";
import { gradePath, grades } from "./grades";

/** Öğretmen, veli ve öğrencilerin aradığı sayfalar. Alt menü, ana sayfa ve site haritası bu listeyi kullanır. */
export const guides: { path: string; name: string; image: string }[] = [
  { path: raceInfo.path, name: "İki kişilik çarpım oyunu", image: raceInfo.image },
  { path: "/carpim-tablosu", name: "Çarpım tablosu", image: "carpim-yolu" },
  { path: "/ulke-bayraklari", name: "Ülke bayrakları", image: "bayrak-bilmece" },
  ...grades.map((grade) => ({ path: gradePath(grade), name: `${grade.name} oyunları`, image: grade.image })),
  { path: "/ogretmenler", name: "Öğretmenler için", image: "egitici" },
];
