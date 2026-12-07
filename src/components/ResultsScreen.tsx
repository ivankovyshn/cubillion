"use client";

import { useEffect, useState } from "react";
import { formatCountdown, msUntilNextDive } from "@/lib/daily";
import { type MoveRun, moveRuns, movesDone, movesLabel, stepStatus } from "@/lib/progress";
import { buildShareText } from "@/lib/share";
import type { Player } from "@/lib/storage";
import { ANSWER_TIERS, TIERS } from "@/lib/tiers";
import type { ClosestPrompt, Dive, ListPrompt, Prompt, PromptResult } from "@/lib/types";
import { Cube3D } from "./Cube3D";
import { ScoreSheet } from "./ScoreSheet";
import { SolveProgress } from "./SolveProgress";
import { TestNote } from "./TestNote";
import { Sticker, TierBadge } from "./TierBadge";

interface Props {
  dive: Dive;
  prompts: Prompt[];
  results: PromptResult[];
  player: Player;
  onRename: (name: string) => void;
  /** Test mode only: clear today's result and play the same prompts again. */
  onReplay?: () => void;
}

export function ResultsScreen({ dive, prompts, results, player, onRename, onReplay }: Props) {
  const shareText = buildShareText(dive, results);
  const done = movesDone(dive.solve, results);
  const solved = done >= dive.solve.moves.length;
  const runs = moveRuns(dive.solve, results);
  const [copied, setCopied] = useState(false);
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(shareText);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      // Clipboard blocked: the text is still visible above the button to copy by hand.
    }
  };

  return (
    <div className="animate-rise flex flex-col gap-6 pt-1">
      {/* Where today's answers got the cube, and how many moves each of them played. */}
      <section aria-label="Today's cube" className="flex flex-col gap-1">
        <Cube3D solve={dive.solve} done={done} orbit className="h-44 w-full" />
        <SolveProgress
          solve={dive.solve}
          runs={runs.map((run, i) => ({ ...run, color: TIERS[results[i].tier].color }))}
          applied={done}
          label={
            solved ? (
              <span style={{ color: "var(--color-tier-nr)" }}>Solved</span>
            ) : (
              `Unsolved · ${stepStatus(dive.solve, done)}`
            )
          }
        />
      </section>

      <ScoreSheet dive={dive} prompts={prompts} results={results} player={player} onRename={onRename} />

      <section className="space-y-2">
        <pre className="rounded-xl border border-line bg-panel px-3.5 py-3 font-mono text-[13px] leading-relaxed whitespace-pre-wrap">
          {shareText}
        </pre>
        <button
          type="button"
          onClick={copy}
          className="w-full rounded-xl bg-fg py-3.5 font-mono text-sm font-bold tracking-[0.25em] text-ink uppercase transition-transform active:scale-[0.98]"
        >
          {copied ? "Copied ✓" : "Copy result"}
        </button>
        {onReplay && (
          <button
            type="button"
            onClick={onReplay}
            className="w-full rounded-xl border border-amber/60 py-3.5 font-mono text-sm font-bold tracking-[0.25em] text-amber uppercase transition-transform active:scale-[0.98]"
          >
            Play again
          </button>
        )}
      </section>

      {onReplay && <TestNote />}

      <section className="space-y-2">
        <h2 className="px-1 font-mono text-[10px] tracking-[0.22em] text-muted uppercase">Answer boards</h2>
        <ol className="space-y-2">
          {prompts.map((prompt, i) =>
            prompt.kind === "list" ? (
              <ListRow key={prompt.id} n={i + 1} prompt={prompt} result={results[i]} run={runs[i]} />
            ) : (
              <ExtraRow
                key={prompt.id}
                n={i - dive.attempts.length + 1}
                prompt={prompt}
                result={results[i]}
                run={runs[i]}
              />
            ),
          )}
        </ol>
      </section>

      <p className="text-center font-mono text-xs text-muted">
        Next round in{" "}
        <span className="text-fg tabular-nums">{formatCountdown(msUntilNextDive(new Date(now)))}</span>
      </p>
    </div>
  );
}

