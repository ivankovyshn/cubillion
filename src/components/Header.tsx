const MARK = ["wr", "lbl", "nr", "sub20", "sub10", "plus2", "lbl", "wr", "sub20"] as const;

export function LogoMark({ className = "size-6" }: { className?: string }) {
  return (
    <span className={`grid grid-cols-3 gap-[2px] ${className}`} aria-hidden>
      {MARK.map((t, i) => (
        <span key={i} className="rounded-[2px]" style={{ background: `var(--color-tier-${t})` }} />
      ))}
    </span>
  );
}

export function Header({ onHelp }: { onHelp: () => void }) {
  return (
    <header className="flex items-center justify-between py-4">
      <div className="flex items-center gap-2.5">
        <LogoMark className="size-5" />
        <span className="font-mono text-sm font-bold tracking-[0.28em]">CUBILLION</span>
      </div>
      <button
        type="button"
        onClick={onHelp}
        aria-label="How to play"
        className="grid size-9 place-items-center rounded-full border border-line font-mono text-sm text-muted transition-colors hover:border-faint hover:text-fg"
      >
        ?
      </button>
    </header>
  );
}
