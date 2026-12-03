import type { TierId } from "./tiers";

export const GAME = {
  /** Regular attempts per dive; the extra attempts come after them. */
  attempts: 5,
  /** Extra attempts (one numeric guess each) after the regular ones. */
  extras: 2,
  /** Reading time before the answer timer starts (WCA-style inspection). */
  inspectionMs: 3_000,
  /** Time to answer one prompt. */
  answerMs: 25_000,
  /** How long the tier flash stays up after an answer. */
  flashMs: 1_200,
  /** Local date of Dive #1. */
  launch: { year: 2026, monthIndex: 11, day: 1 },
  /** Appended to the share text once the game has a home. Empty = omitted. */
  shareUrl: "",
} as const;

/**
 * Moves of today's cube each result plays. WR plays the whole CFOP step of its
 * attempt; every step is at least 6 moves, so anything less never finishes one.
 * Moves carry over: a short answer leaves the next one to finish its step first.
 */
export const CUBE_MOVES: Record<Exclude<TierId, "wr">, number> = {
  cr: 5,
  nr: 4,
  beginner: 2,
  newcomer: 1,
  dnf: 0,
};

/** Printed fields of the score sheet. */
export const SCORE_SHEET = {
  event: "Cubing Trivia",
  group: "1",
  /** Judge's initials written next to every result. */
  judge: "CB",
} as const;
