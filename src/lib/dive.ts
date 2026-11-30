import { DEMO_PROMPTS } from "@/data/demo-dive";
import { diveNumber, localDateKey } from "./daily";
import type { Dive } from "./types";

/** Today's dive. For now every day serves the demo prompts. */
export function getDive(now: Date): Dive {
  return {
    number: diveNumber(now),
    dateKey: localDateKey(now),
    prompts: DEMO_PROMPTS,
  };
}
