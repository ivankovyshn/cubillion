import { GAME } from "./config";
import { TIERS } from "./tiers";
import type { Dive, PromptResult } from "./types";

/**
 * Cubillion #1
 * WR · NR · Beginner · DNF · CR
 * Extra: NR
 */
export function buildShareText(dive: Dive, results: PromptResult[]): string {
  const label = (i: number) => TIERS[results[i]?.tier ?? "dnf"].label;
  const attempts = dive.attempts.map((_, i) => label(i)).join(" · ");
  const lines = [`Cubillion #${dive.number}`, attempts, `Extra: ${label(dive.attempts.length)}`];
  if (GAME.shareUrl) lines.push(GAME.shareUrl);
  return lines.join("\n");
}
