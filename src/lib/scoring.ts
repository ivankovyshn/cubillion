import type { PromptResult } from "./types";
import type { TierId } from "./tiers";

export const MAX_POINTS_PER_PROMPT = 100;

/**
 * Points → "solve time". Anchors are chosen so that answering every prompt
 * in one tier lands inside that tier's time range:
 * all LBL (70) → 45.00, all Sub-20 (210) → 17.50, all Sub-10 (350) → 8.80,
 * all NR (525) → 5.20, all WR (700) → 3.00.
 */
const ANCHORS: ReadonlyArray<readonly [points: number, seconds: number]> = [
  [10, 59.99],
  [70, 45.0],
  [210, 17.5],
  [350, 8.8],
  [525, 5.2],
  [700, 3.0],
];

export function totalPoints(results: PromptResult[]): number {
  return results.reduce((sum, r) => sum + r.points, 0);
}

/** null = DNF (no accepted answers at all). */
export function pointsToSeconds(points: number): number | null {
  if (points <= 0) return null;
  const [firstPoints, firstSeconds] = ANCHORS[0];
  if (points <= firstPoints) return firstSeconds;
  for (let i = 1; i < ANCHORS.length; i++) {
    const [p1, s1] = ANCHORS[i - 1];
    const [p2, s2] = ANCHORS[i];
    if (points <= p2) {
      return Math.round((s1 + ((s2 - s1) * (points - p1)) / (p2 - p1)) * 100) / 100;
    }
  }
  return ANCHORS[ANCHORS.length - 1][1];
}

export function formatSolveTime(seconds: number | null): string {
  if (seconds === null) return "DNF";
  return seconds.toFixed(2);
}

/** Which tier colour/name the overall solve time earns. */
export function solveTier(seconds: number | null): TierId {
  if (seconds === null) return "dnf";
  if (seconds < 4) return "wr";
  if (seconds < 6) return "nr";
  if (seconds < 10) return "sub10";
  if (seconds < 20) return "sub20";
  return "lbl";
}

export function solveLabel(seconds: number | null): string {
  switch (solveTier(seconds)) {
    case "wr":
      return "World-record pace";
    case "nr":
      return "National-record pace";
    case "sub10":
      return "Sub-10 solve";
    case "sub20":
      return "Sub-20 solve";
    case "dnf":
      return "Did not finish";
    default:
      return "Beginner-method solve";
  }
}
