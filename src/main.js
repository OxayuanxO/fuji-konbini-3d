import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { U, BK, bucket, mat, noiseTexture, hot, LAMPS, clamp, mix } from './kit.js';
import { SKY, FUJI, makeSky, makeFuji, makePuffs } from './sky.js';
import { signArt, productArt, tiles } from './art.js';
import { buildStore } from './store.js';
import { buildTown } from './town.js';
import { PRESETS, clonePreset, lerpPreset } from './presets.js';
import { pl, input, baseFov, heroPose, heroPitch, place, updatePlayer } from './player.js';
import * as sfx from './audio.js';

const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
// 觸控直接採用 pointerup：多指操作後瀏覽器可能吞掉第一個 click
const tap = (el, fn) => {
  let d = null, done = 0;
  el.addEventListener('pointerdown', e => { d = e.pointerType === 'touch' ? { id: e.pointerId, x: e.clientX, y: e.clientY } : null; });
  el.addEventListener('pointerup', e => { if (d && d.id === e.pointerId && Math.hypot(e.clientX - d.x, e.clientY - d.y) < 14) { done = performance.now(); fn(e); } d = null; });
  el.addEventListener('click', e => { if (performance.now() - done > 700) fn(e); });
};
const Q = new URLSearchParams(location.hash.slice(1) || location.search.slice(1));
const coarse = matchMedia('(pointer: coarse)').matches, reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
let hq = Q.has('q') ? Q.get('q') !== 'low' : !coarse && (navigator.hardwareConcurrency || 4) >= 4; const autoQ = !Q.has('q');

