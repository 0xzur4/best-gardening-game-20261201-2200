// Sunnybrook Garden — all sound is synthesised with WebAudio; no audio files.
function tone(ctx, freq, dur, type, vol, when = 0, slideTo = null) {
  const t0 = ctx.currentTime + when;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  gain.gain.setValueAtTime(0.0001, t0);
  gain.gain.exponentialRampToValueAtTime(vol, t0 + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(gain).connect(ctx.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.05);
}

function noise(ctx, dur, vol, freq, when = 0) {
  const t0 = ctx.currentTime + when;
  const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource();
  src.buffer = buf;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = freq;
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(vol, t0);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  src.connect(filter).connect(gain).connect(ctx.destination);
  src.start(t0);
}

export function createAudio() {
  let ctx = null;
  let muted = false;
  function ac() {
    if (!ctx) {
      const AC = window.AudioContext ?? window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    }
    if (ctx.state === 'suspended') void ctx.resume();
    return ctx;
  }
  function ok() { return !muted && ac(); }
  return {
    unlock() { ac(); },
    toggleMute() { muted = !muted; return muted; },
    isMuted() { return muted; },
    plant() { const c = ok(); if (c) tone(c, 320, 0.12, 'sine', 0.16, 0, 180); },
    water() { const c = ok(); if (c) noise(c, 0.18, 0.10, 2400); },
    harvest() {
      const c = ok();
      if (!c) return;
      tone(c, 523, 0.12, 'triangle', 0.16);
      tone(c, 659, 0.12, 'triangle', 0.16, 0.07);
      tone(c, 784, 0.18, 'triangle', 0.16, 0.14);
    },
    coin() { const c = ok(); if (c) { tone(c, 988, 0.09, 'sine', 0.14); tone(c, 1319, 0.14, 'sine', 0.12, 0.06); } },
    pest() { const c = ok(); if (c) tone(c, 180, 0.25, 'sawtooth', 0.05, 0, 120); },
    shoo() { const c = ok(); if (c) tone(c, 500, 0.1, 'square', 0.08, 0, 900); },
    wither() { const c = ok(); if (c) tone(c, 220, 0.3, 'triangle', 0.1, 0, 110); },
    buy() { const c = ok(); if (c) tone(c, 700, 0.08, 'sine', 0.12, 0, 940); },
    deny() { const c = ok(); if (c) tone(c, 140, 0.15, 'square', 0.07); },
    day() {
      const c = ok();
      if (!c) return;
      tone(c, 392, 0.14, 'triangle', 0.12);
      tone(c, 523, 0.2, 'triangle', 0.12, 0.12);
    },
    win() {
      const c = ok();
      if (!c) return;
      [523, 659, 784, 1047].forEach((f, i) => tone(c, f, 0.25, 'triangle', 0.15, i * 0.12));
    },
    lose() {
      const c = ok();
      if (!c) return;
      [392, 330, 262].forEach((f, i) => tone(c, f, 0.3, 'triangle', 0.12, i * 0.16));
    },
  };
}
