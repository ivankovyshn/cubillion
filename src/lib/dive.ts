import { DEMO_ATTEMPTS, DEMO_EXTRAS } from "@/data/demo-dive";
import { GAME } from "./config";
import { diveNumber, localDateKey } from "./daily";
import type { Dive, Prompt } from "./types";

/** Today's dive. For now it rotates through the demo pools so each day looks different. */
export function getDive(now: Date): Dive {
  const number = diveNumber(now);
  const attempts = Array.from(
    { length: GAME.attempts },
    (_, i) => DEMO_ATTEMPTS[(number - 1 + i) % DEMO_ATTEMPTS.length],
  );
  return {
    number,
    dateKey: localDateKey(now),
    attempts,
    extra: DEMO_EXTRAS[(number - 1) % DEMO_EXTRAS.length],
  };
}

/** Play order: attempts 1–5, then the extra attempt. */
export const divePrompts = (dive: Dive): Prompt[] => [...dive.attempts, dive.extra];
