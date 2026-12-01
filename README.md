# Cubillion

Daily cubing trivia: five attempts and an extra attempt a day, the same for everyone. Type any answer that fits — the rarer it is, the better the result written on your score sheet.

## Run it

```bash
npm install
npm run dev
```

Open http://localhost:3000.

**Live:** https://ivankovyshn.github.io/cubillion/ (test mode: https://ivankovyshn.github.io/cubillion/?test). Every push to `main` builds the game as static files and publishes it to GitHub Pages (`.github/workflows/pages.yml`). Pages has no server, so this hosting is for the design stage only; it changes once there is an answer database.

**Test mode** lets you play today's prompts as many times as you like: the results screen gets a **Play again** button, and test plays are saved apart from the real daily result. It is always on under `npm run dev`; on any other build add `?test` to the URL.

## How a round works

1. **Inspection** (3 s): the prompt is shown; typing or Enter starts the answer timer early.
2. **Answer** (25 s): the answer is typed into the timer's display. Wrong answers shake and can be retried until time runs out (then DNF).
3. **Result flash**: only the result, then the next prompt.
4. **Extra attempt**: one question with an exact number (a year, a count). One guess; the result depends on how close it is (bands are set per question, e.g. exact = WR, ±1 = CR).
5. **Score sheet**: every result written on a WCA-style score sheet, then share text and the answer boards.

There are no points and no total: the score sheet is the result.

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
| `src/components/Game.tsx` | Game state machine |
| `src/components/Stackmat.tsx` | The timer the answer is typed into |
| `src/components/ScoreSheet.tsx` | The paper score sheet |
| `src/components/SevenSegment.tsx` | LCD digits |

Progress and results are kept in `localStorage`, keyed by date; the player's name and ID too.

## Not built yet

Real answer database and server-side checking, crowd-measured rarity, stats and streaks, accounts.
