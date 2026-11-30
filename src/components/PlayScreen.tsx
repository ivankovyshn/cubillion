"use client";

import { useEffect, useRef, useState } from "react";
import { GAME } from "@/lib/config";
import { TIERS } from "@/lib/tiers";
import type { Prompt, PromptResult } from "@/lib/types";
import { Sticker } from "./TierBadge";
import { TimerPanel } from "./TimerPanel";
import { useCountdown } from "./useCountdown";

export type PlayPhase = "inspection" | "answering" | "flash";

interface Props {
  prompt: Prompt;
  index: number;
  total: number;
  phase: PlayPhase;
  /** performance.now() when the current phase started */
  phaseStart: number;
  misses: string[];
  results: PromptResult[];
  onBegin: (at: number) => void;
  /** Returns true if the answer was accepted. */
  onAnswer: (input: string) => boolean;
  onTimeout: (at: number) => void;
  onNext: () => void;
}

/** Stackmat-style clock: 0:24.37 */
function clock(ms: number): string {
  const cs = Math.ceil(ms / 10);
  const s = Math.floor(cs / 100);
  const c = cs % 100;
  return `0:${String(s).padStart(2, "0")}.${String(c).padStart(2, "0")}`;
}

const SHAKE: Keyframe[] = [0, -7, 6, -4, 2, 0].map((x) => ({ transform: `translateX(${x}px)` }));

export function PlayScreen(props: Props) {
  const { prompt, index, total, phase, phaseStart, misses, results, onBegin, onAnswer, onTimeout, onNext } =
    props;
  const inputRef = useRef<HTMLInputElement>(null);
  const fieldRef = useRef<HTMLDivElement>(null);
  const [value, setValue] = useState("");

  const inspecting = phase === "inspection";
  const answering = phase === "answering";
  const flashing = phase === "flash";
  const result = flashing ? results[index] : undefined;

  const left = useCountdown(
    phaseStart,
    inspecting ? GAME.inspectionMs : GAME.answerMs,
    inspecting || answering,
    () => (inspecting ? onBegin(performance.now()) : onTimeout(performance.now())),
  );

  useEffect(() => {
    if (inspecting || answering) inputRef.current?.focus();
  }, [inspecting, answering]);

  const shake = () => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    fieldRef.current?.animate(SHAKE, { duration: 360, easing: "ease-in-out" });
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (inspecting) {
      onBegin(performance.now());
      return;
    }
    if (!answering) return;
    const input = value.trim();
    if (!input) return;
    setValue("");
    if (!onAnswer(input)) shake();
  };

  // Timer display per phase
  let timerValue: string;
  let timerColor: string;
  let timerLabel: string;
  let progress: number;
  if (inspecting) {
    timerValue = String(Math.max(1, Math.ceil(left / 1000)));
    timerColor = "var(--color-amber)";
    timerLabel = "Inspection";
    progress = left / GAME.inspectionMs;
  } else if (answering) {
    timerValue = clock(left);
    timerColor = left <= 5_000 ? "var(--color-tier-wr)" : "var(--color-fg)";
    timerLabel = "Answer";
    progress = left / GAME.answerMs;
  } else {
    const remaining = GAME.answerMs - (result?.msUsed ?? GAME.answerMs);
    timerValue = clock(remaining);
    timerColor = result ? TIERS[result.tier].color : "var(--color-faint)";
    timerLabel = "Stopped";
    progress = remaining / GAME.answerMs;
  }

  return (
    <div className="flex flex-1 flex-col gap-5 pt-1">
      <div className="flex items-center justify-between">
        <div className="flex gap-1.5" aria-label={`Prompt ${index + 1} of ${total}`}>
          {Array.from({ length: total }, (_, i) => (
            <Sticker
              key={i}
              tier={results[i]?.tier}
              state={i < results.length ? "done" : i === index ? "current" : "todo"}
              className="size-5"
            />
          ))}
        </div>
        <span className="font-mono text-xs text-muted tabular-nums">
          {index + 1}/{total}
        </span>
      </div>

      <TimerPanel
        label={timerLabel}
        right={inspecting ? "type to start" : `${GAME.answerMs / 1000}s limit`}
        value={timerValue}
        color={timerColor}
        progress={progress}
        ariaLabel={`${Math.ceil(left / 1000)} seconds left`}
      />

      <div key={prompt.id} className="animate-rise space-y-2">
        <div className="font-mono text-[11px] tracking-[0.22em] text-amber uppercase">
          {prompt.category}
        </div>
        <h1 className="text-[26px] leading-[1.15] font-semibold text-balance">{prompt.text}</h1>
      </div>

      {flashing && result ? (
        <button
          type="button"
          onClick={onNext}
          className="animate-pop flex w-full items-center gap-4 rounded-xl border p-4 text-left"
          style={{
            borderColor: `color-mix(in oklab, ${TIERS[result.tier].color} 45%, transparent)`,
            background: `color-mix(in oklab, ${TIERS[result.tier].color} 9%, transparent)`,
          }}
        >
          <span
            className="min-w-20 font-mono text-4xl font-bold"
            style={{ color: TIERS[result.tier].color }}
          >
            {TIERS[result.tier].label}
          </span>
          <span className="min-w-0 flex-1">
            <span className="block truncate text-lg font-semibold">
              {result.display ?? "Time's up"}
            </span>
            <span className="block font-mono text-xs text-muted">
              {result.points > 0 ? `+${result.points} pts` : "0 pts"}
            </span>
          </span>
          <span className="font-mono text-xs text-faint">next ↵</span>
        </button>
      ) : (
        <form onSubmit={submit} className="space-y-3">
          <div ref={fieldRef} className="flex gap-2">
            <input
              ref={inputRef}
              value={value}
              onChange={(e) => {
                if (inspecting) onBegin(performance.now());
                setValue(e.target.value);
              }}
              placeholder={inspecting ? "Start typing to begin…" : "Type your answer"}
              aria-label="Your answer"
              autoComplete="off"
              autoCorrect="off"
              autoCapitalize="off"
              spellCheck={false}
              enterKeyHint="go"
              className="min-w-0 flex-1 rounded-xl border border-line bg-raised px-4 py-3.5 text-lg outline-none placeholder:text-faint focus:border-faint"
            />
            <button
              type="submit"
              aria-label="Submit answer"
              className="rounded-xl border border-line bg-raised px-4 font-mono text-lg text-muted transition-colors hover:text-fg"
            >
              ↵
            </button>
          </div>
          <p className="min-h-4 font-mono text-xs" aria-live="polite">
            {misses.length > 0 ? (
              <span style={{ color: "var(--color-tier-wr)" }}>Not on the list — try another</span>
            ) : (
              <span className="text-faint">
                {inspecting ? "Inspection · start typing or press Enter" : "Enter to submit · rarer is faster"}
              </span>
            )}
          </p>
          {misses.length > 0 && (
            <ul className="flex flex-wrap gap-1.5">
              {misses.map((m, i) => (
                <li
                  key={i}
                  className="rounded-md border border-line px-2 py-0.5 font-mono text-xs text-faint line-through"
                >
                  {m}
                </li>
              ))}
            </ul>
          )}
        </form>
      )}
    </div>
  );
}
