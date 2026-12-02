"use client";

import { useSyncExternalStore } from "react";

// The part of the page the player can actually see. On a phone the on-screen
// keyboard covers the bottom of the page without making it shorter (iOS Safari),
// and the browser scrolls the view to keep the focused input visible. The visual
// viewport reports both: the height left above the keyboard and how far down the
// view has moved.

function subscribe(onChange: () => void) {
  const vv = window.visualViewport;
  if (!vv) return () => {};
  vv.addEventListener("resize", onChange);
  vv.addEventListener("scroll", onChange);
  return () => {
    vv.removeEventListener("resize", onChange);
    vv.removeEventListener("scroll", onChange);
  };
}

const height = () => window.visualViewport?.height ?? window.innerHeight;
const top = () => window.visualViewport?.offsetTop ?? 0;
const none = () => 0;

/** Visible height and its offset from the top of the page, in CSS pixels. */
export function useVisibleViewport(): { height: number; top: number } {
  return {
    height: useSyncExternalStore(subscribe, height, none),
    top: useSyncExternalStore(subscribe, top, none),
  };
}
