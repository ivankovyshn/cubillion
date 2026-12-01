import type { ReactNode } from "react";

// A generic competition timer: two hand pads on the wings, a console with the
// display in the middle. Drawn in a 400×184 viewBox; the HTML overlays (display,
// button) are positioned in percentages of the same box so everything scales together.

export type Led = "off" | "amber" | "green" | "red";

const VB_W = 400;
const VB_H = 184;
const DISPLAY = { x: 80, y: 16, w: 240, h: 106 };
const BUTTON = { x: 304, y: 146 };

const BODY =
  "M6 86Q6 72 19 67L54 54Q64 50 67 40L71 18Q74 6 87 6L313 6Q326 6 329 18L333 40Q336 50 346 54" +
  "L381 67Q394 72 394 86L394 148Q394 162 380 165L262 180Q200 186 138 180L20 165Q6 162 6 148Z";
const PLATE =
  "M84 12L316 12Q327 12 328 23L332 150Q332 165 317 167L200 175L83 167Q68 165 68 150L72 23Q73 12 84 12Z";

const LED_COLOR: Record<Led, string> = {
  off: "#262a31",
  amber: "var(--color-amber)",
  green: "var(--color-tier-nr)",
  red: "var(--color-tier-wr)",
};

const pct = (v: number, of: number) => `${(v / of) * 100}%`;

interface Props {
  led: Led;
  /** Fills the display window. */
  display: ReactNode;
  /** Round button on the console, right of the wordmark. */
  button?: ReactNode;
  /** Pulse the hand pads (inspection). */
  ready?: boolean;
}

export function Stackmat({ led, display, button, ready = false }: Props) {
  return (
    <div className="relative w-full" style={{ aspectRatio: `${VB_W} / ${VB_H}` }}>
      <svg
        viewBox={`0 0 ${VB_W} ${VB_H}`}
        className="pointer-events-none absolute inset-0 size-full"
        aria-hidden
      >
        <defs>
          <linearGradient id="sm-body" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#1e2128" />
            <stop offset="1" stopColor="#0d0f12" />
          </linearGradient>
          <linearGradient id="sm-plate" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#2b2f37" />
            <stop offset="1" stopColor="#181b20" />
          </linearGradient>
          <pattern id="sm-grid" width="11" height="11" patternUnits="userSpaceOnUse">
            <rect x="1" y="1" width="9" height="9" rx="2" fill="var(--color-tier-beginner)" fillOpacity="0.09" />
          </pattern>
          <filter id="sm-glow" x="-200%" y="-200%" width="500%" height="500%">
            <feGaussianBlur stdDeviation="3" />
          </filter>
        </defs>

        <path d={BODY} fill="url(#sm-body)" stroke="rgb(255 255 255 / 0.09)" />
        <path d={BODY} fill="url(#sm-grid)" />
        <path d={PLATE} fill="url(#sm-plate)" stroke="rgb(255 255 255 / 0.07)" />

        <HandPad x={37} y={108} ready={ready} />
        <HandPad x={363} y={108} ready={ready} mirror />
        <Grip x={14} y={146} angle={7} />
        <Grip x={332} y={146} angle={-7} />

        {led !== "off" && <circle cx="94" cy={BUTTON.y} r="7" fill={LED_COLOR[led]} filter="url(#sm-glow)" />}
        <circle cx="94" cy={BUTTON.y} r="4.5" fill={LED_COLOR[led]} stroke="rgb(0 0 0 / 0.5)" />

        <text
          x="200"
          y={BUTTON.y + 3.5}
          textAnchor="middle"
          fill="rgb(255 255 255 / 0.35)"
          fontFamily="var(--font-mono)"
          fontSize="9.5"
          fontWeight="700"
          letterSpacing="3.2"
        >
          CUBILLION
        </text>
      </svg>

      <div
        className="absolute"
        style={{
          left: pct(DISPLAY.x, VB_W),
          top: pct(DISPLAY.y, VB_H),
          width: pct(DISPLAY.w, VB_W),
          height: pct(DISPLAY.h, VB_H),
        }}
      >
        {display}
      </div>

      {button && (
        <div
          className="absolute -translate-x-1/2 -translate-y-1/2"
          style={{ left: pct(BUTTON.x, VB_W), top: pct(BUTTON.y, VB_H) }}
        >
          {button}
        </div>
      )}
    </div>
  );
}

/** Yellow hand pad. The left hand has its thumb pointing to the console; the right is mirrored. */
function HandPad({ x, y, mirror = false, ready }: { x: number; y: number; mirror?: boolean; ready: boolean }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <circle r="25" fill="var(--color-amber)" className={ready ? "animate-blink" : undefined} />
      <circle r="25" fill="none" stroke="rgb(0 0 0 / 0.35)" strokeWidth="1.5" />
      <g transform={mirror ? "scale(-1 1)" : undefined} fill="#16181c">
        <rect x="-10" y="-3" width="17" height="17" rx="6.5" />
        <rect x="-10" y="-16" width="3.8" height="16" rx="1.9" />
        <rect x="-5.6" y="-19" width="3.8" height="19" rx="1.9" />
        <rect x="-1.2" y="-18" width="3.8" height="18" rx="1.9" />
        <rect x="3.2" y="-14.5" width="3.8" height="14.5" rx="1.9" />
        <rect x="5" y="-1" width="4" height="13" rx="2" transform="rotate(-48 7 9)" />
      </g>
    </g>
  );
}

/** Slanted sensor strip under each hand pad. */
function Grip({ x, y, angle }: { x: number; y: number; angle: number }) {
  return (
    <rect
      x={x}
      y={y}
      width="54"
      height="10"
      rx="5"
      fill="#0a0b0d"
      stroke="rgb(255 255 255 / 0.08)"
      transform={`rotate(${angle} ${x + 27} ${y + 5})`}
    />
  );
}
