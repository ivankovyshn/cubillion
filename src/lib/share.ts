import { GAME } from "./config";
import { formatSolveTime, pointsToSeconds, totalPoints } from "./scoring";
import { TIERS } from "./tiers";
import type { PromptResult } from "./types";

export function buildShareText(diveNumber: number, results: PromptResult[]): string {
  const time = formatSolveTime(pointsToSeconds(totalPoints(results)));
  const tiers = results.map((r) => TIERS[r.tier].label).join(" · ");
  const lines = [`Cubillion #${diveNumber} ⏱ ${time}`, tiers];
  if (GAME.shareUrl) lines.push(GAME.shareUrl);
  return lines.join("\n");
}
