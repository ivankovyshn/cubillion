import { GAME } from "./config";
import { TIERS } from "./tiers";
import type { Dive, PromptResult } from "./types";

/**
 * Cubillion #1
 * WR · NR · Beginner · DNF · CR
 * Extra: NR · WR
 */
export function buildShareText(dive: Dive, results: PromptResult[]): string {
  const label = (i: number) => TIERS[results[i]?.tier ?? "dnf"].label;
  const attempts = dive.attempts.map((_, i) => label(i)).join(" · ");
  const extras = dive.extras.map((_, i) => label(dive.attempts.length + i)).join(" · ");
  const lines = [`Cubillion #${dive.number}`, attempts, `Extra: ${extras}`];
  if (GAME.shareUrl) lines.push(GAME.shareUrl);
  return lines.join("\n");
}
