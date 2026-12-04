// audio.js — every sound is synthesized live; no audio files aboard.
export function makeAudio() {
  let ctx = null;
  let master = null;
  let thrustOsc = null;
  let thrustGain = null;
  const audio = { muted: false, ready: false };

  audio.start = function start() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = 0.5;
    master.connect(ctx.destination);
    thrustOsc = ctx.createOscillator();
    thrustOsc.type = 'sawtooth';
    thrustOsc.frequency.value = 62;
    thrustGain = ctx.createGain();
    thrustGain.gain.value = 0;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 320;
    thrustOsc.connect(filter);
    filter.connect(thrustGain);
    thrustGain.connect(master);
    thrustOsc.start();
    audio.ready = true;
  };

  function tone(freq, dur, type, vol, slideTo, delay) {
    if (!ctx || audio.muted) return;
    const t0 = ctx.currentTime + (delay || 0);
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    gain.gain.setValueAtTime(vol || 0.18, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    osc.connect(gain);
    gain.connect(master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  function noise(dur, vol, freq) {
    if (!ctx || audio.muted) return;
    const len = Math.floor(ctx.sampleRate * dur);
    const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = freq || 500;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(vol, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
    src.connect(filter); filter.connect(gain); gain.connect(master);
    src.start();
  }

  audio.setThrust = function setThrust(on) {
    if (!ctx || !thrustGain) return;
    const target = on && !audio.muted ? 0.07 : 0;
    thrustGain.gain.setTargetAtTime(target, ctx.currentTime, 0.06);
    if (thrustOsc) {
      thrustOsc.frequency.setTargetAtTime(on ? 84 : 62, ctx.currentTime, 0.1);
    }
  };
  audio.toggleMute = function toggleMute() {
    audio.muted = !audio.muted;
    if (master) master.gain.value = audio.muted ? 0 : 0.5;
    return audio.muted;
  };
  audio.play = function play(event) {
    if (!ctx || audio.muted) return;
    switch (event) {
      case 'scanStart': tone(520, 0.5, 'sine', 0.16, 1180); break;
      case 'ping': tone(1180, 0.22, 'sine', 0.14, 880); break;
      case 'discovery':
        tone(659, 0.16, 'triangle', 0.2);
        tone(880, 0.2, 'triangle', 0.2, null, 0.09);
        tone(1318, 0.34, 'triangle', 0.18, null, 0.18);
        break;
      case 'harvestStart': tone(440, 0.3, 'sine', 0.12, 660); break;
      case 'harvestDone':
        tone(1046, 0.12, 'sine', 0.16);
        tone(1568, 0.2, 'sine', 0.14, null, 0.07);
        tone(2093, 0.26, 'sine', 0.1, null, 0.14);
        break;
      case 'impact': noise(0.22, 0.3, 300); tone(70, 0.25, 'sine', 0.3, 40); break;
      case 'dock': tone(180, 0.14, 'square', 0.12, 120); noise(0.08, 0.12, 900); break;
      case 'upgrade': tone(784, 0.14, 'triangle', 0.18); tone(1175, 0.24, 'triangle', 0.16, null, 0.08); break;
      case 'refuel': tone(392, 0.3, 'sine', 0.14, 587); break;
      case 'deny': tone(196, 0.16, 'square', 0.1, 165); break;
      case 'victory':
        [523, 659, 784, 1046, 784, 1046, 1318].forEach((f, i) =>
          tone(f, 0.3, 'triangle', 0.2, null, i * 0.13));
        break;
      case 'gameover':
        [392, 330, 262, 196].forEach((f, i) =>
          tone(f, 0.4, 'triangle', 0.18, null, i * 0.18));
        break;
      default: break;
    }
  };
  return audio;
}
