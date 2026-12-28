export type CategorySlug = "egitici" | "okul-oncesi" | "matematik" | "iki-kisilik" | "zeka" | "bulmaca" | "strateji" | "kelime" | "refleks" | "araba" | "muzik" | "3d";

export type GameMeta = {
  slug: string;
  name: string;
  /** Sayfa başlığı. */
  title: string;
  /** Kartlarda görünen kısa cümle. */
  tagline: string;
  /** Arama sonuçlarında görünen açıklama. */
  description: string;
  category: CategorySlug;
  /** Oyunun göründüğü diğer kategoriler */
  tags?: readonly CategorySlug[];
  /** Oyunun amacı; tahtanın üstünde maskot söyler. */
  aim: string;
  /** Bölüm sayısı; skor oyunlarında 0 */
  levels: number;
  /** Her on bölümün adı */
  chapters?: readonly string[];
  /** Skor oyunlarının hedefleri; her biri yıldız kazandırır. */
  milestones?: readonly number[];
  cover: string;
  /** Bağlantı paylaşılınca görünen 1200x630 görsel. */
  shareImage: string;
};
