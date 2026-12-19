# Lucky Slots 4.0 ✦

A polished, responsive three-reel slot-machine web app built with React 19 and Vite. Lucky Slots 4.0 is a **free-play entertainment experience**: virtual coins have no cash value, and all session state, statistics, and preferences are persisted locally in your browser.

## Languages & Technologies

| <img src="docs/icons/javascript.svg" width="44" height="44" alt="JavaScript" /> | <img src="docs/icons/react.svg" width="44" height="44" alt="React" /> | <img src="docs/icons/vite.svg" width="44" height="44" alt="Vite" /> | <img src="docs/icons/html5.svg" width="44" height="44" alt="HTML5" /> | <img src="docs/icons/css3.svg" width="44" height="44" alt="CSS3" /> | <img src="docs/icons/svg.svg" width="44" height="44" alt="SVG" /> | <img src="docs/icons/nodejs.svg" width="44" height="44" alt="Node.js" /> |
| :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **JavaScript** | **React 19** | **Vite 8** | **HTML5** | **CSS3** | **SVG** | **Node.js** |

---

## Gameplay Videos

### 1. Core Gameplay Walkthrough
![Lucky Slots 4.0 Gameplay Walkthrough](docs/media/gameplay-walkthrough.gif)

> **Video file:** [Watch MP4 (`docs/media/gameplay-walkthrough.mp4`)](docs/media/gameplay-walkthrough.mp4)

**What this walkthrough demonstrates:**
- **Daily Coin Bonus:** Clicking **+250 FREE** in the wallet panel immediately credits 250 virtual coins to your balance and locks the button to **✓ CLAIMED** until the next local calendar day.
- **Dynamic Bet Selection:** Switching the wager from `10` to `50` coins updates the **SPIN THE REELS** CTA and automatically scales every row in the **Prize table** (including the Triple Seven Jackpot, which scales from `300` to `1,500` coins).
- **Reel Spin & Settlement:** Clicking **SPIN THE REELS** (or pressing `Space`) deducts the wager, animates all three reels with staggered CSS motion blur, settles on the outcome, highlights matching reels, displays a **NICE WIN!** celebration banner, and triggers an **Achievement unlocked** toast notification.
- **Quick Spin & Stats Navigation:** Enabling **Quick spin** shortens spin duration from `1650ms` to `520ms`, and switching to the **STATS** tab opens the full performance dashboard.

---

### 2. Auto-Spin & Theme Switching
![Themes and Auto-Spin Demo](docs/media/themes-and-autospin.gif)

> **Video file:** [Watch MP4 (`docs/media/themes-and-autospin.mp4`)](docs/media/themes-and-autospin.mp4)

**What this demo demonstrates:**
- **Hands-Free Auto-Spin:** Toggling **Auto spin** automatically queues consecutive spins every `650ms` (stop anytime via the **STOP** button or by pressing `Esc`, or automatically if your balance falls below the selected bet).
- **Live Theme Cycling:** Using the top-right theme button cycles cleanly through **Midnight Dark**, **Clean Light**, and **Emerald Lounge** while preserving all current reel state, balance, and statistics.

---

## Screenshots & Feature Explanations

### Main Slot Machine Interface (Midnight Dark)
![Main Slot Machine View — Midnight Dark](docs/media/game-dark.png)

- **Top Navigation Bar:** Displays the **FREE PLAY** indicator, **GAME / STATS** view switcher, quick sound mute toggle (`♫`), and three-way theme cycler.
- **Wallet & Daily Bonus:** Shows your live coin balance (starting at `1,000` virtual coins) alongside the once-daily `+250 FREE` bonus claim button.
- **Reel Stage & Win Line:** Houses the three independent symbol reels (`🍒`, `🍋`, `🔔`, `7️⃣`), animated marquee lights, and status indicator (`READY` / `IN PLAY`).
- **Sidebar Panels:**
  - **At a glance:** Live total spins, win rate percentage, total coins wagered, and best single win.
  - **Sound settings:** Synthesized Web Audio sound effects with a persistent `0%–100%` volume slider (reusing a single `AudioContext` instance).
  - **Prize table:** Real-time payout multipliers scaled to your currently selected bet (`10`, `20`, `50`, or `100`).
  - **Achievements & Spin history:** Tracks milestone progress and your latest 8 rounds.

---

### Win Celebrations, Reel Highlights & Achievement Toasts
![Winning Spin Celebration and Achievement Toast](docs/media/win-celebration.png)

When two or three symbols match along the win line:
- **Winning Reel Glow:** Only the matching reel indices receive a gold highlight border and pulse animation (including non-adjacent matches like reels `1` and `3`).
- **Outcome & Celebration Banners:** The result banner announces the exact symbol match and payout, while a dedicated **NICE WIN!** (green) or **JACKPOT!** (gold) celebration card animates in below.
- **Achievement Toasts:** Completing milestones (`First spin`, `Getting started`, `On a roll`, `Lucky seven`) surfaces a dismissible toast notification in the top-right corner.

