import type { Metadata } from "next";
import Link from "next/link";
import { GameList } from "@/components/GameList";
import { GuideNav } from "@/components/GuideNav";
import { JsonLd } from "@/components/JsonLd";
import { gamePath } from "@/games";
import { gradePath, grades } from "@/lib/grades";
import { pageMetadata } from "@/lib/metadata";
import { breadcrumbs, gameItems, webPage } from "@/lib/structured";

type Props = { params: Promise<{ grade: string }> };

export const dynamicParams = false;

export function generateStaticParams() {
  return grades.map(({ slug }) => ({ grade: slug }));
}

const find = async (params: Props["params"]) => {
  const { grade } = await params;
  return grades.find(({ slug }) => slug === grade)!;
};

const titleOf = (name: string) => `${name} Oyunları: Eğitici ve Ücretsiz`;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const grade = await find(params);
  return pageMetadata({
    title: titleOf(grade.name),
    description: grade.description,
    path: gradePath(grade),
    shareImage: `/paylasim/kategori-${grade.image}.png`,
  });
}

export default async function Page({ params }: Props) {
  const grade = await find(params);
  const path = gradePath(grade);
  const games = grade.picks.map(([game]) => game);

  return (
    <div className="guide mx-auto w-full max-w-5xl px-4 pb-12 pt-3 lg:pt-6">
      <JsonLd data={webPage(titleOf(grade.name), path, grade.image)} />
      <JsonLd data={breadcrumbs([`${grade.name} oyunları`, path])} />
      <JsonLd data={gameItems(games)} />
      <h1 className="font-display text-4xl">{grade.name} Oyunları</h1>
      <p className="mb-6 mt-1 max-w-[65ch] text-ink-soft">{grade.intro}</p>
      <div className="[&_ul]:list-none! [&_ul]:p-0!">
        <GameList games={games} />
      </div>
      <div className="max-w-[70ch]">
        <h2>Hangi oyun ne işe yarar?</h2>
        <ul>
          {grade.picks.map(([game, why]) => (
            <li key={game.slug}>
              <Link href={gamePath(game)} className="font-bold text-blue underline">{game.name}</Link>: {why}
            </li>
          ))}
        </ul>
        <h2>10 dakikalık çalışma önerisi</h2>
        <ol>
          {grade.plan.map((step) => (
            <li key={step}>{step}</li>
          ))}
        </ol>
        <h2>Üyelik gerekiyor mu?</h2>
        <p>
          Hayır. Oyunlar tarayıcıda ücretsiz açılır; ad, e-posta veya yaş sorulmaz.{" "}
          <Link href="/veliler" className="font-bold text-blue underline">Güvenlik ve gizlilik bilgileri</Link>
        </p>
        <h2>Diğer ders sayfaları</h2>
        <GuideNav current={path} />
      </div>
    </div>
  );
}
