// Reusable Web Audio API synthesizer for Lucky Slots.
// Keeps a single AudioContext alive across spins (only closed on unmount)
// so sound playback never fails with "context is closed" warnings.

export function createSlotAudio() {
  let ctx = null;

  function ensureContext() {
    if (typeof window === "undefined") return null;
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) return null;
    if (!ctx || ctx.state === "closed") {
      ctx = new AudioContextClass();
    }
    if (ctx.state === "suspended") {
      ctx.resume().catch(() => {});
    }
    return ctx;
  }

  function scheduleTone(context, {
    frequency = 440,
    endFrequency = null,
    duration = 0.08,
    delay = 0,
    type = "sine",
    gainLevel = 0.12
  }) {
    if (gainLevel <= 0.0001) return;
    const start = context.currentTime + delay;
    const osc = context.createOscillator();
    const gain = context.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(frequency, start);
    if (endFrequency !== null) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFrequency), start + duration);
    }
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(gainLevel, start + Math.min(0.014, duration * 0.25));
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    osc.connect(gain);
    gain.connect(context.destination);
    osc.start(start);
    osc.stop(start + duration + 0.02);
  }

  function run(enabled, volume, fn) {
    if (!enabled || volume <= 0) return;
    try {
      const context = ensureContext();
      if (!context) return;
      fn(context, Math.min(1, Math.max(0, volume / 100)));
    } catch {
      // Audio is optional; gameplay always continues if Web Audio is blocked.
    }
  }

  return {
    playButtonClick(enabled, volume) {
      run(enabled, volume, (context, vol) => {
        scheduleTone(context, { frequency: 620, endFrequency: 480, duration: 0.045, type: "triangle", gainLevel: 0.06 * vol });
      });
    },

    playSpinStart(enabled, volume, isFreeSpin = false) {
      run(enabled, volume, (context, vol) => {
        if (isFreeSpin) {
          scheduleTone(context, { frequency: 523.25, duration: 0.09, type: "sine", gainLevel: 0.1 * vol });
          scheduleTone(context, { frequency: 659.25, duration: 0.09, delay: 0.05, type: "sine", gainLevel: 0.1 * vol });
          scheduleTone(context, { frequency: 783.99, duration: 0.14, delay: 0.1, type: "triangle", gainLevel: 0.11 * vol });
          return;
        }
        scheduleTone(context, { frequency: 240, endFrequency: 520, duration: 0.11, type: "triangle", gainLevel: 0.09 * vol });
        scheduleTone(context, { frequency: 190, endFrequency: 140, duration: 0.07, delay: 0.02, type: "square", gainLevel: 0.03 * vol });
      });
    },

    playReelTick(enabled, volume, suspense = false) {
      run(enabled, volume, (context, vol) => {
        scheduleTone(context, {
          frequency: suspense ? 920 : 720,
          endFrequency: suspense ? 660 : 500,
          duration: 0.025,
          type: "triangle",
          gainLevel: (suspense ? 0.038 : 0.022) * vol
        });
      });
    },

    playReelStop(enabled, volume, reelIndex = 0, suspense = false) {
      run(enabled, volume, (context, vol) => {
        const baseFreq = [165, 196, 232][reelIndex] || 185;
        scheduleTone(context, { frequency: baseFreq, endFrequency: 72, duration: 0.085, type: "triangle", gainLevel: 0.14 * vol });
        scheduleTone(context, { frequency: baseFreq * 2.1, endFrequency: baseFreq * 1.1, duration: 0.04, type: "sine", gainLevel: 0.055 * vol });
        if (suspense) {
          scheduleTone(context, { frequency: 440, endFrequency: 659, duration: 0.24, delay: 0.06, type: "sine", gainLevel: 0.07 * vol });
        }
      });
    },

    playLoss(enabled, volume) {
      run(enabled, volume, (context, vol) => {
        scheduleTone(context, { frequency: 240, endFrequency: 180, duration: 0.12, type: "sine", gainLevel: 0.07 * vol });
        scheduleTone(context, { frequency: 175, endFrequency: 132, duration: 0.16, delay: 0.09, type: "triangle", gainLevel: 0.06 * vol });
      });
    },

    playWin(enabled, volume, tier = "two", streak = 1) {
      run(enabled, volume, (context, vol) => {
        const lift = Math.min(1.22, 1 + Math.max(0, streak - 1) * 0.05);
        if (tier === "jackpot") {
          const notes = [523.25, 659.25, 783.99, 1046.5, 1318.5, 1567.98];
          notes.forEach((freq, i) => {
            scheduleTone(context, {
              frequency: freq,
              duration: i === notes.length - 1 ? 0.55 : 0.18,
              delay: i * 0.085,
              type: i % 2 === 0 ? "triangle" : "sine",
              gainLevel: 0.13 * vol
            });
          });
          // Subtle sparkling shimmer
          [1046.5, 1318.5, 1567.98, 2093].forEach((freq, i) => {
            scheduleTone(context, {
              frequency: freq,
              duration: 0.28,
              delay: 0.45 + i * 0.06,
              type: "sine",
              gainLevel: 0.06 * vol
            });
          });
          return;
        }
        if (tier === "three") {
          const notes = [440, 554.37, 659.25, 880, 1108.73];
          notes.forEach((freq, i) => {
            scheduleTone(context, {
              frequency: freq * lift,
              duration: i === notes.length - 1 ? 0.36 : 0.13,
              delay: i * 0.075,
              type: "triangle",
              gainLevel: 0.12 * vol
            });
          });
          return;
        }
        // Two match
        scheduleTone(context, { frequency: 523.25 * lift, duration: 0.11, type: "triangle", gainLevel: 0.1 * vol });
        scheduleTone(context, { frequency: 659.25 * lift, duration: 0.2, delay: 0.085, type: "sine", gainLevel: 0.11 * vol });
      });
    },

    playFreeSpinAward(enabled, volume) {
      run(enabled, volume, (context, vol) => {
        [659.25, 783.99, 987.77, 1318.5].forEach((freq, i) => {
          scheduleTone(context, {
            frequency: freq,
            duration: 0.2,
            delay: 0.24 + i * 0.065,
            type: "sine",
            gainLevel: 0.08 * vol
          });
        });
      });
    },

    playBonusClaim(enabled, volume) {
      run(enabled, volume, (context, vol) => {
        scheduleTone(context, { frequency: 698.46, duration: 0.1, type: "sine", gainLevel: 0.1 * vol });
        scheduleTone(context, { frequency: 1046.5, duration: 0.24, delay: 0.07, type: "triangle", gainLevel: 0.12 * vol });
      });
    },

    playAchievement(enabled, volume) {
      run(enabled, volume, (context, vol) => {
        scheduleTone(context, { frequency: 587.33, duration: 0.12, type: "sine", gainLevel: 0.09 * vol });
        scheduleTone(context, { frequency: 880, duration: 0.28, delay: 0.09, type: "triangle", gainLevel: 0.1 * vol });
      });
    },

    dispose() {
      if (ctx && ctx.state !== "closed") {
        ctx.close().catch(() => {});
      }
      ctx = null;
    }
  };
}
