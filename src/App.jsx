import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createSlotAudio } from "./audio";
import BankrollChart from "./components/BankrollChart";
import ConfettiBurst from "./components/ConfettiBurst";
import SlotSymbol from "./components/SlotSymbols";
import {
  FREE_SPINS_ON_JACKPOT,
  FREE_SPINS_ON_THREE_MATCH,
  PAYTABLE,
  SPIN_COST,
  SYMBOLS,
  buildAchievements,
  computeRoundOutcome,
  formatMultiplier,
  getStreakMultiplier,
  randomSymbol,
  spinReels
} from "./gameLogic";
import {
  BET_OPTIONS,
  DAILY_BONUS,
  MAX_BANKROLL_POINTS,
  MAX_HISTORY,
  STARTING_BALANCE,
  THEMES,
  freshStats,
  readSavedGame,
  writeSavedGame
} from "./storage";

const localDateKey = () => {
  const date = new Date();
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
};

function renderHistorySymbols(symbolsString) {
  return symbolsString.split(" ").map((symbol, index) => (
    <SlotSymbol key={`${symbol}-${index}`} symbol={symbol} size="history" decorative />
  ));
}

function App() {
  const [saved] = useState(readSavedGame);
  const initialBalance = Number.isFinite(saved.balance) ? saved.balance : STARTING_BALANCE;

  const [balance, setBalance] = useState(initialBalance);
  const [bet, setBet] = useState(BET_OPTIONS.includes(saved.bet) ? saved.bet : SPIN_COST);
  const [reels, setReels] = useState(spinReels);
  const [reelSpinning, setReelSpinning] = useState([false, false, false]);
  const [reelStopping, setReelStopping] = useState([false, false, false]);
  const [suspenseActive, setSuspenseActive] = useState(false);
  const [outcome, setOutcome] = useState({ tier: "idle", message: "Ready when you are. Good luck!" });
  const [isSpinning, setIsSpinning] = useState(false);
  const [winningIndexes, setWinningIndexes] = useState([]);
  const [theme, setTheme] = useState(THEMES.includes(saved.theme) ? saved.theme : "dark");
  const [dailyBonusDate, setDailyBonusDate] = useState(saved.dailyBonusDate || "");
  const [volume, setVolume] = useState(Number.isFinite(saved.volume) ? Math.min(100, Math.max(0, saved.volume)) : 65);
  const [soundOn, setSoundOn] = useState(saved.soundOn !== false);
  const [quickSpin, setQuickSpin] = useState(false);
  const [autoSpin, setAutoSpin] = useState(false);
  const [activeView, setActiveView] = useState("game");
  const [celebration, setCelebration] = useState(null);
  const [confettiState, setConfettiState] = useState({ tier: "", id: 0 });
  const [toastQueue, setToastQueue] = useState([]);
  const [showResetModal, setShowResetModal] = useState(false);
  const [stats, setStats] = useState({ ...freshStats, ...(saved.stats || {}) });
  const [streak, setStreak] = useState(Number.isSafeInteger(saved.streak) && saved.streak >= 0 ? saved.streak : 0);
  const [bestStreak, setBestStreak] = useState(Number.isSafeInteger(saved.bestStreak) && saved.bestStreak >= 0 ? saved.bestStreak : 0);
  const [freeSpins, setFreeSpins] = useState(Number.isSafeInteger(saved.freeSpins) && saved.freeSpins >= 0 ? saved.freeSpins : 0);
  const [freeSpinsEarned, setFreeSpinsEarned] = useState(Number.isSafeInteger(saved.freeSpinsEarned) && saved.freeSpinsEarned >= 0 ? saved.freeSpinsEarned : 0);
  const [freeSpinsUsed, setFreeSpinsUsed] = useState(Number.isSafeInteger(saved.freeSpinsUsed) && saved.freeSpinsUsed >= 0 ? saved.freeSpinsUsed : 0);
  const [threeMatchWins, setThreeMatchWins] = useState(Number.isSafeInteger(saved.threeMatchWins) && saved.threeMatchWins >= 0 ? saved.threeMatchWins : 0);
  const [bankrollHistory, setBankrollHistory] = useState(
    Array.isArray(saved.bankrollHistory) && saved.bankrollHistory.length ? saved.bankrollHistory : [initialBalance]
  );
  const [history, setHistory] = useState(Array.isArray(saved.history) ? saved.history.slice(0, MAX_HISTORY) : []);

  const audioRef = useRef(null);
  if (!audioRef.current) {
    audioRef.current = createSlotAudio();
  }

  const spinIntervalRef = useRef(null);
  const stopTimersRef = useRef([]);
  const autoTimerRef = useRef(null);
  const celebrationTimerRef = useRef(null);
  const toastTimerRef = useRef(null);
  const spinRef = useRef(null);
  const activeReelsSpinningRef = useRef([false, false, false]);
  const previousUnlockedRef = useRef(null);
  const soundOnRef = useRef(soundOn);
  const volumeRef = useRef(volume);
  const balanceRef = useRef(balance);
  const streakRef = useRef(streak);
  const bestStreakRef = useRef(bestStreak);
  const freeSpinsRef = useRef(freeSpins);
  const cancelResetBtnRef = useRef(null);

  soundOnRef.current = soundOn;
  volumeRef.current = volume;
  balanceRef.current = balance;
  streakRef.current = streak;
  bestStreakRef.current = bestStreak;
  freeSpinsRef.current = freeSpins;

  const clearSpinTimers = useCallback(() => {
    clearInterval(spinIntervalRef.current);
    stopTimersRef.current.forEach(timer => clearTimeout(timer));
    stopTimersRef.current = [];
    activeReelsSpinningRef.current = [false, false, false];
  }, []);

  useEffect(() => {
    try {
      writeSavedGame({
        balance,
        bet,
        theme,
        soundOn,
        volume,
        dailyBonusDate,
        stats,
        history,
        streak,
        bestStreak,
        freeSpins,
        freeSpinsEarned,
        freeSpinsUsed,
        threeMatchWins,
        bankrollHistory
      });
    } catch {
      // Storage may be unavailable or full; the current session still works.
    }
  }, [
    balance,
    bet,
    theme,
    soundOn,
    volume,
    dailyBonusDate,
    stats,
    history,
    streak,
    bestStreak,
    freeSpins,
    freeSpinsEarned,
    freeSpinsUsed,
    threeMatchWins,
    bankrollHistory
  ]);

  const stopAutoSpin = useCallback(() => {
    setAutoSpin(false);
    clearTimeout(autoTimerRef.current);
  }, []);

  const settle = useCallback((finalReels, roundBet, isFreeSpin, startingBalance) => {
    const result = computeRoundOutcome({
      reels: finalReels,
      bet: roundBet,
      isFreeSpin,
      currentStreak: streakRef.current,
      currentBestStreak: bestStreakRef.current
    });

    const nextBalance = startingBalance + result.payout;
    balanceRef.current = nextBalance;
    streakRef.current = result.nextStreak;
    bestStreakRef.current = result.nextBestStreak;

    setReels(finalReels);
    setWinningIndexes(result.winningIndexes);
    setSuspenseActive(false);
    setOutcome({ tier: result.tier, message: result.message });
    setBalance(nextBalance);
    setBankrollHistory(current => [...current, nextBalance].slice(-MAX_BANKROLL_POINTS));
    setStreak(result.nextStreak);
    setBestStreak(result.nextBestStreak);

    if (result.freeSpinsAwarded > 0) {
      setFreeSpins(current => current + result.freeSpinsAwarded);
      setFreeSpinsEarned(current => current + result.freeSpinsAwarded);
    }
    if (isFreeSpin) {
      setFreeSpinsUsed(current => current + 1);
    }
    if (result.tier === "three" || result.tier === "jackpot") {
      setThreeMatchWins(current => current + 1);
    }

    setStats(current => ({
      spins: current.spins + 1,
      wins: current.wins + (result.payout > 0 ? 1 : 0),
      jackpots: current.jackpots + (result.tier === "jackpot" ? 1 : 0),
      totalWagered: current.totalWagered + (isFreeSpin ? 0 : roundBet),
      totalPayout: current.totalPayout + result.payout,
      bestWin: Math.max(current.bestWin, result.payout)
    }));

    setHistory(current => [{
      id: Date.now(),
      symbols: finalReels.join(" "),
      bet: roundBet,
      payout: result.payout,
      tier: result.tier,
      ...(isFreeSpin ? { isFreeSpin: true } : {}),
      ...(result.streakMultiplier > 1 ? { streakMultiplier: result.streakMultiplier } : {}),
      ...(result.freeSpinsAwarded > 0 ? { freeSpinsAwarded: result.freeSpinsAwarded } : {})
    }, ...current].slice(0, MAX_HISTORY));

    if (result.payout > 0) {
      audioRef.current.playWin(soundOnRef.current, volumeRef.current, result.tier, result.nextStreak);
      if (result.freeSpinsAwarded > 0) {
        audioRef.current.playFreeSpinAward(soundOnRef.current, volumeRef.current);
      }
      setConfettiState(current => ({ tier: result.tier, id: current.id + 1 }));
      setCelebration({
        tier: result.tier,
        payout: result.payout,
        bonusPayout: result.bonusPayout,
        streakMultiplier: result.streakMultiplier,
        freeSpinsAwarded: result.freeSpinsAwarded
      });
      clearTimeout(celebrationTimerRef.current);
      celebrationTimerRef.current = setTimeout(() => {
        setCelebration(null);
        setConfettiState(current => ({ tier: "", id: current.id }));
      }, result.tier === "jackpot" ? 3400 : 2200);
    } else {
      audioRef.current.playLoss(soundOnRef.current, volumeRef.current);
    }

    setIsSpinning(false);
  }, []);

  const spin = useCallback(() => {
    const isFreeSpin = freeSpinsRef.current > 0;
    if (isSpinning || (!isFreeSpin && balanceRef.current < bet)) return;

    clearSpinTimers();
    const finalReels = spinReels();
    const isNearMiss = finalReels[0] === finalReels[1];
    const roundBet = bet;
    const balanceAfterWager = isFreeSpin ? balanceRef.current : balanceRef.current - roundBet;

    balanceRef.current = balanceAfterWager;
    if (isFreeSpin) {
      freeSpinsRef.current = Math.max(0, freeSpinsRef.current - 1);
      setFreeSpins(freeSpinsRef.current);
    } else {
      setBalance(balanceAfterWager);
    }

    activeReelsSpinningRef.current = [true, true, true];
    setReelSpinning([true, true, true]);
    setReelStopping([false, false, false]);
    setSuspenseActive(false);
    setIsSpinning(true);
    setWinningIndexes([]);
    setCelebration(null);
    setConfettiState(current => ({ tier: "", id: current.id }));
    setOutcome({
      tier: "spinning",
      message: isFreeSpin ? "Free spin in motion — good luck!" : "The reels are in motion…"
    });

    audioRef.current.playSpinStart(soundOnRef.current, volumeRef.current, isFreeSpin);

    let tickCount = 0;
    const tickInterval = quickSpin ? 62 : 76;
    const stopTimes = quickSpin
      ? [220, 400, isNearMiss ? 800 : 590]
      : [600, 1120, isNearMiss ? 2280 : 1660];

    spinIntervalRef.current = setInterval(() => {
      tickCount += 1;
      const spinningFlags = activeReelsSpinningRef.current;
      setReels(current => current.map((sym, idx) => (spinningFlags[idx] ? randomSymbol() : sym)));
      if (tickCount % 2 === 0) {
        const suspenseNow = !spinningFlags[0] && !spinningFlags[1] && spinningFlags[2] && isNearMiss;
        audioRef.current.playReelTick(soundOnRef.current, volumeRef.current, suspenseNow);
      }
    }, tickInterval);

    stopTimes.forEach((delay, reelIndex) => {
      const timer = setTimeout(() => {
        activeReelsSpinningRef.current = activeReelsSpinningRef.current.map((flag, i) => (i === reelIndex ? false : flag));
        setReelSpinning([...activeReelsSpinningRef.current]);
        setReels(current => current.map((sym, i) => (i === reelIndex ? finalReels[reelIndex] : sym)));
        setReelStopping(current => current.map((flag, i) => (i === reelIndex ? true : flag)));

        const bounceTimer = setTimeout(() => {
          setReelStopping(current => current.map((flag, i) => (i === reelIndex ? false : flag)));
        }, 240);
        stopTimersRef.current.push(bounceTimer);

        const triggerSuspense = reelIndex === 1 && isNearMiss;
        if (triggerSuspense) {
          setSuspenseActive(true);
          setOutcome({ tier: "spinning", message: "Two matching symbols — waiting on the final reel…" });
        }
        audioRef.current.playReelStop(soundOnRef.current, volumeRef.current, reelIndex, triggerSuspense);

        if (reelIndex === 2) {
          clearInterval(spinIntervalRef.current);
          settle(finalReels, roundBet, isFreeSpin, balanceAfterWager);
        }
      }, delay);
      stopTimersRef.current.push(timer);
    });
  }, [bet, isSpinning, quickSpin, clearSpinTimers, settle]);

  spinRef.current = spin;

  useEffect(() => () => {
    clearSpinTimers();
    clearTimeout(autoTimerRef.current);
    clearTimeout(celebrationTimerRef.current);
    clearTimeout(toastTimerRef.current);
    audioRef.current?.dispose();
  }, [clearSpinTimers]);

  useEffect(() => {
    function handleKeyboard(event) {
      if (event.code === "Escape") {
        if (showResetModal) {
          setShowResetModal(false);
          return;
        }
        if (autoSpin) {
          stopAutoSpin();
          return;
        }
      }
      if (showResetModal || event.code !== "Space" || event.repeat) return;
      const target = event.target;
      if (target instanceof HTMLElement &&
        (target.isContentEditable || /^(BUTTON|A|INPUT|SELECT|TEXTAREA)$/.test(target.tagName))) return;
      event.preventDefault();
      spinRef.current?.();
    }

    window.addEventListener("keydown", handleKeyboard);
    return () => window.removeEventListener("keydown", handleKeyboard);
  }, [autoSpin, stopAutoSpin, showResetModal]);

  useEffect(() => {
    if (showResetModal) {
      cancelResetBtnRef.current?.focus();
    }
  }, [showResetModal]);

  useEffect(() => {
    if (autoSpin && !isSpinning) {
      if (freeSpinsRef.current <= 0 && balance < bet) {
        setAutoSpin(false);
        setOutcome({ tier: "idle", message: "Auto-spin stopped — not enough coins for this bet." });
        return;
      }
      autoTimerRef.current = setTimeout(() => spinRef.current?.(), 650);
    }
    return () => clearTimeout(autoTimerRef.current);
  }, [autoSpin, isSpinning, balance, bet, freeSpins]);

  function openResetModal() {
    setShowResetModal(true);
  }

  function confirmResetGame() {
    clearSpinTimers();
    clearTimeout(autoTimerRef.current);
    clearTimeout(celebrationTimerRef.current);
    clearTimeout(toastTimerRef.current);
    setShowResetModal(false);
    setCelebration(null);
    setConfettiState({ tier: "", id: 0 });
    setToastQueue([]);
    setAutoSpin(false);
    setIsSpinning(false);
    setSuspenseActive(false);
    setReelSpinning([false, false, false]);
    setReelStopping([false, false, false]);
    setBalance(STARTING_BALANCE);
    balanceRef.current = STARTING_BALANCE;
    setBet(SPIN_COST);
    setStats({ ...freshStats });
    setStreak(0);
    streakRef.current = 0;
    setBestStreak(0);
    bestStreakRef.current = 0;
    setFreeSpins(0);
    freeSpinsRef.current = 0;
    setFreeSpinsEarned(0);
    setFreeSpinsUsed(0);
    setThreeMatchWins(0);
    setBankrollHistory([STARTING_BALANCE]);
    setHistory([]);
    setWinningIndexes([]);
    setReels(spinReels());
    previousUnlockedRef.current = [];
    setOutcome({ tier: "idle", message: "A fresh start. Make it count!" });
    audioRef.current.playButtonClick(soundOnRef.current, volumeRef.current);
  }

  const outOfCoins = balance < bet && freeSpins === 0;
  const bonusClaimedToday = dailyBonusDate === localDateKey();

  function claimDailyBonus() {
    if (bonusClaimedToday || isSpinning) return;
    const nextBalance = balanceRef.current + DAILY_BONUS;
    balanceRef.current = nextBalance;
    setBalance(nextBalance);
    setBankrollHistory(current => [...current, nextBalance].slice(-MAX_BANKROLL_POINTS));
    setDailyBonusDate(localDateKey());
    setOutcome({ tier: "three", message: `Daily bonus claimed: +${DAILY_BONUS} virtual coins!` });
    audioRef.current.playBonusClaim(soundOnRef.current, volumeRef.current);
  }

  const winRate = stats.spins ? Math.round((stats.wins / stats.spins) * 100) : 0;
  const currentMultiplier = getStreakMultiplier(streak);
  const nextWinMultiplier = getStreakMultiplier(streak + 1);
  const netResult = stats.totalPayout - stats.totalWagered;

  const achievements = useMemo(
    () => buildAchievements(stats, { bestStreak, threeMatchWins, freeSpinsEarned }),
    [stats, bestStreak, threeMatchWins, freeSpinsEarned]
  );

  const unlockedCount = achievements.filter(item => item.unlocked).length;

  useEffect(() => {
    const unlockedIds = achievements.filter(item => item.unlocked).map(item => item.id);
    if (previousUnlockedRef.current === null) {
      previousUnlockedRef.current = unlockedIds;
      return;
    }
    const newlyUnlocked = achievements.filter(
      item => item.unlocked && !previousUnlockedRef.current.includes(item.id)
    );
    previousUnlockedRef.current = unlockedIds;
    if (newlyUnlocked.length) {
      setToastQueue(current => [...current, ...newlyUnlocked.map(item => ({ id: `${item.id}-${Date.now()}`, title: item.title, detail: item.detail, icon: item.icon }))]);
      audioRef.current.playAchievement(soundOnRef.current, volumeRef.current);
    }
  }, [achievements]);

  const activeToast = toastQueue[0] || null;
  useEffect(() => {
    if (!activeToast) return undefined;
    clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => {
      setToastQueue(current => current.slice(1));
    }, 3200);
    return () => clearTimeout(toastTimerRef.current);
  }, [activeToast]);

  const handleSelectBet = amount => {
    setBet(amount);
    audioRef.current.playButtonClick(soundOnRef.current, volumeRef.current);
  };

  const handleToggleSound = () => {
    setSoundOn(value => {
      const next = !value;
      if (next) audioRef.current.playButtonClick(true, volumeRef.current);
      return next;
    });
  };

  const handleCycleTheme = () => {
    setTheme(value => THEMES[(THEMES.indexOf(value) + 1) % THEMES.length]);
    audioRef.current.playButtonClick(soundOnRef.current, volumeRef.current);
  };

  return (
    <main className={`app-shell ${theme}`}>
      {activeToast && (
        <div className="achievement-toast" role="status" aria-live="polite">
          <span>{activeToast.icon}</span>
          <div>
            <strong>Achievement unlocked</strong>
            <small>{activeToast.title} — {activeToast.detail}</small>
          </div>
          <button onClick={() => setToastQueue(current => current.slice(1))} aria-label="Dismiss notification">×</button>
        </div>
      )}

      {showResetModal && (
        <div className="modal-backdrop" role="presentation" onClick={() => setShowResetModal(false)}>
          <div className="modal-card" role="dialog" aria-modal="true" aria-labelledby="reset-dialog-title" onClick={e => e.stopPropagation()}>
            <h2 id="reset-dialog-title">Reset your session?</h2>
            <p>This restores your balance to {STARTING_BALANCE.toLocaleString()} coins and clears your win streaks, free spins, bankroll chart, statistics, and spin history.</p>
            <div className="modal-actions">
              <button ref={cancelResetBtnRef} className="modal-btn secondary" onClick={() => setShowResetModal(false)}>Cancel</button>
              <button className="modal-btn danger" onClick={confirmResetGame}>Reset session</button>
            </div>
          </div>
        </div>
      )}

      <div className="ambient ambient-one" />
      <div className="ambient ambient-two" />

      <header className="topbar">
        <a className="brand" href="#top" onClick={e => { e.preventDefault(); setActiveView("game"); }} aria-label="Lucky Slots home">
          <span className="brand-mark">✦</span>
          <span>LUCKY<span className="brand-accent">SLOTS</span></span>
        </a>

        <nav className="view-switch" aria-label="Main navigation">
          <button className={activeView === "game" ? "active" : ""} onClick={() => setActiveView("game")} aria-pressed={activeView === "game"}>GAME</button>
          <button className={activeView === "stats" ? "active" : ""} onClick={() => setActiveView("stats")} aria-pressed={activeView === "stats"}>STATS</button>
        </nav>

        <div className="top-actions">
          <span className="demo-label">Free play</span>
          <button className="icon-button" onClick={handleToggleSound} aria-pressed={soundOn} aria-label={soundOn ? "Mute sound" : "Enable sound"} title={soundOn ? "Mute sound" : "Enable sound"}>{soundOn ? "♫" : "♪̸"}</button>
          <button className="icon-button" onClick={handleCycleTheme} aria-label={`Change theme (current: ${theme})`} title={`Theme: ${theme} · click to change`}>{theme === "dark" ? "☼" : theme === "light" ? "☾" : "❋"}</button>
        </div>
      </header>

      <section className="hero" id="top">
        <p className="eyebrow">Three reels · Winning streaks · Free spins</p>
        <h1>Make every spin <span>count.</span></h1>
        <p className="hero-copy">Match illustrated symbols, chain win streaks up to 2x, and unlock free spins.</p>
      </section>

      <section className={`game-layout ${activeView === "stats" ? "view-hidden" : ""}`}>
        <div className="machine-panel">
          <div className="machine-heading">
            <span className="eyebrow">Lucky Slots · Free Play</span>
            <div className="machine-meta">
              {streak >= 2 && (
                <span className="streak-inline" aria-live="polite">
                  {streak}-win streak · {formatMultiplier(currentMultiplier)}
                </span>
              )}
              <span className="machine-status">
                {suspenseActive ? "NEAR MISS" : isSpinning ? "SPINNING" : freeSpins > 0 ? `${freeSpins} FREE SPINS` : "READY"}
              </span>
            </div>
          </div>

          <div className="wallet">
            <div>
              <span className="wallet-label">Your balance</span>
              <strong>{balance.toLocaleString()} <small>COINS</small></strong>
              <span className="wallet-sub">
                {freeSpins > 0
                  ? `${freeSpins} free ${freeSpins === 1 ? "spin" : "spins"} queued`
                  : nextWinMultiplier > 1
                    ? `Next win pays ${formatMultiplier(nextWinMultiplier)} streak bonus`
                    : "Chain 2+ wins for streak multipliers"}
              </span>
            </div>
            <button className="daily-bonus-button" onClick={claimDailyBonus} disabled={bonusClaimedToday || isSpinning}>
              <strong>{bonusClaimedToday ? "✓ Claimed" : `+${DAILY_BONUS} Free`}</strong>
              <small>{bonusClaimedToday ? "Come back tomorrow" : "Daily coin bonus"}</small>
            </button>
          </div>

          <div className={`reel-stage ${isSpinning ? "is-spinning" : ""} ${suspenseActive ? "is-suspense" : ""} ${freeSpins > 0 ? "is-free-mode" : ""} ${outcome.tier === "jackpot" ? "is-jackpot" : ""}`}>
            <ConfettiBurst tier={confettiState.tier} burstId={confettiState.id} />
            <div className="reel-lights"><i /><i /><i /><i /><i /><i /><i /><i /></div>
            <div className="reels" aria-label="Slot machine reels" aria-live="off">
              {reels.map((symbol, index) => {
                const classes = [
                  "reel",
                  reelSpinning[index] ? "spinning" : "",
                  reelStopping[index] ? "stopping" : "",
                  suspenseActive && index === 2 ? "suspense" : "",
                  winningIndexes.includes(index) ? "winner" : ""
                ].filter(Boolean).join(" ");
                return (
                  <div key={index} className={classes}>
                    <div className="reel-face">
                      <SlotSymbol symbol={symbol} size="reel" />
                    </div>
                  </div>
                );
              })}
            </div>
            <div className="payline">
              <span>◆</span>
              {suspenseActive ? "FINAL REEL SPINNING" : freeSpins > 0 ? "FREE SPIN ACTIVE" : "WIN LINE"}
              <span>◆</span>
            </div>
          </div>

          <div className={`result-banner ${outcome.tier}`} aria-live="polite">
            <span className="result-icon">{outcome.tier === "jackpot" ? "✦" : outcome.tier === "none" ? "◇" : "✧"}</span>
            <span>{outcome.message}</span>
          </div>

          {celebration && (
            <div className={`win-celebration ${celebration.tier}`} role="status">
              <span className="celebration-spark">✦</span>
              <div>
                <strong>
                  {celebration.tier === "jackpot"
                    ? "JACKPOT!"
                    : celebration.tier === "three"
                      ? "TRIPLE MATCH!"
                      : "NICE WIN!"}
                </strong>
                <small>
                  +{celebration.payout.toLocaleString()} coins
                  {celebration.bonusPayout > 0 ? ` (includes ${formatMultiplier(celebration.streakMultiplier)} streak bonus)` : ""}
                  {celebration.freeSpinsAwarded > 0 ? ` · +${celebration.freeSpinsAwarded} free spins` : ""}
                </small>
              </div>
              <span className="celebration-spark">✦</span>
            </div>
          )}

          <div className="bet-area">
            <div className="section-label"><span>Select your bet</span><span>Per spin</span></div>
            <div className="bet-options">
              {BET_OPTIONS.map(amount => (
                <button
                  key={amount}
                  className={bet === amount ? "bet-option selected" : "bet-option"}
                  onClick={() => handleSelectBet(amount)}
                  disabled={isSpinning || autoSpin}
                  aria-pressed={bet === amount}
                  aria-label={`Bet ${amount} coins`}
                >
                  {amount}
                </button>
              ))}
            </div>
          </div>

          <button
            className={freeSpins > 0 ? "spin-button free-spin-cta" : "spin-button"}
            onClick={spin}
            disabled={isSpinning || outOfCoins}
          >
            <span className="spin-symbol">{isSpinning ? "◌" : freeSpins > 0 ? "★" : "✦"}</span>
            <span>{isSpinning ? "SPINNING…" : freeSpins > 0 ? "SPIN FOR FREE" : "SPIN THE REELS"}</span>
            <small>{freeSpins > 0 ? `${freeSpins} LEFT` : `${bet} COINS`}</small>
          </button>

          <div className="game-options">
            <button className={quickSpin ? "text-toggle active" : "text-toggle"} onClick={() => setQuickSpin(value => !value)} disabled={isSpinning} aria-pressed={quickSpin}>
              <span>»</span> Quick spin <b>{quickSpin ? "ON" : "OFF"}</b>
            </button>
            <button className={autoSpin ? "text-toggle active" : "text-toggle"} onClick={() => (autoSpin ? stopAutoSpin() : setAutoSpin(true))} disabled={isSpinning && !autoSpin} aria-pressed={autoSpin}>
              <span>↻</span> Auto spin <b>{autoSpin ? "STOP" : "OFF"}</b>
            </button>
          </div>

          {outOfCoins && <button className="reset-button" onClick={openResetModal}>↻ &nbsp; Reset game</button>}
          <p className="keyboard-hint">Space to spin · Esc to stop auto-spin</p>
          <p className="responsible-note">Entertainment only · Virtual coins have no cash value</p>
        </div>

        <aside className="side-column">
          <section className="stats-panel">
            <div className="panel-title">
              <div><span className="eyebrow">Your session</span><h2>At a glance</h2></div>
              <span className="panel-icon" aria-hidden="true">▥</span>
            </div>
            <div className="stats-grid">
              <div className="stat-card"><span>Total spins</span><strong>{stats.spins}</strong></div>
              <div className="stat-card"><span>Win rate</span><strong>{winRate}<small>%</small></strong></div>
              <div className="stat-card"><span>Best streak</span><strong>{bestStreak}<small> {bestStreak === 1 ? "win" : "wins"}</small></strong></div>
              <div className="stat-card"><span>Best win</span><strong>{stats.bestWin.toLocaleString()}</strong></div>
            </div>
          </section>

          <section className="settings-panel">
            <div className="panel-title">
              <div><span className="eyebrow">Personalize</span><h2>Sound settings</h2></div>
              <span className="panel-icon" aria-hidden="true">♫</span>
            </div>
            <div className="sound-setting-row">
              <label htmlFor="sound-volume">Sound volume</label>
              <strong>{volume}%</strong>
            </div>
            <input
              id="sound-volume"
              className="volume-slider"
              type="range"
              min="0"
              max="100"
              step="5"
              value={volume}
              onChange={event => setVolume(Number(event.target.value))}
            />
            <p className="panel-description">{soundOn ? "Full reel, win, streak, and jackpot effects are enabled." : "Sound effects are muted."} Saved on this device.</p>
          </section>

          <section className="payout-panel">
            <div className="panel-title">
              <div><span className="eyebrow">Know the odds</span><h2>Prize table</h2></div>
              <span className="panel-icon" aria-hidden="true">♛</span>
            </div>
            <p className="panel-description">Base payouts scale with your bet before streak multipliers.</p>
            <div className="payout-table">
              <div className="payout-row payout-head"><span>Symbol</span><span>2 match</span><span>3 match</span></div>
              {SYMBOLS.map(symbol => (
                <div className="payout-row" key={symbol}>
                  <span className="payout-symbol"><SlotSymbol symbol={symbol} size="table" /></span>
                  <strong>{PAYTABLE[symbol].two * bet / SPIN_COST}</strong>
                  <strong className={symbol === "7️⃣" ? "gold-value" : ""}>{(PAYTABLE[symbol].three * bet / SPIN_COST).toLocaleString()}</strong>
                </div>
              ))}
            </div>
            <div className="jackpot-note">
              <span aria-hidden="true">✦</span>
              <div>
                <strong>Free spins & streak bonus</strong>
                <small>3-match grants +{FREE_SPINS_ON_THREE_MATCH} free spins (jackpot +{FREE_SPINS_ON_JACKPOT}). Streaks pay 1.25x, 1.5x, up to 2x.</small>
              </div>
            </div>
          </section>

          <section className="achievements-panel">
            <div className="panel-title">
              <div><span className="eyebrow">Keep playing</span><h2>Achievements</h2></div>
              <span className="history-count">{unlockedCount}/{achievements.length}</span>
            </div>
            <div className="achievement-list">
              {achievements.slice(0, 5).map(item => (
                <div className={item.unlocked ? "achievement-row unlocked" : "achievement-row"} key={item.id}>
                  <span className="achievement-icon" aria-hidden="true">{item.icon}</span>
                  <div className="achievement-copy"><strong>{item.title}</strong><small>{item.detail}</small></div>
                  <span className="achievement-progress">{item.unlocked ? "Done" : `${item.progress}/${item.target}`}</span>
                </div>
              ))}
            </div>
            {achievements.length > 5 && (
              <button className="inline-link-btn" onClick={() => setActiveView("stats")}>
                View all {achievements.length} achievements in Stats →
              </button>
            )}
          </section>

          <section className="history-panel">
            <div className="panel-title">
              <div><span className="eyebrow">Recent activity</span><h2>Spin history</h2></div>
              <span className="history-count">{history.length}/{MAX_HISTORY}</span>
            </div>
            {history.length ? (
              <div className="history-list">
                {history.slice(0, 5).map(item => (
                  <div className="history-row" key={item.id}>
                    <span className="history-reels">{renderHistorySymbols(item.symbols)}</span>
                    <span className="history-meta">
                      {item.isFreeSpin ? "FREE" : `-${item.bet}`}
                    </span>
                    <strong className={item.payout ? "positive" : ""}>
                      {item.payout ? `+${item.payout}` : "—"}
                    </strong>
                  </div>
                ))}
              </div>
            ) : (
              <div className="empty-history"><span>◷</span><p>Your spins will appear here.</p></div>
            )}
          </section>
        </aside>
      </section>

      {activeView === "stats" && (
        <section className="statistics-screen" aria-labelledby="statistics-title">
          <div className="statistics-heading">
            <div>
              <span className="eyebrow">Your performance</span>
              <h2 id="statistics-title">Session statistics</h2>
              <p>Track your bankroll trend, win streaks, free spins, and milestones.</p>
            </div>
            <button className="inline-back-btn" onClick={() => setActiveView("game")}>← Back to game</button>
          </div>

          <div className="statistics-grid">
            <article className="statistics-card"><span>Total spins</span><strong>{stats.spins.toLocaleString()}</strong><small>{freeSpinsUsed.toLocaleString()} played for free</small></article>
            <article className="statistics-card"><span>Win rate</span><strong>{winRate}<em>%</em></strong><small>{stats.wins.toLocaleString()} winning rounds</small></article>
            <article className="statistics-card"><span>Total wagered</span><strong>{stats.totalWagered.toLocaleString()}</strong><small>Paid coins staked</small></article>
            <article className="statistics-card"><span>Total payout</span><strong>{stats.totalPayout.toLocaleString()}</strong><small>Virtual coins returned</small></article>
            <article className="statistics-card"><span>Net result</span><strong className={netResult >= 0 ? "positive-value" : "negative-value"}>{netResult >= 0 ? "+" : ""}{netResult.toLocaleString()}</strong><small>Payout minus wagers</small></article>
            <article className="statistics-card"><span>Best streak</span><strong>{bestStreak.toLocaleString()}</strong><small>Current: {streak} ({formatMultiplier(currentMultiplier)})</small></article>
            <article className="statistics-card"><span>Free spins</span><strong>{freeSpinsEarned.toLocaleString()}</strong><small>{freeSpins} ready to use</small></article>
            <article className="statistics-card"><span>Jackpots</span><strong>{stats.jackpots.toLocaleString()}</strong><small>Best win: {stats.bestWin.toLocaleString()}</small></article>
          </div>

          <BankrollChart points={bankrollHistory} baseline={STARTING_BALANCE} />

          <div className="statistics-lower">
            <section className="statistics-subpanel">
              <div className="panel-title">
                <div><span className="eyebrow">Latest rounds</span><h2>Spin history</h2></div>
                <span className="history-count">{history.length} saved</span>
              </div>
              {history.length ? (
                <div className="history-list">
                  {history.map(item => (
                    <div className="history-row detailed" key={item.id}>
                      <span className="history-reels">{renderHistorySymbols(item.symbols)}</span>
                      <span className="history-tags">
                        {item.streakMultiplier > 1 ? `${formatMultiplier(item.streakMultiplier)} ` : ""}
                        {item.freeSpinsAwarded > 0 ? `+${item.freeSpinsAwarded} FS` : ""}
                      </span>
                      <span className="history-meta">{item.isFreeSpin ? "FREE" : `-${item.bet}`}</span>
                      <strong className={item.payout ? "positive" : ""}>{item.payout ? `+${item.payout}` : "—"}</strong>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="empty-history"><span>◷</span><p>Play a round to start your history.</p></div>
              )}
            </section>

            <section className="statistics-subpanel">
              <div className="panel-title">
                <div><span className="eyebrow">Milestones</span><h2>Achievements</h2></div>
                <span className="history-count">{unlockedCount}/{achievements.length}</span>
              </div>
              <div className="achievement-list">
                {achievements.map(item => (
                  <div className={item.unlocked ? "achievement-row unlocked" : "achievement-row"} key={item.id}>
                    <span className="achievement-icon" aria-hidden="true">{item.icon}</span>
                    <div className="achievement-copy"><strong>{item.title}</strong><small>{item.detail}</small></div>
                    <span className="achievement-progress">{item.unlocked ? "Done" : `${item.progress}/${item.target}`}</span>
                  </div>
                ))}
              </div>
            </section>
          </div>
          <p className="statistics-footnote">Statistics are stored locally in this browser. Virtual coins have no cash value.</p>
        </section>
      )}

      <footer className="footer">
        <span>✦ Lucky Slots</span>
        <span>Play smart · Virtual coins only</span>
        <button onClick={openResetModal}>Reset session</button>
      </footer>
    </main>
  );
}

export default App;
