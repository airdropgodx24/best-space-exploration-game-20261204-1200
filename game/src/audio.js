// Synthesised WebAudio: thrust hum, scan ping, discovery chime, alarms.

export function makeAudio() {
  let ctx = null;
  let thrustOsc = null;
  let thrustGain = null;
  let muted = false;

  function ensure() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return true; }
    try {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
    } catch (err) {
      return false;
    }
    thrustOsc = ctx.createOscillator();
    thrustOsc.type = 'sawtooth';
    thrustOsc.frequency.value = 52;
    thrustGain = ctx.createGain();
    thrustGain.gain.value = 0;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 240;
    thrustOsc.connect(filter);
    filter.connect(thrustGain);
    thrustGain.connect(ctx.destination);
    thrustOsc.start();
    return true;
  }

  function tone(freq, dur, type, vol, delay, slideTo) {
    if (!ctx || muted) return;
    const t0 = ctx.currentTime + (delay || 0);
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    gain.gain.setValueAtTime(0, t0);
    gain.gain.linearRampToValueAtTime(vol || 0.12, t0 + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.05);
  }

  return {
    unlock() { ensure(); },
    setThrust(on) {
      if (!ctx || !thrustGain) return;
      const target = on && !muted ? 0.05 : 0;
      thrustGain.gain.setTargetAtTime(target, ctx.currentTime, 0.08);
    },
    scanPing() { tone(880, 0.35, 'sine', 0.1, 0, 1320); tone(1760, 0.2, 'sine', 0.05, 0.08); },
    findChime() { tone(523, 0.25, 'triangle', 0.12); tone(659, 0.25, 'triangle', 0.12, 0.1); tone(784, 0.4, 'triangle', 0.14, 0.2); },
    alarm() { tone(220, 0.18, 'square', 0.06); tone(220, 0.18, 'square', 0.06, 0.25); },
    win() { [392, 523, 659, 784, 1046].forEach((f, i) => tone(f, 0.45, 'triangle', 0.13, i * 0.13)); },
    lose() { [330, 262, 196, 147].forEach((f, i) => tone(f, 0.5, 'sine', 0.12, i * 0.18)); },
    click() { tone(660, 0.08, 'sine', 0.06); },
    toggleMute() { muted = !muted; return muted; },
  };
}
