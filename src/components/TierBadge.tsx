import { TIERS, type TierId } from "@/lib/tiers";

export function TierBadge({ tier, size = "sm" }: { tier: TierId; size?: "sm" | "lg" }) {
  const t = TIERS[tier];
  return (
    <span
      className={
        "inline-flex shrink-0 items-center justify-center rounded-md border font-mono font-bold tracking-wider whitespace-nowrap " +
        (size === "lg" ? "px-3 py-1 text-base" : "min-w-14 px-1.5 py-0.5 text-[11px]")
      }
      style={{
        color: t.color,
        borderColor: `color-mix(in oklab, ${t.color} 45%, transparent)`,
        background: `color-mix(in oklab, ${t.color} 10%, transparent)`,
      }}
    >
      {t.label}
    </span>
  );
}

export function Sticker({
  tier,
  state = "done",
  className = "",
}: {
  tier?: TierId;
  state?: "done" | "current" | "todo";
  className?: string;
}) {
  if (state === "done" && tier) {
    return (
      <span
        className={`block rounded-[5px] ${className}`}
        style={{ background: TIERS[tier].color }}
        title={TIERS[tier].label}
      />
    );
  }
  return (
    <span
      className={
        `block rounded-[5px] border ${className} ` +
        (state === "current" ? "animate-blink border-fg/70" : "border-line bg-raised")
      }
    />
  );
}
