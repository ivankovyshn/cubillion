"use client";

import { type CSSProperties, memo, useEffect, useMemo, useRef } from "react";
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
  /** Told how many moves the cube has turned so far: once at the start, then after every turn. */
  onProgress?: (applied: number) => void;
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

/**
 * The cube is built at one fixed size (a cubie is UNIT px, the cube 3 × UNIT) and scaled
 * as a whole to fit its box. A change of the box's size (the keyboard, a longer prompt)
 * then eases the scale instead of rebuilding the cube at a new size in one jump.
 */
const UNIT = 40;

/** Camera: from below for the cross, turned to face each F2L slot, from above for the last layer. */
const SLOT_YAW = [-35, -125, 145, 55];

/**
 * The step to look at: the one being turned, or, while the cube rests right after
 * finishing a step, that finished step (so the camera stays on it until the next answer).
 */
function focusStep(solve: DailySolve, applied: number, resting: boolean): number {
  const step = stepAt(solve, applied);
  const atBoundary = applied > 0 && (step === solve.steps.length || solve.starts[step] === applied);
  return resting && atBoundary ? step - 1 : step;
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
  unit = UNIT;
  yaw = SLOT_YAW[0];
  private reported = -1;
  private raf = 0;
  private moveStart = 0;
  /** First move of the current run of turns. */
  private runStart = 0;
  private camera = "";

  constructor(
    private solve: DailySolve,
    private els: (HTMLDivElement | null)[],
    private scene: HTMLDivElement,
    private onProgress: ((applied: number) => void) | undefined,
    done: number,
  ) {
    this.cube = cubeAt(solve, done);
    this.applied = done;
    this.target = done;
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
    // Finish every turn whose time is up: several at once if frames came late. The next
    // turn starts when the last one was due to end, not at this frame, so the run keeps
    // to its schedule and stops when the result is due, however slow the frames are.
    let finished = false;
    while (this.applied < this.target) {
      const token = this.solve.moves[this.applied];
      if (now - this.moveStart < turnMs(token)) break;
      turn(this.cube, parseMove(token));
      this.applied++;
      this.moveStart += turnMs(token);
      finished = true;
    }
    if (finished) {
      this.draw();
      this.view();
    }
    if (this.applied >= this.target) return;
    const token = this.solve.moves[this.applied];
    const first = this.applied === this.runStart;
    const last = this.applied === this.target - 1;
    const profile = first && last ? inOut : first ? easeIn : last ? easeOut : cruise;
    this.draw(parseMove(token), profile(Math.max(0, (now - this.moveStart) / turnMs(token))));
    this.raf = requestAnimationFrame(this.tick);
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

  /** Points the camera at the step in focus, and reports the moves turned so far. */
  view() {
    const step = focusStep(this.solve, this.applied, this.applied >= this.target);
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
    if (this.applied !== this.reported) {
      this.reported = this.applied;
      this.onProgress?.(this.applied);
    }
  }
}

export const Cube3D = memo(function Cube3D({ solve, done, onProgress, orbit = false, className = "" }: Props) {
  const boxRef = useRef<HTMLDivElement>(null);
  const zoomRef = useRef<HTMLDivElement>(null);
  const sceneRef = useRef<HTMLDivElement>(null);
  const els = useRef<(HTMLDivElement | null)[]>([]);
  const engine = useRef<Engine | null>(null);
  const doneRef = useRef(done);

  // The 26 cubies never change after the first render (the engine moves them), so the
  // same elements are reused and React skips them when the parent updates.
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
    const zoom = zoomRef.current;
    const scene = sceneRef.current;
    if (!box || !zoom || !scene) return;
    const e = new Engine(solve, els.current, scene, onProgress, doneRef.current);
    engine.current = e;
    e.draw();
    e.view();
    // Ease camera moves and size changes only after the first frame and the first
    // measure, so the cube doesn't swing or grow into view.
    let sized = false;
    const first = requestAnimationFrame(() => {
      scene.style.transition = "transform 700ms cubic-bezier(0.2, 0.7, 0.2, 1)";
    });
    const observer = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect;
      const edge = Math.max(0, Math.min(width / 1.55, height / 1.7, 190));
      zoom.style.transform = `scale(${(edge / (3 * UNIT)).toFixed(4)})`;
      if (!sized) {
        sized = true;
        requestAnimationFrame(() => {
          zoom.style.transition = "transform 300ms ease-out";
        });
      }
    });
    observer.observe(box);
    return () => {
      cancelAnimationFrame(first);
      observer.disconnect();
      e.stop();
      engine.current = null;
    };
  }, [solve, onProgress]);

  return (
    <div className={`flex flex-col ${className}`}>
      <div ref={boxRef} className="relative min-h-0 flex-1" aria-hidden>
        {/* Flat (not preserve-3d): the 3D cube is drawn once with its perspective, then scaled. */}
        <div
          ref={zoomRef}
          className="absolute top-1/2 left-1/2"
          style={{ perspective: `${UNIT * 15}px`, transform: "scale(0)", "--u": `${UNIT}px` } as CSSProperties}
        >
          <div ref={sceneRef} className="absolute [transform-style:preserve-3d]">
            <div className={`[transform-style:preserve-3d] ${orbit ? "animate-orbit" : ""}`}>{cubies}</div>
          </div>
        </div>
      </div>
    </div>
  );
});
