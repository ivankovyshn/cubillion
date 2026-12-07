"use client";

import { useEffect } from "react";
import { GAME } from "@/lib/config";
import { formatDiveDate } from "@/lib/daily";
import type { Dive } from "@/lib/types";
import { QuickRules } from "./HowToModal";
import { SevenSegment } from "./SevenSegment";
import { TestNote } from "./TestNote";

interface Props {
  dive: Dive;
  answered: number;
  /** Test mode: say so, since these plays don't count. */
  test: boolean;
  onStart: () => void;
  /** Opens How to play: every rule and what the result tiers mean. */
  onHelp: () => void;
}

const resumeLabel = (answered: number) =>
  answered >= GAME.attempts ? `extra attempt ${answered - GAME.attempts + 1}` : `attempt ${answered + 1}`;

export function IntroScreen({ dive, answered, test, onStart, onHelp }: Props) {
  const resuming = answered > 0;

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Enter" && !e.repeat) {
        // Without this the same Enter also submits the answer form that mounts next,
        // which would skip inspection.
        e.preventDefault();
        onStart();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onStart]);

  return (
    <div className="animate-rise flex flex-1 flex-col gap-6 pt-4">
      <section className="lcd-well rounded-3xl border border-line px-4 pt-6 pb-5 text-center">
        <SevenSegment value="CUbILLIOn" color="var(--color-fg)" className="mx-auto h-12 w-auto max-w-full" label="Cubillion" />
        <p className="mt-4 text-[15px] text-muted">
          Daily cubing trivia. <span className="text-fg">Rare answers set records.</span>
        </p>
      </section>

      <div className="space-y-2.5">
        <div className="flex items-center justify-between font-mono text-xs tracking-[0.2em] text-muted uppercase">
          <span>Round #{dive.number}</span>
          <span>{formatDiveDate(dive.dateKey)}</span>
        </div>
        {test && <TestNote />}
      </div>

      {/* Just enough to start; the full rules and the tier table are one tap away. */}
      <div className="space-y-3">
        <QuickRules />
        <button
          type="button"
          onClick={onHelp}
          className="font-mono text-xs text-muted underline decoration-line underline-offset-4 transition-colors hover:text-fg"
        >
          How to play →
        </button>
      </div>

      {/* -mb-5 takes back the page's own bottom padding: this bar brings its own. */}
      <div className="sticky bottom-0 -mx-5 mt-auto -mb-5 bg-gradient-to-t from-ink from-70% to-transparent px-5 pt-6 pb-5">
        <button
          type="button"
          onClick={onStart}
          className="w-full rounded-xl bg-fg py-4 font-mono text-sm font-bold tracking-[0.25em] text-ink uppercase transition-transform active:scale-[0.98]"
        >
          {resuming ? `Resume · ${resumeLabel(answered)}` : "Start round"}
        </button>
        {/* A keyboard hint: no use on a phone, where it would only take room. */}
        <p className="mt-2 text-center font-mono text-[11px] text-faint max-sm:hidden">or press Enter</p>
      </div>
    </div>
  );
}
