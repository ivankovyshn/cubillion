import { DEMO_ATTEMPTS, DEMO_EXTRAS } from "@/data/demo-dive";
import { GAME } from "./config";
import { dailySolve } from "./cube";
import { diveNumber, localDateKey } from "./daily";
import type { Dive, Prompt } from "./types";

/** Today's dive. For now it rotates through the demo pools so each day looks different. */
export function getDive(now: Date): Dive {
  const number = diveNumber(now);
  const attempts = Array.from(
    { length: GAME.attempts },
    (_, i) => DEMO_ATTEMPTS[(number - 1 + i) % DEMO_ATTEMPTS.length],
  );
  const extras = Array.from(
    { length: GAME.extras },
    (_, i) => DEMO_EXTRAS[((number - 1) * GAME.extras + i) % DEMO_EXTRAS.length],
  );
  const dateKey = localDateKey(now);
  return { number, dateKey, attempts, extras, solve: dailySolve(dateKey) };
}

/** Play order: attempts 1–5, then the extra attempts. */
export const divePrompts = (dive: Dive): Prompt[] => [...dive.attempts, ...dive.extras];
