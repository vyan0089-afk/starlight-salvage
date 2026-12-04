// Synthesised sound effects, no audio files: a tiny WebAudio helper that plays
// short oscillator blips and filtered noise bursts. Audio starts only after a
// user gesture (the browser's rule), and M toggles mute. Safe to import in
// Node: the context is created lazily, only when play() is first called.

let context = null;
let muted = false;

/** Create (or reuse) the audio context; null when audio is unavailable. */
function audioContext() {
  if (context) return context;
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    context = new AC();
    return context;
  } catch {
    return null;
  }
}

/** One oscillator blip: frequency slides from `from` to `to` over `seconds`. */
function blip(from, to, seconds, type, gain) {
  const ac = audioContext();
  if (!ac || muted) return;
  try {
    const osc = ac.createOscillator();
    const amp = ac.createGain();
    const now = ac.currentTime;
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(from, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(1, to), now + seconds);
    amp.gain.setValueAtTime(gain || 0.08, now);
    amp.gain.exponentialRampToValueAtTime(0.0001, now + seconds);
    osc.connect(amp);
    amp.connect(ac.destination);
    osc.start(now);
    osc.stop(now + seconds + 0.02);
  } catch {
    // Audio is decoration: a failure here must never break the game.
  }
}

/** A short burst of filtered noise (impacts, mining, static). */
function noise(seconds, frequency, gain) {
  const ac = audioContext();
  if (!ac || muted) return;
  try {
    const length = Math.max(1, Math.floor(ac.sampleRate * seconds));
    const buffer = ac.createBuffer(1, length, ac.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
    const source = ac.createBufferSource();
    source.buffer = buffer;
    const filter = ac.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = frequency || 1200;
    const amp = ac.createGain();
    amp.gain.value = gain || 0.1;
    source.connect(filter);
    filter.connect(amp);
    amp.connect(ac.destination);
    source.start();
  } catch {
    // Audio is decoration: a failure here must never break the game.
  }
}

/** The game's named sounds; each is a small stack of blips and noise. */
export const sfx = {
  click() { blip(660, 520, 0.06, 'square', 0.04); },
  scan() { blip(320, 980, 0.5, 'sine', 0.07); },
  travel() { blip(180, 420, 0.35, 'triangle', 0.07); noise(0.25, 900, 0.05); },
  arrive() { blip(520, 760, 0.18, 'sine', 0.06); },
  mine() { noise(0.12, 2400, 0.08); blip(140, 90, 0.1, 'square', 0.04); },
  discover() { blip(523, 523, 0.12, 'sine', 0.08); setTimeout(() => blip(784, 784, 0.16, 'sine', 0.08), 110); },
  relic() {
    blip(392, 392, 0.14, 'sine', 0.08);
    setTimeout(() => blip(523, 523, 0.14, 'sine', 0.08), 120);
    setTimeout(() => blip(659, 659, 0.22, 'sine', 0.09), 240);
    setTimeout(() => blip(784, 784, 0.3, 'sine', 0.08), 360);
  },
  trade() { blip(880, 1320, 0.1, 'triangle', 0.06); },
  slingshot() { blip(220, 880, 0.45, 'sine', 0.07); },
  hit() { noise(0.2, 700, 0.12); blip(120, 60, 0.2, 'sawtooth', 0.06); },
  deny() { blip(220, 160, 0.12, 'square', 0.05); },
  flare() { blip(980, 240, 0.6, 'sawtooth', 0.05); },
  win() {
    [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => blip(f, f, 0.25, 'triangle', 0.08), i * 140));
  },
  lose() { blip(330, 82, 0.9, 'sawtooth', 0.06); },
};

/** Resume the context after the first gesture (browsers start it suspended). */
export function unlockAudio() {
  const ac = audioContext();
  if (ac && ac.state === 'suspended') ac.resume().catch(() => {});
}

export function isMuted() {
  return muted;
}

export function toggleMute() {
  muted = !muted;
  return muted;
}