interface RowProps<P extends Prompt> {
  n: number;
  prompt: P;
  result?: PromptResult;
  /** The cube moves this answer played. */
  run?: MoveRun;
}

function RowHead({ kicker, prompt, result, run }: { kicker: string } & Omit<RowProps<Prompt>, "n">) {
  const tier = result?.tier ?? "dnf";
  return (
    <div className="flex items-start gap-3">
      <Sticker tier={tier} className="mt-1 size-3.5 shrink-0" />
      <div className="min-w-0 flex-1">
        <div className="font-mono text-[10px] tracking-[0.2em] text-faint uppercase">
          {kicker}
          {run && <span className="text-muted"> · {movesLabel(run)}</span>}
        </div>
        <div className="text-sm text-muted">{prompt.text}</div>
      </div>
      <TierBadge tier={tier} />
    </div>
  );
}

function ListRow({ n, prompt, result, run }: RowProps<ListPrompt>) {
  return (
    <li className="rounded-xl border border-line bg-panel p-3">
      <RowHead kicker={`${n} · ${prompt.category}`} prompt={prompt} result={result} run={run} />
      <div className="mt-1 pl-6.5 text-[15px] font-semibold">
        {result?.display ?? <span className="text-faint">No answer</span>}
      </div>
      <details className="group mt-2 pl-6.5">
        <summary className="cursor-pointer list-none font-mono text-[11px] text-faint select-none hover:text-muted">
          <span className="inline-block transition-transform group-open:rotate-90">▸</span> Answer board
        </summary>
        <AnswerBoard prompt={prompt} highlight={result?.answerId ?? null} />
      </details>
    </li>
  );
}

function ExtraRow({ n, prompt, result, run }: RowProps<ClosestPrompt>) {
  const guess = result?.display != null ? Number(result.display) : null;
  const off = guess === null ? null : Math.abs(guess - prompt.answer);
  return (
    <li className="rounded-xl border border-line bg-panel p-3">
      <RowHead kicker={`Extra ${n} · ${prompt.category}`} prompt={prompt} result={result} run={run} />
      <div className="mt-1 pl-6.5 text-[15px] font-semibold">
        Answer: {prompt.answer}
        <span className="font-normal text-muted">
          {guess === null ? " · no guess" : ` · you said ${guess} (${off === 0 ? "exact" : `off by ${off}`})`}
        </span>
      </div>
      {prompt.note && <p className="mt-1 pl-6.5 text-[13px] text-muted">{prompt.note}</p>}
      <ul className="mt-2 flex flex-wrap gap-x-3 gap-y-1 pl-6.5 font-mono text-[11px]">
        {ANSWER_TIERS.map((t) => (
          <li key={t}>
            <span style={{ color: TIERS[t].color }}>{TIERS[t].label}</span>{" "}
            <span className="text-faint">{prompt.bands[t] === 0 ? "exact" : `±${prompt.bands[t]}`}</span>
          </li>
        ))}
      </ul>
    </li>
  );
}

const PER_TIER = 6;

function AnswerBoard({ prompt, highlight }: { prompt: ListPrompt; highlight: string | null }) {
  return (
    <ul className="mt-2 space-y-1.5">
      {ANSWER_TIERS.map((tier) => {
        const answers = prompt.answers.filter((a) => a.tier === tier);
        if (answers.length === 0) return null;
        const shown = answers.slice(0, PER_TIER);
        return (
          <li key={tier} className="flex items-start gap-2">
            <TierBadge tier={tier} />
            <span className="text-[13px] leading-5 text-muted">
              {shown.map((a, i) => (
                <span key={a.id}>
                  {i > 0 && " · "}
                  <span className={a.id === highlight ? "font-semibold text-fg" : undefined}>{a.display}</span>
                </span>
              ))}
              {answers.length > PER_TIER && (
                <span className="text-faint"> +{answers.length - PER_TIER} more</span>
              )}
            </span>
          </li>
        );
      })}
    </ul>
  );
}
