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
  }).slice(0, 8);
}

export function normalizeSavedGame(value) {
  if (!value || typeof value !== "object" || Array.isArray(value)) return {};
  const saved = value;
  return {
    balance: safeMoney(saved.balance) || (saved.balance === 0 ? 0 : STARTING_BALANCE),
    bet: BET_OPTIONS.includes(saved.bet) ? saved.bet : SPIN_COST,
    theme: THEMES.includes(saved.theme) ? saved.theme : "dark",
    dailyBonusDate: typeof saved.dailyBonusDate === "string" &&
      /^\d{4}-\d{2}-\d{2}$/.test(saved.dailyBonusDate) ? saved.dailyBonusDate : "",
    volume: Number.isFinite(saved.volume) ? Math.min(100, Math.max(0, saved.volume)) : 65,
    soundOn: saved.soundOn !== false,
    stats: normalizeStats(saved.stats),
    history: normalizeHistory(saved.history)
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
