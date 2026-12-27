import Link from "next/link";
import type { ReactNode } from "react";
import { categories, categoryPath, gamePath, searchImage } from "@/games";
import type { GameMeta } from "@/games/types";
import { pageMetadata } from "@/lib/metadata";
import { MILESTONE_STARS, formatScore } from "@/lib/score";
import { site } from "@/lib/site";
import { breadcrumbs, publisher, webPage } from "@/lib/structured";
import { GameLoader, type PlayableSlug } from "./GameLoader";
import { GameShell } from "./GameShell";
import { JsonLd } from "./JsonLd";

export function gameMetadata(game: GameMeta) {
  return pageMetadata({
    title: game.title,
    description: game.description,
    path: gamePath(game),
    shareImage: game.shareImage,
  });
}

type Props = {
  game: GameMeta & { slug: PlayableSlug };
  rules: ReactNode[];
  tips: ReactNode[];
  questions: [question: string, answer: ReactNode][];
};

/** Bütün oyun sayfaları: oyun, kurallar, ipuçları, sık sorulanlar ve yapılandırılmış veri. */
export function GamePage({ game, rules, tips, questions }: Props) {
  return (
    <>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "VideoGame",
          name: game.name,
          description: game.description,
          url: site.url + gamePath(game),
          image: [site.url + searchImage(game.slug), site.url + game.shareImage],
          inLanguage: "tr",
          genre: categories[game.category].name,
          gamePlatform: "Web tarayıcısı",
          isAccessibleForFree: true,
          publisher,
        }}
      />
      <JsonLd data={webPage(game.title, gamePath(game), game.slug)} />
      <JsonLd data={breadcrumbs([categories[game.category].title, categoryPath(game.category)], [game.name, gamePath(game)])} />
      <GameShell
        slug={game.slug}
        name={game.name}
        category={game.category}
        aim={game.aim}
        levelCount={game.levels}
        chapters={game.chapters}
        milestones={game.milestones}
        howToPlay={
          <>
            <h2>Nasıl oynanır?</h2>
            <ol>
              {rules.map((rule, index) => (
                <li key={index}>{rule}</li>
              ))}
            </ol>
          </>
        }
        details={
          <>
          <div className="grid gap-x-10 lg:grid-cols-[19rem_minmax(0,1fr)]">
            <div>
              <h2>İpuçları</h2>
              <ul>
                {tips.map((tip, index) => (
                  <li key={index}>{tip}</li>
                ))}
              </ul>
            </div>
            <div>
              <h2>Sık sorulanlar</h2>
              {questions.map(([question, answer]) => (
                <div key={question}>
                  <h3>{question}</h3>
                  <p>{answer}</p>
                </div>
              ))}
              <h3>Yıldızlar ne işe yarar?</h3>
              <p>
                {game.milestones
                  ? `Bu oyunda bölüm yoktur. Rekorun her yeni hedefi geçince ${MILESTONE_STARS} yıldız kazanırsın; ilk hedef ${formatScore(game.milestones[0])}, son hedef ${formatScore(game.milestones.at(-1)!)} puandır. `
                  : `${game.levels} bölümün her birinde en çok üç yıldız vardır. Bir bölümü tek yıldızla bitirsen bile sonraki bölüm açılır. `}
                Yıldız topladıkça oyunlarda yanında duran yeni arkadaşlar{" "}
                {game.category === "araba" ? "ve yeni araçlar açılır." : "açılır."}
              </p>
              <h3>Üye olmam gerekiyor mu?</h3>
              <p>
                Hayır. Yıldızların, serin ve yarım kalan oyunun yalnızca bu tarayıcıda saklanır. Tarayıcı verilerini
                silersen onlar da silinir.
              </p>
            </div>
          </div>
          <nav aria-label="Oyunun türleri" className="mt-4 flex flex-wrap gap-2.5">
            {[game.category, ...(game.tags ?? [])].map((slug) => (
              <Link key={slug} href={categoryPath(slug)} className="tab px-4!">
                {categories[slug].title}
              </Link>
            ))}
          </nav>
          </>
        }
      >
        <GameLoader slug={game.slug} />
      </GameShell>
    </>
  );
}
