"use client";

import { useEffect, useEffectEvent, useState } from "react";

/**
 * Milliseconds left until `startAt + durationMs`, updated every animation frame
 * while `active`. Calls `onExpire` once when it reaches zero.
 * `startAt` is a performance.now() timestamp.
 */
export function useCountdown(
  startAt: number,
  durationMs: number,
  active: boolean,
  onExpire: () => void,
): number {
  const [tick, setTick] = useState<{ startAt: number; left: number } | null>(null);
  const expire = useEffectEvent(onExpire);

  useEffect(() => {
    if (!active) return;
    const deadline = startAt + durationMs;
    let raf = 0;
    const frame = () => {
      const left = deadline - performance.now();
      if (left <= 0) {
        setTick({ startAt, left: 0 });
        expire();
        return;
      }
      setTick({ startAt, left });
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [startAt, durationMs, active]);

  // Until the first frame of a new countdown lands, show the full duration.
  return tick && tick.startAt === startAt ? tick.left : durationMs;
}
