// Today's cube: a 3x3 made of 26 cubies, the moves that turn it, and the
// generator that builds each day's scramble together with a CFOP solution
// (cross, four F2L pairs, OLL, PLL). Every answer plays some of that solution.
//
// The day is built backwards: pick a real-looking move sequence for every step,
// and the scramble is the whole solution undone. So each step really solves its
// part, and the cube after any number of moves is a legal position.
//
// No imports, so it runs under plain Node for checks.

/** x right, y up, z towards the viewer (front). */
export type Vec3 = [number, number, number];
/** 3x3 rotation, row-major. */
export type Mat3 = number[];

export interface Cubie {
  /** Where the piece belongs. Its stickers face the directions of its nonzero coordinates. */
  home: Vec3;
  pos: Vec3;
  rot: Mat3;
}

export interface Turn {
  axis: 0 | 1 | 2;
  /** Coordinates on `axis` of the layers that move. */
  layers: number[];
  /** Quarter turns, right-handed about the + axis (so R is -1). */
  quarters: number;
}

export interface SolveStep {
  name: string;
  moves: string[];
}

export interface DailySolve {
  steps: SolveStep[];
  /** All steps' moves in order. */
  moves: string[];
  /** Index in `moves` where each step starts. */
  starts: number[];
  /** F2L slot solved by pairs 1–4 (index into SLOTS). */
  slots: number[];
}

export const STEP_NAMES = ["Cross", "F2L pair 1", "F2L pair 2", "F2L pair 3", "F2L pair 4", "OLL", "PLL"];

/** F2L slots as [x, z]: front-right, back-right, back-left, front-left. */
export const SLOTS: [number, number][] = [
  [1, 1],
  [1, -1],
  [-1, -1],
  [-1, 1],
];

// ── Moves ────────────────────────────────────────────────────────────────────

const BASE: Record<string, { axis: 0 | 1 | 2; layers: number[]; q: number }> = {
  R: { axis: 0, layers: [1], q: -1 },
  L: { axis: 0, layers: [-1], q: 1 },
  U: { axis: 1, layers: [1], q: -1 },
  D: { axis: 1, layers: [-1], q: 1 },
  F: { axis: 2, layers: [1], q: -1 },
  B: { axis: 2, layers: [-1], q: 1 },
  M: { axis: 0, layers: [0], q: 1 },
  E: { axis: 1, layers: [0], q: 1 },
  S: { axis: 2, layers: [0], q: -1 },
  r: { axis: 0, layers: [0, 1], q: -1 },
  l: { axis: 0, layers: [-1, 0], q: 1 },
  u: { axis: 1, layers: [0, 1], q: -1 },
  d: { axis: 1, layers: [-1, 0], q: 1 },
  f: { axis: 2, layers: [0, 1], q: -1 },
  b: { axis: 2, layers: [-1, 0], q: 1 },
};

