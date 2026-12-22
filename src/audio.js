// 全部以 WebAudio 即時合成，無外部音檔；旋律為原創
let ctx, out, amb, wind, hum, night, noiseBuf;
export const audio = { chime: true, ambient: true };
const now = () => ctx.currentTime;
export function unlock() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  const A = window.AudioContext || window.webkitAudioContext; if (!A) return; ctx = new A(); out = ctx.createDynamicsCompressor(); out.connect(ctx.destination);
  noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 3, ctx.sampleRate); const d = noiseBuf.getChannelData(0); let b = 0; for (let i = 0; i < d.length; i++) { b = b * .97 + (Math.random() * 2 - 1) * .03; d[i] = b * 8; }
  amb = ctx.createGain(); amb.gain.value = audio.ambient ? 1 : 0; amb.connect(out);
  const loop = (type, f, q) => { const s = ctx.createBufferSource(); s.buffer = noiseBuf; s.loop = true; const fl = ctx.createBiquadFilter(); fl.type = type; fl.frequency.value = f; fl.Q.value = q; const g = ctx.createGain(); g.gain.value = 0; s.connect(fl).connect(g).connect(amb); s.start(); return g; };
  wind = loop('lowpass', 420, .4); const h = ctx.createGain(); h.gain.value = 0; h.connect(amb); hum = h; [100, 200.5, 301].forEach((f, i) => { const o = ctx.createOscillator(); o.frequency.value = f; const g = ctx.createGain(); g.gain.value = .02 / (i + 1); o.connect(g).connect(h); o.start(); });
  night = ctx.createGain(); night.gain.value = 0; night.connect(amb); [4180, 4420].forEach((f, i) => { const o = ctx.createOscillator(); o.frequency.value = f; const g = ctx.createGain(); g.gain.value = 0; const l = ctx.createOscillator(); l.type = 'square'; l.frequency.value = 13 + i * 3; const lg = ctx.createGain(); lg.gain.value = .004; const s = ctx.createOscillator(); s.frequency.value = .43 + i * .21; const sg = ctx.createGain(); sg.gain.value = .5; l.connect(lg).connect(g.gain); o.connect(g).connect(sg).connect(night); s.connect(sg.gain); o.start(); l.start(); s.start(); });
}
export function setAmbient(on) { audio.ambient = on; if (ctx) amb.gain.setTargetAtTime(on ? 1 : 0, now(), .2); }
export function mood(inside, dark) { if (!ctx) return; wind.gain.setTargetAtTime(inside ? .02 : .13, now(), .4); hum.gain.setTargetAtTime(inside ? 1 : .06, now(), .4); night.gain.setTargetAtTime(inside ? 0 : dark, now(), .8); }
function bell(f, t, v = .16, len = 1.1) { const o = ctx.createOscillator(), m = ctx.createOscillator(), mg = ctx.createGain(), g = ctx.createGain(); o.frequency.value = f; m.frequency.value = f * 3.01; mg.gain.setValueAtTime(f * .9, t); mg.gain.exponentialRampToValueAtTime(1, t + .25); m.connect(mg).connect(o.frequency); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .008); g.gain.exponentialRampToValueAtTime(.0008, t + len); o.connect(g).connect(out); o.start(t); m.start(t); o.stop(t + len); m.stop(t + len); }
export function chime(force) { if (!ctx || (!audio.chime && !force)) return; const t = now() + .02; [[784, 0], [622, .3], [698, .78], [932, 1.02], [784, 1.3]].forEach(([f, d], i) => bell(f, t + d, i === 4 ? .15 : .13, i === 4 ? 1.7 : 1)); }
const burst = (f, len, v, type = 'bandpass', q = 1) => { if (!ctx) return; const s = ctx.createBufferSource(); s.buffer = noiseBuf; const fl = ctx.createBiquadFilter(); fl.type = type; fl.frequency.value = f; fl.Q.value = q; const g = ctx.createGain(); g.gain.setValueAtTime(v, now()); g.gain.exponentialRampToValueAtTime(.0005, now() + len); s.connect(fl).connect(g).connect(out); s.start(now(), Math.random() * 2); s.stop(now() + len); };
export const slide = () => burst(700, .55, .16, 'bandpass', .6);
export const step = inside => { if (audio.ambient) burst(inside ? 950 : 420, .09, inside ? .22 : .3, 'bandpass', .8); };
export const clunk = () => { if (!ctx) return; bell(1180, now(), .06, .18); setTimeout(() => burst(240, .16, 1.1, 'lowpass'), 330); setTimeout(() => burst(170, .22, 1.4, 'lowpass'), 460); };
export const beep = () => { if (ctx) { bell(1760, now(), .07, .16); bell(1760, now() + .12, .07, .2); } };
export const pour = () => burst(2300, 2.1, .16, 'bandpass', .5);
export const rustle = () => burst(3800, .28, .3, 'highpass');
let nextBird = 0; export function birds(t, day) { if (!ctx || !audio.ambient || !day || t < nextBird) return; nextBird = t + 5 + Math.random() * 11; const n = 2 + Math.floor(Math.random() * 4), b = 2500 + Math.random() * 1200; for (let i = 0; i < n; i++) { const o = ctx.createOscillator(), g = ctx.createGain(), s = now() + i * .15; o.frequency.setValueAtTime(b, s); o.frequency.exponentialRampToValueAtTime(b * 1.35, s + .05); o.frequency.exponentialRampToValueAtTime(b * .9, s + .11); g.gain.setValueAtTime(0, s); g.gain.linearRampToValueAtTime(.014, s + .02); g.gain.exponentialRampToValueAtTime(.0003, s + .12); o.connect(g).connect(out); o.start(s); o.stop(s + .13); } }
