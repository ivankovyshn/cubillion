"use client";

import { memo, useEffect, useMemo, useRef, useState } from "react";
import {
  type Cubie,
  type DailySolve,
  type Mat3,
  type Turn,
  cubeAt,
  multiply,
  parseMove,
  rotation,
  solvedCube,
  stepAt,
  transform,
  turn,
  turnMs,
} from "@/lib/cube";

// The day's cube in CSS 3D: 26 cubies, each a box of six faces. Turns are
// animated frame by frame by writing the turning cubies' transforms directly,
// so React renders the cubies once and never during a turn.

interface Props {
  solve: DailySolve;
  /** How many of the solution's moves have been played; when it grows, the cube turns them. */
  done: number;
  /** Name of the step the cube is on, under it. */
  showStep?: boolean;
  /** Slowly turn the whole cube around, to show every side. */
  orbit?: boolean;
  className?: string;
}

/** Sticker colours by face: cube colours, shared with the result tiers. */
const FACES: { dir: [number, number, number]; css: string; color: string }[] = [
  { dir: [1, 0, 0], css: "rotateY(90deg)", color: "var(--color-orange)" },
  { dir: [-1, 0, 0], css: "rotateY(-90deg)", color: "var(--color-tier-wr)" },
  { dir: [0, 1, 0], css: "rotateX(90deg)", color: "var(--color-tier-cr)" },
  { dir: [0, -1, 0], css: "rotateX(-90deg)", color: "var(--color-tier-newcomer)" },
  { dir: [0, 0, 1], css: "", color: "var(--color-tier-nr)" },
  { dir: [0, 0, -1], css: "rotateY(180deg)", color: "var(--color-tier-beginner)" },
];

const HOMES = solvedCube().map((c) => c.home);

/** Camera: from below for the cross, turned to face each F2L slot, from above for the last layer. */
const SLOT_YAW = [-35, -125, 145, 55];

/**
 * The step to show: the one being turned, or, while the cube rests right after
 * finishing a step, that finished step (so the camera stays on it until the next answer).
 */
interface Focus {
  step: number;
  complete: boolean;
}

function focusAt(solve: DailySolve, applied: number, resting: boolean): Focus {
  const step = stepAt(solve, applied);
  const atBoundary = applied > 0 && (step === solve.steps.length || solve.starts[step] === applied);
  return resting && atBoundary ? { step: step - 1, complete: true } : { step, complete: false };
}

// Turn speed profiles (t = share of the turn's time → share of its angle). A run of
// turns starts slowly and settles at the end, but inside the run every turn keeps
// moving, so the cube never stalls between two turns.
const inOut = (t: number) => 0.5 - Math.cos(Math.PI * t) / 2;
const easeIn = (t: number) => 1 - Math.cos((Math.PI * t) / 2);
const easeOut = (t: number) => Math.sin((Math.PI * t) / 2);
const cruise = (t: number) => 0.7 * t + 0.3 * inOut(t);

/** Logical (y up) → CSS (y down) matrix3d for a rotation and a translation. */
function matrix3d(m: Mat3, t: [number, number, number]): string {
  const s = [1, -1, 1];
  const v: number[] = [];
  for (let col = 0; col < 3; col++) {
    for (let row = 0; row < 3; row++) v.push(+(s[row] * s[col] * m[row * 3 + col]).toFixed(6));
    v.push(0);
  }
  v.push(+t[0].toFixed(3), +(-t[1]).toFixed(3), +t[2].toFixed(3), 1);
  return `matrix3d(${v.join(",")})`;
}

class Engine {
  cube: Cubie[];
  applied: number;
  target: number;
  unit = 0;
  yaw = SLOT_YAW[0];
  focus: Focus = { step: -1, complete: false };
  private raf = 0;
  private moveStart = 0;
  /** First move of the current run of turns. */
  private runStart = 0;
  private camera = "";

  constructor(
    private solve: DailySolve,
    private els: (HTMLDivElement | null)[],
    private scene: HTMLDivElement,
    private onFocus: (focus: Focus) => void,
    done: number,
  ) {
    this.cube = cubeAt(solve, done);
    this.applied = done;
    this.target = done;
  }

  resize(edge: number) {
    this.unit = edge / 3;
    this.draw();
  }