export function parseMove(token: string): Turn {
  const m = /^([RLUDFBMESrludfb])(2?)('?)$/.exec(token);
  if (!m) throw new Error(`Unknown move: ${token}`);
  const base = BASE[m[1]];
  const dir = m[3] ? -base.q : base.q;
  return { axis: base.axis, layers: base.layers, quarters: m[2] ? 2 * dir : dir };
}

export function invertMove(token: string): string {
  if (token.includes("2")) return token.replace("'", "");
  return token.endsWith("'") ? token.slice(0, -1) : `${token}'`;
}

export const invertMoves = (moves: string[]): string[] => moves.map(invertMove).reverse();

/** How long a turn takes on screen: a quarter turn, and a half turn (R2). */
const QUARTER_TURN_MS = 255;
const HALF_TURN_MS = 360;
export const turnMs = (token: string) => (token.includes("2") ? HALF_TURN_MS : QUARTER_TURN_MS);

/** Time to play moves[from..to). */
export function spinMs(moves: string[], from: number, to: number): number {
  let ms = 0;
  for (let i = from; i < to; i++) ms += turnMs(moves[i]);
  return ms;
}

// ── Geometry ─────────────────────────────────────────────────────────────────

const I: Mat3 = [1, 0, 0, 0, 1, 0, 0, 0, 1];

/** Rotation by `angle` radians about an axis. Exact integers for quarter turns. */
export function rotation(axis: number, angle: number): Mat3 {
  const quarter = angle / (Math.PI / 2);
  let c: number;
  let s: number;
  if (Number.isInteger(quarter)) {
    const q = ((quarter % 4) + 4) % 4;
    c = [1, 0, -1, 0][q];
    s = [0, 1, 0, -1][q];
  } else {
    c = Math.cos(angle);
    s = Math.sin(angle);
  }
  if (axis === 0) return [1, 0, 0, 0, c, -s, 0, s, c];
  if (axis === 1) return [c, 0, s, 0, 1, 0, -s, 0, c];
  return [c, -s, 0, s, c, 0, 0, 0, 1];
}

export function multiply(a: Mat3, b: Mat3): Mat3 {
  const r = new Array<number>(9);
  for (let i = 0; i < 3; i++)
    for (let j = 0; j < 3; j++) r[i * 3 + j] = a[i * 3] * b[j] + a[i * 3 + 1] * b[3 + j] + a[i * 3 + 2] * b[6 + j];
  return r;
}

export const transform = (m: Mat3, v: Vec3): Vec3 => [
  m[0] * v[0] + m[1] * v[1] + m[2] * v[2],
  m[3] * v[0] + m[4] * v[1] + m[5] * v[2],
  m[6] * v[0] + m[7] * v[1] + m[8] * v[2],
];

export function solvedCube(): Cubie[] {
  const cube: Cubie[] = [];
  for (let x = -1; x <= 1; x++)
    for (let y = -1; y <= 1; y++)
      for (let z = -1; z <= 1; z++) {
        if (x === 0 && y === 0 && z === 0) continue;
        cube.push({ home: [x, y, z], pos: [x, y, z], rot: I });
      }
  return cube;
}

export function turn(cube: Cubie[], t: Turn): void {
  const r = rotation(t.axis, (t.quarters * Math.PI) / 2);
  for (const c of cube) {
    if (!t.layers.includes(c.pos[t.axis])) continue;
    c.pos = transform(r, c.pos);
    c.rot = multiply(r, c.rot);
  }
}

export function play(cube: Cubie[], moves: string[]): Cubie[] {
  for (const m of moves) turn(cube, parseMove(m));
  return cube;
}

/** The day's cube after the first `done` moves of its solution. */
export const cubeAt = (solve: DailySolve, done: number): Cubie[] =>
  play(play(solvedCube(), invertMoves(solve.moves)), solve.moves.slice(0, done));

/** Index of the step the next move belongs to; steps.length once solved. */
export function stepAt(solve: DailySolve, done: number): number {
  let s = 0;
  while (s < solve.steps.length && done >= solve.starts[s] + solve.steps[s].moves.length) s++;
  return s;
}

// ── Step checks ──────────────────────────────────────────────────────────────

const same = (a: Vec3, b: Vec3) => a[0] === b[0] && a[1] === b[1] && a[2] === b[2];
const solved = (c: Cubie) => same(c.pos, c.home) && c.rot.every((v, i) => v === I[i]);
const isCenter = (h: Vec3) => Math.abs(h[0]) + Math.abs(h[1]) + Math.abs(h[2]) === 1;
const isCrossEdge = (h: Vec3) => h[1] === -1 && Math.abs(h[0]) + Math.abs(h[2]) === 1;
const inSlot = (h: Vec3, [x, z]: [number, number]) => h[0] === x && h[2] === z && h[1] <= 0;

/** Whether everything up to and including step `step` is solved. */
export function stepDone(cube: Cubie[], step: number, slots: number[]): boolean {
  for (const c of cube) {
    const h = c.home;
    if (isCenter(h)) {
      if (!same(c.pos, h)) return false;
      continue;
    }
    if (step >= 6) {
      if (!solved(c)) return false;
    } else if (h[1] === 1) {
      // Last layer: oriented (top colour up) after OLL.
      if (step === 5 && (c.pos[1] !== 1 || c.rot[4] !== 1)) return false;
    } else if (isCrossEdge(h)) {
      if (!solved(c)) return false;
    } else {
      const pairs = Math.min(step, 4);
      if (slots.slice(0, pairs).some((s) => inSlot(h, SLOTS[s])) && !solved(c)) return false;
      if (step === 5 && !solved(c)) return false;
    }
  }
  return true;
}

export const isSolved = (cube: Cubie[]) => cube.every((c) => (isCenter(c.home) ? same(c.pos, c.home) : solved(c)));

// ── Algorithms ───────────────────────────────────────────────────────────────

/**
 * Front-right slot insertions, built only from R U* R', F' U* F and U turns, so
 * they leave the cross and the other slots alone. Other slots get the same
 * algorithms with the faces relabelled (see `toSlot`).
 */
const F2L = [
  "U R U' R' U' F' U F",
  "U' F' U F U R U' R'",
  "U' R U R' U2 R U' R'",
  "U R U2 R' U R U' R'",
  "U' R U' R' U R U R'",
  "R U' R' U R U' R'",
  "R U2 R' U' R U R'",
  "U' R U2 R' U2 R U' R'",
  "U2 R U R' U R U' R'",
  "R U' R' U2 F' U' F",
  "F' U F U2 R U R'",
  "U' R U' R' U2 R U' R'",
  "R U R' U' R U R' U' R U R'",
  "U F' U2 F U' R U R'",
  "U' R U R' U F' U' F",
  "F' U' F U R U2 R'",
];

export const OLL = [
  "R U R' U R U2 R'",
  "R U2 R' U' R U' R'",
  "F R U R' U' F'",
  "F U R U' R' F'",
  "R U R' U' R' F R F'",
  "F R U' R' U' R U R' F'",
  "R U2 R2 F R F' R U2 R'",
  "R U R' U R' F R F' R U2 R'",
  "R U2 R' U' R U R' U' R U' R'",
  "R U2 R2 U' R2 U' R2 U2 R",
  "R2 D' R U2 R' D R U2 R",
  "r U R' U' r' F R F'",
  "F R U R' U' R U R' U' F'",
  "r U R' U R U2 r'",
  "r' U' R U' R' U2 r",
];

export const PLL = [
  "R U R' U' R' F R2 U' R' U' R U R' F'",
  "R U' R U R U R U' R' U' R2",
  "R2 U R U R' U' R' U' R' U R'",
  "R U R' F' R U R' U' R' F R2 U' R'",
  "R' U L' U2 R U' R' U2 R L",
  "F R U' R' U' R U R' F' R U R' U' R' F R F'",
  "R' F R' B2 R F' R' B2 R2",
  "R2 B2 R F R' B2 R F' R",
  "R' U' F' R U R' U' R' F R2 U' R' U' R U R' U R",
  "R U' R' U' R U R D R' U' R D' R' U2 R'",
  "R2 F R U R U' R' F' R U2 R' U2 R",
  "R2 U2 R U2 R2 U2 R2 U2 R U2 R2",
  "R2 U R' U R' U' R U' R2 U' D R' U R D'",
  "R' U' R U D' R2 U R' U R U' R U' R2 D",
];

// Turning the whole cube a quarter about U moves the front-right slot to the back-right one.
const NEXT_SLOT: Record<string, string> = { F: "R", R: "B", B: "L", L: "F", f: "r", r: "b", b: "l", l: "f" };

/** An F2L algorithm for slot `slot` (see SLOTS), from its front-right version. */
export function toSlot(token: string, slot: number): string {
  let face = token[0];
  for (let i = 0; i < slot; i++) face = NEXT_SLOT[face] ?? face;
  return face + token.slice(1);
}

// ── The daily solve ──────────────────────────────────────────────────────────

/** Fewer moves than this and a partial answer (5 moves at most) could finish a step. */
export const MIN_STEP_MOVES = 6;

function hash(text: string): number {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function random(seed: number): () => number {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const words = (alg: string) => (alg ? alg.split(" ") : []);
const AUF = ["", "U", "U'", "U2"];

function candidate(rand: () => number): { steps: string[][]; slots: number[] } {
  const pick = <T>(list: T[]) => list[Math.floor(rand() * list.length)];

  // Cross: 6–8 turns of the bottom and side faces, never the same axis twice in a row.
  const cross: string[] = [];
  const length = 6 + Math.floor(rand() * 3);
  while (cross.length < length) {
    const face = pick(["D", "F", "B", "R", "L"]);
    const axis = parseMove(face).axis;
    if (cross.length && parseMove(cross[cross.length - 1]).axis === axis) continue;
    cross.push(face + pick(["", "'", "2"]));
  }

  const slots = [0, 1, 2, 3];
  for (let i = slots.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [slots[i], slots[j]] = [slots[j], slots[i]];
  }
  const pairs = slots.map((slot) => [...words(pick(AUF)), ...words(pick(F2L)).map((t) => toSlot(t, slot))]);
  const oll = [...words(pick(AUF)), ...words(pick(OLL))];
  const pll = [...words(pick(AUF)), ...words(pick(PLL)), ...words(pick(AUF))];
  return { steps: [cross, ...pairs, oll, pll], slots };
}

/** Each step solves its part only on its last move, and no turn repeats the face before it. */
function valid(steps: string[][], slots: number[]): boolean {
  const all = steps.flat();
  if (steps.some((s) => s.length < MIN_STEP_MOVES)) return false;
  for (let i = 1; i < all.length; i++) if (all[i][0].toUpperCase() === all[i - 1][0].toUpperCase()) return false;

  const cube = play(solvedCube(), invertMoves(all));
  for (let s = 0; s < steps.length; s++) {
    for (const move of steps[s]) {
      if (stepDone(cube, s, slots)) return false;
      turn(cube, parseMove(move));
    }
    if (!stepDone(cube, s, slots)) return false;
  }
  return isSolved(cube);
}

/** The scramble and CFOP solution for a day, the same on every device. */
export function dailySolve(seed: string): DailySolve {
  const rand = random(hash(seed));
  for (let tries = 0; tries < 2000; tries++) {
    const { steps, slots } = candidate(rand);
    if (!valid(steps, slots)) continue;
    const starts: number[] = [];
    let at = 0;
    for (const s of steps) {
      starts.push(at);
      at += s.length;
    }
    return {
      steps: steps.map((moves, i) => ({ name: STEP_NAMES[i], moves })),
      moves: steps.flat(),
      starts,
      slots,
    };
  }
  throw new Error(`No valid solve for ${seed}`);
}
