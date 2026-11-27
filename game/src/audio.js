// All sound is synthesised with the Web Audio API — no audio files, no network.
// Short oscillator blips and filtered noise: a gobble, a jump whoosh, a corn ding,
// a thud for a stumble, a little fanfare for escaping and a sad slide for being caught.

export function createAudio() {
  let context = null;
  let muted = false;

  function ensure() {
    if (context) return context;
    try {
      const Ctor = window.AudioContext || window.webkitAudioContext;
      if (!Ctor) return null;
      context = new Ctor();
    } catch {
      return null;
    }
    return context;
  }

  function tone(freq, dur, type, gain, when = 0, slideTo = 0) {
    const ctx = ensure();
    if (!ctx || muted) return;
    try {
      const osc = ctx.createOscillator();
      const amp = ctx.createGain();
      const t0 = ctx.currentTime + when;
      osc.type = type;
      osc.frequency.setValueAtTime(freq, t0);
      if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
      amp.gain.setValueAtTime(0.0001, t0);
      amp.gain.exponentialRampToValueAtTime(gain, t0 + 0.015);
      amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      osc.connect(amp);
      amp.connect(ctx.destination);
      osc.start(t0);
      osc.stop(t0 + dur + 0.05);
    } catch {
      // Sound is garnish: a failure here must never break the game.
    }
  }

  function noise(dur, gain, when = 0, low = 400) {
    const ctx = ensure();
    if (!ctx || muted) return;
    try {
      const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
      const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
      const src = ctx.createBufferSource();
      const filter = ctx.createBiquadFilter();
      const amp = ctx.createGain();
      filter.type = 'lowpass';
      filter.frequency.value = low;
      amp.gain.value = gain;
      src.buffer = buffer;
      src.connect(filter);
      filter.connect(amp);
      amp.connect(ctx.destination);
      src.start(ctx.currentTime + when);
    } catch {
      // Sound is garnish.
    }
  }

  return {
    unlock() {
      const ctx = ensure();
      if (ctx && ctx.state === 'suspended') ctx.resume().catch(() => {});
    },
    toggleMute() {
      muted = !muted;
      return muted;
    },
    gobble() {
      tone(520, 0.09, 'square', 0.10, 0, 300);
      tone(460, 0.09, 'square', 0.10, 0.1, 260);
      tone(600, 0.12, 'square', 0.10, 0.2, 340);
    },
    jump() {
      noise(0.16, 0.12, 0, 1400);
      tone(280, 0.16, 'sine', 0.08, 0, 560);
    },
    corn() {
      tone(880, 0.09, 'sine', 0.12);
      tone(1318, 0.14, 'sine', 0.10, 0.07);
    },
    feather() {
      tone(659, 0.1, 'sine', 0.12);
      tone(988, 0.1, 'sine', 0.12, 0.09);
      tone(1318, 0.18, 'sine', 0.12, 0.18);
    },
    thud() {
      noise(0.22, 0.22, 0, 300);
      tone(140, 0.2, 'sine', 0.16, 0, 60);
    },
    dodge() {
      tone(740, 0.06, 'triangle', 0.06);
    },
    fanfare() {
      tone(523, 0.14, 'triangle', 0.12);
      tone(659, 0.14, 'triangle', 0.12, 0.13);
      tone(784, 0.14, 'triangle', 0.12, 0.26);
      tone(1046, 0.3, 'triangle', 0.14, 0.39);
    },
    caught() {
      tone(392, 0.25, 'sawtooth', 0.08, 0, 300);
      tone(311, 0.25, 'sawtooth', 0.08, 0.22, 240);
      tone(233, 0.5, 'sawtooth', 0.09, 0.44, 150);
    },
  };
}
