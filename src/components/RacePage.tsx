import Link from "next/link";
import type { ReactNode } from "react";
import { categories, categoryPath, gamePath, games, searchImage } from "@/games";
import { races, type RaceInfo } from "@/games/race/info";
import { site } from "@/lib/site";
import { breadcrumbs, publisher, webPage } from "@/lib/structured";
import { GuideNav } from "./GuideNav";
import { JsonLd } from "./JsonLd";

type Props = {
  race: RaceInfo;
  title: string;
  heading: string;
  description: string;
  intro: string;
  /** İlk adım: ne seçilir? */
  choose: string;
  /** Doğru cevap nasıl verilir? */
  play: string;
  classTips: string[];
  questions: [question: string, answer: ReactNode][];
  children: ReactNode;
};

/** İki kişilik yarış sayfalarının ortak düzeni: yarış, kurallar, sınıf önerileri ve sık sorulanlar. */
export function RacePage({ race, title, heading, description, intro, choose, play, classTips, questions, children }: Props) {
  const { path, name, image, shareImage } = race;
  const category = race.categories[0];
  const game = games.find(({ slug }) => slug === race.game)!;
  return (
    <div className="guide mx-auto w-full max-w-3xl px-4 pb-12 pt-3 lg:pt-6">
      <JsonLd data={webPage(title, path, image)} />
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "VideoGame",
          name,
          description,
          url: site.url + path,
          image: [site.url + searchImage(image), site.url + shareImage],
          inLanguage: "tr",
          genre: categories[category].name,
          gamePlatform: "Web tarayıcısı",
          isAccessibleForFree: true,
          publisher,
        }}
      />
      <JsonLd data={breadcrumbs([categories[category].title, categoryPath(category)], [name, path])} />
      <h1 className="font-display text-4xl">{heading}</h1>
      <p className="mb-4 mt-1 text-ink-soft">{intro}</p>
      {children}

      <nav aria-label="Diğer yarışlar" className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {races.filter((other) => other !== race).map((other) => (
          <Link key={other.path} href={other.path} className="overflow-hidden rounded-3xl bg-paper text-center font-bold leading-tight shadow-leaf">
            <img src={other.cover} alt="" width={160} height={160} loading="lazy" className="aspect-square w-full object-cover" />
            <span className="block p-2">{other.name}</span>
          </Link>
        ))}
      </nav>

      <h2>Nasıl oynanır?</h2>
      <ol>
        <li>{choose} Hedefi belirleyin, isterseniz takımlara ad verin.</li>
        <li>Evde iki kişi yan yana oturur; sınıfta her takımdan bir öğrenci tahtaya gelir. Yarış, üçten geri sayımla başlar.</li>
        <li>{play} Her doğru cevap bilyenizi bir adım ilerletir.</li>
        <li>Yanlışta doğru cevap gösterilir ve o taraf kısa süre bekler. Aynı soru birkaç soru sonra geri gelir.</li>
        <li>Yarış bitince yanlış yapılan sorular listelenir. Listeyi birlikte tekrar edin.</li>
      </ol>

      <h2>Akıllı tahtada sınıf yarışı</h2>
      <ul>
        <li>Her üç soruda bir tahtadaki öğrenciyi değiştirin, herkes oynasın.</li>
        {classTips.map((tip) => (
          <li key={tip}>{tip}</li>
        ))}
        <li>Ders başında 10 doğruluk bir yarış birkaç dakika sürer.</li>
      </ul>

      <h2>Sık sorulanlar</h2>
      {questions.map(([question, answer]) => (
        <div key={question}>
          <h3>{question}</h3>
          <p>{answer}</p>
        </div>
      ))}
      <h3>Hangi cihazda oynanır?</h3>
      <p>Akıllı tahta, tablet ve bilgisayar en rahatıdır. Telefonda da açılır; iki kişi ekranın iki yanından dokunur.</p>
      <h3>Üç veya dört takım yarışabilir mi?</h3>
      <p>Evet. Tablette, bilgisayarda ve akıllı tahtada başlamadan önce 2, 3 veya 4 takım seçin. Telefonda ekran dar olduğu için iki takım vardır.</p>
      <h3>Aynı anda dokunabilir miyiz?</h3>
      <p>
        Cihazınız çoklu dokunmayı destekliyorsa evet. Desteklemiyorsa dokunuşlardan biri algılanmayabilir. O zaman
        klavye kullanın: iki takımda soldaki A, S, D; sağdaki J, K, L tuşlarına basar. Üç takımda ortadaki F, G, H kullanır. Dört takımda tuşlar soldan
        sağa 1 2 3, A S D, J K L ve 8 9 0’dır.
      </p>
      <h3>İki ayrı bilgisayardan yarışabilir miyiz?</h3>
      <p>Hayır. Bütün takımlar aynı ekranda oynar.</p>
      <h3>Tahtada internet yavaşsa ne olur?</h3>
      <p>Geri sayım başladıktan sonra yarış internet istemez. Sayfayı teneffüste açıp bekletebilirsiniz.</p>
      <h3>Yazdığımız adlar kaydedilir mi?</h3>
      <p>Hayır. Takım adları ve sonuç hiçbir yere gönderilmez, sayfa kapanınca silinir.</p>
      <h3>Tek başına oynamak için ne var?</h3>
      <p>
        <Link href={gamePath(game)} className="font-bold text-blue underline">{game.name}</Link> aynı soruları tek kişilik oyunla sorar.
      </p>

      <h2>Diğer ders sayfaları</h2>
      <GuideNav current={path} />
    </div>
  );
}
