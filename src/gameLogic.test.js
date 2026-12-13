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
