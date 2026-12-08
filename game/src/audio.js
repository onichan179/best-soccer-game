// Sound only: every effect is a small WebAudio synth (oscillator sweeps and filtered
// noise), so the game ships no audio files and makes no network request. The context is
// created lazily on the first user gesture; until then every call is a silent no-op.
let context = null;
let master = null;
let muted = false;

export function ensureAudio() {
  if (context !== null) {
    if (context.state === 'suspended') context.resume().catch(() => {});
    return;
  }
  try {
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) return;
    context = new AudioContext();
    master = context.createGain();
    master.gain.value = 0.16;
    master.connect(context.destination);
  } catch {
    context = null;
  }
}

export function toggleMute() {
  muted = !muted;
  if (master !== null) master.gain.value = muted ? 0 : 0.16;
  return muted;
}

function tone(freqFrom, freqTo, duration, type, volume, when) {
  if (context === null || master === null || muted) return;
  try {
    const start = context.currentTime + (when || 0);
    const osc = context.createOscillator();
    const gain = context.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(Math.max(20, freqFrom), start);
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqTo), start + duration);
    gain.gain.setValueAtTime(volume, start);
    gain.gain.exponentialRampToValueAtTime(0.001, start + duration);
    osc.connect(gain);
    gain.connect(master);
    osc.start(start);
    osc.stop(start + duration + 0.02);
  } catch {
    // Audio is decoration: a failure here must never break the game.
  }
}

function noise(duration, volume, cutoff, when) {
  if (context === null || master === null || muted) return;
  try {
    const start = context.currentTime + (when || 0);
    const length = Math.max(1, Math.floor(context.sampleRate * duration));
    const buffer = context.createBuffer(1, length, context.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
    const source = context.createBufferSource();
    source.buffer = buffer;
    const filter = context.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = cutoff;
    const gain = context.createGain();
    gain.gain.setValueAtTime(volume, start);
    gain.gain.exponentialRampToValueAtTime(0.001, start + duration);
    source.connect(filter);
    filter.connect(gain);
    gain.connect(master);
    source.start(start);
  } catch {
    // Audio is decoration: a failure here must never break the game.
  }
}

/** The referee's whistle: two sharp blasts for kickoff, three for full time. */
export function playWhistle(blasts) {
  for (let i = 0; i < blasts; i += 1) {
    tone(2350, 2250, 0.22, 'square', 0.4, i * 0.32);
    tone(2350, 2250, 0.22, 'square', 0.4, i * 0.32 + 0.02);
  }
}

/** A boot on the ball: a low thump, harder the stronger the kick. */
export function playKick(power) {
  const v = 0.4 + Math.min(0.5, power / 1600);
  tone(190, 55, 0.14, 'sine', v);
  noise(0.08, v * 0.5, 900);
}

/** A goal: the crowd roars, then a little rising cheer. */
export function playCheer() {
  noise(1.6, 0.85, 1100);
  tone(523, 523, 0.14, 'triangle', 0.5, 0.15);
  tone(659, 659, 0.14, 'triangle', 0.5, 0.3);
  tone(784, 784, 0.3, 'triangle', 0.55, 0.45);
}

/** The keeper's parry: a glove smack. */
export function playSave() {
  noise(0.16, 0.7, 1600);
  tone(300, 120, 0.12, 'sine', 0.6);
}

/** Full time: the long whistle, then a short crowd swell. */
export function playFullTime() {
  playWhistle(3);
  noise(1.2, 0.5, 900, 0.9);
}