  to(done: number) {
    const n = Math.max(0, Math.min(done, this.solve.moves.length));
    if (n < this.applied) {
      cancelAnimationFrame(this.raf);
      this.raf = 0;
      this.cube = cubeAt(this.solve, n);
      this.applied = this.target = n;
      this.draw();
      this.view();
      return;
    }
    this.target = n;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      while (this.applied < this.target) turn(this.cube, parseMove(this.solve.moves[this.applied++]));
      this.draw();
      this.view();
      return;
    }
    if (!this.raf && this.applied < this.target) {
      this.moveStart = performance.now();
      this.runStart = this.applied;
      this.raf = requestAnimationFrame(this.tick);
      this.view();
    }
  }

  stop() {
    cancelAnimationFrame(this.raf);
    this.raf = 0;
  }

  private tick = (now: number) => {
    this.raf = 0;
    if (this.applied >= this.target) return;
    const token = this.solve.moves[this.applied];
    const move = parseMove(token);
    const t = (now - this.moveStart) / turnMs(token);
    if (t >= 1) {
      turn(this.cube, move);
      this.applied++;
      this.moveStart = now;
      this.draw();
      this.view();
    } else {
      const first = this.applied === this.runStart;
      const last = this.applied === this.target - 1;
      const profile = first && last ? inOut : first ? easeIn : last ? easeOut : cruise;
      this.draw(move, profile(Math.max(0, t)));
    }
    if (this.applied < this.target) this.raf = requestAnimationFrame(this.tick);
  };

  /**
   * Writes cubie transforms: all of them at rest, or, with `move` (a turn `t` of the
   * way done), only the cubies in the turning layers — the rest have not moved.
   */
  draw(move?: Turn, t = 0) {
    if (!this.unit) return;
    const layer = move ? rotation(move.axis, (move.quarters * Math.PI * t) / 2) : null;
    this.cube.forEach((c, i) => {
      const el = this.els[i];
      if (!el) return;
      if (layer && move) {
        if (!move.layers.includes(c.pos[move.axis])) return;
        const pos = transform(layer, c.pos);
        el.style.transform = matrix3d(multiply(layer, c.rot), [
          pos[0] * this.unit,
          pos[1] * this.unit,
          pos[2] * this.unit,
        ]);
      } else {
        el.style.transform = matrix3d(c.rot, [c.pos[0] * this.unit, c.pos[1] * this.unit, c.pos[2] * this.unit]);
      }
    });
  }

  /** Points the camera at the step in focus. */
  view() {
    const focus = focusAt(this.solve, this.applied, this.applied >= this.target);
    const { step } = focus;
    let tilt = -30;
    let yaw = this.yaw;
    if (step === 0) {
      tilt = 26;
      yaw = SLOT_YAW[0];
    } else if (step <= 4) {
      yaw = SLOT_YAW[this.solve.slots[step - 1]];
    }
    // Turn the short way round.
    yaw += 360 * Math.round((this.yaw - yaw) / 360);
    this.yaw = yaw;
    const camera = `rotateX(${tilt}deg) rotateY(${yaw}deg)`;
    if (camera !== this.camera) {
      this.camera = camera;
      this.scene.style.transform = camera;
    }
    if (step !== this.focus.step || focus.complete !== this.focus.complete) {
      this.focus = focus;
      this.onFocus(focus);
    }
  }
}

export const Cube3D = memo(function Cube3D({ solve, done, showStep = false, orbit = false, className = "" }: Props) {
  const boxRef = useRef<HTMLDivElement>(null);
  const sceneRef = useRef<HTMLDivElement>(null);
  const els = useRef<(HTMLDivElement | null)[]>([]);
  const engine = useRef<Engine | null>(null);
  const doneRef = useRef(done);
  const [focus, setFocus] = useState(() => focusAt(solve, done, true));

  // The 26 cubies never change after the first render (the engine moves them), so the
  // same elements are reused and React skips them when the caption or the parent updates.
  const cubies = useMemo(
    () =>
      HOMES.map((home, i) => (
        <div
          key={home.join()}
          ref={(el) => {
            els.current[i] = el;
          }}
          className="absolute -top-[calc(var(--u)/2)] -left-[calc(var(--u)/2)] size-(--u) [transform-style:preserve-3d]"
        >
          {FACES.map((face) => {
            const sticker = face.dir.some((d, axis) => d !== 0 && d === home[axis]);
            return (
              <div
                key={face.css}
                className="absolute inset-0 bg-[#0b0c0f] backface-hidden"
                style={{ transform: `${face.css} translateZ(calc(var(--u) / 2))` }}
              >
                {sticker && <div className="absolute inset-[7%] rounded-[14%]" style={{ background: face.color }} />}
              </div>
            );
          })}
        </div>
      )),
    [],
  );

  useEffect(() => {
    doneRef.current = done;
    engine.current?.to(done);
  }, [done]);

  useEffect(() => {
    const box = boxRef.current;
    const scene = sceneRef.current;
    if (!box || !scene) return;
    const e = new Engine(solve, els.current, scene, setFocus, doneRef.current);
    engine.current = e;
    e.view();
    // Ease camera moves only after the first frame, so the cube doesn't swing into view.
    const first = requestAnimationFrame(() => {
      scene.style.transition = "transform 700ms cubic-bezier(0.2, 0.7, 0.2, 1)";
    });
    const observer = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect;
      const edge = Math.max(0, Math.min(width / 1.55, height / 1.7, 190));
      box.style.setProperty("--u", `${edge / 3}px`);
      box.style.perspective = `${Math.round(edge * 5)}px`;
      e.resize(edge);
    });
    observer.observe(box);
    return () => {
      cancelAnimationFrame(first);
      observer.disconnect();
      e.stop();
      engine.current = null;
    };
  }, [solve]);

  return (
    <div className={`flex flex-col ${className}`}>
      <div ref={boxRef} className="relative min-h-0 flex-1" aria-hidden>
        <div ref={sceneRef} className="absolute top-1/2 left-1/2 [transform-style:preserve-3d]">
          <div className={`[transform-style:preserve-3d] ${orbit ? "animate-orbit" : ""}`}>{cubies}</div>
        </div>
      </div>
      {showStep && (
        <p className="shrink-0 text-center font-mono text-[10px] tracking-[0.22em] text-faint uppercase">
          {focus.step >= solve.steps.length - 1 && focus.complete
            ? "Solved"
            : `${solve.steps[focus.step]?.name ?? "Solved"}${focus.complete ? " ✓" : ""}`}
        </p>
      )}
    </div>
  );
});
