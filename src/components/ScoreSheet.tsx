"use client";

import type { ReactNode } from "react";
import { GAME, SCORE_SHEET } from "@/lib/config";
import { formatSheetDate } from "@/lib/daily";
import type { Player } from "@/lib/storage";
import { TIERS } from "@/lib/tiers";
import type { Dive, Prompt, PromptResult } from "@/lib/types";

// A paper score sheet, laid out like the ones used at WCA competitions:
// printed fields in the header, results filled in by the judge in coloured pen.

interface Props {
  dive: Dive;
  prompts: Prompt[];
  results: PromptResult[];
  player: Player;
  onRename: (name: string) => void;
}

const ROW = "grid grid-cols-[2.6rem_minmax(0,1fr)_2.4rem_2.4rem]";
const BOX = "border-[1.5px] border-print divide-x-[1.5px] divide-print";

const initialsOf = (name: string) =>
  name
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0].toUpperCase())
    .join("");

export function ScoreSheet({ dive, prompts, results, player, onRename }: Props) {
  const initials = initialsOf(player.name);
  const limit = `0:${String(GAME.answerMs / 1000).padStart(2, "0")}.00`;

  return (
    <section aria-label="Score sheet" className="paper rounded-[3px] px-4 pt-4 pb-5 text-print">
      <h2 className="text-center text-[13px] font-medium">
        Cubillion <span className="text-print/60">· {formatSheetDate(dive.dateKey)}</span>
      </h2>

      <div className="mt-4 grid grid-cols-[minmax(0,1fr)_3.25rem_3.25rem]">
        <Label>Event</Label>
        <Label center>Round</Label>
        <Label center>Group</Label>
      </div>
      <div className={`grid h-10 grid-cols-[minmax(0,1fr)_3.25rem_3.25rem] ${BOX}`}>
        <Printed>{SCORE_SHEET.event}</Printed>
        <Printed center>{dive.number}</Printed>
        <Printed center>{SCORE_SHEET.group}</Printed>
      </div>

      <div className="mt-2.5 grid grid-cols-[3.5rem_minmax(0,1fr)]">
        <Label>ID</Label>
        <Label>Name</Label>
      </div>
      <div className={`grid h-10 grid-cols-[3.5rem_minmax(0,1fr)] ${BOX}`}>
        <Printed center>{player.id}</Printed>
        <input
          value={player.name}
          onChange={(e) => onRename(e.target.value.slice(0, 32))}
          placeholder="Tap to sign your name"
          aria-label="Your name"
          autoComplete="off"
          spellCheck={false}
          className="min-w-0 bg-transparent px-2.5 text-base font-medium text-print caret-pen outline-none placeholder:font-normal placeholder:text-print/35"
        />
      </div>

      <div className={`mt-6 pl-5 ${ROW}`}>
        <Label center>Scr</Label>
        <Label center>Result</Label>
        <Label center>Judge</Label>
        <Label center>Comp</Label>
      </div>
      <ol className="space-y-2">
        {prompts.slice(0, GAME.attempts).map((prompt, i) => (
          <AttemptRow key={prompt.id} n={String(i + 1)} prompt={prompt} result={results[i]} initials={initials} />
        ))}
      </ol>

      <div className="mt-4 pl-5">
        <Label>Extra attempts</Label>
      </div>
      <ol className="space-y-2">
        {prompts.slice(GAME.attempts).map((prompt, i) => (
          <AttemptRow
            key={prompt.id}
            n={`E${i + 1}`}
            prompt={prompt}
            result={results[GAME.attempts + i]}
            initials={initials}
          />
        ))}
      </ol>

      <div className="mt-4 flex justify-between pl-5 text-[11px] text-print/80">
        <span>Cut off: —</span>
        <span>Time limit: {limit}</span>
      </div>
    </section>
  );
}

function AttemptRow({
  n,
  prompt,
  result,
  initials,
}: {
  n: string;
  prompt: Prompt;
  result?: PromptResult;
  initials: string;
}) {
  const tier = result ? TIERS[result.tier] : undefined;
  return (
    <li className="flex items-center">
      <span className={"w-5 shrink-0 font-bold " + (n.length > 1 ? "text-[12px]" : "text-[15px]")}>{n}</span>
      <div className={`h-11 flex-1 ${ROW} ${BOX}`}>
        <Printed center small title={prompt.category}>
          {prompt.code}
        </Printed>
        <div className="flex min-w-0 items-center gap-2 px-2">
          {tier && (
            <>
              <Ink className="text-[17px] font-bold" color={tier.pen}>
                {tier.label}
              </Ink>
              {result?.display && (
                <Ink className="ml-auto min-w-0 truncate text-[14px] font-medium">{result.display}</Ink>
              )}
            </>
          )}
        </div>
        <div className="grid place-items-center">
          {result && <Ink className="text-[13px] font-semibold">{SCORE_SHEET.judge}</Ink>}
        </div>
        <div className="grid place-items-center">
          {result && initials && <Ink className="text-[13px] font-semibold">{initials}</Ink>}
        </div>
      </div>
    </li>
  );
}

function Label({ children, center = false }: { children: ReactNode; center?: boolean }) {
  return <span className={`text-[10px] font-medium text-print/75 ${center ? "text-center" : ""}`}>{children}</span>;
}

function Printed({
  children,
  center = false,
  small = false,
  title,
}: {
  children: ReactNode;
  center?: boolean;
  small?: boolean;
  title?: string;
}) {
  return (
    <span
      title={title}
      className={
        "flex min-w-0 items-center truncate px-2.5 font-mono tracking-wide " +
        (center ? "justify-center px-0 " : "") +
        (small ? "text-[11px] font-bold" : "text-[13px] font-semibold")
      }
    >
      {children}
    </span>
  );
}

/** Filled in by the judge: upright letters in pen colours, apart from the printed mono fields. */
function Ink({ children, className = "", color }: { children: ReactNode; className?: string; color?: string }) {
  return (
    <span className={`font-sans leading-none ${className}`} style={{ color: color ?? "var(--color-pen)" }}>
      {children}
    </span>
  );
}
