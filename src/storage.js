import { SPIN_COST, SYMBOLS } from "./gameLogic.js";

export const STARTING_BALANCE = 1000;
export const DAILY_BONUS = 250;
export const BET_OPTIONS = [10, 20, 50, 100];
export const THEMES = ["dark", "light", "emerald"];
export const STORAGE_KEY = "lucky-slots-v2";

export const freshStats = Object.freeze({
  spins: 0,
  wins: 0,
  jackpots: 0,
  totalWagered: 0,
  totalPayout: 0,
  bestWin: 0
});

const safeCount = value =>
  Number.isSafeInteger(value) && value >= 0 ? value : 0;

const safeMoney = value =>
  Number.isSafeInteger(value) && value >= 0 ? value : 0;

function normalizeStats(value) {
  const stats = value && typeof value === "object" && !Array.isArray(value) ? value : {};
  return {
    spins: safeCount(stats.spins),
    wins: safeCount(stats.wins),
    jackpots: safeCount(stats.jackpots),
    totalWagered: safeMoney(stats.totalWagered),
    totalPayout: safeMoney(stats.totalPayout),
    bestWin: safeMoney(stats.bestWin)
  };
}

export const MAX_HISTORY = 12;
export const MAX_BANKROLL_POINTS = 60;

export const freshProgression = Object.freeze({
  streak: 0,
  bestStreak: 0,
  freeSpins: 0,
  freeSpinsEarned: 0,
  freeSpinsUsed: 0,
  threeMatchWins: 0
});

function normalizeHistory(value) {
  if (!Array.isArray(value)) return [];
  return value.filter(item => {
    if (!item || typeof item !== "object" || Array.isArray(item)) return false;
    const symbols = typeof item.symbols === "string" ? item.symbols.split(" ") : [];
    return Number.isSafeInteger(item.id) &&
      symbols.length === 3 &&
      symbols.every(symbol => SYMBOLS.includes(symbol)) &&
      BET_OPTIONS.includes(item.bet) &&
      Number.isSafeInteger(item.payout) && item.payout >= 0 &&
      ["none", "two", "three", "jackpot"].includes(item.tier);
  }).map(item => ({
    id: item.id,
    symbols: item.symbols,
    bet: item.bet,
    payout: item.payout,
    tier: item.tier,
    ...(item.isFreeSpin === true ? { isFreeSpin: true } : {}),
    ...(typeof item.streakMultiplier === "number" && item.streakMultiplier > 1 && Number.isFinite(item.streakMultiplier)
      ? { streakMultiplier: item.streakMultiplier }
      : {}),
    ...(Number.isSafeInteger(item.freeSpinsAwarded) && item.freeSpinsAwarded > 0
      ? { freeSpinsAwarded: item.freeSpinsAwarded }
      : {})
  })).slice(0, MAX_HISTORY);
}

function normalizeBankrollHistory(value, fallbackBalance) {
  if (!Array.isArray(value)) return [fallbackBalance];
  const valid = value.filter(point => Number.isSafeInteger(point) && point >= 0).slice(-MAX_BANKROLL_POINTS);
  return valid.length ? valid : [fallbackBalance];
}

export function normalizeSavedGame(value) {
  if (!value || typeof value !== "object" || Array.isArray(value)) return {};
  const saved = value;
  const balance = safeMoney(saved.balance) || (saved.balance === 0 ? 0 : STARTING_BALANCE);
  const streak = safeCount(saved.streak);
  const bestStreak = Math.max(streak, safeCount(saved.bestStreak));
  return {
    balance,
    bet: BET_OPTIONS.includes(saved.bet) ? saved.bet : SPIN_COST,
    theme: THEMES.includes(saved.theme) ? saved.theme : "dark",
    dailyBonusDate: typeof saved.dailyBonusDate === "string" &&
      /^\d{4}-\d{2}-\d{2}$/.test(saved.dailyBonusDate) ? saved.dailyBonusDate : "",
    volume: Number.isFinite(saved.volume) ? Math.min(100, Math.max(0, saved.volume)) : 65,
    soundOn: saved.soundOn !== false,
    stats: normalizeStats(saved.stats),
    history: normalizeHistory(saved.history),
    streak,
    bestStreak,
    freeSpins: safeCount(saved.freeSpins),
    freeSpinsEarned: safeCount(saved.freeSpinsEarned),
    freeSpinsUsed: safeCount(saved.freeSpinsUsed),
    threeMatchWins: safeCount(saved.threeMatchWins),
    bankrollHistory: normalizeBankrollHistory(saved.bankrollHistory, balance)
  };
}

export function readSavedGame(storage = typeof localStorage === "undefined" ? null : localStorage) {
  try {
    if (!storage) return {};
    const raw = storage.getItem(STORAGE_KEY);
    if (!raw) return {};
    return normalizeSavedGame(JSON.parse(raw));
  } catch {
    return {};
  }
}

export function writeSavedGame(value, storage = typeof localStorage === "undefined" ? null : localStorage) {
  try {
    if (!storage) return false;
    storage.setItem(STORAGE_KEY, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}
