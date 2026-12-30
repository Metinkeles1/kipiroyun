"use client";

import { useEffect, useState } from "react";
import { Picker } from "@/components/Picker";
import { Playing, SessionBoard } from "@/components/SessionBoard";
import type { DayKey } from "@/lib/day";
import { readStored, useStored, writeStored } from "@/lib/storage";
import { REGION_COLORS, provinceOf, provinces } from "../turkiye-haritasi/provinces";
import { MAP_HEIGHT, MAP_WIDTH } from "../turkiye-haritasi/shapes";
import { PASSPORT_KEY, RIDE_KEY, parsePassport, rides, type Ride } from "./looks";
import { toward } from "./rules";
import { Session, about } from "./session";

export default function Game() {
  return <Playing>{(day) => <Board day={day} />}</Playing>;
}

function Board({ day }: { day: DayKey }) {
  const [session] = useState(() => new Session(day, parsePassport(readStored(PASSPORT_KEY))));

  // Damga vurulunca hemen saklanır; oyun yarıda kalsa da silinmez.
  useEffect(() => session.subscribe((event) => event.type === "stamp" && writeStored(PASSPORT_KEY, [...session.stamps])), [session]);

  return (
    <SessionBoard
      slug="turkiye-turu"
      session={session}
      drag
      tall
      resultDelay={300}
      replay={() => session.start()}
      label="Üç boyutlu Türkiye haritası: yollarda giden paket yüklü araba, illerin simgeleri, dağlar ve deniz"
      load={async () => {
        const { prepareGame } = await import("./scene");
        return prepareGame(session);
      }}
      overlay={({ phase }) =>
        phase === "ready" && (
          <section aria-label="Araba seçimi" className="board-overlay stage-menu">
            <Passport />
            <Picker title="Araban" list={rides} storageKey={RIDE_KEY} icon={(ride) => <RideIcon ride={ride} />} />
            <button type="button" className="button w-full shrink-0" onClick={() => session.start()}>
              Yola çık!
            </button>
          </section>
        )
      }
      controls={({ phase }) =>
        phase === "over" && (
          <button type="button" className="button-quiet" onClick={() => session.leave()}>
            Pasaport ve arabalar
          </button>
        )
      }
      hint={({ phase }) => phase === "play" && { move: "side", text: "Basılı tut, istediğin yöne kaydır!", once: true }}
      message={({ phase, last, target }) => (phase === "ready" ? "Arabanı seç, 81 ili gez!" : last ? about(last) : `Yeşil oku izle, paketi ${toward(provinceOf(target).name)} götür!`)}
    />
  );
}

/** Gezilen iller renklenir. */
function Passport() {
  const stamps = new Set(parsePassport(useStored(PASSPORT_KEY)));
  return (
    <section aria-label="Pasaport" className="tour-passport">
      <h2>
        Pasaportun: <span>{stamps.size} / 81 il</span>
      </h2>
      <svg viewBox={`0 0 ${MAP_WIDTH} ${MAP_HEIGHT}`} aria-hidden="true">
        {provinces.map(({ plate, region, d }) => (
          <path key={plate} d={d} fill={stamps.has(plate) ? REGION_COLORS[region] : "#cfe0f5"} />
        ))}
      </svg>
    </section>
  );
}

/** Arabanın küçük resmi */
function RideIcon({ ride }: { ride: Ride }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" stroke="#23285c" strokeWidth="1.200" strokeLinejoin="round">
      <rect x="7" y="2.500" width="9" height="5.500" rx=".8" fill="#d9a066" />
      <path d="M11.500 2.500V8" fill="none" />
      <path d="M5 13.500 7 8h9.500l2.800 5.500Z" fill="#cfefff" />
      <path d="M12 8v5.500" fill="none" />
      <rect x="1.500" y="13" width="21" height="6" rx="2.400" fill={ride.paint} />
      <circle cx="6.500" cy="19" r="2.500" fill="#3a3f52" />
      <circle cx="17.500" cy="19" r="2.500" fill="#3a3f52" />
    </svg>
  );
}
