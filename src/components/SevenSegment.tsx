// Seven-segment LCD text, drawn as SVG so the timer looks like a Stackmat
// display without a custom font. Unlit segments stay faintly visible, like a real LCD.

type Seg = "a" | "b" | "c" | "d" | "e" | "f" | "g";

//  aaa
// f   b
//  ggg
// e   c
//  ddd
const GLYPHS: Record<string, string> = {
  "0": "abcdef",
  "1": "bc",
  "2": "abdeg",
  "3": "abcdg",
  "4": "bcfg",
  "5": "acdfg",
  "6": "acdefg",
  "7": "abc",
  "8": "abcdefg",
  "9": "abcdfg",
  "-": "g",
  " ": "",
  A: "abcefg",
  b: "cdefg",
  C: "adef",
  d: "bcdeg",
  E: "adefg",
  F: "aefg",
  H: "bcefg",
  L: "def",
  n: "ceg",
  O: "abcdef",
  o: "cdeg",
  P: "abefg",
  r: "eg",
  S: "acdfg",
  U: "bcdef",
};

const SEGS: Seg[] = ["a", "b", "c", "d", "e", "f", "g"];

const W = 54; // digit width
const H = 100; // digit height
const T = 10; // segment thickness
const G = 1.8; // gap at segment joints
const SPACING = 9; // between characters
const NARROW = 16; // width of ":" and "."
const SKEW_DEG = 7;

const h = T / 2;
const x0 = h;
const x1 = W - h;
const y0 = h;
const ym = H / 2;
const y1 = H - h;

const horiz = (xa: number, xb: number, y: number) =>
  `${xa},${y} ${xa + h},${y - h} ${xb - h},${y - h} ${xb},${y} ${xb - h},${y + h} ${xa + h},${y + h}`;
const vert = (x: number, ya: number, yb: number) =>
  `${x},${ya} ${x + h},${ya + h} ${x + h},${yb - h} ${x},${yb} ${x - h},${yb - h} ${x - h},${ya + h}`;

const SEG_POINTS: Record<Seg, string> = {
  a: horiz(x0 + G, x1 - G, y0),
  b: vert(x1, y0 + G, ym - G),
  c: vert(x1, ym + G, y1 - G),
  d: horiz(x0 + G, x1 - G, y1),
  e: vert(x0, ym + G, y1 - G),
  f: vert(x0, y0 + G, ym - G),
  g: horiz(x0 + G, x1 - G, ym),
};

const DOT = T * 0.95;
const dotX = (NARROW - DOT) / 2;

/** Characters drawn in a narrow cell instead of a full digit cell. */
const isNarrow = (ch: string) => ch === ":" || ch === "." || ch === "I";

function Cell({ ch, lit }: { ch: string; lit: boolean }) {
  if (ch === "I") {
    // A single centred bar, so "I" doesn't read as "1".
    const cx = NARROW / 2;
    return (
      <>
        <polygon points={vert(cx, y0 + G, ym - G)} />
        <polygon points={vert(cx, ym + G, y1 - G)} />
      </>
    );
  }
  if (ch === ":") {
    return (
      <>
        <rect x={dotX} y={H * 0.3 - DOT / 2} width={DOT} height={DOT} rx={1.5} />
        <rect x={dotX} y={H * 0.7 - DOT / 2} width={DOT} height={DOT} rx={1.5} />
      </>
    );
  }
  if (ch === ".") {
    return <rect x={dotX} y={H - DOT} width={DOT} height={DOT} rx={1.5} />;
  }
  const on = GLYPHS[ch] ?? "";
  return (
    <>
      {SEGS.filter((s) => (lit ? on.includes(s) : true)).map((s) => (
        <polygon key={s} points={SEG_POINTS[s]} />
      ))}
    </>
  );
}

interface Props {
  value: string;
  color: string;
  className?: string;
  /** Accessible text; defaults to `value`. */
  label?: string;
  glow?: boolean;
}

export function SevenSegment({ value, color, className, label, glow = true }: Props) {
  const cells: { ch: string; x: number }[] = [];
  let x = 0;
  [...value].forEach((ch, i) => {
    if (i > 0) x += SPACING;
    cells.push({ ch, x });
    x += isNarrow(ch) ? NARROW : W;
  });

  const skewPad = Math.tan((SKEW_DEG * Math.PI) / 180) * H;
  const width = x + skewPad;
  const m = 14; // room for the glow

  return (
    <svg
      viewBox={`${-m} ${-m} ${width + 2 * m} ${H + 2 * m}`}
      className={className}
      role="img"
      aria-label={label ?? value}
    >
      <g transform={`translate(${skewPad} 0) skewX(${-SKEW_DEG})`}>
        <g fill="rgb(255 255 255 / 0.045)">
          {cells.map(({ ch, x: cx }, i) => (
            <g key={i} transform={`translate(${cx} 0)`}>
              <Cell ch={isNarrow(ch) ? ch : " "} lit={false} />
            </g>
          ))}
        </g>
        <g
          fill={color}
          style={{
            filter: glow
              ? `drop-shadow(0 0 7px color-mix(in oklab, ${color} 55%, transparent))`
              : undefined,
            transition: "fill 160ms linear",
          }}
        >
          {cells.map(({ ch, x: cx }, i) => (
            <g key={i} transform={`translate(${cx} 0)`}>
              <Cell ch={ch} lit />
            </g>
          ))}
        </g>
      </g>
    </svg>
  );
}
