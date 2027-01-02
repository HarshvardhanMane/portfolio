// Fuzzy's voice. His lines are recorded (see tools/record.py). Text without a recording, such as an
// answer the model wrote, is read by a voice on the visitor's device. If there is none, he stays silent.
export function createVoice({ on, onLevel, estimate = s => s.length / 15 }) {
  let ctx, meter, data, tones, out, playing = [], run = 0, finish = null, raf = 0;
  const lists = {}, clips = new Map(), synth = globalThis.speechSynthesis; synth?.getVoices();
  const list = lang => lists[lang] ??= fetch(`voice/${lang}.json`).then(r => (r.ok ? r.json() : {})).catch(() => { delete lists[lang]; return {}; });
  const clip = url => { if (!clips.has(url)) clips.set(url, fetch(url).then(r => { if (!r.ok) throw Error(r.status); return r.arrayBuffer(); }).then(b => ctx.decodeAudioData(b)).catch(e => { clips.delete(url); throw e; })); return clips.get(url); };
  const within = (p, ms) => Promise.race([p, new Promise(ok => setTimeout(ok, ms, null))]);

  // Browsers allow sound only after a click, tap or key.
  function unlock() {
    if (!ctx) { const Audio = globalThis.AudioContext ?? globalThis.webkitAudioContext; if (!Audio) return; ctx = new Audio(); meter = ctx.createAnalyser(); meter.fftSize = 512; data = new Float32Array(512); tones = new Uint8Array(256); meter.smoothingTimeConstant = 0.35; out = ctx.createGain(); out.connect(meter); meter.connect(ctx.destination); }
    if (ctx.state !== 'running') ctx.resume().catch(() => {});
  }
  function stop() { run++; cancelAnimationFrame(raf); onLevel(null); for (const s of playing) { try { s.stop(); } catch { /* not started */ } } playing = []; synth?.cancel(); finish?.(); finish = null; }
  // His mouth follows what is playing: how loud it is, and whether it's a dark, round "o" (-1) or a bright, wide "ee" (1).
  function watch() {
    meter.getFloatTimeDomainData(data); meter.getByteFrequencyData(tones); let sum = 0, low = 1, high = 0; for (const v of data) sum += v * v;
    const hz = ctx.sampleRate / meter.fftSize; tones.forEach((v, i) => { const f = i * hz; if (f > 250 && f < 1300) low += v; else if (f > 2000 && f < 4200) high += v; });
    onLevel({ level: Math.min(1, Math.sqrt(sum / data.length) * 6.5), wide: Math.max(-1, Math.min(1, (high / low - 0.75) * 1.6)) }); raf = requestAnimationFrame(watch);
  }

  function byDevice(text, lang) {
    // Some browser voices send the text to a server. Only local ones are used.
    const voice = synth?.getVoices().find(v => v.localService && v.lang.toLowerCase().startsWith(lang)); if (!voice) return null;
    const u = new SpeechSynthesisUtterance(text); u.voice = voice; u.lang = voice.lang; u.pitch = 1.45; u.rate = 1.05;
    const seconds = estimate(text), done = new Promise(ok => { finish = ok; u.onend = u.onerror = ok; setTimeout(ok, seconds * 2500 + 2000); }); synth.speak(u); return { seconds, done, byDevice: true };
  }

  return {
    get on() { return on; }, set on(v) { on = v; if (!v) stop(); }, unlock, stop,
    // Loads lines before they're needed.
    async prepare(texts, lang) { if (!on || !ctx) return; const known = await list(lang); for (const t of texts) if (known[t]) clip(known[t][0]).catch(() => {}); },
    // Says the texts one after the other. Returns how long it takes and when it's done, or null if he can't speak now.
    async say(texts, lang) {
      stop(); const mine = run; if (!on || !ctx) return null;
      if (ctx.state !== 'running') { await within(ctx.resume().catch(() => {}), 250); if (ctx.state !== 'running') return null; }
      const known = await within(list(lang), 2500); if (mine !== run || !known) return null;
      if (!texts.every(t => known[t])) return byDevice(texts.join(' '), lang);
      const buffers = await within(Promise.all(texts.map(t => clip(known[t][0]))).catch(() => null), 2500); if (mine !== run || !buffers) return null;
      const from = ctx.currentTime + 0.04; let at = from; playing = buffers.map(b => { const s = ctx.createBufferSource(); s.buffer = b; s.connect(out); s.start(at); at += b.duration + 0.12; return s; });
      const done = new Promise(ok => { finish = ok; playing.at(-1).onended = ok; }).then(() => { if (mine === run) { cancelAnimationFrame(raf); onLevel(null); } }); watch();
      return { seconds: at - from, done };
    },
  };
}
