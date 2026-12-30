import Link from "next/link";

const icons = {
  again: "M20 12a8 8 0 1 1-2.500-5.800M20 3v5h-5",
  home: "M3.500 11.500 12 4l8.500 7.500M6 10v10h4.500v-5h3v5H18V10",
};

export function Icon({ name, className }: { name: keyof typeof icons; className: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={icons[name]} />
    </svg>
  );
}

/** Oyun bitince yan yana duran iki büyük düğme: yeniden oyna ve ana sayfa. Okuma bilmeyen çocuk resminden tanır. */
export function EndButtons({ again, main = true }: { again: () => void; /** Ekranda daha önemli bir düğme varsa false */ main?: boolean }) {
  return (
    <div className="end-buttons">
      <button type="button" className={`end-button ${main ? "end-main" : ""}`} onClick={again}>
        <Icon name="again" className="size-8" />
        Yeniden oyna
      </button>
      <Link href="/" className="end-button">
        <Icon name="home" className="size-8" />
        Ana sayfa
      </Link>
    </div>
  );
}
