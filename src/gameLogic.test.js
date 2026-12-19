import test from "node:test";
import assert from "node:assert/strict";
import { evaluateSpin, PAYTABLE, SPIN_COST, SYMBOLS } from "./gameLogic.js";

test("pays the configured amount for a pair, including non-adjacent matches", () => {
  const result = evaluateSpin(["🍒", "🍋", "🍒"]);
  assert.equal(result.payout, PAYTABLE["🍒"].two);
  assert.deepEqual(result.winningIndexes, [0, 2]);
  assert.equal(result.tier, "two");
});

test("pays the configured amount for three matching symbols", () => {
  const result = evaluateSpin(["🔔", "🔔", "🔔"]);
  assert.equal(result.payout, PAYTABLE["🔔"].three);
  assert.deepEqual(result.winningIndexes, [0, 1, 2]);
  assert.equal(result.tier, "three");
});

test("recognizes the triple-seven jackpot", () => {
  const result = evaluateSpin(["7️⃣", "7️⃣", "7️⃣"]);
  assert.equal(result.payout, 300);
  assert.equal(result.tier, "jackpot");
});

test("scales payouts proportionally with the wager", () => {
  assert.equal(evaluateSpin(["🍒", "🍒", "🍋"], 50).payout, 10);
  assert.equal(evaluateSpin(["🍒", "🍒", "🍒"], 50).payout, 150);
});

test("returns no payout when all three symbols differ", () => {
  const result = evaluateSpin(["🍒", "🍋", "🔔"]);
  assert.equal(result.payout, 0);
  assert.equal(result.tier, "none");
  assert.deepEqual(result.winningIndexes, []);
});

test("exhaustive 64-outcome RTP matches the paytable", () => {
  let totalPayout = 0;
  for (const first of SYMBOLS) {
    for (const second of SYMBOLS) {
      for (const third of SYMBOLS) {
        totalPayout += evaluateSpin([first, second, third]).payout;
      }
    }
  }

  assert.equal(totalPayout, 663);
  assert.equal(totalPayout / (SYMBOLS.length ** 3 * SPIN_COST), 1.0359375);
});


test("rejects malformed reel arrays", () => {
  assert.throws(() => evaluateSpin(["🍒", "🍋"]), TypeError);
  assert.throws(() => evaluateSpin("🍒 🍋 🔔"), TypeError);
  assert.throws(() => evaluateSpin(["🍒", "🍋", "🔔", "7️⃣"]), TypeError);
});

test("rejects unknown reel symbols", () => {
  assert.throws(() => evaluateSpin(["🍒", "💎", "🔔"]), RangeError);
});

test("rejects invalid wagers instead of silently producing invalid payouts", () => {
  for (const wager of [0, -10, 1.5, NaN, Infinity, Number.MAX_SAFE_INTEGER + 1]) {
    assert.throws(() => evaluateSpin(["🍒", "🍒", "🍋"], wager), RangeError);
  }
});

test("spinReels always creates exactly three supported symbols", async () => {
  const { spinReels } = await import("./gameLogic.js");
  for (let round = 0; round < 100; round += 1) {
    const reels = spinReels();
    assert.equal(reels.length, 3);
    assert.ok(reels.every(symbol => SYMBOLS.includes(symbol)));
  }
});

test("applies winning streak multipliers and resets streak on a loss", async () => {
  const { computeRoundOutcome, getStreakMultiplier } = await import("./gameLogic.js");
  assert.equal(getStreakMultiplier(0), 1);
  assert.equal(getStreakMultiplier(1), 1);
  assert.equal(getStreakMultiplier(2), 1.25);
  assert.equal(getStreakMultiplier(3), 1.5);
  assert.equal(getStreakMultiplier(5), 2);

  const winStreak3 = computeRoundOutcome({
    reels: ["🔔", "🔔", "🍒"],
    bet: 20,
    currentStreak: 2,
    currentBestStreak: 2
  });
  assert.equal(winStreak3.basePayout, 10);
  assert.equal(winStreak3.streakMultiplier, 1.5);
  assert.equal(winStreak3.payout, 15);
  assert.equal(winStreak3.bonusPayout, 5);
  assert.equal(winStreak3.nextStreak, 3);
  assert.equal(winStreak3.nextBestStreak, 3);

  const miss = computeRoundOutcome({
    reels: ["🍒", "🍋", "🔔"],
    bet: 20,
    currentStreak: 3,
    currentBestStreak: 3
  });
  assert.equal(miss.payout, 0);
  assert.equal(miss.nextStreak, 0);
  assert.equal(miss.nextBestStreak, 3);
});

test("awards free spins on triple match and jackpot", async () => {
  const { computeRoundOutcome, evaluateFreeSpinsAward, FREE_SPINS_ON_JACKPOT, FREE_SPINS_ON_THREE_MATCH } = await import("./gameLogic.js");
  assert.equal(evaluateFreeSpinsAward("none"), 0);
  assert.equal(evaluateFreeSpinsAward("two"), 0);
  assert.equal(evaluateFreeSpinsAward("three"), FREE_SPINS_ON_THREE_MATCH);
  assert.equal(evaluateFreeSpinsAward("jackpot"), FREE_SPINS_ON_JACKPOT);

  const triple = computeRoundOutcome({ reels: ["🍋", "🍋", "🍋"], bet: 10, isFreeSpin: true });
  assert.equal(triple.freeSpinsAwarded, 3);
  assert.equal(triple.isFreeSpin, true);
  assert.match(triple.message, /free spins/i);
});

test("builds all 8 achievement milestones with accurate progress", async () => {
  const { buildAchievements } = await import("./gameLogic.js");
  const list = buildAchievements(
    { spins: 12, wins: 6, jackpots: 0 },
    { bestStreak: 3, threeMatchWins: 1, freeSpinsEarned: 6 }
  );
  assert.equal(list.length, 8);
  assert.equal(list.find(a => a.id === "hot-streak").unlocked, true);
  assert.equal(list.find(a => a.id === "triple-threat").unlocked, true);
  assert.equal(list.find(a => a.id === "bonus-hunter").unlocked, true);
  assert.equal(list.find(a => a.id === "lucky-seven").unlocked, false);
});

