// audio.js — a small WebAudio engine: one oscillator whose pitch follows the
// speed, a filtered noise burst for a drift, and a blip for the start lights.
// No audio files, no network; it only starts after the player presses a key.

let ctx = null;
let engineOsc = null;
let engineGain = null;
let noiseSrc = null;
let noiseGain = null;
let muted = false;

export function initAudio() {
  if (ctx) return;
  try {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    engineOsc = ctx.createOscillator();
    engineOsc.type = 'sawtooth';
    engineOsc.frequency.value = 60;
    engineGain = ctx.createGain();
    engineGain.gain.value = 0.0;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 900;
    engineOsc.connect(filter).connect(engineGain).connect(ctx.destination);
    engineOsc.start();

    const buffer = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    noiseSrc = ctx.createBufferSource();
    noiseSrc.buffer = buffer;
    noiseSrc.loop = true;
    const noiseFilter = ctx.createBiquadFilter();
    noiseFilter.type = 'bandpass';
    noiseFilter.frequency.value = 1200;
    noiseGain = ctx.createGain();
    noiseGain.gain.value = 0;
    noiseSrc.connect(noiseFilter).connect(noiseGain).connect(ctx.destination);
    noiseSrc.start();
  } catch {
    ctx = null;
  }
}

export function setEngine(speedRatio, drifting, racing) {
  if (!ctx || muted) return;
  const target = racing ? 0.05 + speedRatio * 0.06 : 0;
  engineGain.gain.setTargetAtTime(target, ctx.currentTime, 0.08);
  engineOsc.frequency.setTargetAtTime(55 + speedRatio * 165, ctx.currentTime, 0.1);
  noiseGain.gain.setTargetAtTime(drifting ? 0.05 : 0, ctx.currentTime, 0.05);
}

export function beep(freq, ms) {
  if (!ctx || muted) return;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.frequency.value = freq;
  gain.gain.setTargetAtTime(0.12, ctx.currentTime, 0.01);
  gain.gain.setTargetAtTime(0, ctx.currentTime + ms / 1000, 0.02);
  osc.connect(gain).connect(ctx.destination);
  osc.start();
  osc.stop(ctx.currentTime + ms / 1000 + 0.05);
}

export function toggleMute() {
  muted = !muted;
  if (ctx) {
    if (muted) {
      engineGain.gain.value = 0;
      noiseGain.gain.value = 0;
    }
  }
  return muted;
}
