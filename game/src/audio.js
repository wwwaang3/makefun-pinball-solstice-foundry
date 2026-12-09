// Procedural WebAudio mechanical and brass-observatory pinball synthesizer.
// Produces authentic solenoid thumps, bumper chimes, wireform whir, and chords offline.

export function createAudio() {
  let ctx = null;
  let muted = false;
  let master = null;

  function ensureContext() {
    if (muted) return null;
    if (!ctx) {
      const AudioCtor = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtor) return null;
      ctx = new AudioCtor();
      master = ctx.createGain();
      master.gain.value = 0.28;
      master.connect(ctx.destination);
    }
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    return ctx;
  }

  function playTone(freqStart, freqEnd, duration, type, volume, delay = 0) {
    const ac = ensureContext();
    if (!ac || !master) return;
    const now = ac.currentTime + delay;
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqStart, now);
    if (freqEnd !== freqStart) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), now + duration);
    }
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.006);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + duration);
    osc.connect(gain);
    gain.connect(master);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  function playNoise(duration, filterFreq, volume) {
    const ac = ensureContext();
    if (!ac || !master) return;
    const sampleCount = Math.max(64, Math.floor(ac.sampleRate * duration));
    const buffer = ac.createBuffer(1, sampleCount, ac.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < sampleCount; i++) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / sampleCount);
    }
    const src = ac.createBufferSource();
    src.buffer = buffer;
    const filter = ac.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = filterFreq;
    filter.Q.value = 1.8;
    const gain = ac.createGain();
    gain.gain.value = volume;
    src.connect(filter);
    filter.connect(gain);
    gain.connect(master);
    src.start();
  }

  const BUMPER_SCALE = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5];

  return {
    unlock() {
      ensureContext();
    },
    isMuted() {
      return muted;
    },
    toggleMute() {
      muted = !muted;
      if (master && ctx) {
        master.gain.setValueAtTime(muted ? 0 : 0.28, ctx.currentTime);
      }
      return muted;
    },
    flipperUp() {
      playTone(135, 58, 0.065, 'triangle', 0.45);
      playNoise(0.03, 900, 0.25);
    },
    flipperDown() {
      playTone(88, 45, 0.045, 'sine', 0.18);
    },
    bumper(comboIndex = 0) {
      const f = BUMPER_SCALE[comboIndex % BUMPER_SCALE.length];
      playTone(f, f * 1.02, 0.18, 'sine', 0.34);
      playTone(f * 2, f * 1.98, 0.12, 'triangle', 0.16);
      playTone(115, 52, 0.07, 'triangle', 0.36);
    },
    slingshot() {
      playTone(190, 72, 0.08, 'sawtooth', 0.22);
      playNoise(0.04, 1300, 0.22);
    },
    dropTarget(remaining) {
      const base = 360 + (5 - remaining) * 75;
      playTone(base, base * 1.4, 0.11, 'square', 0.18);
      playNoise(0.035, 1900, 0.2);
    },
    spinner() {
      playTone(760, 520, 0.03, 'triangle', 0.14);
    },
    rampEnter() {
      playTone(440, 880, 0.26, 'sine', 0.28);
      playTone(660, 1320, 0.28, 'triangle', 0.16, 0.05);
    },
    rampExit() {
      playTone(880, 587.33, 0.18, 'sine', 0.22);
    },
    plungerLaunch() {
      playTone(110, 310, 0.14, 'sawtooth', 0.24);
      playNoise(0.08, 700, 0.28);
    },
    lock() {
      playTone(392, 523.25, 0.16, 'triangle', 0.28);
      playTone(523.25, 783.99, 0.22, 'sine', 0.28, 0.1);
    },
    multiball() {
      [261.63, 329.63, 392.0, 523.25, 659.25].forEach((freq, idx) => {
        playTone(freq, freq, 0.42, 'triangle', 0.24, idx * 0.06);
      });
    },
    jackpot() {
      [523.25, 659.25, 783.99, 1046.5].forEach((freq, idx) => {
        playTone(freq, freq * 1.01, 0.3, 'sine', 0.3, idx * 0.05);
      });
    },
    kickback() {
      playTone(150, 480, 0.16, 'sawtooth', 0.32);
      playNoise(0.09, 1200, 0.32);
    },
    tilt() {
      playTone(165, 55, 0.45, 'sawtooth', 0.35);
      playTone(110, 45, 0.45, 'square', 0.2, 0.04);
    },
    drain() {
      playTone(330, 140, 0.32, 'triangle', 0.24);
    },
  };
}
