import { useCallback, useEffect, useRef, useState } from "react";
import { PAYTABLE, SPIN_COST, SYMBOLS, evaluateSpin, spinReels } from "./gameLogic";

const STARTING_BALANCE = 1000;
const DAILY_BONUS = 250;
const THEMES = ["dark", "light", "emerald"];
const localDateKey = () => { const date = new Date(); return `${date.getFullYear()}-${String(date.getMonth()+1).padStart(2,"0")}-${String(date.getDate()).padStart(2,"0")}`; };
const BET_OPTIONS = [10, 20, 50, 100];
const STORAGE_KEY = "lucky-slots-v2";
const freshStats = { spins: 0, wins: 0, jackpots: 0, totalWagered: 0, totalPayout: 0, bestWin: 0 };

function readSavedGame() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "null");
    if (!saved || typeof saved !== "object" || Array.isArray(saved)) return {};

    const safeNumber = (value, fallback = 0) =>
      Number.isFinite(value) && value >= 0 ? value : fallback;
    const rawStats = saved.stats && typeof saved.stats === "object" ? saved.stats : {};
    const history = Array.isArray(saved.history)
      ? saved.history.filter(item =>
          item && typeof item === "object" &&
          typeof item.id === "number" &&
          typeof item.symbols === "string" &&
          Number.isFinite(item.bet) && item.bet >= 0 &&
          Number.isFinite(item.payout) && item.payout >= 0
        ).slice(0, 8)
      : [];

    return {
      balance: safeNumber(saved.balance, STARTING_BALANCE),
      bet: BET_OPTIONS.includes(saved.bet) ? saved.bet : SPIN_COST,
      theme: THEMES.includes(saved.theme) ? saved.theme : "dark",
      dailyBonusDate: typeof saved.dailyBonusDate === "string" ? saved.dailyBonusDate : "",
      volume: Number.isFinite(saved.volume) ? Math.min(100, Math.max(0, saved.volume)) : 65,
      soundOn: saved.soundOn !== false,
      stats: {
        spins: safeNumber(rawStats.spins),
        wins: safeNumber(rawStats.wins),
        jackpots: safeNumber(rawStats.jackpots),
        totalWagered: safeNumber(rawStats.totalWagered),
        totalPayout: safeNumber(rawStats.totalPayout),
        bestWin: safeNumber(rawStats.bestWin)
      },
      history
    };
  } catch {
    return {};
  }
}

