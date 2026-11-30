"use client";

import { useEffect, useState } from "react";
import { formatCountdown, msUntilNextDive } from "@/lib/daily";
import {
  MAX_POINTS_PER_PROMPT,
  formatSolveTime,
  pointsToSeconds,
  solveLabel,
  solveTier,
  totalPoints,
} from "@/lib/scoring";
import { buildShareText } from "@/lib/share";
import { TIER_ORDER, TIERS } from "@/lib/tiers";
import type { Dive, Prompt, PromptResult } from "@/lib/types";
import { Sticker, TierBadge } from "./TierBadge";
import { TimerPanel } from "./TimerPanel";

interface Props {
  dive: Dive;
  results: PromptResult[];
  /** Development-only: clear today's result and play again. */
  onReplay?: () => void;
}

export function ResultsScreen({ dive, results, onReplay }: Props) {
  const points = totalPoints(results);
  const seconds = pointsToSeconds(points);
  const color = TIERS[solveTier(seconds)].color;
  const shareText = buildShareText(dive.number, results);
  const maxPoints = dive.prompts.length * MAX_POINTS_PER_PROMPT;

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
      <div className="space-y-3">
        <TimerPanel
          label="Final time"
          right={`Dive #${dive.number}`}
          value={seconds === null ? "dnF" : formatSolveTime(seconds)}
          color={color}
          size="lg"
          ariaLabel={`Final time ${formatSolveTime(seconds)}`}
        />
        <div className="flex items-baseline justify-between px-1">
          <span className="text-lg font-semibold" style={{ color }}>
            {solveLabel(seconds)}
          </span>
          <span className="font-mono text-sm text-muted tabular-nums">
            {points} / {maxPoints} pts
          </span>
        </div>
      </div>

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
      </section>

      <section className="space-y-2">
        <h2 className="px-1 font-mono text-[10px] tracking-[0.22em] text-muted uppercase">Breakdown</h2>
        <ol className="space-y-2">
          {dive.prompts.map((prompt, i) => (
            <BreakdownRow key={prompt.id} prompt={prompt} result={results[i]} />
          ))}
        </ol>
      </section>

      <p className="text-center font-mono text-xs text-muted">
        Next dive in{" "}
        <span className="text-fg tabular-nums">{formatCountdown(msUntilNextDive(new Date(now)))}</span>
      </p>

      {onReplay && (
        <button
          type="button"
          onClick={onReplay}
          className="mx-auto rounded-lg border border-dashed border-line px-3 py-1.5 font-mono text-[11px] text-faint hover:text-muted"
        >
          Replay today (dev only)
        </button>
      )}
    </div>
  );
}

function BreakdownRow({ prompt, result }: { prompt: Prompt; result?: PromptResult }) {
  const tier = result?.tier ?? "dnf";
  return (
    <li className="rounded-xl border border-line bg-panel p-3">
      <div className="flex items-start gap-3">
        <Sticker tier={tier} className="mt-1 size-3.5 shrink-0" />
        <div className="min-w-0 flex-1">
          <div className="font-mono text-[10px] tracking-[0.2em] text-faint uppercase">{prompt.category}</div>
          <div className="text-sm text-muted">{prompt.text}</div>
          <div className="mt-1 text-[15px] font-semibold">
            {result?.display ?? <span className="text-faint">No answer</span>}
          </div>
        </div>
        <div className="flex flex-col items-end gap-1">
          <TierBadge tier={tier} />
          <span className="font-mono text-[11px] text-faint tabular-nums">+{result?.points ?? 0}</span>
        </div>
      </div>
      <details className="group mt-2">
        <summary className="cursor-pointer list-none font-mono text-[11px] text-faint select-none hover:text-muted">
          <span className="inline-block transition-transform group-open:rotate-90">▸</span> Answer board
        </summary>
        <AnswerBoard prompt={prompt} highlight={result?.answerId ?? null} />
      </details>
    </li>
  );
}

const PER_TIER = 6;

function AnswerBoard({ prompt, highlight }: { prompt: Prompt; highlight: string | null }) {
  return (
    <ul className="mt-2 space-y-1.5">
      {TIER_ORDER.filter((t) => t !== "dnf").map((tier) => {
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
