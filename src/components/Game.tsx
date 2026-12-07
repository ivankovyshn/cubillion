"use client";

import { useCallback, useEffect, useReducer, useRef, useState } from "react";
import { checkAnswer, closenessTier, normalizeAnswer, parseGuess } from "@/lib/answers";
import { GAME } from "@/lib/config";
import { dailySolve, spinMs } from "@/lib/cube";
import { divePrompts, getDive } from "@/lib/dive";
import { clearDive, loadDive, loadPlayer, savePlayer, saveDive } from "@/lib/storage";
import { movesDone } from "@/lib/progress";
import { isTestMode } from "@/lib/testMode";
import type { TierId } from "@/lib/tiers";
import type { Dive, Prompt, PromptResult } from "@/lib/types";
import { Header } from "./Header";
import { HowToModal } from "./HowToModal";
import { IntroScreen } from "./IntroScreen";
import { PlayScreen } from "./PlayScreen";
import { ResultsScreen } from "./ResultsScreen";

type Phase = "intro" | "inspection" | "answering" | "flash" | "results";

interface State {
  dive: Dive;
  /** Test mode: seed of a fresh scramble from Play again; unset = the day's own cube. */
  scramble?: string;
  /** Unlimited replays of today's prompts; see lib/testMode. */
  test: boolean;
  /** Attempts 1–5, then the extra attempts. */
  prompts: Prompt[];
  phase: Phase;
  /** Index of the current prompt. */
  index: number;
  /** performance.now() when the current phase started. */
  phaseStart: number;
  /** Rejected attempts on the current prompt. */
  misses: string[];
  /** The last rejected input had already been tried. */
  repeat: boolean;
  results: PromptResult[];
}

type Action =
  | { type: "start"; at: number }
  | { type: "begin"; at: number }
  | { type: "miss"; input: string }
  | { type: "repeat" }
  | {
      type: "accept";
      tier: TierId;
      display: string;
      answerId: string | null;
      input: string;
      corrected?: boolean;
      at: number;
    }
  | { type: "timeout" }
  | { type: "next"; at: number }
  | { type: "replay"; scramble: string };

function init(): State {
  const dive = getDive(new Date());
  const prompts = divePrompts(dive);
  const test = isTestMode();
  const saved = loadDive(dive.dateKey, test);
  const results = saved?.results.slice(0, prompts.length) ?? [];
  const done = results.length >= prompts.length;
  // A test replay in progress keeps the fresh scramble it was given.
  const scramble = test ? saved?.scramble : undefined;
  return {
    dive: scramble ? { ...dive, solve: dailySolve(scramble) } : dive,
    scramble,
    test,
    prompts,
    phase: done ? "results" : "intro",
    index: results.length,
    phaseStart: 0,
    misses: [],
    repeat: false,
    results,
  };
}

function reducer(state: State, action: Action): State {
  const prompt = state.prompts[state.index];
  switch (action.type) {
    case "start":
      if (state.phase !== "intro") return state;
      return { ...state, phase: "inspection", index: state.results.length, phaseStart: action.at, misses: [], repeat: false };

    case "begin":
      if (state.phase !== "inspection") return state;
      return { ...state, phase: "answering", phaseStart: action.at };

    case "miss":
      if (state.phase !== "answering") return state;
      return { ...state, misses: [...state.misses, action.input], repeat: false };

    case "repeat":
      if (state.phase !== "answering") return state;
      return { ...state, repeat: true };

    case "accept": {
      if (state.phase !== "answering") return state;
      const result: PromptResult = {
        promptId: prompt.id,
        tier: action.tier,
        display: action.display,
        answerId: action.answerId,
        input: action.input,
        misses: state.misses,
        corrected: action.corrected,
        msUsed: Math.min(GAME.answerMs, Math.max(0, action.at - state.phaseStart)),
      };
      return { ...state, phase: "flash", results: [...state.results, result] };
    }

    case "timeout": {
      if (state.phase !== "answering") return state;
      const result: PromptResult = {
        promptId: prompt.id,
        tier: "dnf",
        display: null,
        answerId: null,
        input: null,
        misses: state.misses,
        msUsed: GAME.answerMs,
      };
      return { ...state, phase: "flash", results: [...state.results, result] };
    }

    case "next": {
      if (state.phase !== "flash") return state;
      const index = state.index + 1;
      if (index >= state.prompts.length) return { ...state, phase: "results" };
      return { ...state, phase: "inspection", index, phaseStart: action.at, misses: [], repeat: false };
    }

    case "replay":
      return {
        ...state,
        dive: { ...state.dive, solve: dailySolve(action.scramble) },
        scramble: action.scramble,
        phase: "intro",
        index: 0,
        phaseStart: 0,
        misses: [],
        repeat: false,
        results: [],
      };
  }
}

