"use client";

import type { ReactNode } from "react";
import { findPick, type Pick } from "@/lib/picks";
import { useStored, writeStored } from "@/lib/storage";
import { useStars } from "@/lib/useStars";
import { StarIcon } from "./Stars";

type Props<Item extends Pick> = { title: string; list: readonly Item[]; storageKey: string; icon: (item: Item) => ReactNode };

/** Oyundan önce görünüş seçimi. Kilitliler bütün oyunlardan toplanan yıldızla açılır. */
export function Picker<Item extends Pick>({ title, list, storageKey, icon }: Props<Item>) {
  const { total } = useStars();
  const chosen = findPick(list, useStored(storageKey), total);
  return (
    <section aria-label={title} className="picker">
      <h2>
        {title}: <span>{chosen.name}</span>
      </h2>
      <ul>
        {list.map((item) => {
          const locked = item.stars > total;
          return (
            <li key={item.id}>
              <button type="button" aria-pressed={item.id === chosen.id} disabled={locked} onClick={() => writeStored(storageKey, item.id)}>
                {icon(item)}
                <span className="sr-only">{item.name}</span>
                {locked && (
                  <span className="picker-price">
                    <StarIcon className="size-3.5" />
                    {item.stars}
                    <span className="sr-only">yıldızla açılır</span>
                  </span>
                )}
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
