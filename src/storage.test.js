import test from "node:test";
import assert from "node:assert/strict";
import {
  BET_OPTIONS, DAILY_BONUS, freshStats, normalizeSavedGame,
  readSavedGame, STARTING_BALANCE, STORAGE_KEY, writeSavedGame
} from "./storage.js";

function memoryStorage(initial = null) {
  let value = initial;
  return {
    getItem(key) { assert.equal(key, STORAGE_KEY); return value; },
    setItem(key, next) { assert.equal(key, STORAGE_KEY); value = next; },
    get value() { return value; }
  };
}

test("provides safe defaults for a first-time player", () => {
  const saved = normalizeSavedGame(null);
  assert.deepEqual(saved, {});
  assert.equal(STARTING_BALANCE, 1000);
  assert.equal(DAILY_BONUS, 250);
  assert.deepEqual(freshStats, {
    spins: 0, wins: 0, jackpots: 0, totalWagered: 0, totalPayout: 0, bestWin: 0
  });
});

test("migrates older sessions and preserves valid existing progress", () => {
  const saved = normalizeSavedGame({
    balance: 840,
    bet: 50,
    theme: "emerald",
    stats: { spins: 12, wins: 4, jackpots: 1, totalWagered: 500, bestWin: 300 },
    history: [{
      id: 123,
      symbols: "🍒 🍒 🍋",
      bet: 50,
      payout: 10,
      tier: "two"
    }]
  });
  assert.equal(saved.balance, 840);
  assert.equal(saved.bet, 50);
  assert.equal(saved.theme, "emerald");
  assert.equal(saved.stats.spins, 12);
  assert.equal(saved.stats.totalPayout, 0);
  assert.equal(saved.history.length, 1);
});

test("sanitizes malformed values and rejects forged history entries", () => {
  const saved = normalizeSavedGame({
    balance: -1,
    bet: 999,
    theme: "unknown",
    dailyBonusDate: "yesterday",
    volume: 500,
    stats: { spins: -2, wins: 4.5, jackpots: Infinity, totalPayout: "999" },
    history: [
      { id: 1, symbols: "🍒 🍋 🔔", bet: 10, payout: 0, tier: "none" },
      { id: 2, symbols: "🍒 💎 🔔", bet: 10, payout: 999, tier: "jackpot" },
      { id: 3, symbols: "🍒 🍋", bet: 10, payout: 0, tier: "none" },
      { id: 4, symbols: "🍒 🍋 🔔", bet: 999, payout: 0, tier: "none" }
    ]
  });
  assert.equal(saved.balance, STARTING_BALANCE);
  assert.equal(saved.bet, 10);
  assert.equal(saved.theme, "dark");
  assert.equal(saved.dailyBonusDate, "");
  assert.equal(saved.volume, 100);
  assert.deepEqual(saved.stats, freshStats);
  assert.equal(saved.history.length, 1);
});

test("preserves a legitimate zero balance", () => {
  assert.equal(normalizeSavedGame({ balance: 0 }).balance, 0);
});

test("reads valid data and safely handles corrupt JSON or unavailable storage", () => {
  const storage = memoryStorage(JSON.stringify({ balance: 123, bet: BET_OPTIONS[0] }));
  assert.equal(readSavedGame(storage).balance, 123);
  assert.deepEqual(readSavedGame(memoryStorage("{broken")), {});
  assert.deepEqual(readSavedGame(null), {});
});

test("writes saved sessions and gracefully handles storage failures", () => {
  const storage = memoryStorage();
  assert.equal(writeSavedGame({ balance: 500 }, storage), true);
  assert.equal(JSON.parse(storage.value).balance, 500);
  const blockedStorage = { setItem() { throw new Error("quota exceeded"); } };
  assert.equal(writeSavedGame({ balance: 500 }, blockedStorage), false);
});

test("normalizes streak, free spins, and bankroll history safely", () => {
  const saved = normalizeSavedGame({
    balance: 1120,
    streak: 4,
    bestStreak: 2,
    freeSpins: 3,
    freeSpinsEarned: 5,
    freeSpinsUsed: 2,
    threeMatchWins: 1,
    bankrollHistory: [1000, -50, "bad", 1050, 1120]
  });
  assert.equal(saved.streak, 4);
  assert.equal(saved.bestStreak, 4);
  assert.equal(saved.freeSpins, 3);
  assert.equal(saved.freeSpinsEarned, 5);
  assert.equal(saved.freeSpinsUsed, 2);
  assert.equal(saved.threeMatchWins, 1);
  assert.deepEqual(saved.bankrollHistory, [1000, 1050, 1120]);
});