export default function Game() {
  const [state, dispatch] = useReducer(reducer, undefined, init);
  const [helpOpen, setHelpOpen] = useState(false);
  const [player, setPlayer] = useState(loadPlayer);
  const { dive, scramble, test, prompts, phase, index, results } = state;

  // Persist progress after every answer, so a reload resumes instead of restarting.
  useEffect(() => {
    if (results.length > 0) saveDive({ dateKey: dive.dateKey, number: dive.number, results, scramble }, test);
  }, [dive, results, test, scramble]);

  const next = useCallback(() => dispatch({ type: "next", at: performance.now() }), []);

  // Today's cube: how many solution moves the results so far have played, and how
  // long the latest answer's moves take to turn (the result is shown after them).
  const done = movesDone(dive.solve, results);
  const before = movesDone(dive.solve, results.slice(0, index));
  const reduced = typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const spin = phase === "flash" && !reduced ? spinMs(dive.solve.moves, before, done) : 0;

  // Result flash: once the cube has turned, advance automatically, or right away on Enter / tap.
  useEffect(() => {
    if (phase !== "flash") return;
    const id = setTimeout(next, spin + GAME.flashMs);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Enter" && !e.repeat) {
        e.preventDefault();
        next();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => {
      clearTimeout(id);
      window.removeEventListener("keydown", onKey);
    };
  }, [phase, index, next, spin]);

  // iOS opens the keyboard only for a focus() made during a tap, and the answer
  // input doesn't exist yet when Start is tapped. So the tap focuses a stand-in
  // input, and the answer input takes the focus over (keyboard still up) on mount.
  const keyboard = useRef<HTMLInputElement>(null);
  const start = useCallback(() => {
    keyboard.current?.focus({ preventScroll: true });
    dispatch({ type: "start", at: performance.now() });
  }, []);
  const begin = useCallback((at: number) => dispatch({ type: "begin", at }), []);
  const timeout = useCallback(() => dispatch({ type: "timeout" }), []);

  const answer = (input: string): boolean => {
    const at = performance.now();
    const prompt = prompts[index];
    if (prompt.kind === "closest") {
      // One guess only; anything that isn't a number is ignored rather than counted.
      const guess = parseGuess(input);
      if (guess === null) return false;
      const tier = closenessTier(prompt, guess);
      dispatch({ type: "accept", tier, display: String(guess), answerId: null, input, at });
      return true;
    }
    const check = checkAnswer(prompt, input);
    if (check.ok) {
      const { tier, display, id } = check.answer;
      dispatch({ type: "accept", tier, display, answerId: id, input, corrected: check.corrected, at });
    } else {
      const key = normalizeAnswer(input, prompt.ignoreWords);
      const tried = state.misses.some((m) => normalizeAnswer(m, prompt.ignoreWords) === key);
      dispatch(tried ? { type: "repeat" } : { type: "miss", input });
    }
    return check.ok;
  };

  const rename = (name: string) => {
    const next = { ...player, name };
    setPlayer(next);
    savePlayer(next);
  };

  // Test mode: same prompts, but a fresh scramble every time, to see how different days' cubes play.
  const replay = () => {
    clearDive(dive.dateKey, test);
    dispatch({ type: "replay", scramble: `${dive.dateKey}:${Math.random().toString(36).slice(2, 10)}` });
  };

  const help = () => setHelpOpen(true);
  const playing = phase === "inspection" || phase === "answering" || phase === "flash";

  return (
    <>
      {/* The play screen has a header of its own (and none while the keyboard is up). */}
      {!playing && <Header onHelp={help} />}
      {phase === "intro" && (
        <IntroScreen dive={dive} answered={results.length} test={test} onStart={start} onHelp={help} />
      )}
      {playing && (
        <PlayScreen
          prompt={prompts[index]}
          index={index}
          total={prompts.length}
          phase={phase}
          phaseStart={state.phaseStart}
          misses={state.misses}
          repeat={state.repeat}
          results={results}
          onBegin={begin}
          onAnswer={answer}
          onTimeout={timeout}
          onNext={next}
          onHelp={help}
          solve={dive.solve}
          done={done}
        />
      )}
      {phase === "results" && (
        <ResultsScreen
          dive={dive}
          prompts={prompts}
          results={results}
          player={player}
          onRename={rename}
          onReplay={test ? replay : undefined}
        />
      )}
      <HowToModal open={helpOpen} onClose={() => setHelpOpen(false)} />
      <input
        ref={keyboard}
        aria-hidden
        tabIndex={-1}
        className="pointer-events-none fixed top-0 left-0 size-px text-base opacity-0"
      />
    </>
  );
}
