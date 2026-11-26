// audio.js — procedural WebAudio: engine drone, wind, ring chime,
// landing thud, crash noise. Starts only after a user gesture; silent in
// shot mode (no gesture happens there). Noise buffers use the seeded RNG,
// never unseeded randomness, so the game stays deterministic.
import { makeRng } from './rng.js';
export function createAudio() {
  let ctx = null, engineOsc = null, engineGain = null, windSrc = null, windGain = null, windFilter = null;
  let muted = false, started = false;

  function ensure() {
    if (started) return;
    try {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
      const master = ctx.createGain(); master.gain.value = 0.5; master.connect(ctx.destination);
      // Engine: sawtooth + lowpass, pitch follows throttle.
      engineOsc = ctx.createOscillator(); engineOsc.type = 'sawtooth'; engineOsc.frequency.value = 55;
      const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 420;
      engineGain = ctx.createGain(); engineGain.gain.value = 0;
      engineOsc.connect(lp); lp.connect(engineGain); engineGain.connect(master);
      engineOsc.start();
      // Wind: looped noise buffer through a bandpass.
      const len = ctx.sampleRate * 2;
      const buf = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = buf.getChannelData(0);
      const nrng = makeRng(4242);
      for (let i = 0; i < len; i++) data[i] = nrng.next() * 2 - 1;
      windSrc = ctx.createBufferSource(); windSrc.buffer = buf; windSrc.loop = true;
      windFilter = ctx.createBiquadFilter(); windFilter.type = 'bandpass'; windFilter.frequency.value = 600; windFilter.Q.value = 0.6;
      windGain = ctx.createGain(); windGain.gain.value = 0;
      windSrc.connect(windFilter); windFilter.connect(windGain); windGain.connect(master);
      windSrc.start();
      started = true;
    } catch (e) { /* audio unavailable: game stays silent */ }
  }
  function tone(freq, dur, type, vol, when) {
    if (!ctx || muted) return;
    const t = ctx.currentTime + (when || 0);
    const o = ctx.createOscillator(); o.type = type || 'sine'; o.frequency.value = freq;
    const g = ctx.createGain();
    g.gain.setValueAtTime(vol || 0.25, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g); g.connect(ctx.destination);
    o.start(t); o.stop(t + dur + 0.05);
  }
  return {
    unlock() { ensure(); if (ctx && ctx.state === 'suspended') ctx.resume(); },
    setMuted(m) { muted = m; if (engineGain) engineGain.gain.value = m ? 0 : engineGain.gain.value; },
    update(throttle, speed, running) {
      if (!ctx || muted) return;
      const t = ctx.currentTime;
      engineGain.gain.setTargetAtTime(running ? 0.05 + throttle * 0.10 : 0, t, 0.1);
      engineOsc.frequency.setTargetAtTime(48 + throttle * 90, t, 0.1);
      windGain.gain.setTargetAtTime(Math.min(0.16, speed * 0.0022), t, 0.15);
      windFilter.frequency.setTargetAtTime(400 + speed * 12, t, 0.15);
    },
    chime() { tone(880, 0.35, 'sine', 0.3); tone(1320, 0.5, 'sine', 0.22, 0.12); },
    thud() { tone(70, 0.3, 'sine', 0.5); },
    crash() {
      if (!ctx || muted) return;
      const len = ctx.sampleRate * 0.7;
      const buf = ctx.createBuffer(1, len, ctx.sampleRate);
      const d = buf.getChannelData(0);
      const crng = makeRng(777);
      for (let i = 0; i < len; i++) d[i] = (crng.next() * 2 - 1) * (1 - i / len);
      const s = ctx.createBufferSource(); s.buffer = buf;
      const g = ctx.createGain(); g.gain.value = 0.6;
      s.connect(g); g.connect(ctx.destination); s.start();
    },
  };
}
