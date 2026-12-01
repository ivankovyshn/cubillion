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
    .replace(/×/g, "x") // 3×3 → 3x3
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

export type CheckResult =
  | { ok: true; answer: Answer; /** Accepted through typo correction, not an exact alias. */ corrected: boolean }
  | { ok: false };

// Typo correction, kept strict on purpose: a loose fuzzy matcher lets players type one
// word everywhere and get "corrected" into good answers (Krillion's "james" problem).
// - Only spelling slips: Damerau–Levenshtein edits (insert, delete, substitute, swap).
// - Short inputs get no slack; longer ones get 1, then 2 edits.
// - The first letter must match.
// - It must be unambiguous: if two different answers are equally close, nothing is accepted.
export function allowedEdits(length: number): number {
  if (length < 5) return 0;
  if (length < 8) return 1;
  return 2;
}

/** Optimal string alignment distance; gives up (returns max + 1) once it exceeds max. */
export function editDistance(a: string, b: string, max: number): number {
  if (Math.abs(a.length - b.length) > max) return max + 1;
  let prev2: number[] = [];
  let prev = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    const cur = [i];
    let rowMin = i;
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      let d = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + cost);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d = Math.min(d, prev2[j - 2] + 1);
      cur[j] = d;
      rowMin = Math.min(rowMin, d);
    }
    if (rowMin > max) return max + 1;
    prev2 = prev;
    prev = cur;
  }
  return prev[b.length];
}

function closest(index: Map<string, Answer>, key: string): Answer | null {
  const max = allowedEdits(key.length);
  if (max === 0) return null;
  let best = max + 1;
  let found: Answer | null = null;
  let ambiguous = false;
  for (const [alias, answer] of index) {
    if (alias[0] !== key[0] || allowedEdits(alias.length) === 0) continue;
    const d = editDistance(key, alias, Math.min(max, best));
    if (d < best) {
      best = d;
      found = answer;
      ambiguous = false;
    } else if (d === best && found && answer.id !== found.id) {
      ambiguous = true;
    }
  }
  return found && !ambiguous ? found : null;
}

export function checkAnswer(prompt: ListPrompt, raw: string): CheckResult {
  const key = normalizeAnswer(raw, prompt.ignoreWords);
  if (!key) return { ok: false };
  const index = indexFor(prompt);
  const exact = index.get(key);
  if (exact) return { ok: true, answer: exact, corrected: false };
  const near = closest(index, key);
  return near ? { ok: true, answer: near, corrected: true } : { ok: false };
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
