// Answer rarity tiers. Each tier owns one of the six cube colours (DNF gets "no sticker").
// WR = red and NR = green follow the WCA results-page convention.

export type TierId = "wr" | "nr" | "sub10" | "sub20" | "plus2" | "lbl" | "dnf";

export interface Tier {
  id: TierId;
  label: string;
  points: number;
  blurb: string;
  /** CSS colour value, backed by the theme tokens in globals.css */
  color: string;
}

const tier = (id: TierId, label: string, points: number, blurb: string): Tier => ({
  id,
  label,
  points,
  blurb,
  color: `var(--color-tier-${id})`,
});

export const TIERS: Record<TierId, Tier> = {
  wr: tier("wr", "WR", 100, "Almost nobody says this"),
  nr: tier("nr", "NR", 75, "Very rare"),
  sub10: tier("sub10", "Sub-10", 50, "Rare"),
  sub20: tier("sub20", "Sub-20", 30, "Uncommon"),
  plus2: tier("plus2", "+2", 20, "Too clever by half"),
  lbl: tier("lbl", "LBL", 10, "What everyone says"),
  dnf: tier("dnf", "DNF", 0, "Not on the list, or out of time"),
};

/** Best first. */
export const TIER_ORDER: TierId[] = ["wr", "nr", "sub10", "sub20", "plus2", "lbl", "dnf"];
