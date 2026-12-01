import type { PromptResult } from "./types";

export interface SavedDive {
  dateKey: string;
  number: number;
  results: PromptResult[];
}

// v2: tiers were renamed and points dropped, so v1 saves can't be read.
const key = (dateKey: string) => `cubillion:v2:dive:${dateKey}`;

export function loadDive(dateKey: string): SavedDive | null {
  try {
    const raw = localStorage.getItem(key(dateKey));
    if (!raw) return null;
    const saved = JSON.parse(raw) as SavedDive;
    return Array.isArray(saved.results) ? saved : null;
  } catch {
    return null;
  }
}

export function saveDive(dive: SavedDive): void {
  try {
    localStorage.setItem(key(dive.dateKey), JSON.stringify(dive));
  } catch {
    // Private mode or full storage: the game still works, it just won't persist.
  }
}

export function clearDive(dateKey: string): void {
  try {
    localStorage.removeItem(key(dateKey));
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
