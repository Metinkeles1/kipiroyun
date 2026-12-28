"use client";

import { useEffect, useState } from "react";
import { useGameShell } from "@/components/GameShell";
import { HeroIcon } from "@/components/HeroIcon";
import { Playing, SessionBoard } from "@/components/SessionBoard";
import type { DayKey } from "@/lib/day";
import { progressKey } from "@/lib/level";
import { readStored, writeStored } from "@/lib/storage";
import { toColor } from "./gloss";
import { shades, zoneOf, zones, type Order } from "./orders";
import { Session, hintFor, type SessionStatus } from "./session";
import { steps, toppings, type Tool } from "./shelf";

const SLUG = "slime-atolyesi";
const JARS_KEY = `${SLUG}:jars`;

export default function Game() {
  return <Playing>{(day) => <Board day={day} />}</Playing>;
}

function Board({ day }: { day: DayKey }) {
  const { levels } = useGameShell();
  const [session] = useState(() => new Session(day, readStored(progressKey(SLUG, day)), readStored(JARS_KEY), levels.length + 1));
  useEffect(() => session.subscribe(() => writeStored(JARS_KEY, session.jars)), [session]);

  return (
    <SessionBoard
      slug={SLUG}
      session={session}
      drag
      resultDelay={2600}
      label="Cam kaptaki slime"
      load={async () => {
        const { createGame } = await import("./scene");
        return (parent) => createGame(parent, session);
      }}
      overlay={(status) => <OrderCard order={session.order} status={status} />}
      dock={(status) => <Dock session={session} status={status} />}
      controls={({ mode, enough, done }) => (
        <>
          <button type="button" className="button-quiet" onClick={() => session.setMode(mode === "free" ? "order" : "free")}>
            {mode === "free" ? "Siparişe dön" : "Serbest"}
          </button>
          <button type="button" className="button-quiet" onClick={() => session.restart()} disabled={!enough && !done}>
            Baştan
          </button>
        </>
      )}
      message={(status) => hintFor(status, session.order)}
    />
  );
}

const Check = ({ met }: { met: boolean }) => (met ? <span aria-label="tamam">✓</span> : null);

/** Müşterinin istediği slime ve kıvam çubuğu */
function OrderCard({ order, status: { mode, checks, firm } }: { order: Order; status: SessionStatus }) {
  const { hero, shade, zone, topping, foam } = order;
  const { low, high, name } = zones[zone];
  const free = mode === "free";
  const wish = topping === null ? null : toppings[topping];
  return (
    <section aria-label={free ? "Kıvam" : `${hero.name} slime istiyor`} className="slime-order" data-free={free || undefined}>
      {!free && <HeroIcon hero={hero} className="size-16" />}
      <div>
        {free ? (
          <p className="font-extrabold leading-tight">Slime’ın {zones[zoneOf(firm)].name}</p>
        ) : (
          <ul className="slime-wishes">
            <li className="slime-wish" data-met={checks.color || undefined}>
              <span style={{ background: `rgb(${toColor(shades[shade].pigment).map(Math.round).join(" ")})` }} />
              {shades[shade].name} <Check met={checks.color} />
            </li>
            <li className="slime-wish" data-met={checks.firm || undefined}>
              {name} <Check met={checks.firm} />
            </li>
            {foam && (
              <li className="slime-wish" data-met={checks.foam || undefined}>
                köpüklü <Check met={checks.foam} />
              </li>
            )}
            {wish && (
              <li className="slime-wish" data-met={checks.topping || undefined}>
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <path d={wish.d} fill={wish.colors[0]} stroke="#23285c" strokeWidth="1" />
                </svg>
                {wish.name.toLocaleLowerCase("tr")} <Check met={checks.topping} />
              </li>
            )}
          </ul>
        )}
        <div className="slime-gauge-bar" aria-hidden="true">
          {!free && <span className="slime-gauge-zone" data-met={checks.firm || undefined} style={{ left: `${low * 100}%`, width: `${(high - low) * 100}%` }} />}
          <span className="slime-gauge-mark" style={{ left: `${firm * 100}%` }} />
        </div>
      </div>
    </section>
  );
}

function Dock({ session, status: { mode, step, enough, done, checks } }: { session: Session; status: SessionStatus }) {
  const free = mode === "free";
  const ready = free ? enough : Object.values(checks).every(Boolean);
  return (
    <div className="slime-dock">
      <div role="group" aria-label="Yapım adımları" className="slime-steps">
        {steps.map(({ name }, index) => (
          <button key={name} type="button" className="slime-step" aria-pressed={index === step} onClick={() => session.pickStep(index)}>
            {index + 1}. {name}
          </button>
        ))}
        <button type="button" className="slime-step slime-deliver" data-ready={ready || undefined} disabled={!enough || done} onClick={() => (free ? session.shelve() : session.finish())}>
          {free ? "Rafa koy" : "Teslim et"}
        </button>
      </div>
      <div role="group" aria-label="Malzemeler" className="slime-tools">
        {steps[step].tools.map((tool) => (
          <ToolButton key={tool.id} tool={tool} lock={session.lockOf(tool.id)} session={session} />
        ))}
      </div>
    </div>
  );
}

/** Tutulup kabın üstüne sürüklenir; kısa dokunuş ve klavye kendiliğinden döker. */
function ToolButton({ tool: { id, name, shapes }, lock, session }: { tool: Tool; lock: number | null; session: Session }) {
  return (
    <button
      type="button"
      className="slime-tool"
      aria-disabled={lock !== null}
      aria-label={lock === null ? name : `${name}, ${lock}. bölümde açılır`}
      onContextMenu={(event) => event.preventDefault()}
      onPointerDown={(event) => event.button === 0 && session.take(id, event.clientX, event.clientY, event.pointerId)}
      onClick={(event) => event.detail === 0 && session.auto(id)}
    >
      <svg viewBox="-1 -1 42 62" aria-hidden="true">
        {shapes.map(({ d, fill }, i) => (
          <path key={i} d={d} fill={fill} />
        ))}
      </svg>
      {lock === null ? name : `${lock}. bölüm`}
    </button>
  );
}
