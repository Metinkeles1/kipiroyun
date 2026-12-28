import type { Metadata } from "next";
import Link from "next/link";
import { GameList } from "@/components/GameList";
import { GuideNav } from "@/components/GuideNav";
import { JsonLd } from "@/components/JsonLd";
import { gamePath, gamesIn } from "@/games";
import { mathRace } from "@/games/race/info";
import { gradePath, grades, type Grade } from "@/lib/grades";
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

const titleOf = (name: string) => `${name} Matematik Oyunları ve Eğitici Oyunlar`;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const grade = await find(params);
  return pageMetadata({
    title: titleOf(grade.name),
    description: grade.description,
    path: gradePath(grade),
    shareImage: `/paylasim/kategori-${grade.image}.png`,
  });
}

function Picks({ picks }: { picks: Grade["picks"] }) {
  return (
    <ul>
      {picks.map(([game, why]) => (
        <li key={game.slug}>
          <Link href={gamePath(game)} className="font-bold text-blue underline">{game.name}</Link>: {why}
        </li>
      ))}
    </ul>
  );
}

export default async function Page({ params }: Props) {
  const grade = await find(params);
  const path = gradePath(grade);
  const games = grade.picks.map(([game]) => game);
  const math = new Set(gamesIn("matematik").map(({ slug }) => slug));
  const [mathPicks, otherPicks] = [true, false].map((wanted) => grade.picks.filter(([game]) => math.has(game.slug) === wanted));

  return (
    <div className="guide mx-auto w-full max-w-5xl px-4 pb-12 pt-3 lg:pt-6">
      <JsonLd data={webPage(titleOf(grade.name), path, grade.image)} />
      <JsonLd data={breadcrumbs([`${grade.name} oyunları`, path])} />
      <JsonLd data={gameItems(games)} />
      <h1 className="font-display text-4xl">{titleOf(grade.name)}</h1>
      <p className="mb-6 mt-1 max-w-[65ch] text-ink-soft">{grade.intro}</p>
      <div className="[&_ul]:list-none! [&_ul]:p-0!">
        <GameList games={games} />
      </div>
      <div className="max-w-[70ch]">
        <h2>{grade.name} matematik oyunları</h2>
        <Picks picks={mathPicks} />
        <p>
          Sınıfta veya evde iki kişi için <Link href={mathRace.path} className="font-bold text-blue underline">Matematik Yarışı</Link>,
          kâğıt üstünde çalışmak için <Link href="/calisma-kagidi" className="font-bold text-blue underline">yazdırılabilir çalışma kâğıdı</Link> da var.
        </p>
        <h2>Diğer eğitici oyunlar</h2>
        <Picks picks={otherPicks} />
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
