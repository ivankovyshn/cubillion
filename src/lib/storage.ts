import type { PromptResult } from "./types";

export interface SavedDive {
  dateKey: string;
  number: number;
  results: PromptResult[];
  /** Test mode: seed of the cube when a replay asked for a fresh scramble. */
  scramble?: string;
}

// v2: tiers were renamed and points dropped, so v1 saves can't be read.
// Test-mode plays are kept under their own key so they never touch the real daily result.
const key = (dateKey: string, test: boolean) => `cubillion:v2:${test ? "test" : "dive"}:${dateKey}`;

export function loadDive(dateKey: string, test = false): SavedDive | null {
  try {
    const raw = localStorage.getItem(key(dateKey, test));
    if (!raw) return null;
    const saved = JSON.parse(raw) as SavedDive;
    return Array.isArray(saved.results) ? saved : null;
  } catch {
    return null;
  }
}

export function saveDive(dive: SavedDive, test = false): void {
  try {
    localStorage.setItem(key(dive.dateKey, test), JSON.stringify(dive));
  } catch {
    // Private mode or full storage: the game still works, it just won't persist.
  }
}

export function clearDive(dateKey: string, test = false): void {
  try {
    localStorage.removeItem(key(dateKey, test));
  } catch {
    // ignore
  }
}

/** The competitor on the score sheet. Local only until there are accounts. */
export interface Player {
  /** Competitor ID printed on the score sheet. */
  id: number;
  name: string;
}

const PLAYER_KEY = "cubillion:player";

export function loadPlayer(): Player {
  try {
    const raw = localStorage.getItem(PLAYER_KEY);
    if (raw) {
      const p = JSON.parse(raw) as Partial<Player>;
      if (typeof p.id === "number" && typeof p.name === "string") return { id: p.id, name: p.name };
    }
  } catch {
    // fall through to a new player
  }
  const player: Player = { id: 100 + Math.floor(Math.random() * 900), name: "" };
  savePlayer(player);
  return player;
}

export function savePlayer(player: Player): void {
  try {
    localStorage.setItem(PLAYER_KEY, JSON.stringify(player));
  } catch {
    // ignore
  }
}
