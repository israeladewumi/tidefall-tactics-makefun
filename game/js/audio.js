// audio.js - tiny WebAudio synth: no files, no network, just oscillators.
// Move ticks, harpoon thunks, miss whistles, flood splashes, lantern chimes
// and a small victory figure. M mutes. Everything is created lazily on the
// first user gesture so browsers never block it.

let context = null;
let muted = false;

export function setMuted(value) {
  muted = value;
}

export function isMuted() {
  return muted;
}

function ensureContext() {
  if (context) return context;
  const AudioCtor = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtor) return null;
  context = new AudioCtor();
  return context;
}

function tone(freq, seconds, type, gain, slideTo) {
  if (muted) return;
  const ctx = ensureContext();
  if (!ctx) return;
  if (ctx.state === 'suspended') ctx.resume();
  const osc = ctx.createOscillator();
  const amp = ctx.createGain();
  const now = ctx.currentTime;
  osc.type = type || 'sine';
  osc.frequency.setValueAtTime(freq, now);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, now + seconds);
  amp.gain.setValueAtTime(gain || 0.08, now);
  amp.gain.exponentialRampToValueAtTime(0.0001, now + seconds);
  osc.connect(amp).connect(ctx.destination);
  osc.start(now);
  osc.stop(now + seconds + 0.02);
}

function noiseBurst(seconds, gain, filterFreq) {
  if (muted) return;
  const ctx = ensureContext();
  if (!ctx) return;
  const buffer = ctx.createBuffer(1, ctx.sampleRate * seconds, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length);
  const source = ctx.createBufferSource();
  source.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = filterFreq || 900;
  const amp = ctx.createGain();
  amp.gain.value = gain || 0.12;
  source.connect(filter).connect(amp).connect(ctx.destination);
  source.start();
}

export const sfx = {
  select() { tone(660, 0.07, 'triangle', 0.05); },
  move() { tone(330, 0.09, 'triangle', 0.05, 440); },
  hit() { tone(160, 0.16, 'square', 0.07, 70); noiseBurst(0.12, 0.08, 1400); },
  miss() { tone(900, 0.22, 'sine', 0.05, 380); },
  kill() { tone(520, 0.3, 'triangle', 0.09, 130); noiseBurst(0.25, 0.1, 700); },
  splash() { noiseBurst(0.4, 0.14, 600); tone(220, 0.35, 'sine', 0.04, 110); },
  heal() { tone(784, 0.18, 'sine', 0.06); setTimeout(() => tone(1046, 0.24, 'sine', 0.06), 90); },
  net() { noiseBurst(0.18, 0.07, 2000); tone(440, 0.14, 'triangle', 0.05, 300); },
  boss() { tone(98, 0.6, 'sawtooth', 0.08, 65); tone(147, 0.6, 'sawtooth', 0.05, 98); },
  tide() { noiseBurst(0.9, 0.16, 450); tone(130, 0.9, 'sine', 0.05, 196); },
  victory() {
    [523, 659, 784, 1046].forEach((freq, i) => {
      setTimeout(() => tone(freq, 0.34, 'triangle', 0.08), i * 140);
    });
  },
  defeat() {
    [392, 330, 262, 196].forEach((freq, i) => {
      setTimeout(() => tone(freq, 0.4, 'triangle', 0.07), i * 170);
    });
  },
};
