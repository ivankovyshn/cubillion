import { CUBE_MOVES } from "./config";
import { type DailySolve, stepAt } from "./cube";
import type { PromptResult } from "./types";

/** The stretch of today's solution one result played: moves `from` up to (not including) `to`. */
export interface MoveRun {
  from: number;
  to: number;
}

/**
 * The moves each result played, in order (see CUBE_MOVES). Runs follow one another,
 * so a short answer leaves the next one to carry on from where the cube stopped.
 */
export function moveRuns(solve: DailySolve, results: PromptResult[]): MoveRun[] {
  let at = 0;
  return results.map((r, i) => {
    const from = at;
    const moves = r.tier === "wr" ? (solve.steps[i]?.moves.length ?? 0) : CUBE_MOVES[r.tier];
    at = Math.min(solve.moves.length, at + moves);
    return { from, to: at };
  });
}

/** Moves of today's solution the results so far have played. */
export function movesDone(solve: DailySolve, results: PromptResult[]): number {
  const runs = moveRuns(solve, results);
  return runs.length > 0 ? runs[runs.length - 1].to : 0;
}

/** The step the next move belongs to and how far into it the cube is: "F2L pair 2 · 3 of 8". */
export function stepStatus(solve: DailySolve, done: number): string {
  if (done >= solve.moves.length) return "Solved";
  const step = stepAt(solve, done);
  return `${solve.steps[step].name} · ${done - solve.starts[step]} of ${solve.steps[step].moves.length}`;
}

/** Where the cube stands after `done` moves; right after a step's last move, "Cross solved". */
export function cubeStatus(solve: DailySolve, done: number): string {
  const step = stepAt(solve, done);
  const finished = step > 0 && step < solve.steps.length && done === solve.starts[step];
  return finished ? `${solve.steps[step - 1].name} solved` : stepStatus(solve, done);
}

/** "+5 moves", "+1 move", "+0 moves". */
export const movesLabel = (run: MoveRun) => {
  const n = run.to - run.from;
  return `+${n} move${n === 1 ? "" : "s"}`;
};
