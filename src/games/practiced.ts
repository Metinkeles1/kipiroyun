import type { Notice } from "@/components/SessionBoard";

/** Yanlışların hepsi bilinince çıkan kutu */
export const practicedNotice = (run: () => void): Notice => ({
  title: "Yanlışın kalmadı!",
  text: "Bilemediğin soruların hepsini şimdi doğru bildin.",
  action: { label: "Yeni oyun", run },
});
