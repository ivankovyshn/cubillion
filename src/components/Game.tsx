"use client";

import { useCallback, useEffect, useReducer, useState } from "react";
import { checkAnswer } from "@/lib/answers";
import { GAME } from "@/lib/config";
import { getDive } from "@/lib/dive";
import { clearDive, loadDive, saveDive } from "@/lib/storage";
import { TIERS } from "@/lib/tiers";
import type { Answer, Dive, PromptResult } from "@/lib/types";
import { Header } from "./Header";
import { HowToModal } from "./HowToModal";
import { IntroScreen } from "./IntroScreen";
import { PlayScreen } from "./PlayScreen";
import { ResultsScreen } from "./ResultsScreen";

type Phase = "intro" | "inspection" | "answering" | "flash" | "results";

interface State {
  dive: Dive;
  phase: Phase;
  /** Index of the current prompt. */
  index: number;
  /** performance.now() when the current phase started. */
  phaseStart: number;
  /** Rejected attempts on the current prompt. */
  misses: string[];
  results: PromptResult[];
}

type Action =
  | { type: "start"; at: number }
  | { type: "begin"; at: number }
  | { type: "miss"; input: string }
  | { type: "accept"; answer: Answer; input: string; at: number }
  | { type: "timeout" }
  | { type: "next"; at: number }
  | { type: "replay" };

function init(): State {
  const dive = getDive(new Date());
  const results = loadDive(dive.dateKey)?.results.slice(0, dive.prompts.length) ?? [];
  const done = results.length >= dive.prompts.length;
  return {
    dive,
    phase: done ? "results" : "intro",
    index: results.length,
    phaseStart: 0,
    misses: [],
    results,
  };
}

function reducer(state: State, action: Action): State {
  const prompt = state.dive.prompts[state.index];
  switch (action.type) {
    case "start":
      if (state.phase !== "intro") return state;
      return { ...state, phase: "inspection", index: state.results.length, phaseStart: action.at, misses: [] };

    case "begin":
      if (state.phase !== "inspection") return state;
      return { ...state, phase: "answering", phaseStart: action.at };

    case "miss":
      if (state.phase !== "answering") return state;
      return { ...state, misses: [...state.misses, action.input] };

    case "accept": {
      if (state.phase !== "answering") return state;
      const { answer } = action;
      const result: PromptResult = {
        promptId: prompt.id,
        answerId: answer.id,
        display: answer.display,
        input: action.input,
        tier: answer.tier,
        points: TIERS[answer.tier].points,
        misses: state.misses,
        msUsed: Math.min(GAME.answerMs, Math.max(0, action.at - state.phaseStart)),
      };
      return { ...state, phase: "flash", results: [...state.results, result] };
    }

    case "timeout": {
      if (state.phase !== "answering") return state;
      const result: PromptResult = {
        promptId: prompt.id,
        answerId: null,
        display: null,
        input: null,
        tier: "dnf",
        points: 0,
        misses: state.misses,
        msUsed: GAME.answerMs,
      };
      return { ...state, phase: "flash", results: [...state.results, result] };
    }

    case "next": {
      if (state.phase !== "flash") return state;
      const index = state.index + 1;
      if (index >= state.dive.prompts.length) return { ...state, phase: "results" };
      return { ...state, phase: "inspection", index, phaseStart: action.at, misses: [] };
    }

    case "replay":
      return { ...state, phase: "intro", index: 0, phaseStart: 0, misses: [], results: [] };
  }
}

export default function Game() {
  const [state, dispatch] = useReducer(reducer, undefined, init);
  const [helpOpen, setHelpOpen] = useState(false);
  const { dive, phase, index, results } = state;

  // Persist progress after every answer, so a reload resumes instead of restarting.
  useEffect(() => {
    if (results.length > 0) saveDive({ dateKey: dive.dateKey, number: dive.number, results });
  }, [dive, results]);

  const next = useCallback(() => dispatch({ type: "next", at: performance.now() }), []);

  // Tier flash: advance automatically, or right away on Enter / tap.
  useEffect(() => {
    if (phase !== "flash") return;
    const id = setTimeout(next, GAME.flashMs);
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
  }, [phase, index, next]);

  const start = useCallback(() => dispatch({ type: "start", at: performance.now() }), []);
  const begin = useCallback((at: number) => dispatch({ type: "begin", at }), []);
  const timeout = useCallback(() => dispatch({ type: "timeout" }), []);

  const answer = (input: string): boolean => {
    const check = checkAnswer(dive.prompts[index], input);
    if (check.ok) dispatch({ type: "accept", answer: check.answer, input, at: performance.now() });
    else dispatch({ type: "miss", input });
    return check.ok;
  };

  const replay = () => {
    clearDive(dive.dateKey);
    dispatch({ type: "replay" });
  };

  return (
    <>
      <Header onHelp={() => setHelpOpen(true)} />
      {phase === "intro" && <IntroScreen dive={dive} answered={results.length} onStart={start} />}
      {(phase === "inspection" || phase === "answering" || phase === "flash") && (
        <PlayScreen
          key={index}
          prompt={dive.prompts[index]}
          index={index}
          total={dive.prompts.length}
          phase={phase}
          phaseStart={state.phaseStart}
          misses={state.misses}
          results={results}
          onBegin={begin}
          onAnswer={answer}
          onTimeout={timeout}
          onNext={next}
        />
      )}
      {phase === "results" && (
        <ResultsScreen
          dive={dive}
          results={results}
          onReplay={process.env.NODE_ENV === "development" ? replay : undefined}
        />
      )}
      <HowToModal open={helpOpen} onClose={() => setHelpOpen(false)} />
    </>
  );
}
