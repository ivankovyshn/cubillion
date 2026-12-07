# Cubillion

Daily cubing trivia: five attempts and two extra attempts a day, the same for everyone. Type any answer that fits — the rarer it is, the better the result written on your score sheet, and the further it gets today's cube towards solved.

## Run it

```bash
npm install
npm run dev
```

Open http://localhost:3000.

**Live:** https://ivankovyshn.github.io/cubillion/ (test mode: https://ivankovyshn.github.io/cubillion/?test). Every push to `main` builds the game as static files and publishes it to GitHub Pages (`.github/workflows/pages.yml`). Pages has no server, so this hosting is for the design stage only; it changes once there is an answer database.

**On a phone**, Share → Add to Home Screen puts the game on the home screen with its own icon, and it opens like an app, without the browser bars. It opens the page it was added from, so adding it from the `?test` link keeps test mode. A home-screen app keeps its own saved results, apart from the browser's.

**Test mode** lets you play today's prompts as many times as you like: the results screen gets a **Play again** button, and test plays are saved apart from the real daily result. Every Play again also gets a fresh scramble for the cube, so you can see how different days' cubes play (the first test play uses the day's own). It is always on under `npm run dev`; on any other build add `?test` to the URL.

## How a round works

1. **Inspection** (3 s): the prompt is shown; typing or Enter starts the answer timer early.
2. **Answer** (25 s): the answer is typed into the timer's display. Wrong answers shake and can be retried until time runs out (then DNF).
3. **The cube turns**, then the result shows, then the next prompt.
4. **Extra attempts** (two): a question with an exact number each (a year, a count). One guess; the result depends on how close it is (bands are set per question, e.g. exact = WR, ±1 = CR).
5. **Score sheet**: today's cube as the answers left it, every result written on a WCA-style score sheet, then share text and the answer boards.

There are no points and no total: the score sheet is the result.

### Today's cube

Every day has a scramble and a CFOP solution, the same for everyone (`src/lib/cube.ts`, seeded by the date). Attempt 1 is the cross, attempts 2–5 the four F2L pairs, extra 1 OLL and extra 2 PLL. Each answer plays moves of that solution, in order:

| Result | Moves |
| --- | --- |
| WR | the whole step of its attempt |
| CR / NR / Beginner / Newcomer | 5 / 4 / 2 / 1 (`CUBE_MOVES` in `src/lib/config.ts`) |
| DNF | none |

Moves carry over: after a short answer, the next one first finishes the step left open. Every step is at least 6 moves, so only a WR finishes a step on its own, and only seven WRs solve the cube. The day's solution is built backwards (real algorithms, then the scramble is the whole solution undone), so every step solves exactly its part on its last move.

The player is told what each answer was worth. Under the cube a bar shows how far it is from solved: one track per step, filled move by move as the cube turns, each answer's moves in its tier's colour (`SolveProgress`). The result line says “+5 moves”, and the results screen repeats it for every answer. With the phone keyboard up there is room for the bar only, so the result line also says where the cube stands (“F2L pair 2 · 3 of 8”). The result appears when the cube stops, and the cube keeps to its schedule even when frames come late.

| Result   | Meaning (attempts 1–5) | Colour |
| -------- | ---------------------- | ------ |
| WR       | Almost nobody says this | red    |
| CR       | Very rare              | yellow |
| NR       | Rare                   | green  |
| Beginner | Uncommon               | blue   |
| Newcomer | What everyone says     | white  |
| DNF      | Not on the list, or out of time | grey |

Score sheet fields: Event and Group are fixed (`SCORE_SHEET` in `src/lib/config.ts`), Round is the day's number, ID is a random competitor number kept on the device, Name is typed by the player, Scr is the prompt's category code, Judge is the game's initials, Comp is the player's initials, Time limit is the answer time.

## Where things live

| Path | What |
| --- | --- |
| `src/data/demo-dive.ts` | **Placeholder** prompts, answer lists (tiers are guesses) and extra-attempt questions |
| `src/lib/config.ts` | Attempts, timings, launch date, share URL, printed score-sheet fields |
| `src/lib/tiers.ts` | Result names and colours |
| `src/lib/answers.ts` | Answer matching and extra-attempt judging (moves server-side later) |
| `src/lib/cube.ts` | Cube model, moves, algorithms and the daily scramble + solution |
| `src/lib/progress.ts` | Which solution moves each result played, and where that leaves the cube |
| `src/components/Cube3D.tsx` | The 3D cube (CSS 3D, animated turns) |
| `src/components/SolveProgress.tsx` | The bar under the cube: progress through the seven steps |
| `src/app/manifest.ts`, `src/app/apple-icon.png`, `public/icons/` | Home-screen app: name, icons (drawn by `scripts/app-icons.sh`) |
| `src/components/Game.tsx` | Game state machine |
| `src/components/Stackmat.tsx` | The timer the answer is typed into |
| `src/components/ScoreSheet.tsx` | The paper score sheet |
| `src/components/SevenSegment.tsx` | LCD digits |

Progress and results are kept in `localStorage`, keyed by date; the player's name and ID too.

## Not built yet

Real answer database and server-side checking, crowd-measured rarity, stats and streaks, accounts.
