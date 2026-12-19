export const SYMBOLS = ["🍒", "🍋", "🔔", "7️⃣"];
export const SPIN_COST = 10;
export const REEL_COUNT = 3;

export const PAYTABLE = {
  "🍒": { two: 2, three: 30 },
  "🍋": { two: 3, three: 60 },
  "🔔": { two: 5, three: 120 },
  "7️⃣": { two: 7, three: 300 }
};

const JACKPOT_SYMBOL = "7️⃣";

export function randomSymbol() {
  return SYMBOLS[Math.floor(Math.random() * SYMBOLS.length)];
}

export function spinReels() {
  return Array.from({ length: REEL_COUNT }, randomSymbol);
}

export function evaluateSpin(reels, wager = SPIN_COST) {
  if (!Array.isArray(reels) || reels.length !== REEL_COUNT) {
    throw new TypeError(`A spin must contain exactly ${REEL_COUNT} reel symbols.`);
  }
  if (!reels.every(symbol => SYMBOLS.includes(symbol))) {
    throw new RangeError("A spin contains an unknown symbol.");
  }
  if (!Number.isSafeInteger(wager) || wager <= 0) {
    throw new RangeError("The wager must be a positive safe integer.");
  }

  const counts = reels.reduce((totals, symbol) => {
    totals[symbol] = (totals[symbol] || 0) + 1;
    return totals;
  }, {});

  const bestSymbol = Object.keys(counts).sort(
    (first, second) => counts[second] - counts[first]
  )[0];
  const matches = counts[bestSymbol] || 0;

  if (matches < 2) {
    return { tier: "none", payout: 0, message: "No match this time. The next spin is yours.", winningIndexes: [] };
  }

  const winningIndexes = reels
    .map((symbol, index) => symbol === bestSymbol ? index : -1)
    .filter(index => index !== -1);
  const isTriple = matches === REEL_COUNT;
  const tier = isTriple
    ? bestSymbol === JACKPOT_SYMBOL ? "jackpot" : "three"
    : "two";
  const basePayout = isTriple ? PAYTABLE[bestSymbol].three : PAYTABLE[bestSymbol].two;
  const payout = Math.round(basePayout * (wager / SPIN_COST));

  return {
    tier,
    payout,
    message: tier === "jackpot"
      ? `JACKPOT! Three ${bestSymbol} — ${payout} coins!`
      : isTriple
        ? `Three ${bestSymbol} match! You won ${payout} coins!`
        : `Two ${bestSymbol} match! You won ${payout} coins!`,
    winningIndexes
  };
}

export const SYMBOL_NAMES = {
  "🍒": "Cherry",
  "🍋": "Lemon",
  "🔔": "Bell",
  "7️⃣": "Seven"
};

export const FREE_SPINS_ON_THREE_MATCH = 3;
export const FREE_SPINS_ON_JACKPOT = 5;

export function getStreakMultiplier(streak) {
  if (!Number.isSafeInteger(streak) || streak < 2) return 1;
  if (streak === 2) return 1.25;
  if (streak <= 4) return 1.5;
  return 2;
}

export function evaluateFreeSpinsAward(tier) {
  if (tier === "jackpot") return FREE_SPINS_ON_JACKPOT;
  if (tier === "three") return FREE_SPINS_ON_THREE_MATCH;
  return 0;
}

export function formatMultiplier(multiplier) {
  return Number.isInteger(multiplier) ? `${multiplier}x` : `${multiplier}x`;
}

export function computeRoundOutcome({
  reels,
  bet = SPIN_COST,
  isFreeSpin = false,
  currentStreak = 0,
  currentBestStreak = 0
}) {
  const baseResult = evaluateSpin(reels, bet);
  const won = baseResult.payout > 0;
  const nextStreak = won ? currentStreak + 1 : 0;
  const nextBestStreak = Math.max(currentBestStreak, nextStreak);
  const streakMultiplier = won ? getStreakMultiplier(nextStreak) : 1;
  const totalPayout = won ? Math.round(baseResult.payout * streakMultiplier) : 0;
  const bonusPayout = totalPayout - baseResult.payout;
  const freeSpinsAwarded = evaluateFreeSpinsAward(baseResult.tier);

  let message = baseResult.message;
  if (won) {
    const pluralNames = {
      "🍒": "cherries",
      "🍋": "lemons",
      "🔔": "bells",
      "7️⃣": "sevens"
    };
    const matchedSymbol = reels[baseResult.winningIndexes[0]];
    const matchedName = pluralNames[matchedSymbol] || SYMBOL_NAMES[matchedSymbol] || matchedSymbol;
    const label = baseResult.tier === "jackpot"
      ? "JACKPOT! Three sevens"
      : baseResult.tier === "three"
        ? `Three ${matchedName} match`
        : `Two ${matchedName} match`;
    const parts = [`${label} — ${totalPayout.toLocaleString()} coins`];
    if (bonusPayout > 0) parts.push(`${formatMultiplier(streakMultiplier)} streak bonus`);
    if (freeSpinsAwarded > 0) parts.push(`+${freeSpinsAwarded} free spins`);
    if (isFreeSpin) parts.push("free spin");
    message = `${parts.join(" · ")}!`;
  } else if (isFreeSpin) {
    message = "Free spin missed — no coins deducted.";
  }

  return {
    ...baseResult,
    basePayout: baseResult.payout,
    bonusPayout,
    payout: totalPayout,
    streakMultiplier,
    nextStreak,
    nextBestStreak,
    freeSpinsAwarded,
    isFreeSpin,
    message
  };
}

export function buildAchievements(stats = {}, progression = {}) {
  const spins = stats.spins || 0;
  const wins = stats.wins || 0;
  const jackpots = stats.jackpots || 0;
  const bestStreak = progression.bestStreak || 0;
  const threeMatchWins = progression.threeMatchWins || 0;
  const freeSpinsEarned = progression.freeSpinsEarned || 0;

  return [
    { id: "first-spin", icon: "✦", title: "First spin", detail: "Complete your first round", unlocked: spins >= 1, progress: Math.min(spins, 1), target: 1 },
    { id: "getting-started", icon: "↻", title: "Getting started", detail: "Play 10 rounds", unlocked: spins >= 10, progress: Math.min(spins, 10), target: 10 },
    { id: "on-a-roll", icon: "♛", title: "On a roll", detail: "Win 5 rounds", unlocked: wins >= 5, progress: Math.min(wins, 5), target: 5 },
    { id: "hot-streak", icon: "▲", title: "Hot streak", detail: "Reach a 3-win streak", unlocked: bestStreak >= 3, progress: Math.min(bestStreak, 3), target: 3 },
    { id: "triple-threat", icon: "◈", title: "Triple match", detail: "Land any three of a kind", unlocked: threeMatchWins >= 1, progress: Math.min(threeMatchWins, 1), target: 1 },
    { id: "bonus-hunter", icon: "★", title: "Bonus hunter", detail: "Earn 6 free spins total", unlocked: freeSpinsEarned >= 6, progress: Math.min(freeSpinsEarned, 6), target: 6 },
    { id: "seasoned", icon: "◎", title: "High roller", detail: "Play 50 rounds", unlocked: spins >= 50, progress: Math.min(spins, 50), target: 50 },
    { id: "lucky-seven", icon: "7", title: "Lucky seven", detail: "Hit the triple-seven jackpot", unlocked: jackpots >= 1, progress: Math.min(jackpots, 1), target: 1 }
  ];
}