function boot() {
  const canvas = $('#c'); let renderer;
  try { renderer = new THREE.WebGLRenderer({ canvas, antialias: !hq, powerPreference: 'high-performance' }); } catch (e) { fail('這台裝置的瀏覽器沒有啟用 WebGL 2，無法顯示 3D 場景。請更新瀏覽器或開啟硬體加速後再試。'); return; }
  renderer.toneMapping = THREE.NeutralToneMapping; renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; renderer.shadowMap.autoUpdate = false;
  const scene = new THREE.Scene(); scene.fog = new THREE.FogExp2('#b9d8ef', .0007); const camera = new THREE.PerspectiveCamera(54, 1, .08, 9600); camera.rotation.order = 'YXZ';
  U.uNoise.value = noiseTexture();

  /* ---------- 材質桶 ---------- */
  const S = signArt(), P = productArt(), T = tiles(), std = 'MeshStandardMaterial', lam = 'MeshLambertMaterial', at = { map: S.tex, vertexColors: true };
  bucket('solid', mat(std, { vertexColors: true, roughness: .82 })); bucket('gloss', mat(std, { vertexColors: true, roughness: .28, envMapIntensity: .55 })); bucket('metal', mat(std, { vertexColors: true, roughness: .38, metalness: .35, envMapIntensity: .7 }));
  bucket('fascia', mat(std, { vertexColors: true, roughness: .5 }, { glow: 'uSign*.62' }));
  bucket('sign', mat(lam, at, { glow: '.10' }), { cast: false }); bucket('signLit', mat(lam, at, { glow: 'uSign*.8' }), { cast: false }); bucket('signIn', mat(lam, at, { glow: '.20' }), { cast: false }); bucket('signInBox', mat(lam, { vertexColors: true }, { glow: '.4' }));
  bucket('logoLit', mat(lam, { ...at, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }, { glow: 'uSign*1.15' }), { cast: false, order: 1 });
  bucket('decal', mat(lam, { ...at, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }), { cast: false, order: 1 });
  bucket('paint', mat(lam, { vertexColors: true, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }, { ground: 1 }), { cast: false });
  bucket('vend', mat(lam, at, { glow: 'uVend' }), { cast: false }); bucket('lampW', mat(lam, { vertexColors: true }, { glow: 'uSign*2.2' }), { cast: false }); bucket('lampHead', mat(lam, { vertexColors: true }, { glow: 'uLamp*3.' }), { cast: false });
  bucket('tube', new THREE.MeshBasicMaterial({ color: new THREE.Color(1.75, 1.75, 1.7) }), { cast: false }); bucket('cool', new THREE.MeshBasicMaterial({ vertexColors: true, color: new THREE.Color(1.35, 1.4, 1.45) }), { cast: false }); bucket('hot', new THREE.MeshBasicMaterial({ vertexColors: true, color: new THREE.Color(1.7, 1.7, 1.7) }), { cast: false }); bucket('hotfood', mat(lam, { vertexColors: true, flatShading: true }, { glow: '.4' }), { cast: false });
  bucket('winLit', mat(std, { vertexColors: true, roughness: .25, envMapIntensity: .6 }, { raw: 'uLamp*.95' }), { cast: false }); bucket('winDark', mat(std, { vertexColors: true, roughness: .15, envMapIntensity: .9 }), { cast: false });

  /* ---------- 場景 ---------- */
  const sky = makeSky(), fuji = makeFuji(hq), puffs = makePuffs(); scene.add(sky.group, fuji, puffs.group);
  const store = buildStore(S, P, T, hq), town = buildTown(S, T, hq); scene.add(store.group, town.group);
  for (const k in BK) if (BK[k].p?.length) scene.add(BK[k].mesh());
  const halo = []; { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'), r = g.createRadialGradient(64, 64, 0, 64, 64, 64); r.addColorStop(0, 'rgba(255,225,170,.85)'); r.addColorStop(.18, 'rgba(255,205,130,.32)'); r.addColorStop(1, 'rgba(255,190,110,0)'); g.fillStyle = r; g.fillRect(0, 0, 128, 128); const t = new THREE.CanvasTexture(c); for (const l of LAMPS) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, fog: false })); s.position.set(l[0], l[1] - .05, l[2]); s.scale.setScalar(2.6); scene.add(s); halo.push(s); } }
  const sun = new THREE.DirectionalLight('#fff', 1), hemi = new THREE.HemisphereLight('#fff', '#888', 1); sun.castShadow = true; sun.shadow.mapSize.setScalar(hq ? 4096 : 2048); Object.assign(sun.shadow.camera, { left: -30, right: 30, top: 26, bottom: -26, near: 1, far: 140 }); sun.shadow.bias = -.0004; sun.shadow.normalBias = .035; sun.shadow.radius = 2.2; sun.target.position.set(0, 0, 1); scene.add(sun, sun.target, hemi);

  // 反射環境：由當下天空即時烘焙
  const pm = new THREE.PMREMGenerator(renderer), envS = new THREE.Scene(); envS.add(new THREE.Mesh(sky.group.children[0].geometry, sky.group.children[0].material)); let envT = null;
  const bakeEnv = () => { const t = pm.fromScene(envS, 0, 1, 9000); for (const k of ['gloss', 'metal', 'winLit', 'winDark']) { BK[k].m.envMap = t.texture; } envT?.dispose(); envT = t; };

  /* ---------- 時段 ---------- */
  const names = ['dawn', 'noon', 'dusk', 'night'], label = { dawn: ['清晨', '04:52'], noon: ['正午', '12:00'], dusk: ['黃昏', '16:38'], night: ['夜景', '20:15'] };
  let tod = names.includes(Q.get('time')) ? Q.get('time') : 'noon', cur = clonePreset(PRESETS[tod]), from = clonePreset(cur), tt = 1;
  const apply = () => {
    const c = cur; sun.position.copy(c.sun).multiplyScalar(70).add(sun.target.position); sun.color.copy(c.sunC); sun.intensity = c.sunI; hemi.color.copy(c.hemiS); hemi.groundColor.copy(c.hemiG); hemi.intensity = c.hemiI;
    SKY.uZen.value.copy(c.zen); SKY.uMid.value.copy(c.mid); SKY.uHor.value.copy(c.hor); SKY.uGlow.value.copy(c.glow); SKY.uSunVis.value.copy(c.sunVis); SKY.uCloud.value.copy(c.cloud); SKY.uCloudSh.value.copy(c.cloudSh); SKY.uCov.value = c.cov; SKY.uPuff.value = c.puff; SKY.uStar.value = c.star;
    FUJI.uSun.value.copy(c.fSun); FUJI.uSunCol.value.copy(c.fSunC); FUJI.uAmb.value.copy(c.fAmb); FUJI.uHaze.value.copy(c.fHaze); FUJI.uHazeAmt.value = c.fHz; FUJI.uAlp.value = c.alp; scene.fog.color.copy(c.fog); scene.fog.density = c.fogD;
    U.uIn.value.setRGB(1, .985, .95).multiplyScalar(c.inI); U.uSpill.value = c.spill; U.uSign.value = c.sign; U.uVend.value = c.vend; U.uLamp.value = c.lamp; halo.forEach(h => { h.material.opacity = c.lamp; h.visible = c.lamp > .02; }); renderer.toneMappingExposure = c.exp; if (bloom) bloom.strength = c.bloom; renderer.shadowMap.needsUpdate = true;
  };
  const setTime = n => { if (n === tod && tt >= 1) return; tod = n; from = clonePreset(cur); tt = 0; syncTime(); };
  const syncTime = () => { $$('#seg button').forEach(b => { const on = b.dataset.t === tod; b.setAttribute('aria-checked', on); b.tabIndex = on ? 0 : -1; }); $('#cap time').textContent = label[tod][0] + ' ' + label[tod][1]; };

  /* ---------- 後製與解析度 ---------- */
  let composer, bloom, dpr = Math.min(devicePixelRatio || 1, hq ? 2 : 1.6), scale = 1;
  const setupPost = () => { composer?.dispose(); composer = bloom = null; if (!hq) return; const sz = renderer.getDrawingBufferSize(new THREE.Vector2()); const rt = new THREE.WebGLRenderTarget(sz.x, sz.y, { type: THREE.HalfFloatType, samples: 4 }); composer = new EffectComposer(renderer, rt); composer.addPass(new RenderPass(scene, camera)); bloom = new UnrealBloomPass(new THREE.Vector2(sz.x / 2, sz.y / 2), cur.bloom, .5, 1.0); composer.addPass(bloom); composer.addPass(new OutputPass()); };
  const resize = () => { const w = innerWidth, h = innerHeight; renderer.setPixelRatio(dpr * scale); renderer.setSize(w, h, false); camera.aspect = w / h; if (composer) { composer.setPixelRatio(dpr * scale); composer.setSize(w, h); } sky.px.value = dpr * scale; if (pl.hero > .99) pl.pitch = heroPitch(baseFov(camera.aspect)); };
  setupPost(); addEventListener('resize', resize); addEventListener('orientationchange', () => setTimeout(resize, 200)); resize(); apply(); bakeEnv();

  /* ---------- 視角 ---------- */
  const VIEWS = { hero: null, lot: { x: 6.8, z: 9.6, yaw: .30, pitch: .22 }, door: { x: 3.2, z: 3.6, yaw: .0, pitch: .03 }, aisle: { x: 3.1, z: -1.5, yaw: .52, pitch: -.06 }, cooler: { x: -.45, z: -10.6, yaw: 1.02, pitch: -.04 }, counter: { x: 3.4, z: -3.6, yaw: -1.2, pitch: -.08 }, vend: { x: 8.9, z: 4.2, yaw: -.52, pitch: .02 }, street: { x: -10.4, z: 21.9, yaw: -.34, pitch: .24 } };
  const go = (v, fade = true) => { const f = () => { if (v === 'hero') heroPose(camera.aspect); else place(VIEWS[v]); pl.inside = pl.z < -.05; fovNow = null; }; if (!fade || reduced) { f(); return; } $('#fade').classList.add('on'); setTimeout(() => { f(); setTimeout(() => $('#fade').classList.remove('on'), 60); }, 190); };
  let fovNow = null; heroPose(camera.aspect); if (VIEWS[Q.get('view')]) go(Q.get('view'), false);

  /* ---------- 自動門 ---------- */
  const door = { o: 0, want: false, force: 0, cool: 0 };
  const doorTick = (dt, t) => { const near = Math.abs(pl.x - 3.2) < 1.7 && Math.abs(pl.z) < 2.6; if (door.force > 0) door.force -= dt; const w = near || door.force > 0; if (w && !door.want) { sfx.slide(); if (t > door.cool) { sfx.chime(); door.cool = t + 3.5; } } else if (!w && door.want) sfx.slide(); door.want = w; const o0 = door.o; door.o = clamp(door.o + (w ? 1 : -1) * dt * 1.7, 0, 1); if (door.o !== o0) { const e = door.o * door.o * (3 - 2 * door.o); store.doors.forEach(d => { d.position.x = 3.2 + d.userData.s * (.55 + e * 1.04); d.position.z = -.045 - .05 * Math.min(1, e * 6); }); renderer.shadowMap.needsUpdate = true; } store.doorCol.on = door.o < .55; };

  /* ---------- 互動 ---------- */
  let toastT; const toast = s => { const e = $('#toast'); e.textContent = s; e.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => e.classList.remove('on'), 3200); };
  const DR = [['富士水', '湖茶', '檸檬氣泡水'], ['熱焙茶', '微糖咖啡', '玉米濃湯'], ['葡萄汽水', '桃子水', '運動飲料']];
  const act = a => {
    sfx.unlock(); if (a === 'door') { if (door.force > 0) { door.force = 0; } else door.force = 6; return; }
    if (a.startsWith('vend')) { sfx.clunk(); const l = DR[+a[4]]; toast(`喀咚。取物口掉出一瓶${l[Math.floor(Math.random() * 3)]}，¥130`); return; }
    const m = { pos: ['beep', 'いらっしゃいませ！需要幫您加熱嗎？'], chicken: ['rustle', '剛起鍋的ごつごつチキン，¥220，小心燙口'], coffee: ['pour', '熱咖啡沖泡中，¥120'], cooler: ['slide', '冷藏櫃一路亮到底，最下排是牛奶'], bento: ['rustle', '唐揚弁当、鮭弁当，今天剛進貨'], ice: ['slide', '冬天也要吃冰，¥168'], atm: ['beep', '湖畔銀行 ATM，24 小時服務'], mag: ['rustle', '《山と空》本月特集：冬の富士を歩く'] }[a]; if (m) { sfx[m[0]](); toast(m[1]); }
  };
  const ray = new THREE.Raycaster(), v2 = new THREE.Vector2(), hit = new THREE.Vector3();
  const probe = (nx, ny) => { ray.setFromCamera(v2.set(nx, ny), camera); let best = null, bd = 1e9; for (const h of hot) { const isIn = h.b.max.z < -.05; if (h.act !== 'door' && isIn !== pl.inside) continue; if (!ray.ray.intersectBox(h.b, hit)) continue; const d = hit.distanceTo(camera.position); if (d < h.dist && d < bd) { bd = d; best = h; } } return best; };
  let focus = null; const chip = $('#chip'); tap(chip, () => focus && act(focus.act));

  /* ---------- 輸入 ---------- */
  const typing = e => e.target.closest?.('button,input') && (e.code === 'Space' || e.code === 'Enter');
  addEventListener('keydown', e => { if (e.metaKey || e.ctrlKey || e.altKey || typing(e)) return; const c = e.code; if (/^(Arrow|Space)/.test(c)) { if (e.target.closest?.('#seg') && /Left|Right/.test(c)) return; e.preventDefault(); } sfx.unlock(); if (!e.repeat) { if (/^Digit[1-4]$/.test(c)) setTime(names[+c[5] - 1]); else if (c === 'KeyR') go('hero'); else if (c === 'KeyH') document.body.classList.toggle('bare'); else if (c === 'KeyF') lock(); else if ((c === 'KeyE' || c === 'Space') && focus) act(focus.act); else if (c === 'KeyB') toggleBell(); else if (c === 'Escape') pop(null); } input.keys.add(c); });
  addEventListener('keyup', e => input.keys.delete(e.code)); addEventListener('blur', () => { input.keys.clear(); input.pad.clear(); });
  const lock = () => { if (document.pointerLockElement) document.exitPointerLock(); else canvas.requestPointerLock?.()?.catch?.(() => toast('此環境不支援滑鼠鎖定，請改用拖曳轉視角')); };
  const turn = (dx, dy, k) => { pl.yaw -= dx * k; pl.pitch = clamp(pl.pitch - dy * k, -1.35, 1.4); };
  let drag = null; const tip = $('#tip'); canvas.addEventListener('pointerdown', e => { sfx.unlock(); pop(null); if (document.pointerLockElement) { if (focus) act(focus.act); return; } if (drag) return; canvas.setPointerCapture(e.pointerId); drag = { id: e.pointerId, x: e.clientX, y: e.clientY, d: 0, t: performance.now() }; input.look = 1; canvas.classList.add('drag'); });
  canvas.addEventListener('pointermove', e => { if (document.pointerLockElement) { turn(e.movementX, e.movementY, .0021); return; } if (drag && e.pointerId === drag.id) { const dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag.x = e.clientX; drag.y = e.clientY; drag.d += Math.abs(dx) + Math.abs(dy); const k = camera.fov * Math.PI / 180 / innerHeight * (e.pointerType === 'touch' ? 1.55 : 1.05); if (drag.d > 5) turn(-dx, -dy, k); tip.classList.remove('on'); } else if (!drag && e.pointerType === 'mouse') { const h = probe(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2); canvas.classList.toggle('hot', !!h); tip.classList.toggle('on', !!h); if (h) { tip.textContent = h.label; tip.style.transform = `translate(${Math.min(innerWidth - 130, e.clientX + 14)}px,${e.clientY + 16}px)`; } } });
  const up = e => { if (!drag || e.pointerId !== drag.id) return; if (drag.d < 8 && performance.now() - drag.t < 450 && e.type === 'pointerup') { const h = probe(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2); if (h) act(h.act); } drag = null; input.look = 0; canvas.classList.remove('drag'); }; canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up); canvas.addEventListener('pointerleave', () => tip.classList.remove('on')); canvas.addEventListener('contextmenu', e => e.preventDefault());
  document.addEventListener('pointerlockchange', () => document.body.classList.toggle('locked', !!document.pointerLockElement));

  // 搖桿
  const joy = $('#joy'), knob = $('#joy i'); let jid = null; const jm = e => { const r = joy.getBoundingClientRect(), m = r.width * .36; let x = e.clientX - r.left - r.width / 2, y = e.clientY - r.top - r.height / 2; const l = Math.hypot(x, y); if (l > m) { x *= m / l; y *= m / l; } knob.style.transform = `translate(${x}px,${y}px)`; const f = v => Math.abs(v) < .1 ? 0 : v; input.joyX = f(x / m); input.joyY = f(y / m); };
  joy.addEventListener('pointerdown', e => { sfx.unlock(); jid = e.pointerId; joy.setPointerCapture(jid); jm(e); }); joy.addEventListener('pointermove', e => { if (e.pointerId === jid) jm(e); }); const jend = e => { if (e.pointerId !== jid) return; jid = null; input.joyX = input.joyY = 0; knob.style.transform = ''; }; joy.addEventListener('pointerup', jend); joy.addEventListener('pointercancel', jend);
  $$('#pad button').forEach(b => { const k = b.dataset.k, off = () => { input.pad.delete(k); b.classList.remove('on'); }; b.addEventListener('pointerdown', e => { sfx.unlock(); b.setPointerCapture(e.pointerId); input.pad.add(k); b.classList.add('on'); }); for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(n, off); });
  for (const e of [joy, $('#pad')]) e.addEventListener('contextmenu', v => v.preventDefault());
  let ctl = coarse ? 'joy' : 'off'; const setCtl = c => { ctl = c; document.body.dataset.ctl = c; input.pad.clear(); input.joyX = input.joyY = 0; $$('[data-ctlset]').forEach(b => b.setAttribute('aria-checked', b.dataset.ctlset === c)); }; $$('[data-ctlset]').forEach(b => tap(b, () => setCtl(b.dataset.ctlset))); setCtl(['joy', 'pad'].includes(Q.get('ctl')) ? Q.get('ctl') : ctl);
  if (!coarse) addEventListener('touchstart', () => ctl === 'off' && setCtl('joy'), { once: true, passive: true });

  /* ---------- 工具列 ---------- */
  const pop = id => { for (const p of ['views', 'more']) { const on = p === id && !$('#' + p).classList.contains('on'); $('#' + p).classList.toggle('on', on); $(`[data-pop=${p}]`).setAttribute('aria-expanded', on); } };
  $$('[data-pop]').forEach(b => tap(b, () => pop(b.dataset.pop)));
  $$('#seg button').forEach((b, i) => { tap(b, () => setTime(b.dataset.t)); b.addEventListener('keydown', e => { const d = e.code === 'ArrowRight' ? 1 : e.code === 'ArrowLeft' ? -1 : 0; if (d) { const n = names[(i + d + 4) % 4]; setTime(n); $(`#seg [data-t=${n}]`).focus(); } }); });
  $$('#views button').forEach(b => tap(b, () => { go(b.dataset.v); pop(null); }));
  const sw = (id, on) => $(id).setAttribute('aria-pressed', on);
  const toggleBell = () => { sfx.unlock(); sfx.audio.chime = !sfx.audio.chime; sw('#bell', sfx.audio.chime); if (sfx.audio.chime) sfx.chime(true); toast(sfx.audio.chime ? '入店音：開' : '入店音：關'); }; tap($('#bell'), toggleBell);
  tap($('#amb'), () => { sfx.unlock(); sfx.setAmbient(!sfx.audio.ambient); sw('#amb', sfx.audio.ambient); });
  const setHQ = v => { hq = v; sw('#hq', v); dpr = Math.min(devicePixelRatio || 1, v ? 2 : 1.6); scale = 1; setupPost(); resize(); apply(); }; tap($('#hq'), () => { manual = true; setHQ(!hq); }); sw('#hq', hq); let manual = false;
  tap($('#lock'), () => { pop(null); lock(); }); if (coarse) $('#lock').hidden = true;
  tap($('#shot'), () => { pop(null); draw(); canvas.toBlob(b => { const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = `fuji-konbini-${tod}.png`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); }); toast('已存成 PNG 圖片'); });
  const fs = document.documentElement; if (!fs.requestFullscreen) $('#full').hidden = true; tap($('#full'), () => { document.fullscreenElement ? document.exitFullscreen() : fs.requestFullscreen().catch(() => { }); pop(null); });
  tap($('#hide'), () => { pop(null); document.body.classList.add('bare'); }); tap($('#show'), () => document.body.classList.remove('bare'));
  syncTime();

  /* ---------- 主迴圈 ---------- */
  const draw = () => { if (composer) composer.render(); else renderer.render(scene, camera); };
  let last = performance.now(), acc = 0, fr = 0, chk = 0, good = 0;
  const frame = ms => {
    const raw = (ms - last) / 1000, dt = Math.min(.05, Math.max(.001, raw)); last = ms; U.uTime.value += dt; const t = U.uTime.value;
    if (tt < 1) { tt = Math.min(1, tt + dt / (reduced ? .2 : 1.9)); lerpPreset(cur, from, PRESETS[tod], tt * tt * (3 - 2 * tt)); apply(); if (tt >= 1) bakeEnv(); }
    updatePlayer(dt, reduced); doorTick(dt, t); town.tick(dt, pl); puffs.tick(t); if (document.body.classList.contains('intro') && pl.moved) document.body.classList.remove('intro');
    const b = baseFov(camera.aspect), want = mix(Math.min(78, b + (pl.inside ? 12 : 6)), b, pl.hero); fovNow = fovNow === null ? want : fovNow + (want - fovNow) * (1 - Math.exp(-dt * 4)); if (Math.abs(camera.fov - fovNow) > .01 || resized !== camera.aspect) { camera.fov = fovNow; camera.updateProjectionMatrix(); resized = camera.aspect; }
    camera.position.set(pl.x, pl.y, pl.z); camera.rotation.set(pl.pitch, pl.yaw, 0); camera.updateMatrixWorld(); sky.group.position.copy(camera.position);
    if ((chk += dt) > .12) { chk = 0; const f = probe(0, 0); const n = f && (f.act !== 'door' || Math.hypot(pl.x - 3.2, pl.z) < 6) ? f : null; if (n !== focus) { focus = n; chip.classList.toggle('on', !!n); if (n) $('#chip b').textContent = n.label; } sfx.mood(pl.inside, tod === 'night' ? 1 : tod === 'dusk' ? .35 : 0); sfx.birds(t, tod !== 'night'); }
    draw();
    // 自動調整解析度，維持流暢
    if (autoQ && !manual && raw < .5 && !document.hidden) { acc += raw; if (++fr >= 45) { const a = acc / fr; acc = fr = 0; if (a > .027 && scale > .56) { scale = Math.max(.55, scale * .84); good = 0; resize(); } else if (a > .034 && hq) setHQ(false); else if (a < .0175 && scale < 1 && ++good > 4) { good = 0; scale = Math.min(1, scale * 1.1); resize(); } } }
  }; let resized = 0;
  renderer.compile(scene, camera); if (Q.has('test')) window.__t = { pl, input, frame, setTime, go, act, probe, door, renderer, camera, scene, town, step(n, d = 33) { let k = last; for (let i = 0; i < n; i++) frame(k += d); }, sim(n, d = .033) { for (let i = 0; i < n; i++) { updatePlayer(d, true); doorTick(d, U.uTime.value += d); town.tick(d, pl); } } }; else renderer.setAnimationLoop(frame);
  canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); fail('顯示晶片暫時中斷了連線，請重新整理頁面。'); });
  requestAnimationFrame(() => { if (Q.has('test')) window.__t.step(2); document.body.classList.add('ready'); });
}
function fail(m) { const e = $('#load'); e.textContent = m; document.body.classList.add('failed'); document.body.classList.remove('ready'); }
setTimeout(() => { try { boot(); } catch (e) { console.error(e); fail('場景載入失敗：' + e.message); } }, 30);
