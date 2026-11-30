import { TIER_ORDER, TIERS } from "@/lib/tiers";
import { Sticker } from "./TierBadge";

export function TierLegend() {
  return (
    <ul className="divide-y divide-line overflow-hidden rounded-xl border border-line bg-panel">
      {TIER_ORDER.map((id) => {
        const t = TIERS[id];
        return (
          <li key={id} className="flex items-center gap-3 px-3 py-2">
            <Sticker tier={id} className="size-4 shrink-0" />
            <span className="w-14 font-mono text-sm font-bold" style={{ color: t.color }}>
              {t.label}
            </span>
            <span className="flex-1 text-sm text-muted">{t.blurb}</span>
            <span className="font-mono text-xs text-faint tabular-nums">{t.points} pts</span>
          </li>
        );
      })}
    </ul>
  );
}