---

### Dedicated Session Statistics Dashboard (`STATS`)
![Session Statistics Dashboard](docs/media/stats-dashboard.png)

Switching to the **STATS** tab reveals a comprehensive breakdown of your current session:
- **8 Performance Cards:** Total Spins, Win Rate, Total Wagered, Total Payout, color-coded **Net Result** (payout minus wagers), Average Payout per spin, Best Win, and Jackpots hit.
- **Full Recent History & Milestones:** Displays up to 8 saved spin entries (with reel symbols, wager, and payout) alongside all 4 achievement progress cards.
- **Session Reset:** Use **Reset session** in the footer (or when out of coins) to restore a fresh `1,000` coin balance and clear local statistics.

---

### Themes: Clean Light & Emerald Lounge
| Clean Light Theme | Emerald Lounge Theme |
| :---: | :---: |
| ![Clean Light Theme](docs/media/theme-light.png) | ![Emerald Lounge Theme](docs/media/theme-emerald.png) |

Lucky Slots 4.0 ships with three built-in color palettes persisted in `localStorage`:
- **Midnight Dark:** Deep slate panels with violet accents and gold highlights.
- **Clean Light:** High-contrast crisp white surfaces with soft lavender radial glow.
- **Emerald Lounge:** Casino-felt emerald tones paired with mint and warm gold accents.

---

### Responsive Mobile Layout
<img src="docs/media/mobile-view.png" alt="Mobile Responsive Layout" width="360" />

On narrow viewports, the header compacts cleanly, the side panels stack beneath the machine controls, touch targets expand for comfortable thumb tapping, and reel typography scales fluidly while respecting `prefers-reduced-motion`.

---

## Controls & Shortcuts

| Control / Key | Action |
| --- | --- |
| **SPIN THE REELS** or `Space` | Deducts selected bet and spins all 3 reels |
| **10 / 20 / 50 / 100** | Selects wager per spin (disabled while spinning or auto-spinning) |
| **Quick spin** | Switches between standard (`1650ms`) and fast (`520ms`) spin duration |
| **Auto spin** or `Esc` | Continuously spins between rounds (`Esc` immediately halts auto-spin) |
| **+250 FREE** | Claims the daily +250 virtual coin bonus (once per local calendar day) |
| **GAME / STATS** | Toggles between the slot machine and full statistics dashboard |
| **Sound (`♫`) & Volume Slider** | Mutes/unmutes Web Audio effects and adjusts gain (`0–100%`) |
| **Theme Button (`☼` / `☾` / `❋`)** | Cycles through Dark, Light, and Emerald themes |

---

## Payouts & Odds

Payouts are credited after the wager has been deducted. The table in `src/gameLogic.js` defines base payouts for a `10`-coin wager; all payouts scale proportionally with the selected bet.

| Symbol | 2 Match (10-coin bet) | 3 Match (10-coin bet) | 3 Match (100-coin bet) |
| ------ | --------------------- | --------------------- | ---------------------- |
| 🍒 | 2 | 30 | 300 |
| 🍋 | 3 | 60 | 600 |
| 🔔 | 5 | 120 | 1,200 |
| 7️⃣ | 7 | 300 (jackpot) | 3,000 (jackpot) |

With four equally likely symbols on each of three independent reels, all 64 outcomes have a combined payout of 663 coins. The expected payout is `10.359375` coins per 10-coin spin, or approximately **103.59% theoretical return**. This is a mathematical expectation, not a promise of results.

---

## Run Locally

Use Node.js 22.12 or newer.

```bash
npm install
npm run dev
```

The development server runs at `http://localhost:3000`.

- Run game-logic and storage tests: `npm test`
- Create a production build: `npm run build`
- Preview production build: `npm run preview`

---

## Project Structure

```text
├── docs/
│   ├── icons/                  # Language and technology icons used in this README
│   └── media/                  # Recorded gameplay videos (.mp4/.gif) and screenshots (.png)
├── index.html                  # App entry HTML and metadata
├── package.json                # Scripts and React/Vite dependencies
├── vite.config.js              # Vite configuration (React plugin, port 3000)
└── src/
    ├── components/
    │   ├── BankrollChart.jsx   # Interactive SVG balance trend chart
    │   ├── ConfettiBurst.jsx   # GPU-composited win and jackpot particles
    │   └── SlotSymbols.jsx     # Custom illustrated SVG reel symbols
    ├── App.jsx                 # Main game UI, staggered reels, streaks, free spins, and stats
    ├── audio.js                # Reusable Web Audio API synthesizer for slot sound effects
    ├── gameLogic.js            # Reel RNG, paytable, streaks, free spins, and achievements
    ├── gameLogic.test.js       # Unit and exhaustive 64-outcome RTP tests
    ├── main.jsx                # React root mount
    ├── storage.js              # Safe localStorage persistence and session normalization
    ├── storage.test.js         # Storage migration and sanitization tests
    └── styles.css              # Responsive layout, animations, and theme tokens
```
