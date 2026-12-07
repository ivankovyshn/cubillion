import type { ReactNode } from "react";
import type { DailySolve } from "@/lib/cube";
import type { MoveRun } from "@/lib/progress";

/** One answer's moves and the colour to draw them in (its tier's, once the result is out). */
export interface ProgressRun extends MoveRun {
  color: string;
}

interface Props {
  solve: DailySolve;
  runs: ProgressRun[];
  /** Moves the cube has turned so far: the bar is filled up to here. */
  applied: number;
  /** Where the cube stands, in words (see cubeStatus), written above the bar with the move count. */
  label?: ReactNode;
  className?: string;
}

/**
 * How far today's cube is from solved: one track per CFOP step, as wide as the step is
 * long, filled move by move. Each answer's moves are one stretch in its tier's colour,
 * so the bar also shows how much every answer was worth.
 */
export function SolveProgress({ solve, runs, applied, label, className = "" }: Props) {
  const total = solve.moves.length;
  return (
    <div className={`flex flex-col gap-1 ${className}`}>
      {label !== undefined && (
        <div className="flex h-4 items-center justify-between gap-3 font-mono text-[10px] leading-4 tracking-[0.18em] uppercase">
          <span className="min-w-0 truncate text-muted">{label}</span>
          <span className="shrink-0 text-faint tabular-nums">
            {applied}/{total} moves
          </span>
        </div>
      )}
      <div
        className="flex gap-1"
        role="progressbar"
        aria-label="Cube solved"
        aria-valuemin={0}
        aria-valuemax={total}
        aria-valuenow={applied}
      >
        {solve.steps.map((step, s) => {
          const start = solve.starts[s];
          const end = start + step.moves.length;
          return (
            <div
              key={step.name}
              className="flex h-1.5 basis-0 overflow-hidden rounded-full bg-white/8"
              style={{ flexGrow: step.moves.length }}
            >
              {runs.map((run, i) => {
                if (run.to <= start || run.from >= end) return null;
                const filled = Math.min(run.to, end, applied) - Math.max(run.from, start);
                return (
                  <span
                    key={i}
                    className="h-full shadow-[inset_-1px_0_0_var(--color-ink)] transition-[width,background-color] duration-200 ease-linear"
                    style={{ width: `${(Math.max(0, filled) / step.moves.length) * 100}%`, background: run.color }}
                  />
                );
              })}
            </div>
          );
        })}
      </div>
    </div>
  );
}
