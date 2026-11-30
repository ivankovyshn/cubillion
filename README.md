# Cubillion

Daily cubing trivia: seven prompts a day, the same for everyone. Type any answer that fits — the rarer it is, the faster your "solve".

## Run it

```bash
npm install
npm run dev
```

Open http://localhost:3000. In development the results screen has a **Replay today** button.

## How a dive works

1. **Inspection** (5 s): the prompt is shown; typing or Enter starts the answer timer early.
2. **Answer** (25 s): wrong answers shake and can be retried until time runs out (then DNF).
3. **Tier flash**: the answer's tier, then the next prompt.
4. **Results**: total points → solve time, share text, breakdown with the answer board.

| Tier   | Points | Colour |
| ------ | -----: | ------ |
| WR     |    100 | red    |
| NR     |     75 | green  |
| Sub-10 |     50 | orange |
| Sub-20 |     30 | blue   |
| +2     |     20 | yellow |
| LBL    |     10 | white  |
| DNF    |      0 | grey   |

## Where things live

| Path | What |
| --- | --- |
| `src/data/demo-dive.ts` | **Placeholder** prompts and answer lists (tiers are guesses) |
| `src/lib/config.ts` | Timings, launch date, share URL |
| `src/lib/tiers.ts` | Tier names, points, colours |
| `src/lib/scoring.ts` | Points → solve time |
| `src/lib/answers.ts` | Answer normalisation and matching (moves server-side later) |
| `src/components/Game.tsx` | Game state machine |
| `src/components/SevenSegment.tsx` | Stackmat-style LCD digits |

Progress and results are kept in `localStorage`, keyed by date.

## Not built yet

Real answer database and server-side checking, crowd-measured rarity, stats and streaks, accounts.
