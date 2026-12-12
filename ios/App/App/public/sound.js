// Атмосфера чтения: дождь, камин, кафе — синтез на Web Audio, без файлов.
(() => {
  let ctx = null, master = null, nodes = [], timers = [], kind = 'none';
  const noise = (sec, color) => {
    const len = Math.floor(ctx.sampleRate * sec);
    const b = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const d = b.getChannelData(ch);
      let last = 0, b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
      for (let i = 0; i < len; i++) {
        const w = Math.random() * 2 - 1;
        if (color === 'brown') { last = (last + 0.02 * w) / 1.02; d[i] = last * 3.5; }
        else if (color === 'pink') {
          b0 = 0.99886 * b0 + w * 0.0555179; b1 = 0.99332 * b1 + w * 0.0750759; b2 = 0.969 * b2 + w * 0.153852;
          b3 = 0.8665 * b3 + w * 0.3104856; b4 = 0.55 * b4 + w * 0.5329522; b5 = -0.7616 * b5 - w * 0.016898;
          d[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + w * 0.5362) * 0.11; b6 = w * 0.115926;
        } else d[i] = w;
      }
    }
    return b;
  };
  const loop = (buf, filters, gain) => {
    const s = ctx.createBufferSource(); s.buffer = buf; s.loop = true;
    let n = s;
    for (const f of filters) { const x = ctx.createBiquadFilter(); x.type = f[0]; x.frequency.value = f[1]; if (f[2]) x.Q.value = f[2]; n.connect(x); n = x; }
    const g = ctx.createGain(); g.gain.value = gain; n.connect(g); g.connect(master);
    s.start(); nodes.push(s);
    return g;
  };
  const every = (min, max, fn) => {
    const tick = () => { fn(); timers.push(setTimeout(tick, min + Math.random() * (max - min))); };
    timers.push(setTimeout(tick, min + Math.random() * (max - min)));
  };
  const burst = (dur, freq, q, vol, type = 'bandpass') => {
    const t = ctx.currentTime;
    const s = ctx.createBufferSource(); s.buffer = burst.buf || (burst.buf = noise(0.5, 'white'));
    const f = ctx.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q;
    const g = ctx.createGain(); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    const p = ctx.createStereoPanner ? ctx.createStereoPanner() : null;
    s.connect(f); f.connect(g);
    if (p) { p.pan.value = Math.random() * 1.6 - 0.8; g.connect(p); p.connect(master); } else g.connect(master);
    s.start(t, Math.random() * 0.4, dur + 0.05);
  };
  const ping = (freq, vol) => {
    const t = ctx.currentTime;
    for (const [m, v] of [[1, 1], [2.76, 0.4], [5.4, 0.15]]) {
      const o = ctx.createOscillator(); o.type = 'sine'; o.frequency.value = freq * m;
      const g = ctx.createGain(); g.gain.setValueAtTime(vol * v, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.9 / m);
      o.connect(g); g.connect(master); o.start(t); o.stop(t + 1);
    }
  };
  const scenes = {
    rain() {
      loop(noise(3, 'pink'), [['highpass', 400], ['lowpass', 7000]], 0.55);
      loop(noise(4, 'brown'), [['lowpass', 500]], 0.35);
      every(30, 140, () => burst(0.05 + Math.random() * 0.06, 2500 + Math.random() * 3500, 3, 0.18 + Math.random() * 0.2));
    },
    fire() {
      loop(noise(4, 'brown'), [['lowpass', 380]], 0.75);
      loop(noise(3, 'pink'), [['bandpass', 900, 0.7]], 0.05);
      every(40, 420, () => burst(0.01 + Math.random() * 0.03, 1500 + Math.random() * 4000, 1.2, 0.25 + Math.random() * 0.5, 'highpass'));
      every(1800, 5000, () => { for (let i = 0; i < 4; i++) setTimeout(() => ctx && burst(0.02, 2500 + Math.random() * 2000, 1, 0.4, 'highpass'), i * (30 + Math.random() * 60)); });
    },
    cafe() {
      const g = loop(noise(4, 'pink'), [['bandpass', 520, 0.6], ['lowpass', 2600]], 0.5);
      const lfo = ctx.createOscillator(); lfo.frequency.value = 0.18;
      const lg = ctx.createGain(); lg.gain.value = 0.18; lfo.connect(lg); lg.connect(g.gain); lfo.start(); nodes.push(lfo);
      loop(noise(4, 'brown'), [['lowpass', 260]], 0.25);
      every(2500, 8000, () => ping(1800 + Math.random() * 1400, 0.05 + Math.random() * 0.05));
      every(700, 2600, () => burst(0.25 + Math.random() * 0.4, 300 + Math.random() * 500, 4, 0.08));
    }
  };
  function stop(fade = 0.6) {
    timers.forEach(clearTimeout); timers = [];
    const old = nodes; nodes = [];
    if (master && ctx) {
      const m = master; const t = ctx.currentTime;
      m.gain.cancelScheduledValues(t); m.gain.setValueAtTime(m.gain.value, t); m.gain.linearRampToValueAtTime(0, t + fade);
      setTimeout(() => { old.forEach((n) => { try { n.stop(); } catch (e) {} }); try { m.disconnect(); } catch (e) {} }, fade * 1000 + 80);
    }
    master = null; kind = 'none';
  }
  async function play(k) {
    if (k === kind) return true;
    stop();
    if (!k || k === 'none' || !scenes[k]) return true;
    try {
      ctx = ctx || new (window.AudioContext || window.webkitAudioContext)();
      if (ctx.state === 'suspended') await ctx.resume();
    } catch (e) { return false; }
    master = ctx.createGain(); master.gain.value = 0; master.connect(ctx.destination);
    scenes[k]();
    master.gain.linearRampToValueAtTime(0.5, ctx.currentTime + 1.5);
    kind = k;
    return true;
  }
  window.Ambience = { play, stop, get kind() { return kind; } };
})();
