"use client";

import { type CSSProperties, useEffect, useRef, useState } from "react";
import { GAME } from "@/lib/config";
import type { DailySolve } from "@/lib/cube";
import { cubeStatus, moveRuns, movesLabel } from "@/lib/progress";
import { ANSWER_TIERS, TIERS } from "@/lib/tiers";
import type { Prompt, PromptResult } from "@/lib/types";
import { Cube3D } from "./Cube3D";
import { Header } from "./Header";
import { SevenSegment } from "./SevenSegment";
import { SolveProgress } from "./SolveProgress";
import { type Led, Stackmat } from "./Stackmat";
import { Sticker } from "./TierBadge";
import { useCountdown } from "./useCountdown";
import { useVisibleViewport } from "./useVisibleViewport";

export type PlayPhase = "inspection" | "answering" | "flash";

interface Props {
  prompt: Prompt;
  index: number;
  /** All prompts in the dive, extra attempts included. */
  total: number;
  phase: PlayPhase;
  /** performance.now() when the current phase started */
  phaseStart: number;
  misses: string[];
  /** The last rejected input had already been tried. */
  repeat: boolean;
  results: PromptResult[];
  onBegin: (at: number) => void;
  /** Returns true if the answer was accepted. */
  onAnswer: (input: string) => boolean;
  onTimeout: (at: number) => void;
  onNext: () => void;
  onHelp: () => void;
  /** Today's cube, and how many of its solution moves the results have played so far. */
  solve: DailySolve;
  done: number;
}

/** Timer-style clock: 0:24.37 */
function clock(ms: number): string {
  const cs = Math.ceil(ms / 10);
  const s = Math.floor(cs / 100);
  const c = cs % 100;
  return `0:${String(s).padStart(2, "0")}.${String(c).padStart(2, "0")}`;
}

/** Below this visible height (a phone with the keyboard open) the screen drops the header and tightens up. */
const COMPACT_BELOW = 560;

const SHAKE: Keyframe[] = [0, -7, 6, -4, 2, 0].map((x) => ({ transform: `translateX(${x}px)` }));

