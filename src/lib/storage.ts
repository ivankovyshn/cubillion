import type { PromptResult } from "./types";

export interface SavedDive {
  dateKey: string;
  number: number;
  results: PromptResult[];
}

const key = (dateKey: string) => `cubillion:v1:dive:${dateKey}`;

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
