// ShiftUp WebAudio Sound Engine + Haptics
window.SoundFX = (() => {
  let ctx = null;

  function ensureCtx() {
    if (window.SU_SOUND_ON === false) return null;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      if (!ctx) ctx = new AC();
      if (ctx.state === 'suspended') ctx.resume().catch(() => {});
      return ctx;
    } catch (e) {
      return null;
    }
  }

  function tone(freq, dur, type = 'sine', vol = 0.08, delay = 0, freqEnd = null) {
    const c = ensureCtx();
    if (!c) return;
    try {
      const now = c.currentTime + delay;
      const osc = c.createOscillator();
      const gain = c.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      if (freqEnd) osc.frequency.exponentialRampToValueAtTime(Math.max(40, freqEnd), now + dur);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(vol, now + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
      osc.connect(gain);
      gain.connect(c.destination);
      osc.start(now);
      osc.stop(now + dur + 0.02);
    } catch (e) {}
  }

  function vib(ms) {
    if (window.SU_SOUND_ON === false) return;
    try { if (navigator.vibrate) navigator.vibrate(ms); } catch (e) {}
  }

  return {
    click() {
      tone(620, 0.045, 'triangle', 0.055, 0, 440);
      vib(8);
    },
    tick() {
      tone(980, 0.028, 'sine', 0.035, 0, 740);
    },
    win() {
      tone(523.25, 0.11, 'triangle', 0.08, 0);
      tone(659.25, 0.12, 'triangle', 0.08, 0.07);
      tone(783.99, 0.14, 'triangle', 0.09, 0.14);
      tone(1046.5, 0.22, 'sine', 0.08, 0.21);
      vib([18, 25, 28]);
    },
    fail() {
      tone(240, 0.14, 'sawtooth', 0.06, 0, 150);
      tone(160, 0.20, 'sawtooth', 0.055, 0.11, 95);
      vib(40);
    }
  };
})();
