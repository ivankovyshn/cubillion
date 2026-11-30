import type { Answer, Prompt } from "./types";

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

const indexCache = new WeakMap<Prompt, Map<string, Answer>>();

function indexFor(prompt: Prompt): Map<string, Answer> {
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

export function checkAnswer(prompt: Prompt, raw: string): CheckResult {
  const key = normalizeAnswer(raw, prompt.ignoreWords);
  if (!key) return { ok: false };
  const answer = indexFor(prompt).get(key);
  return answer ? { ok: true, answer } : { ok: false };
}
