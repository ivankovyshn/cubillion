"use client";

import dynamic from "next/dynamic";

// The game reads the local date, the clock and localStorage, so it renders
// only in the browser; the server sends a lightweight shell.
const Game = dynamic(() => import("./Game"), {
  ssr: false,
  loading: () => (
    <div className="flex flex-1 items-center justify-center">
      <span className="animate-blink font-mono text-xs tracking-[0.3em] text-faint">LOADING</span>
    </div>
  ),
});

export default function GameClient() {
  return <Game />;
}
