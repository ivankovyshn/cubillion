import type { TierId } from "./tiers";

export interface Answer {
  id: string;
  /** Canonical spelling shown back to the player. */
  display: string;
  tier: TierId;
  /** Every accepted spelling, including `display`. */
  aliases: string[];
}

export interface Prompt {
  id: string;
  /** Short label shown above the prompt, e.g. "Methods". */
  category: string;
  text: string;
  /** Filler words dropped before matching, e.g. "method" so "Roux method" = "Roux". */
  ignoreWords?: string[];
  answers: Answer[];
}

export interface Dive {
  number: number;
  /** Local date, YYYY-MM-DD. */
  dateKey: string;
  prompts: Prompt[];
}

export interface PromptResult {
  promptId: string;
  answerId: string | null;
  /** Canonical answer, or null on DNF. */
  display: string | null;
  /** What the player actually typed for the accepted answer. */
  input: string | null;
  tier: TierId;
  points: number;
  /** Rejected attempts, in order. */
  misses: string[];
  msUsed: number;
}
