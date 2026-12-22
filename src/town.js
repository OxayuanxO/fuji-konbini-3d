// 街區：停車場、馬路、斑馬線、販賣機、電線桿、民宅、樹木、車輛
import * as THREE from 'three';
import { U, BK, Bucket, mat, box, bx, quad, cyl, xf, toTex, solid, interact, rr, rnd, pick, mix, noise3, smooth, LAMPS } from './kit.js';

const plane = (x0, x1, z0, z1, s, y = 0) => { const w = x1 - x0, d = z1 - z0, g = new THREE.PlaneGeometry(w, d); g.rotateX(-Math.PI / 2); const u = g.attributes.uv; for (let i = 0; i < 4; i++) u.setXY(i, u.getX(i) * w / s, u.getY(i) * d / s); g.translate((x0 + x1) / 2, y, (z0 + z1) / 2); return g; };

export function buildTown(S, T, hq) {
  const g = new THREE.Group();
  const ground = (tex, col, geos, off = 0) => { const b = new Bucket(mat('MeshLambertMaterial', { map: toTex(tex, [1, 1]), color: col, polygonOffset: !!off, polygonOffsetFactor: off, polygonOffsetUnits: off }, { ground: 1 }), { cast: false }); geos.forEach(q => b.add(q, xf(0, 0, 0))); g.add(b.mesh()); };

  /* ---------- 地坪 ---------- */
  ground(T.grass, '#ffffff', [plane(-900, 900, -900, 900, 7, -.12)], 2);
  ground(T.asphalt, '#ffffff', [plane(-15, 17, -.2, 9, 3.4)]);
  ground(T.asphalt, '#c9ccd2', [plane(-600, 600, 11.5, 19.2, 3.1), plane(17.8, 22.4, -260, 11.5, 3.1), plane(-15, 17, -17, -.2, 3.7)]);
  ground(T.paver, '#ffffff', [plane(-600, 17.8, 9, 11.5, 1.7), plane(22.4, 600, 9, 11.5, 1.7), plane(-600, 600, 19.2, 23, 1.7, .13)]);
  ground(T.tactile, '#ffffff', [plane(-2, 2, 10.85, 11.25, .4, .006), plane(-2, 2, 19.5, 19.9, .4, .137), plane(-26, 17.5, 9.9, 10.2, .3, .006)], -1);
  // 路緣石
  for (let x = -60; x < 60; x += 1.2) { if (!(x > -3 && x < 2)) bx('solid', x, x + 1.18, 0, .15, 19.06, 19.24, '#b5b4af'); if (x > -16 && x < 16.6 || x > 22.4 || x < -16) if (!(x > -14.5 && x < 13.5)) bx('solid', x, x + 1.18, 0, .13, 11.42, 11.58, '#b5b4af'); }
  bx('solid', -3, 2.4, 0, .05, 19.1, 19.24, '#b5b4af');

  /* ---------- 標線 ---------- */
  const line = (x0, x1, z0, z1, c = '#e9e9e4') => BK.paint.add(plane(x0, x1, z0, z1, 1, .008), xf(0, 0, 0), c);
  for (let z = 11.95; z < 18.7; z += .9) line(-2, 2, z, z + .45);
  for (let x = -140; x < 140; x += 7) if (Math.abs(x + 2) > 7) line(x, x + 4, 15.28, 15.42, '#e9e9e4');
  for (const [a, b] of [[-200, -2.6], [2.6, 200]]) { line(a, b, 11.78, 11.9); line(a, b, 18.8, 18.92); }
  line(-5, -4.6, 15.5, 18.7); line(4.6, 5, 11.95, 15.2); line(17.9, 22.3, 10.7, 11.05);
  // 停車格、車輪檔、黃色防撞柱
  for (const x of [-14, -11.5, -9, -6.5, -4, -1.5, 1, 5.4, 7.9, 10.4, 12.9]) line(x - .06, x + .06, 2.7, 7.6, '#f1f1ec');
  for (let k = 0; k < 7; k++) { const x = 1.3 + k * .62; BK.paint.add(plane(-.06, .06, -.62, .62, 1, .008), xf(x + .1, 0, 7.0 - .5, 1, 1, 1, -.7), '#f1f1ec'); BK.paint.add(plane(-.06, .06, -.62, .62, 1, .008), xf(x + .1, 0, 3.4, 1, 1, 1, -.7), '#f1f1ec'); }
  line(1.2, 5.2, 2.78, 2.88, '#f1f1ec'); line(1.2, 5.2, 7.1, 7.2, '#f1f1ec');
  for (const c of [-10.25, -7.75, -5.25, -2.75, -.25, 6.65, 9.15, 11.65]) for (const s of [-1, 1]) { box('solid', c + s * .55, .05, 2.95, .62, .1, .15, '#c6c5c0'); box('solid', c + s * .55, .102, 2.95, .5, .006, .05, '#e6c21a'); }
  for (const x of [-8.4, -6.8, -5.2, -3.6, -2.0, -.4, 1.45, 4.95, 6.5, 8.0]) { cyl('gloss', x, .42, 2.05, .07, .07, .84, '#f7c200', 14); cyl('gloss', x, .845, 2.05, .055, .07, .02, '#ffd42a', 14); for (const y of [.32, .55]) cyl('gloss', x, y, 2.05, .0715, .0715, .085, '#1c1c1c', 14); cyl('solid', x, .012, 2.05, .11, .12, .024, '#555', 12); solid(x - .07, x + .07, 1.98, 2.12); }
  quad('decal', S.manhole, -6.4, .012, 13.4, .8, .8, .4, -Math.PI / 2); quad('decal', S.manhole, 7.6, .012, 17.2, .8, .8, 1.2, -Math.PI / 2);

  /* ---------- 立柱招牌 ---------- */
  { const x = -11.7, z = 1.3; for (const s of [-.62, .62]) cyl('metal', x + s, 3.1, z, .075, .075, 6.2, '#e3e7ea', 12); bx('fascia', x - .98, x + .98, 3.62, 6.36, z - .16, z + .16, '#f4f6f7'); bx('fascia', x - .98, x + .98, 2.42, 3.4, z - .13, z + .13, '#f4f6f7'); for (const [o, r] of [[.165, 0], [-.165, Math.PI]]) quad('signLit', S.pole, x, 4.99, z + o, 1.9, 2.66, r); for (const [o, r] of [[.135, 0], [-.135, Math.PI]]) quad('signLit', S.p24, x, 2.91, z + o, 1.88, .94, r); bx('solid', x - .9, x + .9, 0, .22, z - .3, z + .3, '#b5b4af'); solid(x - .9, x + .9, z - .3, z + .3); }
  /* ---------- 販賣機與回收桶 ---------- */
  ['#eef1f4', '#c9302c', '#1257b8'].forEach((c, i) => { const x = 10.35 + i * 1.06; bx('gloss', x - .49, x + .49, .06, 1.86, -.68, .09, c); bx('solid', x - .45, x + .45, 0, .06, -.62, .04, '#222'); quad('vend', S.vend[i], x, .97, .096, .93, 1.736); bx('gloss', x - .5, x - .465, .06, 1.87, .09, .125, '#d5dade'); bx('gloss', x + .465, x + .5, .06, 1.87, .09, .125, '#d5dade'); bx('gloss', x - .5, x + .5, 1.84, 1.88, .09, .125, '#d5dade'); interact(x - .5, x + .5, 0, 1.9, -.7, .15, '自動販賣機', 'vend' + i, 4.5); });
  solid(9.82, 13.0, -.75, .15); bx('solid', 9.8, 14.4, 0, .02, -.8, .7, '#a9a8a3');
  const bin = (x, z, i) => { bx('gloss', x - .21, x + .21, .05, .92, z - .22, z + .22, '#d7dbdd'); bx('solid', x - .2, x + .2, 0, .05, z - .2, z + .2, '#333'); quad('sign', S.bin[i], x, .5, z + .224, .4, .48); box('gloss', x, .95, z, .43, .07, .45, '#8a9298'); };
  bin(13.35, -.15, 1); bin(13.8, -.15, 2); solid(13.1, 14.05, -.4, .1); [0, 1, 2, 3].forEach(i => bin(6.0 + i * .45, .42, i)); solid(5.75, 7.6, .1, .68);
  // 幟旗
  const flagM = mat('MeshLambertMaterial', { map: S.tex, side: THREE.DoubleSide }, { flag: 1 });
  [[-10.5, 0], [-9.35, 1], [8.7, 2], [9.9, 0]].forEach(([x, i]) => { const z = 8.55; cyl('metal', x, 1.25, z, .014, .014, 2.5, '#eee', 6); cyl('metal', x + .28, 2.44, z, .01, .01, .58, '#eee', 6, 0, Math.PI / 2); cyl('solid', x, .06, z, .17, .2, .12, '#e8edf2', 14); const q = new THREE.PlaneGeometry(.56, 1.86, 6, 10), u = q.attributes.uv, r = S.nobori[i]; for (let k = 0; k < u.count; k++) u.setXY(k, mix(r.u0, r.u1, u.getX(k)), mix(r.v0, r.v1, u.getY(k))); q.translate(.29, 1.48, 0); const m = new THREE.Mesh(q, flagM); m.position.set(x, 0, z); m.castShadow = true; g.add(m); });

  /* ---------- 電線桿與自然垂墜電線（懸鏈線） ---------- */
  const wireM = new Bucket(new THREE.MeshLambertMaterial({ color: '#15181b' }), { cast: false, receive: false });
  const wire = (a, b, sag, r = .012) => { const n = 22, pts = []; const k = 1.6, c0 = Math.cosh(k); for (let i = 0; i <= n; i++) { const t = i / n, c = (c0 - Math.cosh((t * 2 - 1) * k)) / (c0 - 1); pts.push(new THREE.Vector3(mix(a[0], b[0], t), mix(a[1], b[1], t) - sag * c, mix(a[2], b[2], t))); } wireM.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), n * 2, r, 4), xf(0, 0, 0)); };
  const pole = (x, z, ry, tr) => { cyl('solid', x, 5.8, z, .115, .17, 11.6, '#a3a5a4', 12); const a = (o, y) => [x + Math.cos(ry) * o, y, z - Math.sin(ry) * o]; for (const y of [11.0, 10.35]) { box('metal', x, y, z, 1.9, .09, .09, '#9ba1a5', ry); for (const o of [-.85, 0, .85]) { const p = a(o, y + .12); cyl('solid', p[0], p[1], p[2], .035, .05, .16, '#e6e8e6', 8); } } if (tr) { const p = a(.36, 9.2); cyl('solid', p[0], 9.2, p[2], .24, .24, .85, '#9ba3a6', 14); cyl('solid', p[0], 9.65, p[2], .1, .22, .08, '#7d8488', 14); box('metal', x, 8.7, z, .9, .06, .3, '#8a9094', ry); } for (let i = 0; i < 9; i++) { const p = a((i % 2 ? .22 : -.22), 2.4 + i * .5); box('metal', (x + p[0]) / 2, p[1], (z + p[2]) / 2, .24, .02, .02, '#777', ry); } cyl('solid', x, 1.0, z, .172, .176, 1.1, '#e0b51c', 12); for (let i = 0; i < 3; i++) cyl('solid', x, .65 + i * .36, z, .1785, .1785, .15, '#222', 12); solid(x - .2, x + .2, z - .2, z + .2); return a; };
  const X = [-63, -39, -14.6, 17.1, 42, 67].map((x, i) => [x, pole(x, 10.65, Math.PI / 2, i % 2 === 0)]);
  for (let i = 0; i < X.length - 1; i++) for (const [y, o] of [[11.2, -.85], [11.2, 0], [11.2, .85]]) wire(X[i][1](o, y), X[i + 1][1](o, y), .8 + rr(0, .25));
  const row = (p0, x, zs) => { let prev = p0; zs.forEach((z, i) => { const a = pole(x, z, 0, i % 2 === 0); for (const o of [-.85, 0, .85]) wire(prev(o * (i ? 1 : -1), 11.2), a(o, 11.2), .8 + rr(0, .15)); for (const o of [-.85, .85]) wire(prev(o * (i ? 1 : -1), 10.55), a(o, 10.55), .95 + rr(0, .15)); wire(prev(.0, 7.6), a(0, 7.6), 1.05, .026); wire(prev(.0, 7.2), a(0, 7.2), .95, .018); prev = a; }); return prev; };
  row(X[3][1], 17.1, [-13, -37, -62, -90]); row(X[2][1], -15.6, [-15, -40, -66]);
  wire([17.1, 9.8, -13], [9.0, 4.2, -2.5], .9, .014); wire([17.1, 7.3, -13], [9.0, 4.0, -3.2], .8, .012); wire([-15.6, 8.6, -15], [-20, 5.4, -8], .5);
  g.add(wireM.mesh());
  // 路燈
  LAMPS.forEach(([x, y, z]) => { const s = z > 15 ? -1 : 1; const px = z > 15 ? x : (x < 0 ? -14.6 : 17.1); if (z > 15) { cyl('metal', x, 3.4, 20.9, .05, .08, 6.8, '#aeb5ba', 10); solid(x - .1, x + .1, 20.8, 21); } cyl('metal', (px + x) / 2, y + .12, z > 15 ? 20.5 : 10.65, .03, .03, z > 15 ? .8 : Math.abs(px - x), '#aeb5ba', 8, z > 15 ? Math.PI / 2 : 0, z > 15 ? 0 : Math.PI / 2); box('metal', x, y + .08, z, .62, .1, .22, '#aeb5ba'); box('lampHead', x, y + .02, z, .5, .04, .17, '#ffe2b0'); });

  /* ---------- 標誌、護欄 ---------- */
  const post = (x, z, h) => { cyl('metal', x, h / 2, z, .035, .035, h, '#c6ccd0', 10); solid(x - .06, x + .06, z - .06, z + .06); };
  post(-3.4, 19.6, 3); quad('sign', S.cross, -3.4, 2.7, 19.56, .62, .62, Math.PI); quad('sign', S.cross, -3.4, 2.7, 19.64, .62, .62, 0);
  post(16.2, 11.2, 2.8); quad('decal', S.stop, 16.2, 2.45, 11.16, .75, .7, Math.PI); quad('decal', S.stop, 16.2, 2.45, 11.24, .75, .7);
  post(-20, 11.1, 3.6); bx('solid', -21.05, -18.95, 2.9, 3.7, 11.12, 11.15, '#1554a8'); quad('sign', S.route, -20, 3.3, 11.16, 2.1, .79); quad('sign', S.route, -20, 3.3, 11.11, 2.1, .79, Math.PI);
  for (const [a, b] of [[-24, -3.2], [3.2, 24]]) for (let x = a; x < b - .5; x += 2.08) { for (const y of [.42, .82]) cyl('gloss', x + 1, .13 + y, 19.42, .026, .026, 1.98, '#f0f2f2', 8, 0, Math.PI / 2); for (const k of [.04, 1.96]) cyl('gloss', x + k, .55, 19.42, .034, .034, .9, '#f0f2f2', 8); }
  solid(-24, -3.2, 19.36, 19.48); solid(3.2, 24, 19.36, 19.48);

  /* ---------- 民宅與商家 ---------- */
  const prism = new THREE.BufferGeometry(); { const p = [-.5, 0, .5, .5, 0, .5, 0, 1, .5, .5, 0, -.5, -.5, 0, -.5, 0, 1, -.5]; prism.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); prism.setAttribute('normal', new THREE.Float32BufferAttribute([0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, -1, 0, 0, -1, 0, 0, -1], 3)); prism.setAttribute('uv', new THREE.Float32BufferAttribute(new Array(12).fill(0), 2)); }
  const win = (lx, ly, lz, w, h, ry, lit) => { box('solid', lx, ly, lz, w + .12, h + .12, .06, '#d5d9da', ry); box(lit ? 'winLit' : 'winDark', lx, ly, lz, w, h, .09, '#33424f', ry); box('solid', lx, ly, lz, .04, h, .11, '#c3c8ca', ry); };
  const house = (x, z, w, d, fl, ry, wall, roof, o = {}) => {
    const h = fl * 2.75 + .3, cs = Math.cos(ry), sn = Math.sin(ry), L = (a, b) => [x + a * cs + b * sn, z - a * sn + b * cs];
    box('solid', x, h / 2 - .1, z, w, h, d, wall, ry); box('solid', x, .22, z, w + .08, .5, d + .08, '#8c8f90', ry);
    if (o.flat) { box('solid', x, h + .1, z, w + .24, .42, d + .24, roof, ry); } else {
      const rh = w * .27, ov = .55, sl = Math.atan2(rh, w / 2), sw = Math.hypot(w / 2 + ov, rh * (1 + ov / (w / 2))); BK.solid.add(prism, xf(x, h - .12, z, w, rh, d, ry), wall);
      for (const s of [-1, 1]) { const m = new THREE.Matrix4().makeRotationY(ry).setPosition(x, 0, z); const add = (off, th, len, wd, c) => { const l = new THREE.Matrix4().makeTranslation(s * (w / 4 + ov / 2) * off, h - .12 + rh - (rh * (1 + ov / (w / 2))) / 2 * off + th, 0).multiply(new THREE.Matrix4().makeRotationZ(-s * sl)).multiply(new THREE.Matrix4().makeScale(wd, .1, len)); BK.solid.add(BOXG, m.clone().multiply(l), c); }; add(1, .06, d + ov * 2, sw, roof); for (let k = 1; k < 9; k++) add(k * 2 / 9, .10, d + ov * 2 + .02, .07, o.rib || '#2a3138'); }
      box('solid', x, h - .12 + rh + .12, z, .26, .16, d + ov * 2 + .06, o.rib || '#2a3138', ry);
    }
    for (let f = 0; f < fl; f++) { const y = 1.45 + f * 2.75; for (const [len, off, r] of [[w, d / 2, 0], [w, -d / 2, Math.PI], [d, w / 2, Math.PI / 2], [d, -w / 2, -Math.PI / 2]]) { const n = Math.max(1, Math.floor(len / 2.9)); for (let i = 0; i < n; i++) { if (rnd() < .18) continue; const a = (i + .5) / n * len - len / 2; const p = Math.abs(r) === Math.PI / 2 ? L(off, a) : L(a, off); if (o.shop && f === 0 && (o.shop > 0 ? r === 0 : r === Math.PI)) continue; win(p[0], y, p[1], rr(1.1, 1.7), f ? 1.1 : 1.3, ry + r, rnd() < .5); } } }
    if (fl > 1 && !o.flat && rnd() < .7) { const p = L(0, d / 2 + .5); box('solid', p[0], 2.95, p[1], w * .7, .1, 1, '#a9adae', ry); box('solid', L(0, d / 2 + .97)[0], 3.4, L(0, d / 2 + .97)[1], w * .7, .8, .05, '#c9cdcd', ry); }
    if (Math.abs(x) < 34 && z > -24 && z < 24) { const ex = Math.abs(cs) * w / 2 + Math.abs(sn) * d / 2, ez = Math.abs(sn) * w / 2 + Math.abs(cs) * d / 2; solid(x - ex, x + ex, z - ez, z + ez); }
  };
  const W = ['#e6dfd0', '#d9d4c8', '#efe9dc', '#cfc8b8', '#dfe3e3', '#c9b79c'], RF = ['#3a4754', '#4a3f3a', '#2f3b48', '#5a4a40', '#39424a'];
  [[-20.5, -5, 8, 9, 2, 0], [-31, -3, 9, 8, 2, .05], [-22, -19, 8, 8, 1, 0], [-34, -17, 9, 9, 2, .1], [-46, -6, 10, 9, 2, 0], [-13, -29, 8, 7, 1, 0], [6, -34, 9, 8, 1, .1], [-3, -40, 9, 7, 1, 0], [28, -4, 8, 9, 2, 0], [29, -17, 8, 8, 2, 0], [40, -6, 9, 9, 2, -.05], [41, -21, 9, 8, 1, 0], [28, -31, 8, 9, 2, .1], [-26, -36, 9, 9, 2, .1], [-44, -26, 9, 8, 2, 0], [54, -10, 10, 9, 2, 0], [-60, -12, 10, 9, 2, 0], [30, -50, 9, 9, 2, 0], [44, -40, 9, 9, 2, .2], [-40, -52, 9, 9, 2, .2], [70, -8, 9, 9, 2, 0], [-76, -8, 9, 9, 2, 0]].forEach(([x, z, w, d, f, r]) => house(x, z, w, d, f, r, pick(W), pick(RF)));
  // 對街商家
  [[-29, 0], [-18.5, 1], [-8.4, 2], [3, 3], [14, 4], [25, 0], [36, 1], [-40, 2]].forEach(([x, s], i) => { const w = i === 3 ? 11 : 9, fl = i % 3 === 0 ? 1 : 2, z = 29; const flat = i % 2 === 0; house(x, z, w, 8, fl, 0, pick(W), flat ? '#8a9094' : pick(RF), { flat, shop: -1 }); bx('solid', x - w / 2 + .3, x + w / 2 - .3, 2.35, 3.05, z - 4.2, z - 4, '#e9e4d8'); quad('signLit', S.shops[s], x, 2.7, z - 4.21, 2.7, .6, Math.PI); for (let k = 0; k < 3; k++) { const q = x - w / 3 + k * w / 3; bx('solid', q - 1.2, q + 1.2, .1, 2.3, z - 4.06, z - 3.98, '#5a4a3a'); bx(k === 1 ? 'winLit' : 'winDark', q - 1.1, q + 1.1, .25, 2.2, z - 4.1, z - 4, '#33424f'); bx('solid', q - .03, q + .03, .1, 2.3, z - 4.12, z - 3.98, '#5a4a3a'); } });
  // 店後圍牆
  for (let x = -15; x < 17; x += 2) { bx('solid', x, x + 1.97, 0, 1.25, -17.1, -16.95, '#b9b8b3'); bx('solid', x, x + 1.97, 1.25, 1.33, -17.14, -16.91, '#9c9b97'); } for (let z = -17; z < -2; z += 2) bx('solid', -15.1, -14.95, 0, 1.25, z, z + 1.97, '#b9b8b3'); solid(-15.2, 17, -17.3, -16.9); solid(-15.2, -14.9, -17, -1);

  /* ---------- 樹木 ---------- */
  const inst = (geo, list, cols, m) => { const im = new THREE.InstancedMesh(geo, m, list.length), c = new THREE.Color(); list.forEach((l, i) => { im.setMatrixAt(i, xf(l[0], l[3] || -.1, l[1], l[2], l[2] * rr(.88, 1.15), l[2], rr(0, 6))); im.setColorAt(i, c.set(pick(cols)).multiplyScalar(rr(.8, 1.15))); }); im.castShadow = true; im.receiveShadow = true; g.add(im); return im; };
  const treeM = mat('MeshLambertMaterial', { vertexColors: true, flatShading: true });
  const conif = new Bucket(treeM); { cyl(conif, 0, .5, 0, .08, .12, 1, '#5a4636', 6); for (let i = 0; i < 7; i++) { const t = i / 7, r = mix(1.25, .25, t), c = new THREE.ConeGeometry(r, 1.25, 9, 1), p = c.attributes.position; for (let k = 0; k < p.count; k++) { const n = noise3(p.getX(k) * 3 + i * 3, p.getY(k) * 2, p.getZ(k) * 3); p.setX(k, p.getX(k) * (1 + n * .5)); p.setZ(k, p.getZ(k) * (1 + n * .5)); p.setY(k, p.getY(k) + n * .2 - (p.getY(k) < 0 ? .1 * (k % 2) : 0)); } c.computeVertexNormals(); conif.add(c, xf(0, 1.35 + i * .72, 0, 1, 1, 1, i * .9), new THREE.Color().setRGB(mix(.5, .95, t), mix(.55, 1, t), mix(.5, .9, t))); } }
  const cl = []; const clear = (x, z) => (z > -18 && z < 34 && Math.abs(x) < 100) || (x > 15 && x < 24) || Math.abs(x + 15.6) < 2.5;
  for (let i = 0; i < 230; i++) { const x = rr(-150, 150), z = -Math.pow(rnd(), .7) * 150 - 20; if (clear(x, z)) continue; const lim = Math.abs(x) < 16 ? .95 : 1.5; cl.push([x, z, rr(.8, lim) * (z < -70 ? 1.35 : 1)]); }
  for (let i = 0; i < 90; i++) cl.push([rr(-140, 140), rr(38, 120), rr(1, 1.9)]);
  inst(conif.geometry(), cl, ['#2f4a35', '#38553a', '#274034', '#45603f', '#33503c'], treeM);
  const ico = new THREE.IcosahedronGeometry(1, 2), ip = ico.attributes.position; for (let k = 0; k < ip.count; k++) { const n = 1 + noise3(ip.getX(k) * 2.4, ip.getY(k) * 2.4, ip.getZ(k) * 2.4) * .55; ip.setXYZ(k, ip.getX(k) * n, ip.getY(k) * n * .85, ip.getZ(k) * n); } ico.computeVertexNormals();
  const bush = new Bucket(treeM); bush.add(ico, xf(0, .55, 0, .7, .7, .7), '#ffffff'); bush.add(ico, xf(.6, .45, .2, .5, .5, .5, 1), '#e4e4e4'); bush.add(ico, xf(-.55, .42, -.1, .5, .5, .5, 2), '#dcdcdc');
  const bl = []; for (let z = -15; z < -2; z += 1.3) bl.push([-14.1 + rr(-.1, .1), z, rr(.7, .95)]); for (let i = 0; i < 16; i++) { bl.push([rr(-60, -26), rr(3, 8), rr(.8, 1.3)]); bl.push([rr(25, 60), rr(3, 8), rr(.8, 1.3)]); } for (let x = -24; x < 24; x += 1.5) if (Math.abs(x) > 3) bl.push([x, 24 + rr(-.1, .1), rr(.55, .75), .13]);
  inst(bush.geometry(), bl, ['#4a6a3a', '#56753f', '#3f5e36', '#6b7f45'], treeM); solid(-15, -13.4, -16, -2);

  /* ---------- 遠方丘陵環 ---------- */
  const ring = (R0, R1, hmax, col, seedK) => { const n = 420, m = 9, p = [], c = [], id = [], cc = new THREE.Color(col); for (let i = 0; i <= n; i++) { const a = i / n * Math.PI * 2, dx = Math.sin(a), dz = Math.cos(a); const front = smooth(-.55, -.98, dz); let h = hmax * (.35 + .9 * Math.max(0, noise3(dx * 2.6 + seedK, dz * 2.6, 1) + .35) + .22 * noise3(dx * 11, dz * 11, seedK)); h *= mix(1, .42, front); for (let j = 0; j <= m; j++) { const t = j / m, r = mix(R0, R1, t), y = h * Math.sin(t * Math.PI * .5) * (1 + .16 * noise3(dx * r * .012, dz * r * .012, 4)) + (j ? 1 : 0) * 2.2 * noise3(dx * r * .09, dz * r * .09, 7) - 4; p.push(dx * r, y, dz * r); const s = .82 + .5 * noise3(dx * r * .05, dz * r * .05, 9); c.push(cc.r * s, cc.g * s, cc.b * s); if (i < n && j < m) { const v = i * (m + 1) + j; id.push(v, v + m + 1, v + 1, v + 1, v + m + 1, v + m + 2); } } } const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); q.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); q.setIndex(id); q.computeVertexNormals(); const me = new THREE.Mesh(q, new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide })); me.renderOrder = -12; g.add(me); };
  ring(330, 640, 74, '#3c5640', 3.1); ring(760, 1500, 230, '#3f5a4c', 8.7);

  /* ---------- 車輛 ---------- */
  const mkCar = (col, two) => {
    const b = new Bucket(BK.gloss.m), l = new Bucket(BK.lampHead.m, { cast: false }), G = new THREE.Group();
    const ext = (pts, w, c, z = 0) => { const s = new THREE.Shape(); pts.forEach((p, i) => i ? s.lineTo(...p) : s.moveTo(...p)); s.closePath(); const q = new THREE.ExtrudeGeometry(s, { depth: w - .12, bevelEnabled: true, bevelSize: .055, bevelThickness: .06, bevelSegments: 3 }); q.translate(0, 0, -(w - .12) / 2); b.add(q, xf(0, 0, z), c); };
    ext([[-1.62, .3], [1.62, .3], [1.64, .62], [1.55, .84], [1.12, .95], [-1.6, .98], [-1.66, .6]], 1.48, col); ext([[-1.58, .9], [1.0, .92], [.52, 1.52], [.3, 1.58], [-1.32, 1.6], [-1.48, 1.5]], 1.36, two || col);
    const flat = (pts, z, c) => { const s = new THREE.Shape(); pts.forEach((p, i) => i ? s.lineTo(...p) : s.moveTo(...p)); for (const k of [1, -1]) { const q = new THREE.ShapeGeometry(s); if (k < 0) q.rotateY(Math.PI), q.scale(-1, 1, 1), q.index.array.reverse(), q.attributes.normal.array.forEach((v, i, a) => { if (i % 3 === 2) a[i] = -1; }); b.add(q, xf(0, 0, z * k), c); } };
    flat([[-1.36, 1.0], [-.42, 1.0], [-.42, 1.47], [-1.26, 1.47]], .688, '#10161b'); flat([[-.34, 1.0], [.86, 1.0], [.44, 1.47], [-.34, 1.47]], .688, '#10161b');
    { const q = new THREE.PlaneGeometry(1.16, .7); b.add(q, xf(.822, 1.235, 0, 1, 1, 1, Math.PI / 2, -.675), '#10161b'); b.add(new THREE.PlaneGeometry(1.14, .44), xf(-1.605, 1.24, 0, 1, 1, 1, -Math.PI / 2, -.13), '#10161b'); }
    for (const x of [-1.05, 1.08]) for (const z of [-.66, .66]) { cyl(b, x, .28, z, .285, .285, .17, '#121416', 20, Math.PI / 2); cyl(b, x, .28, z + Math.sign(z) * .088, .17, .17, .01, '#b9c0c5', 12, Math.PI / 2); }
    box(b, 1.695, .42, 0, .03, .18, 1.0, '#20262a'); box(b, 1.70, .5, 0, .02, .16, .33, '#f3d23a'); box(b, -1.72, .62, 0, .02, .16, .33, '#f3d23a'); box(b, 1.62, .38, 0, .1, .1, 1.3, '#2a3034'); for (const z of [-.76, .76]) box(b, .72, 1.06, z, .12, .11, .16, col);
    for (const z of [-.54, .54]) { box(b, 1.63, .72, z, .1, .15, .28, '#eef4f8'); box(l, 1.685, .72, z, .012, .11, .22, '#fff0cc'); box(b, -1.68, .78, z * 1.12, .06, .3, .12, '#a01820'); box(l, -1.715, .82, z * 1.12, .01, .14, .1, '#ff2a1a'); }
    G.add(b.mesh(), l.mesh()); return G;
  };
  const parked = mkCar('#e9ecec'); parked.position.set(-7.75, 0, 5.0); parked.rotation.y = Math.PI / 2; g.add(parked); solid(-8.55, -6.95, 3.25, 6.75);
  const p2 = mkCar('#5b7f8c', '#f0eee6'); p2.position.set(25.2, 0, 6.6); p2.rotation.y = -.05; g.add(p2); solid(23.4, 27, 5.8, 7.5);
  const shade = q => { const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), BK.decal.m); const u = m.geometry.attributes.uv, r = S.shadow; for (let i = 0; i < 4; i++) u.setXY(i, mix(r.u0, r.u1, u.getX(i)), mix(r.v0, r.v1, u.getY(i))); m.scale.set(4.3, 1, 2.2); m.position.y = .014; m.renderOrder = 2; q.add(m); };
  const beamM = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uLamp: U.uLamp }, vertexShader: 'varying vec2 v; void main(){ v=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'varying vec2 v; uniform float uLamp; void main(){ float a=(1.-smoothstep(.0,1.,v.x))*smoothstep(0.,.08,v.x)*(1.-smoothstep(.2,.5+.0*v.x,abs(v.y-.5)*mix(1.8,1.,v.x))); gl_FragColor=vec4(vec3(1.,.9,.68)*a*uLamp*.42,1.); }' });
  const cars = [['#c8413a', 1, 13.45], ['#f1f1ec', -1, 17.1], ['#2f5f8f', 1, 13.45]].map(([c, d, z], i) => { const q = mkCar(c, i === 0 ? '#f0eee6' : null); shade(q); const bm = new THREE.Mesh(new THREE.PlaneGeometry(8, 3.6).rotateX(-Math.PI / 2).translate(5.6, .03, 0), beamM); bm.renderOrder = 3; q.add(bm); q.position.set(-140 * d - i * 40, 0, z); q.rotation.y = d > 0 ? 0 : Math.PI; q.traverse(o => o.castShadow = false); g.add(q); return { q, d, z, v: 0, max: 8.5 + i, wait: 6 + i * 13, box: null }; });
  const carCols = cars.map(c => { const s = solid(0, 0, 0, 0); s.on = false; return s; });
  return { group: g, tick(dt, P) {
    cars.forEach((c, i) => { const p = c.q.position; if (c.wait > 0) { c.wait -= dt; c.q.visible = false; carCols[i].on = false; if (c.wait <= 0) { p.x = -130 * c.d; c.v = c.max; } return; }
      c.q.visible = true; const ahead = (P.x - p.x) * c.d, inLane = Math.abs(P.z - c.z) < 2.3 && ahead > 0; const want = inLane && ahead < 14 ? Math.max(0, (ahead - 4.2) * .9) : c.max; c.v += Math.max(-14 * dt, Math.min(3 * dt, want - c.v)); p.x += c.v * c.d * dt;
      Object.assign(carCols[i], { x0: p.x - 1.8, x1: p.x + 1.8, z0: p.z - .8, z1: p.z + .8, on: Math.abs(p.x) < 40 }); if (p.x * c.d > 135) c.wait = rr(14, 34); });
  }, cars };
}
const BOXG = new THREE.BoxGeometry(1, 1, 1);
