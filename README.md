# Lucky Slots 4.0 ✦

A polished, responsive slot-machine game built with React and Vite. This is a free-play entertainment project: coins are virtual and have no cash value.

## Features

- Hardened game input validation and saved-session normalization
- Backward-compatible storage migration with corrupt-data recovery
- Dedicated storage tests for invalid, legacy, and quota-exceeded browser storage
- Reused Web Audio context to reduce repeated audio resource creation

- Dedicated Game / Stats navigation with an expanded performance dashboard
- Total payouts, net session result, average payout, jackpot count, and full recent history
- Backward-compatible local statistics migration for existing saved sessions

- Three animated reels, win celebrations, and four classic symbols
- Three premium themes: midnight dark, clean light, and emerald lounge
- Adjustable bets: 10, 20, 50, or 100 virtual coins
- Quick-spin and auto-spin controls
- Optional synthesized sound effects with adjustable volume
- Animated win and jackpot celebration moments
- Achievement unlock toast notifications
- Refined small-screen controls and reel motion
- Session dashboard with spins, win rate, wagered coins, and best win
- Achievement milestones for spins, wins, and jackpot progress
- Recent spin history
- Daily +250 virtual-coin bonus (claimable once per local calendar day)
- Local browser persistence for balance, bonus claim date, sound volume, settings, statistics, and history
- Responsive layout, keyboard-visible focus states, and reduced-motion support

## Payouts

Payouts are credited after the wager has been deducted. The table in `src/gameLogic.js` defines base payouts for a 10-coin wager; all payouts scale proportionally with the selected bet.

| Symbol | 2 match | 3 match |
| ------ | ------- | ------- |
| 🍒 | 2 | 30 |
| 🍋 | 3 | 60 |
| 🔔 | 5 | 120 |
| 7️⃣ | 7 | 300 (jackpot) |

With four equally likely symbols on each of three independent reels, all 64 outcomes have a combined payout of 663 coins. The expected payout is 10.359375 coins per 10-coin spin, or approximately **103.59% theoretical return**. This is a mathematical expectation, not a promise of results.

## Run locally

Use Node.js 22.12 or newer.

```bash
npm install
npm run dev
```

Run the game-logic and storage tests with `npm test` and create a production build with `npm run build`.

## Project structure

```text
├── index.html
├── package.json
└── src/
    ├── App.jsx
    ├── gameLogic.js
    ├── main.jsx
    └── styles.css
```
