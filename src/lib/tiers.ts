// Result tiers, named like competition results. WR red, CR yellow and NR green follow
// the WCA record colours; Beginner and Newcomer take blue and white, DNF gets "no sticker".

export type TierId = "wr" | "cr" | "nr" | "beginner" | "newcomer" | "dnf";

/** Tiers a valid answer can earn. */
export type AnswerTier = Exclude<TierId, "dnf">;

export interface Tier {
  id: TierId;
  label: string;
  /** What the tier means for a list prompt. */
  blurb: string;
  /** Colour on the dark UI (theme token in globals.css). */
  color: string;
  /** Pen colour on the paper score sheet. */
  pen: string;
}

const tier = (id: TierId, label: string, blurb: string): Tier => ({
  id,
  label,
  blurb,
  color: `var(--color-tier-${id})`,
  pen: `var(--color-pen-${id})`,
});

export const TIERS: Record<TierId, Tier> = {
  wr: tier("wr", "WR", "Almost nobody says this"),
  cr: tier("cr", "CR", "Very rare"),
  nr: tier("nr", "NR", "Rare"),
  beginner: tier("beginner", "Beginner", "Uncommon"),
  newcomer: tier("newcomer", "Newcomer", "What everyone says"),
  dnf: tier("dnf", "DNF", "Not on the list, or out of time"),
};

/** Best first. */
export const TIER_ORDER: TierId[] = ["wr", "cr", "nr", "beginner", "newcomer", "dnf"];

/** Best first, without DNF. */
export const ANSWER_TIERS: AnswerTier[] = ["wr", "cr", "nr", "beginner", "newcomer"];
