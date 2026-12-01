"use client";

import { useEffect, useRef } from "react";
import { GAME } from "@/lib/config";
import { TierLegend } from "./TierLegend";

export function HowToModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="m-auto w-[calc(100%-2rem)] max-w-sm rounded-2xl border border-line bg-panel p-0 text-fg backdrop:bg-black/70 backdrop:backdrop-blur-sm"
    >
      <div className="space-y-5 p-5">
        <div className="flex items-start justify-between">
          <h2 className="text-xl font-semibold">How to play</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="-mt-1 -mr-1 grid size-8 place-items-center rounded-full text-muted hover:text-fg"
          >
            ✕
          </button>
        </div>
        <HowToRules />
        <TierLegend />
        <p className="text-sm text-muted">
          Every result is written on your score sheet, like at a competition. A new dive drops
          every midnight.
        </p>
      </div>
    </dialog>
  );
}

export function HowToRules() {
  const rows: [string, string][] = [
    [`${GAME.attempts}`, "attempts a day — the same for everyone"],
    [`${GAME.inspectionMs / 1000}s`, "inspection to read the prompt"],
    [`${GAME.answerMs / 1000}s`, "to type any answer that fits. Wrong? Try again until time runs out"],
    ["+1", "extra attempt: a number to guess. One try — the closer, the better"],
  ];
  return (
    <ul className="space-y-2.5">
      {rows.map(([k, v]) => (
        <li key={k} className="flex gap-3">
          <span className="w-9 shrink-0 font-mono text-sm font-bold text-amber">{k}</span>
          <span className="text-sm text-fg/90">{v}</span>
        </li>
      ))}
    </ul>
  );
}
