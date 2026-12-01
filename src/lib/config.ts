export const GAME = {
  /** Regular attempts per dive; the extra attempt comes after them. */
  attempts: 5,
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

/** Printed fields of the score sheet. */
export const SCORE_SHEET = {
  event: "Cubing Trivia",
  group: "1",
  /** Judge's initials written next to every result. */
  judge: "CB",
} as const;
