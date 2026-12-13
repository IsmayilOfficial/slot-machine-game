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
