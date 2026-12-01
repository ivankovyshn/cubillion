import { ANSWER_TIERS, type TierId } from "./tiers";
import type { Answer, ClosestPrompt, ListPrompt } from "./types";

// Answer matching. Runs in the browser for the prototype; it moves to the
// server once real answer lists exist, so the lists are never shipped to players.

const escapeRegExp = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

export function normalizeAnswer(raw: string, ignoreWords: readonly string[] = []): string {
  let s = raw
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "") // strip diacritics: Kolasiński → kolasinski
    .toLowerCase()
    .replace(/&/g, " and ");
  if (ignoreWords.length > 0) {
    const re = new RegExp(`\\b(?:${ignoreWords.map(escapeRegExp).join("|")})\\b`, "g");
    s = s.replace(re, " ");
  }
  // Keep "+" so "+2" stays distinct from "2".
  return s.replace(/[^a-z0-9+]/g, "");
}

const indexCache = new WeakMap<ListPrompt, Map<string, Answer>>();

function indexFor(prompt: ListPrompt): Map<string, Answer> {
  const cached = indexCache.get(prompt);
  if (cached) return cached;
  const index = new Map<string, Answer>();
  for (const answer of prompt.answers) {
    for (const alias of answer.aliases) {
      const key = normalizeAnswer(alias, prompt.ignoreWords);
      if (key && !index.has(key)) index.set(key, answer);
    }
  }
  indexCache.set(prompt, index);
  return index;
}

export type CheckResult = { ok: true; answer: Answer } | { ok: false };

export function checkAnswer(prompt: ListPrompt, raw: string): CheckResult {
  const key = normalizeAnswer(raw, prompt.ignoreWords);
  if (!key) return { ok: false };
  const answer = indexFor(prompt).get(key);
  return answer ? { ok: true, answer } : { ok: false };
}

/** The extra attempt takes a plain number: "1,982" and "1982" both read as 1982. */
export function parseGuess(raw: string): number | null {
  const s = raw.replace(/[\s,_']/g, "");
  return /^\d+(\.\d+)?$/.test(s) ? Number(s) : null;
}

export function closenessTier(prompt: ClosestPrompt, guess: number): TierId {
  const off = Math.abs(guess - prompt.answer);
  return ANSWER_TIERS.find((t) => off <= prompt.bands[t]) ?? "dnf";
}
