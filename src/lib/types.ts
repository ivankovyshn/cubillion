import type { DailySolve } from "./cube";
import type { AnswerTier, TierId } from "./tiers";

export interface Answer {
  id: string;
  /** Canonical spelling shown back to the player. */
  display: string;
  tier: AnswerTier;
  /** Every accepted spelling, including `display`. */
  aliases: string[];
}

interface PromptBase {
  id: string;
  /** Short label shown above the prompt, e.g. "Methods". */
  category: string;
  /** 2–3 letters written in the score sheet's Scr column, e.g. "MTH". */
  code: string;
  text: string;
}

/** Attempts 1–5: name anything on a hidden list; rarer answers earn better tiers. */
export interface ListPrompt extends PromptBase {
  kind: "list";
  /** Filler words dropped before matching, e.g. "method" so "Roux method" = "Roux". */
  ignoreWords?: string[];
  answers: Answer[];
}

/** An extra attempt: one numeric guess, judged by how far it is from the true value. */
export interface ClosestPrompt extends PromptBase {
  kind: "closest";
  answer: number;
  /** Largest miss (inclusive) that still earns each tier. Further off = DNF. */
  bands: Record<AnswerTier, number>;
  /** One-line fact shown with the answer after the dive. */
  note?: string;
}

export type Prompt = ListPrompt | ClosestPrompt;

export interface Dive {
  number: number;
  /** Local date, YYYY-MM-DD. */
  dateKey: string;
  /** Attempts 1–5. */
  attempts: ListPrompt[];
  /** Played after the five attempts. */
  extras: ClosestPrompt[];
  /** Today's scramble and its CFOP solution: attempts 1–5 solve cross and F2L, the extras OLL and PLL. */
  solve: DailySolve;
}

export interface PromptResult {
  promptId: string;
  tier: TierId;
  /** What goes on the score sheet: the canonical answer or the guessed number. null = out of time. */
  display: string | null;
  /** List prompts: id of the accepted answer. */
  answerId: string | null;
  /** What the player actually typed for the accepted answer or guess. */
  input: string | null;
  /** Rejected tries, in order (list prompts only). */
  misses: string[];
  /** The input was a near-miss spelling accepted by typo correction. */
  corrected?: boolean;
  msUsed: number;
}