export function PlayScreen(props: Props) {
  const {
    prompt,
    index,
    total,
    phase,
    phaseStart,
    misses,
    repeat,
    results,
    onBegin,
    onAnswer,
    onTimeout,
    onNext,
    onHelp,
    solve,
    done,
  } = props;
  const inputRef = useRef<HTMLInputElement>(null);
  const displayRef = useRef<HTMLLabelElement>(null);
  const [value, setValue] = useState("");

  // The input stays mounted across prompts (so the phone keyboard stays open);
  // clear it whenever the prompt changes.
  const [valueFor, setValueFor] = useState(index);
  if (valueFor !== index) {
    setValueFor(index);
    setValue("");
  }

  const isExtra = prompt.kind === "closest";
  const inspecting = phase === "inspection";
  const answering = phase === "answering";
  const flashing = phase === "flash";
  const result = flashing ? results[index] : undefined;

  // How many moves the cube has turned so far: it runs behind `done` while it turns for
  // the latest answer, and the result appears once it stops.
  const [applied, setApplied] = useState(done);
  const shown = flashing && applied >= done;

  // The moves every answer played. The latest answer's take its tier's colour only once
  // the result is out, so the bar doesn't give the result away.
  const runs = moveRuns(solve, results).map((run, i) => ({
    ...run,
    color: i === index && !shown ? "var(--color-fg)" : TIERS[results[i].tier].color,
  }));

  const left = useCountdown(phaseStart, inspecting ? GAME.inspectionMs : GAME.answerMs, inspecting || answering, () =>
    inspecting ? onBegin(performance.now()) : onTimeout(performance.now()),
  );

  useEffect(() => {
    if (inspecting || answering) inputRef.current?.focus();
  }, [inspecting, answering]);

  // The screen fills exactly what the player can see, so the timer sits at the
  // bottom of the screen, or right above the keyboard when it is open.
  const view = useVisibleViewport();
  const compact = view.height > 0 && view.height < COMPACT_BELOW;
  const frame: CSSProperties =
    view.height > 0
      ? { height: view.height, transform: view.top ? `translateY(${view.top}px)` : undefined }
      : { height: "100dvh" };
  // The timer takes at most about a third of the height, so the prompt always fits above it.
  const timerWidth = view.height > 0 ? `${Math.round(view.height * 0.7)}px` : "100%";

  // Keep the keyboard up for the whole round: a tap anywhere on the screen
  // (outside the input) neither takes the focus away nor leaves it elsewhere.
  const keepFocus = (e: React.MouseEvent) => {
    if (e.target !== inputRef.current) e.preventDefault();
  };
  const refocus = () => {
    if (document.activeElement !== inputRef.current) inputRef.current?.focus();
  };

  const shake = () => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    displayRef.current?.animate(SHAKE, { duration: 360, easing: "ease-in-out" });
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (inspecting) {
      onBegin(performance.now());
      return;
    }
    // During the flash, Enter is handled by the game (next prompt).
    if (!answering) return;
    const input = value.trim();
    if (!input) return;
    if (onAnswer(input)) {
      setValue("");
    } else {
      if (!isExtra) setValue("");
      shake();
    }
  };

  const change = (raw: string) => {
    if (flashing) return;
    if (inspecting) onBegin(performance.now());
    setValue(isExtra ? raw.replace(/[^\d.,\s]/g, "") : raw);
  };

  // Timer per phase
  let timerValue: string;
  let timerColor: string;
  let timerLabel: string;
  let progress: number;
  let led: Led;
  if (inspecting) {
    timerValue = String(Math.max(1, Math.ceil(left / 1000)));
    timerColor = "var(--color-amber)";
    timerLabel = "Inspect";
    progress = left / GAME.inspectionMs;
    led = "amber";
  } else if (answering) {
    const hurry = left <= 5_000;
    timerValue = clock(left);
    timerColor = hurry ? "var(--color-tier-wr)" : "var(--color-fg)";
    timerLabel = "Answer";
    progress = left / GAME.answerMs;
    led = hurry ? "red" : "green";
  } else {
    const remaining = GAME.answerMs - (result?.msUsed ?? GAME.answerMs);
    timerValue = clock(remaining);
    timerColor = !result ? "var(--color-faint)" : shown ? TIERS[result.tier].color : "var(--color-fg)";
    timerLabel = "Stop";
    progress = remaining / GAME.answerMs;
    led = "off";
  }

  const attempts = GAME.attempts;
  const feedbackHeight = compact ? "h-12" : "h-14";
  const tier = result && shown ? TIERS[result.tier] : undefined;

  return (
    <div className="fixed inset-x-0 top-0 overflow-hidden" style={frame} onMouseDown={keepFocus} onClick={refocus}>
      <div className="mx-auto flex h-full w-full max-w-md flex-col overflow-y-auto px-5 pb-3">
        {compact ? <div className="h-3 shrink-0" /> : <Header onHelp={onHelp} />}
        <div className="flex shrink-0 items-center justify-between pt-1">
          <div className="flex items-center gap-1.5" aria-label={`Prompt ${index + 1} of ${total}`}>
            {Array.from({ length: total }, (_, i) => (
              <span key={i} className="flex items-center gap-1.5">
                {i === attempts && <span className="font-mono text-xs text-faint">+</span>}
                <Sticker
                  tier={results[i]?.tier}
                  state={
                    i < results.length && (i !== index || !flashing || shown)
                      ? "done"
                      : i === index
                        ? "current"
                        : "todo"
                  }
                  className="size-5"
                />
              </span>
            ))}
          </div>
          <span className="font-mono text-xs text-muted tabular-nums">
            {isExtra ? `Extra ${index - attempts + 1}/${GAME.extras}` : `Attempt ${index + 1}/${attempts}`}
          </span>
        </div>

        {/* With the keyboard up (compact) height is short, so the cube sits beside the prompt;
            otherwise it fills the space between the prompt and the timer. The prompt keeps room
            for its usual number of lines, so the cube doesn't change size from one prompt to the next. */}
        <div className={compact ? "mt-3 flex shrink-0 items-stretch gap-2" : "contents"}>
          <div key={prompt.id} className={"animate-rise space-y-2 " + (compact ? "min-w-0 flex-1" : "mt-5 shrink-0")}>
            <div className="font-mono text-[11px] tracking-[0.22em] text-amber uppercase">
              {isExtra ? `Extra · ${prompt.category}` : prompt.category}
            </div>
            <h1
              className={
                "leading-[1.15] font-semibold text-balance " + (compact ? "text-[20px]" : "min-h-[3.45em] text-[26px]")
              }
            >
              {prompt.text}
            </h1>
          </div>

          <Cube3D
            solve={solve}
            done={done}
            onProgress={setApplied}
            className={compact ? "min-h-[136px] w-[44%] shrink-0" : "min-h-0 flex-1 pt-3 pb-1"}
          />
        </div>
        {compact && <div className="min-h-0 flex-1" />}

        {/* The cube's progress, feedback and the timer hug the bottom edge, where the thumbs and
            the keyboard are. Progress and feedback are always the same height (misses, the hint,
            or the result), so the cube above never jumps in size while it turns. With the keyboard
            up there is room for the bar only: where the cube stands is said with the result. */}
        <div className="flex shrink-0 flex-col">
          <SolveProgress
            solve={solve}
            runs={runs}
            applied={applied}
            label={compact ? undefined : cubeStatus(solve, applied)}
          />
          {flashing ? (
            <button
              type="button"
              onClick={onNext}
              disabled={!shown}
              aria-live="polite"
              className={"mt-1.5 block w-full text-left " + feedbackHeight}
            >
              {shown && result && tier && (
                <span className="animate-pop flex h-full flex-col justify-center">
                  <span className="flex items-baseline gap-3">
                    <span className="shrink-0 font-mono text-2xl font-bold" style={{ color: tier.color }}>
                      {tier.label}
                    </span>
                    <span className="min-w-0 flex-1 truncate text-lg font-semibold">
                      {result.display ?? "Time's up"}
                      {isExtra && result.display !== null && (
                        <span className="ml-2 font-mono text-[11px] font-normal text-faint">your guess</span>
                      )}
                    </span>
                    <span className="shrink-0 font-mono text-xs text-faint">next ↵</span>
                  </span>
                  {/* What the answer was worth on the cube. */}
                  <span className="flex h-4 items-center justify-between gap-3 font-mono text-[11px] leading-4">
                    <span className="shrink-0">
                      <span style={{ color: tier.color }}>{movesLabel(runs[index])}</span>
                      {compact && <span className="text-muted"> · {cubeStatus(solve, done)}</span>}
                    </span>
                    {result.corrected && result.input && (
                      <span className="min-w-0 truncate text-faint">you typed “{result.input}”</span>
                    )}
                  </span>
                </span>
              )}
            </button>
          ) : (
            <div className={"mt-1.5 flex flex-col justify-end gap-1.5 " + feedbackHeight}>
              {isExtra ? (
                <ul className="flex h-6 items-center gap-x-3 overflow-hidden font-mono text-[11px] whitespace-nowrap">
                  {ANSWER_TIERS.map((t) => (
                    <li key={t}>
                      <span style={{ color: TIERS[t].color }}>{TIERS[t].label}</span>{" "}
                      <span className="text-faint">{prompt.bands[t] === 0 ? "exact" : `±${prompt.bands[t]}`}</span>
                    </li>
                  ))}
                </ul>
              ) : (
                // One row, newest first; older misses slide off to the right.
                <ul className="flex h-6 items-center gap-1.5 overflow-hidden">
                  {misses
                    .map((m, i) => ({ m, i }))
                    .reverse()
                    .map(({ m, i }) => (
                      <li
                        key={i}
                        className="shrink-0 rounded-md border border-line px-2 py-0.5 font-mono text-xs text-faint line-through"
                      >
                        {m}
                      </li>
                    ))}
                </ul>
              )}
              <p className="h-4 truncate font-mono text-xs leading-4" aria-live="polite">
                {misses.length > 0 ? (
                  <span key={`${misses.length}-${repeat}`} style={{ color: "var(--color-tier-wr)" }}>
                    {repeat ? "Already tried that one" : "Not on the list — try another"}
                  </span>
                ) : (
                  <span className="text-faint">
                    {inspecting
                      ? "Inspection · start typing or press Enter"
                      : isExtra
                        ? "One guess · the closer, the better"
                        : "Enter to submit · rarer is better"}
                  </span>
                )}
              </p>
            </div>
          )}
          <form
            onSubmit={submit}
            className="mt-3 self-center"
            style={{ width: `clamp(15.5rem, ${timerWidth}, calc(100% + 1rem))` }}
          >
            <Stackmat
              led={led}
              ready={inspecting}
              display={
                <label
                  ref={displayRef}
                  className="lcd-well flex h-full cursor-text flex-col rounded-[10px] border border-black/70 px-[5%] pt-[3%] pb-[4%]"
                >
                  <span className="flex items-center justify-between gap-2">
                    <span className="font-mono text-[9px] tracking-[0.2em] text-muted uppercase">{timerLabel}</span>
                    <span role="timer" aria-label={`${Math.ceil(left / 1000)} seconds left`}>
                      <SevenSegment value={timerValue} color={timerColor} className="h-6 w-auto sm:h-7" />
                    </span>
                  </span>
                  <span className="relative mt-auto block border-b border-white/10">
                    <input
                      ref={inputRef}
                      value={flashing ? "" : value}
                      onChange={(e) => change(e.target.value)}
                      placeholder={
                        flashing ? "" : inspecting ? "Start typing…" : isExtra ? "Your guess" : "Your answer"
                      }
                      aria-label={isExtra ? "Your guess" : "Your answer"}
                      inputMode={isExtra ? "decimal" : "text"}
                      autoComplete="off"
                      autoCorrect="off"
                      autoCapitalize="off"
                      spellCheck={false}
                      enterKeyHint="go"
                      className={
                        "w-full bg-transparent py-1 font-mono text-base text-fg outline-none placeholder:text-faint " +
                        (flashing ? "caret-transparent" : "caret-amber")
                      }
                    />
                    {flashing && result && (
                      <span
                        className="pointer-events-none absolute inset-0 truncate py-1 font-mono text-base"
                        style={{ color: tier?.color ?? "var(--color-fg)" }}
                      >
                        {result?.display ?? "Time's up"}
                      </span>
                    )}
                  </span>
                  <span className="mt-1.5 block h-[3px] overflow-hidden rounded-full bg-white/5">
                    <span
                      className="block h-full rounded-full"
                      style={{ width: `${Math.max(0, Math.min(1, progress)) * 100}%`, background: timerColor }}
                    />
                  </span>
                </label>
              }
              button={
                <button
                  type="submit"
                  aria-label="Submit answer"
                  disabled={flashing}
                  className="grid size-8 place-items-center rounded-full border border-black/70 bg-[#353a43] font-mono text-sm text-fg/80 shadow-[inset_0_1px_0_rgb(255_255_255/0.12)] transition-transform active:scale-90 disabled:opacity-40"
                >
                  ↵
                </button>
              }
            />
          </form>
        </div>
      </div>
    </div>
  );
}