function App() {
  const [saved] = useState(readSavedGame);
  const [balance, setBalance] = useState(Number.isFinite(saved.balance) ? saved.balance : STARTING_BALANCE);
  const [bet, setBet] = useState(BET_OPTIONS.includes(saved.bet) ? saved.bet : SPIN_COST);
  const [reels, setReels] = useState(spinReels);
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
  const [celebration, setCelebration] = useState("");
  const [achievementToast, setAchievementToast] = useState("");
  const [stats, setStats] = useState({ ...freshStats, ...(saved.stats || {}) });
  const [history, setHistory] = useState(Array.isArray(saved.history) ? saved.history.slice(0, 8) : []);
  const spinInterval = useRef(null);
  const autoTimer = useRef(null);
  const spinRef = useRef(null);
  const celebrationTimer = useRef(null);
  const toastTimer = useRef(null);
  const previousUnlockedRef = useRef(null);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ balance, bet, theme, soundOn, volume, dailyBonusDate, stats, history }));
    } catch {
      // Storage may be unavailable or full; the current session still works.
    }
  }, [balance, bet, theme, soundOn, volume, dailyBonusDate, stats, history]);

  const playTone = useCallback((frequency = 440, duration = 0.09, type = "sine") => {
    if (!soundOn || volume === 0) return;
    try {
      const AudioContextClass = window.AudioContext || window.webkitAudioContext;
      if (!AudioContextClass) return;
      const context = new AudioContextClass();
      const oscillator = context.createOscillator();
      const gain = context.createGain();
      oscillator.type = type;
      oscillator.frequency.setValueAtTime(frequency, context.currentTime);
      gain.gain.setValueAtTime(0.0001, context.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.12 * (volume / 100), context.currentTime + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, context.currentTime + duration);
      oscillator.connect(gain);
      gain.connect(context.destination);
      oscillator.start();
      oscillator.stop(context.currentTime + duration + 0.02);
      oscillator.onended = () => context.close();
    } catch {
      // Audio is an enhancement; gameplay remains fully usable without it.
    }
  }, [soundOn, volume]);

  const stopAutoSpin = useCallback(() => {
    setAutoSpin(false);
    clearTimeout(autoTimer.current);
  }, []);

  const settle = useCallback(() => {
    const finalReels = spinReels();
    const result = evaluateSpin(finalReels, bet);
    setReels(finalReels);
    setWinningIndexes(result.winningIndexes);
    setOutcome({ tier: result.tier, message: result.message });
    setBalance(current => current + result.payout);
    setStats(current => ({
      spins: current.spins + 1,
      wins: current.wins + (result.payout > 0 ? 1 : 0),
      jackpots: current.jackpots + (result.tier === "jackpot" ? 1 : 0),
      totalWagered: current.totalWagered + bet,
      totalPayout: current.totalPayout + result.payout,
      bestWin: Math.max(current.bestWin, result.payout)
    }));
    setHistory(current => [{
      id: Date.now(),
      symbols: finalReels.join(" "),
      bet,
      payout: result.payout,
      tier: result.tier
    }, ...current].slice(0, 8));
    playTone(result.tier === "jackpot" ? 880 : result.payout > 0 ? 660 : 220, 0.22, "triangle");
    setCelebration(result.tier === "jackpot" ? "jackpot" : result.payout > 0 ? "win" : "");
    clearTimeout(celebrationTimer.current);
    if (result.payout > 0) celebrationTimer.current = setTimeout(() => setCelebration(""), 1900);
    setIsSpinning(false);
  }, [bet, playTone]);

  const spin = useCallback(() => {
    if (isSpinning || balance < bet) return;
    clearInterval(spinInterval.current);
    setIsSpinning(true);
    setWinningIndexes([]);
    setCelebration("");
    setOutcome({ tier: "spinning", message: "The reels are in motion…" });
    setBalance(current => current - bet);
    playTone(330, 0.08, "square");
    let ticks = 0;
    const duration = quickSpin ? 520 : 1650;
    const tick = quickSpin ? 75 : 100;
    spinInterval.current = setInterval(() => {
      setReels(spinReels());
      ticks += 1;
      if (ticks * tick >= duration) {
        clearInterval(spinInterval.current);
        settle();
      }
    }, tick);
  }, [balance, bet, isSpinning, quickSpin, playTone, settle]);

  spinRef.current = spin;

  useEffect(() => () => {
    clearInterval(spinInterval.current);
    clearTimeout(autoTimer.current);
    clearTimeout(celebrationTimer.current);
    clearTimeout(toastTimer.current);
  }, []);

  useEffect(() => {
    function handleKeyboard(event) {
      if (event.code === "Escape" && autoSpin) {
        stopAutoSpin();
        return;
      }
      if (event.code !== "Space" || event.repeat) return;
      const target = event.target;
      if (target instanceof HTMLElement &&
          (target.isContentEditable || /^(BUTTON|A|INPUT|SELECT|TEXTAREA)$/.test(target.tagName))) return;
      event.preventDefault();
      spinRef.current?.();
    }

    window.addEventListener("keydown", handleKeyboard);
    return () => window.removeEventListener("keydown", handleKeyboard);
  }, [autoSpin, stopAutoSpin]);

  useEffect(() => {
    if (autoSpin && !isSpinning) {
      if (balance < bet) {
        setAutoSpin(false);
        setOutcome({ tier: "idle", message: "Auto-spin stopped — not enough coins for this bet." });
        return;
      }
      autoTimer.current = setTimeout(() => spinRef.current?.(), 650);
    }
    return () => clearTimeout(autoTimer.current);
  }, [autoSpin, isSpinning, balance, bet]);

  function resetGame() {
    if (!window.confirm("Reset your balance, statistics, and spin history? This cannot be undone.")) return;
    clearInterval(spinInterval.current);
    clearTimeout(autoTimer.current);
    setAutoSpin(false);
    setIsSpinning(false);
    setBalance(STARTING_BALANCE);
    setBet(SPIN_COST);
    setStats({ ...freshStats });
    setHistory([]);
    setWinningIndexes([]);
    setReels(spinReels());
    setOutcome({ tier: "idle", message: "A fresh start. Make it count!" });
  }

  const outOfCoins = balance < bet;
  const bonusClaimedToday = dailyBonusDate === localDateKey();
  function claimDailyBonus() {
    if (bonusClaimedToday || isSpinning) return;
    setBalance(current => current + DAILY_BONUS);
    setDailyBonusDate(localDateKey());
    setOutcome({ tier: "three", message: `Daily bonus claimed: +${DAILY_BONUS} virtual coins!` });
    playTone(740, 0.18, "sine");
  }
  const winRate = stats.spins ? Math.round((stats.wins / stats.spins) * 100) : 0;
  const achievements = [
    { icon: "✦", title: "First spin", detail: "Complete your first round", unlocked: stats.spins >= 1, progress: Math.min(stats.spins, 1), target: 1 },
    { icon: "↻", title: "Getting started", detail: "Play 10 rounds", unlocked: stats.spins >= 10, progress: Math.min(stats.spins, 10), target: 10 },
    { icon: "♛", title: "On a roll", detail: "Win 5 rounds", unlocked: stats.wins >= 5, progress: Math.min(stats.wins, 5), target: 5 },
    { icon: "7", title: "Lucky seven", detail: "Hit the triple-seven jackpot", unlocked: stats.jackpots >= 1, progress: Math.min(stats.jackpots, 1), target: 1 }
  ];

  useEffect(() => {
    const unlocked = achievements.filter(item => item.unlocked).map(item => item.title);
    if (previousUnlockedRef.current === null) {
      previousUnlockedRef.current = unlocked;
      return;
    }
    const newlyUnlocked = unlocked.filter(title => !previousUnlockedRef.current.includes(title));
    previousUnlockedRef.current = unlocked;
    if (newlyUnlocked.length) {
      setAchievementToast(newlyUnlocked[0]);
      clearTimeout(toastTimer.current);
      toastTimer.current = setTimeout(() => setAchievementToast(""), 3200);
    }
  }, [stats.spins, stats.wins, stats.jackpots]);

  return (
    <main className={`app-shell ${theme}`}>
      {achievementToast && <div className="achievement-toast" role="status"><span>✦</span><div><strong>Achievement unlocked</strong><small>{achievementToast}</small></div><button onClick={() => setAchievementToast("")} aria-label="Dismiss notification">×</button></div>}
      <div className="ambient ambient-one" />
      <div className="ambient ambient-two" />
      <header className="topbar">
        <a className="brand" href="#" aria-label="Lucky Slots home">
          <span className="brand-mark">✦</span><span>LUCKY<span className="brand-accent">SLOTS</span></span>
        </a>
        <div className="top-actions">
          <span className="demo-label"><span /> FREE PLAY</span>
          <nav className="view-switch" aria-label="Main navigation">
            <button className={activeView === "game" ? "active" : ""} onClick={() => setActiveView("game")} aria-pressed={activeView === "game"}>GAME</button>
            <button className={activeView === "stats" ? "active" : ""} onClick={() => setActiveView("stats")} aria-pressed={activeView === "stats"}>STATS</button>
          </nav>
          <button className="icon-button" onClick={() => setSoundOn(value => !value)} aria-pressed={soundOn} aria-label={soundOn ? "Mute sound" : "Enable sound"} title={soundOn ? "Mute sound" : "Enable sound"}>{soundOn ? "♫" : "♪̸"}</button>
          <button className="icon-button" onClick={() => setTheme(value => THEMES[(THEMES.indexOf(value) + 1) % THEMES.length])} aria-label={`Change theme (current: ${theme})`} title={`Theme: ${theme} · click to change`}>{theme === "dark" ? "☼" : theme === "light" ? "☾" : "❋"}</button>
        </div>
      </header>

      <section className="hero">
        <p className="eyebrow">THE CLASSIC, REIMAGINED</p>
        <h1>Make every spin <span>count.</span></h1>
        <p className="hero-copy">Three reels. One shot at the jackpot. All for fun.</p>
      </section>

      <section className={`game-layout ${activeView === "stats" ? "view-hidden" : ""}`}>
        <div className="machine-panel">
          <div className="machine-heading">
            <div><span className="live-dot" /> <span className="eyebrow">LUCKY SLOTS · No. 001</span></div>
            <span className="machine-status">{isSpinning ? "IN PLAY" : "READY"}</span>
          </div>

          <div className="wallet">
            <div><span className="wallet-label">YOUR BALANCE</span><strong>{balance.toLocaleString()} <small>COINS</small></strong></div>
            <div className="wallet-icon">◈</div>
            <button className="daily-bonus-button" onClick={claimDailyBonus} disabled={bonusClaimedToday || isSpinning}>
              <strong>{bonusClaimedToday ? "✓ CLAIMED" : `+${DAILY_BONUS} FREE`}</strong>
              <small>{bonusClaimedToday ? "Come back tomorrow" : "Daily coin bonus"}</small>
            </button>
          </div>

          <div className={`reel-stage ${isSpinning ? "is-spinning" : ""} ${outcome.tier === "jackpot" ? "is-jackpot" : ""}`}>
            <div className="reel-lights"><i /><i /><i /><i /><i /><i /><i /><i /></div>
            <div className="reels" aria-label="Slot machine reels" aria-live="polite">
              {reels.map((symbol, index) => (
                <div key={index} className={`reel ${isSpinning ? "spinning" : ""} ${winningIndexes.includes(index) ? "winner" : ""}`}>
                  <span>{symbol}</span>
                </div>
              ))}
            </div>
            <div className="payline"><span>◆</span> WIN LINE <span>◆</span></div>
          </div>

          <div className={`result-banner ${outcome.tier}`} aria-live="polite">
            <span className="result-icon">{outcome.tier === "jackpot" ? "✦" : outcome.tier === "none" ? "◇" : "✧"}</span>
            <span>{outcome.message}</span>
          </div>
          {celebration && <div className={`win-celebration ${celebration}`} role="status"><span className="celebration-spark">✦</span><div><strong>{celebration === "jackpot" ? "JACKPOT!" : "NICE WIN!"}</strong><small>{celebration === "jackpot" ? "The lucky sevens are yours." : "A winning combination!"}</small></div><span className="celebration-spark">✦</span></div>}

          <div className="bet-area">
            <div className="section-label"><span>SELECT YOUR BET</span><span>PER SPIN</span></div>
            <div className="bet-options">
              {BET_OPTIONS.map(amount => <button key={amount} className={bet === amount ? "bet-option selected" : "bet-option"} onClick={() => setBet(amount)} disabled={isSpinning || autoSpin} aria-pressed={bet === amount} aria-label={`Bet ${amount} coins`}>{amount}</button>)}
            </div>
          </div>

          <button className="spin-button" onClick={spin} disabled={isSpinning || outOfCoins}>
            <span className="spin-symbol">{isSpinning ? "◌" : "✦"}</span>
            <span>{isSpinning ? "SPINNING…" : "SPIN THE REELS"}</span>
            <small>{bet} COINS</small>
          </button>

          <div className="game-options">
            <button className={quickSpin ? "text-toggle active" : "text-toggle"} onClick={() => setQuickSpin(value => !value)} disabled={isSpinning} aria-pressed={quickSpin}><span>»</span> Quick spin <b>{quickSpin ? "ON" : "OFF"}</b></button>
            <button className={autoSpin ? "text-toggle active" : "text-toggle"} onClick={() => autoSpin ? stopAutoSpin() : setAutoSpin(true)} disabled={isSpinning && !autoSpin} aria-pressed={autoSpin}><span>↻</span> Auto spin <b>{autoSpin ? "STOP" : "OFF"}</b></button>
          </div>
          {outOfCoins && <button className="reset-button" onClick={resetGame}>↻ &nbsp; RESET GAME</button>}
          <p className="keyboard-hint">SPACE TO SPIN <span>·</span> ESC TO STOP AUTO-SPIN</p>
          <p className="responsible-note">Entertainment only · Virtual coins have no cash value</p>
        </div>

        <aside className="side-column">
          <section className="stats-panel">
            <div className="panel-title"><div><span className="eyebrow">YOUR SESSION</span><h2>At a glance</h2></div><span className="panel-icon">▥</span></div>
            <div className="stats-grid">
              <div className="stat-card"><span>TOTAL SPINS</span><strong>{stats.spins}</strong></div>
              <div className="stat-card"><span>WIN RATE</span><strong>{winRate}<small>%</small></strong></div>
              <div className="stat-card"><span>COINS WAGERED</span><strong>{stats.totalWagered.toLocaleString()}</strong></div>
              <div className="stat-card"><span>BEST WIN</span><strong>{stats.bestWin.toLocaleString()}</strong></div>
            </div>
          </section>

          <section className="settings-panel">
            <div className="panel-title"><div><span className="eyebrow">PERSONALIZE</span><h2>Sound settings</h2></div><span className="panel-icon">♫</span></div>
            <div className="sound-setting-row"><label htmlFor="sound-volume">Sound volume</label><strong>{volume}%</strong></div>
            <input id="sound-volume" className="volume-slider" type="range" min="0" max="100" step="5" value={volume} onChange={event => setVolume(Number(event.target.value))} />
            <p className="panel-description">{soundOn ? "Sound effects are enabled." : "Sound effects are muted."} Volume is saved on this device.</p>
          </section>

          <section className="payout-panel">
            <div className="panel-title"><div><span className="eyebrow">KNOW THE ODDS</span><h2>Prize table</h2></div><span className="panel-icon">♛</span></div>
            <p className="panel-description">Payouts scale with your selected bet.</p>
            <div className="payout-table">
              <div className="payout-row payout-head"><span>SYMBOL</span><span>2 MATCH</span><span>3 MATCH</span></div>
              {SYMBOLS.map(symbol => <div className="payout-row" key={symbol}><span className="payout-symbol">{symbol}</span><strong>{PAYTABLE[symbol].two * bet / SPIN_COST}</strong><strong className={symbol === "7️⃣" ? "gold-value" : ""}>{(PAYTABLE[symbol].three * bet / SPIN_COST).toLocaleString()}</strong></div>)}
            </div>
            <div className="jackpot-note"><span>✦</span><div><strong>TRIPLE SEVEN JACKPOT</strong><small>{(PAYTABLE["7️⃣"].three * bet / SPIN_COST).toLocaleString()} coins at your current bet</small></div></div>
          </section>

          <section className="achievements-panel">
            <div className="panel-title"><div><span className="eyebrow">KEEP PLAYING</span><h2>Achievements</h2></div><span className="history-count">{achievements.filter(item => item.unlocked).length}/4 unlocked</span></div>
            <div className="achievement-list">
              {achievements.map(item => (
                <div className={item.unlocked ? "achievement-row unlocked" : "achievement-row"} key={item.title}>
                  <span className="achievement-icon" aria-hidden="true">{item.icon}</span>
                  <div className="achievement-copy"><strong>{item.title}</strong><small>{item.detail}</small></div>
                  <span className="achievement-progress">{item.unlocked ? "UNLOCKED" : `${item.progress}/${item.target}`}</span>
                </div>
              ))}
            </div>
          </section>

          <section className="history-panel">
            <div className="panel-title"><div><span className="eyebrow">RECENT ACTIVITY</span><h2>Spin history</h2></div><span className="history-count">{history.length}/8</span></div>
            {history.length ? <div className="history-list">{history.slice(0, 5).map(item => <div className="history-row" key={item.id}><span className="history-reels">{item.symbols}</span><span className="history-bet">-{item.bet}</span><strong className={item.payout ? "positive" : ""}>{item.payout ? `+${item.payout}` : "—"}</strong></div>)}</div> : <div className="empty-history"><span>◷</span><p>Your spins will appear here.</p></div>}
          </section>
        </aside>
      </section>
      {activeView === "stats" && (
        <section className="statistics-screen" aria-labelledby="statistics-title">
          <div className="statistics-heading">
            <div><span className="eyebrow">YOUR PERFORMANCE</span><h2 id="statistics-title">Session statistics</h2><p>Every spin, payout and milestone in one place.</p></div>
            <span className="statistics-mark">▥</span>
          </div>
          <div className="statistics-grid">
            <article className="statistics-card"><span>TOTAL SPINS</span><strong>{stats.spins.toLocaleString()}</strong><small>Rounds completed</small></article>
            <article className="statistics-card"><span>WIN RATE</span><strong>{winRate}<em>%</em></strong><small>{stats.wins.toLocaleString()} winning rounds</small></article>
            <article className="statistics-card"><span>TOTAL WAGERED</span><strong>{stats.totalWagered.toLocaleString()}</strong><small>Virtual coins staked</small></article>
            <article className="statistics-card"><span>TOTAL PAYOUT</span><strong>{stats.totalPayout.toLocaleString()}</strong><small>Virtual coins returned</small></article>
            <article className="statistics-card"><span>NET RESULT</span><strong className={stats.totalPayout - stats.totalWagered >= 0 ? "positive-value" : "negative-value"}>{stats.totalPayout - stats.totalWagered >= 0 ? "+" : ""}{(stats.totalPayout - stats.totalWagered).toLocaleString()}</strong><small>Payout minus wagers</small></article>
            <article className="statistics-card"><span>AVERAGE PAYOUT</span><strong>{stats.spins ? (stats.totalPayout / stats.spins).toFixed(1) : "0.0"}</strong><small>Per completed spin</small></article>
            <article className="statistics-card"><span>BEST WIN</span><strong>{stats.bestWin.toLocaleString()}</strong><small>Highest single payout</small></article>
            <article className="statistics-card"><span>JACKPOTS</span><strong>{stats.jackpots.toLocaleString()}</strong><small>Triple-seven hits</small></article>
          </div>
          <div className="statistics-lower">
            <section className="statistics-subpanel">
              <div className="panel-title"><div><span className="eyebrow">LATEST ROUNDS</span><h2>Spin history</h2></div><span className="history-count">{history.length} saved</span></div>
              {history.length ? <div className="history-list">{history.map(item => <div className="history-row" key={item.id}><span className="history-reels">{item.symbols}</span><span className="history-bet">-{item.bet}</span><strong className={item.payout ? "positive" : ""}>{item.payout ? `+${item.payout}` : "—"}</strong></div>)}</div> : <div className="empty-history"><span>◷</span><p>Play a round to start your history.</p></div>}
            </section>
            <section className="statistics-subpanel">
              <div className="panel-title"><div><span className="eyebrow">MILESTONES</span><h2>Achievements</h2></div><span className="history-count">{achievements.filter(item => item.unlocked).length}/4</span></div>
              <div className="achievement-list">{achievements.map(item => <div className={item.unlocked ? "achievement-row unlocked" : "achievement-row"} key={item.title}><span className="achievement-icon" aria-hidden="true">{item.icon}</span><div className="achievement-copy"><strong>{item.title}</strong><small>{item.detail}</small></div><span className="achievement-progress">{item.unlocked ? "UNLOCKED" : `${item.progress}/${item.target}`}</span></div>)}</div>
            </section>
          </div>
          <p className="statistics-footnote">Statistics are stored locally in this browser. Virtual coins have no cash value.</p>
        </section>
      )}
      <footer className="footer"><span>✦ LUCKY SLOTS</span><span>PLAY SMART. HAVE FUN.</span><button onClick={resetGame}>Reset session</button></footer>
    </main>
  );
}

export default App;
