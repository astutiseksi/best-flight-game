// Synthesised sound from WebAudio oscillators — no audio files. A low
// engine hum whose pitch follows the throttle, a bright chime for a clean
// ring, a duller knock for a scrape, a warning beep on stall, and a soft
// thud-and-roll for touchdown. Everything is guarded: no AudioContext, no
// sound, never an exception into the game loop.

export function createAudio() {
  let context = null;
  let engineOsc = null;
  let engineGain = null;
  let muted = false;
  let lastBeep = 0;

  function ensure() {
    if (context) return true;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      context = new AC();
      engineOsc = context.createOscillator();
      engineGain = context.createGain();
      engineOsc.type = 'sawtooth';
      engineOsc.frequency.value = 62;
      engineGain.gain.value = 0;
      const filter = context.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 420;
      engineOsc.connect(filter).connect(engineGain).connect(context.destination);
      engineOsc.start();
      return true;
    } catch {
      return false;
    }
  }

  function tone(freq, seconds, type, volume, slideTo) {
    if (!ensure() || muted) return;
    try {
      const osc = context.createOscillator();
      const gain = context.createGain();
      osc.type = type;
      osc.frequency.value = freq;
      if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, context.currentTime + seconds);
      gain.gain.setValueAtTime(volume, context.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.0001, context.currentTime + seconds);
      osc.connect(gain).connect(context.destination);
      osc.start();
      osc.stop(context.currentTime + seconds);
    } catch {
      /* sound is decoration; stay silent */
    }
  }

  return {
    unlock() {
      ensure();
      if (context && context.state === 'suspended') context.resume().catch(() => {});
    },
    setMuted(value) {
      muted = value;
      if (engineGain) engineGain.gain.value = 0;
    },
    isMuted() {
      return muted;
    },
    /** Call every frame while flying; the hum tracks throttle and speed. */
    engine(throttle, speed, flying) {
      if (!ensure() || muted || !flying) {
        if (engineGain) engineGain.gain.value = 0;
        return;
      }
      try {
        engineOsc.frequency.value = 52 + throttle * 58 + speed * 0.22;
        engineGain.gain.value = 0.018 + throttle * 0.03;
      } catch {
        /* ignore */
      }
    },
    ring() {
      tone(880, 0.16, 'sine', 0.16);
      setTimeout(() => tone(1318, 0.22, 'sine', 0.14), 60);
    },
    gate() {
      tone(659, 0.14, 'triangle', 0.15);
      setTimeout(() => tone(988, 0.2, 'triangle', 0.13), 55);
    },
    scrape() {
      tone(160, 0.2, 'square', 0.1, 90);
    },
    missed() {
      tone(300, 0.18, 'sine', 0.08, 210);
    },
    stallBeep(now) {
      if (now - lastBeep < 0.55) return;
      lastBeep = now;
      tone(1180, 0.09, 'square', 0.05);
    },
    touchdown() {
      tone(90, 0.3, 'sine', 0.2, 48);
      setTimeout(() => tone(523, 0.16, 'sine', 0.1), 140);
      setTimeout(() => tone(784, 0.24, 'sine', 0.1), 260);
    },
    crash() {
      tone(140, 0.55, 'sawtooth', 0.18, 40);
      tone(70, 0.7, 'square', 0.12, 30);
    },
    fanfare() {
      const notes = [523, 659, 784, 1046];
      notes.forEach((freq, i) => setTimeout(() => tone(freq, 0.26, 'triangle', 0.13), i * 120));
    },
  };
}
