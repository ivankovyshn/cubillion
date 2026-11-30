import { SevenSegment } from "./SevenSegment";

interface Props {
  label: string;
  right?: React.ReactNode;
  value: string;
  color: string;
  /** 0..1, or undefined to hide the bar. */
  progress?: number;
  ariaLabel?: string;
  size?: "md" | "lg";
}

export function TimerPanel({ label, right, value, color, progress, ariaLabel, size = "md" }: Props) {
  return (
    <div className="lcd-well rounded-2xl border border-line px-4 pt-3 pb-4">
      <div className="flex items-center justify-between font-mono text-[10px] tracking-[0.22em] text-muted uppercase">
        <span>{label}</span>
        <span>{right}</span>
      </div>
      <div className="flex justify-center py-2" role="timer" aria-label={ariaLabel ?? value}>
        <SevenSegment
          value={value}
          color={color}
          label={ariaLabel}
          className={size === "lg" ? "h-24 w-auto max-w-full" : "h-16 w-auto max-w-full"}
        />
      </div>
      {progress !== undefined && (
        <div className="h-1 overflow-hidden rounded-full bg-line">
          <div
            className="h-full rounded-full"
            style={{ width: `${Math.max(0, Math.min(1, progress)) * 100}%`, background: color }}
          />
        </div>
      )}
    </div>
  );
}
