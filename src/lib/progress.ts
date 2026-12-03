import { CUBE_MOVES } from "./config";
import type { DailySolve } from "./cube";
import type { PromptResult } from "./types";

/** Moves of today's solution the results so far have played (see CUBE_MOVES). */
export function movesDone(solve: DailySolve, results: PromptResult[]): number {
  const moves = results.reduce(
    (sum, r, i) => sum + (r.tier === "wr" ? (solve.steps[i]?.moves.length ?? 0) : CUBE_MOVES[r.tier]),
    0,
  );
  return Math.min(moves, solve.moves.length);
}
