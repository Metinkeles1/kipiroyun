"use client";

import { MILESTONE_STARS, formatScore, milestoneStars, parseBest } from "@/lib/score";
import type { GameResult } from "@/lib/session";
import { useStored } from "@/lib/storage";
import { Buddy } from "./Buddy";
import { useGameShell } from "./GameShell";
import { MoreGames } from "./MoreGames";
import { ResultDialog } from "./ResultDialog";
import { ScoreBar } from "./ScoreBar";
import type { Review } from "./SessionBoard";
import { StarIcon } from "./Stars";

type Props = { result: GameResult; milestones: readonly number[]; onClose: () => void; replay: () => void; review?: Review };

/** Skor oyunu bitince: skor, rekor, kazanılan yıldızlar ve yeniden oynama. */
export function ScorePanel({ result, milestones, onClose, replay, review }: Props) {
  const { slug, buddy, unlocked, previousBest, share, shareNote } = useGameShell();
  const best = parseBest(useStored(`${slug}:best`));
  const points = result.points ?? 0;
  const isRecord = points > 0 && points >= best && points > previousBest;
  const earned = isRecord ? milestoneStars(points, milestones) - milestoneStars(previousBest, milestones) : 0;

  return (
    <ResultDialog onClose={onClose}>
      <Buddy buddy={unlocked ?? buddy} mood={isRecord ? "wow" : "happy"} className="buddy-hop size-20 shrink-0" />
      <h2 className="font-display text-3xl leading-none">
        {unlocked ? `${unlocked.name} geldi!` : isRecord ? "Yeni rekor!" : (result.title ?? "Oyun bitti")}
      </h2>
      <p className="score-pop font-display text-7xl leading-none">{formatScore(points)}</p>
      {earned > 0 && (
        <p className="mb-2 flex items-center gap-1 text-xl font-bold">
          {Array.from({ length: Math.min(3, earned / MILESTONE_STARS) }, (_, i) => (
            <StarIcon key={i} className="star-pop size-7" />
          ))}
          +{earned} yıldız kazandın!
        </p>
      )}
      <div className="w-full">
        <ScoreBar slug={slug} milestones={milestones} />
      </div>
      <button type="button" className="button mt-2 w-full shrink-0" onClick={replay}>
        Yeniden oyna
      </button>
      {review && review.items.length > 0 && (
        <section className="mt-3 w-full shrink-0 rounded-2xl bg-paper-under p-3">
          <h3 className="font-bold">Yanlışlarım</h3>
          <ul className="my-2 flex flex-wrap justify-center gap-x-4 gap-y-1.5 text-lg font-bold leading-tight tabular-nums">
            {review.items.map((item, i) => (
              <li key={i} className="flex items-center gap-2">{item}</li>
            ))}
          </ul>
          <button type="button" className="button-quiet w-full bg-paper" onClick={review.practice}>
            Yalnızca bunları çalış
          </button>
        </section>
      )}
      <section className="mt-3 w-full shrink-0">
        <h3 className="mb-1 font-bold">Başka oyun oyna</h3>
        <MoreGames slug={slug} limit={3} />
      </section>
      <div className="flex shrink-0 justify-center gap-6">
        <button type="button" className="text-link" onClick={share}>
          {shareNote || "Sonucu paylaş"}
        </button>
        <button type="button" className="text-link min-w-11 justify-center" onClick={onClose}>
          Kapat
        </button>
      </div>
    </ResultDialog>
  );
}
