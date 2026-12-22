// KOHAN 湖畔マート 河口湖駅前店：外觀、內裝、商品
import * as THREE from 'three';
import { U, BK, Bucket, bucket, mat, box, bx, quad, cyl, xf, toTex, mkCanvas, solid, interact, rr, rnd, pick, mix } from './kit.js';
import { SKY, SKY_GLSL } from './sky.js';

const C = { white: '#f4f6f7', wall: '#eceff0', blue: '#0f50ad', sky: '#3f98e0', alu: '#b9c0c6', dark: '#22272c', grey: '#8b9298', shelf: '#e9ecee', yellow: '#f5c211' };

export function glassMat() {
  return new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { ...SKY, uNoise: U.uNoise },
    vertexShader: `varying vec3 vP,vN; void main(){ vec4 w=modelMatrix*vec4(position,1.); vP=w.xyz; vN=mat3(modelMatrix)*normal; gl_Position=projectionMatrix*viewMatrix*w; }`,
    fragmentShader: SKY_GLSL + /* glsl */`varying vec3 vP,vN; uniform sampler2D uNoise;
      void main(){ vec3 V=normalize(vP-cameraPosition), N=normalize(vN); if(dot(V,N)>0.) N=-N; vec3 R=reflect(V,N);
        float out_=step(0.,N.z*sign(N.z))*step(0.,cameraPosition.z);
        vec3 c=skyGrad(normalize(vec3(R.x,abs(R.y)+.02,R.z)));
        // 對街街景的模糊倒影輪廓
        float a=atan(R.x,R.z); float sk=.10+.13*texture2D(uNoise,vec2(a*.35+.1,.3)).g+.05*step(.5,texture2D(uNoise,vec2(floor(a*9.)*.137,.7)).b);
        c=mix(c*.34,c,smoothstep(-.03,.03,R.y-sk));
        float F=.07+.93*pow(1.-abs(dot(V,N)),5.); F*=mix(.35,1.,out_);
        float al=F+.045; gl_FragColor=vec4((c*F+vec3(.75,.9,.95)*.02)/al,al);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` });
}

/* ---------- 商品幾何（單位尺寸，底部在 y=0） ---------- */
const lathe = (pts, seg = 9) => { const g = new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(p[0], p[1])), seg); const p = g.attributes.position, u = g.attributes.uv; for (let i = 0; i < p.count; i++) u.setY(i, p.getY(i)); return g; };
const G = {
  bottle: lathe([[.3, 0], [.48, .02], [.5, .06], [.47, .3], [.5, .34], [.5, .66], [.4, .78], [.2, .88], [.2, .9], [.25, .9], [.25, .995], [0, 1]]),
  can: lathe([[.4, 0], [.5, .05], [.5, .92], [.42, .985], [0, .97]]),
  cup: lathe([[.36, 0], [.49, .94], [.54, .95], [.54, 1], [0, 1.0]], 11),
};
// 後排商品用的精簡版
G.bottleL = lathe([[.48, 0], [.5, .66], [.2, .88], [.25, .9], [.25, 1]], 5); G.canL = lathe([[.48, 0], [.5, .94], [0, .97]], 6); G.cupL = lathe([[.36, 0], [.53, .96], [0, 1]], 6);
{ // 膨起的零食袋
  const g = new THREE.PlaneGeometry(1, 1, 5, 5), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i) * 2, y = p.getY(i) * 2; p.setZ(i, .5 * Math.sqrt(Math.max(0, (1 - x ** 4) * (1 - y ** 4)))); p.setY(i, p.getY(i) + .5); p.setX(i, p.getX(i) * (1 - .05 * (1 - Math.abs(y)))); } g.computeVertexNormals(); G.bag = g;
}
{ // 三角飯糰
  const s = new THREE.Shape(); s.moveTo(-.1, .97); s.quadraticCurveTo(0, 1.03, .1, .97); s.lineTo(.48, .16); s.quadraticCurveTo(.52, 0, .38, 0); s.lineTo(-.38, 0); s.quadraticCurveTo(-.52, 0, -.48, .16); s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: .8, bevelEnabled: true, bevelSize: .03, bevelThickness: .1, bevelSegments: 1, curveSegments: 3 }); g.translate(0, 0, -.4); const p = g.attributes.position, u = g.attributes.uv; for (let i = 0; i < p.count; i++) u.setXY(i, Math.min(1, Math.max(0, p.getX(i) + .5)), Math.min(1, Math.max(0, p.getY(i)))); G.oni = g;
  const l = new THREE.BufferGeometry(), v = [-.5, 0, .5, .5, 0, .5, 0, 1, .5, -.5, 0, .5, 0, 1, .5, 0, 1, -.5, 0, 1, .5, .5, 0, .5, 0, 1, -.5]; l.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); l.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, .5, 1, .02, .5, .02, .9, .02, .9, .02, .9, .02, .5, .02, .9], 2)); l.computeVertexNormals(); G.oniL = l;
}
{ const g = new THREE.BoxGeometry(1, 1, 1); g.translate(0, .5, 0); G.box = g; }
{ const g = G.box.clone(), n = g.attributes.normal, u = g.attributes.uv; for (let i = 0; i < n.count; i++) if (Math.abs(n.getY(i)) < .5) u.setXY(i, .03, .5); G.tray = g; }

let P;
const put = (b, geo, cell, x, y, z, w, h, d, ry = 0, rx = 0) => BK[b].add(G[geo], xf(x, y, z, w, h, d, ry, rx), 0xffffff, cell);
// 沿貨架排面陳列；同一商品連續數列，模擬真實排面
function run(b, kind, x, z, dir, face, len, y, o = {}) {
  const spec = { bottle: ['bottle', .072, .215, .072, P.bottle], can: ['can', .07, .122, .07, P.can], milk: ['box', .075, .16, .075, P.milk], bag: ['bag', .185, .235, .085, P.bag], cup: ['cup', .1, .105, .1, P.cup], oni: ['oni', .092, .09, .036, P.oni], sand: ['box', .12, .085, .06, P.sand], bento: ['tray', .24, .05, .17, P.bento], box: ['box', .12, .085, .04, P.box], mag: ['box', .205, .275, .012, P.mag], bread: ['bag', .155, .125, .10, P.bread], ice: ['box', .12, .09, .03, P.ice] }[kind];
  const [geo, w, h, d, cells] = spec, gap = o.gap ?? .012, rows = o.rows ?? 1, rise = o.rise ?? 0, fx = Math.sin(face), fz = Math.cos(face); let s = w / 2 + .02, last = -1;
  while (s < len - w / 2) {
    let k; do k = Math.floor(rnd() * cells.length); while (k === last); last = k; const n = 2 + Math.floor(rnd() * 3);
    for (let i = 0; i < n && s < len - w / 2; i++, s += w + gap) { if (rnd() < (o.miss ?? .025)) continue;
      for (let r = 0; r < rows; r++) { const back = r * (d + .015) + (o.jit ? rr(-.008, .008) : 0); put(b, r && G[geo + 'L'] ? geo + 'L' : geo, cells[k], x + dir[0] * s - fx * back, y + r * rise, z + dir[1] * s - fz * back, w, h * (o.hs ?? 1), d, face + (o.jit ? rr(-.05, .05) : 0), o.tilt ?? 0); } }
  }
}

export function buildStore(S, Pr, T, hq) {
  P = Pr; if (!hq) { G.bottle = lathe([[.46, 0], [.5, .05], [.5, .66], [.2, .88], [.25, .9], [.25, .995], [0, 1]], 7); G.can = lathe([[.44, 0], [.5, .05], [.5, .92], [0, .97]], 7); G.cup = lathe([[.36, 0], [.49, .94], [.54, .96], [0, 1]], 8); } const g = new THREE.Group();
  bucket('prod', mat('MeshLambertMaterial', { map: P.tex, vertexColors: true }), { cast: false });
  bucket('prodCold', mat('MeshLambertMaterial', { map: P.tex, vertexColors: true }, { glow: '.22' }), { cast: false });

  /* ===== 結構 ===== */
  const siding = mat('MeshStandardMaterial', { map: toTex(T.siding, [1, 1]), roughness: .75, vertexColors: true }); bucket('siding', siding);
  const wallUV = (x0, x1, y0, y1, z0, z1, axis) => { const w = axis === 'x' ? z1 - z0 : x1 - x0; const geo = new THREE.PlaneGeometry(w, y1 - y0); const u = geo.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * w / 1.6, u.getY(i) * (y1 - y0) / 1.6); return geo; };
  const side = (x, ry) => BK.siding.add(wallUV(0, 0, 0, 4.2, -13.12, .05, 'x'), xf(x, 2.1, -6.535, 1, 1, 1, ry), '#ffffff');
  side(-9.125, -Math.PI / 2); side(9.125, Math.PI / 2);
  BK.siding.add(wallUV(-9.12, 9.12, 0, 4.2, 0, 0, 'z'), xf(0, 2.1, -13.125, 1, 1, 1, Math.PI), '#ffffff');
  bx('solid', -9.12, -8.9, 0, 4.2, -13.12, .05, C.wall); bx('solid', 8.9, 9.12, 0, 4.2, -13.12, .05, C.wall); bx('solid', -9.12, 9.12, 0, 4.2, -13.12, -12.95, C.wall);
  bx('solid', -9.05, 9.05, 3.55, 3.7, -13.05, 0, '#a9adb0');                       // 屋頂板
  for (const [a, b, c, d] of [[-9.2, 9.2, -13.2, -12.95], [-9.2, -8.95, -13.2, .1], [8.95, 9.2, -13.2, .1]]) bx('metal', a, b, 4.2, 4.28, c, d, '#dfe4e8');
  // 側牆藍白條紋與深灰踢腳
  for (const s of [-1, 1]) { const a = s * 9.12, f = (y0, y1, c, o) => bx('fascia', Math.min(a, a + s * o), Math.max(a, a + s * o), y0, y1, -13.12, .05, c); f(3.78, 4.02, C.blue, .03); f(3.5, 3.64, C.sky, .03); bx('solid', Math.min(a, a + s * .025), Math.max(a, a + s * .025), 0, .32, -13.12, .05, '#7d8488'); }
  // 屋頂設備
  for (const x of [-5.5, -3.6, 4.2]) { bx('solid', x, x + 1.4, 3.7, 4.75, -9, -8.1, '#d8dcdf'); cyl('solid', x + .7, 4.77, -8.55, .36, .36, .05, C.dark, 16); }
  cyl('metal', 7.6, 4.9, -10, .02, .02, 2.4, '#cfd4d8', 6); for (let i = 0; i < 4; i++) bx('metal', 7.6 - .35 + i * .05, 7.6 + .35 - i * .05, 5.3 + i * .18, 5.32 + i * .18, -10.01, -9.99, '#cfd4d8');

  /* ===== 正面招牌帶與條紋雨棚 ===== */
  bx('fascia', -9.35, 9.35, 3.02, 4.4, .02, .74, C.white);
  bx('fascia', -9.37, 9.37, 4.2, 4.42, .0, .765, C.blue); bx('fascia', -9.37, 9.37, 3.3, 4.06, .0, .765, C.blue); bx('fascia', -9.37, 9.37, 3.02, 3.17, .0, .765, C.sky);
  quad('logoLit', S.logo, 0, 3.68, .772, 3.95, .67); quad('logoLit', S.logoSub, 6.9, 3.68, .772, 2.7, .386); quad('logoLit', S.logoJp, -7.0, 3.68, .772, 2.2, .52);
  const nStr = 6; for (let i = 0; i < nStr; i++) { const t0 = i / nStr, t1 = (i + 1) / nStr, y0 = mix(3.02, 2.78, t0), y1 = mix(3.02, 2.78, t1), z0 = mix(.7, 1.62, t0), z1 = mix(.7, 1.62, t1); box('solid', 0, (y0 + y1) / 2, (z0 + z1) / 2, 18.5, .035, (z1 - z0) * 1.04, i % 2 ? C.white : C.blue, 0, Math.atan2(y0 - y1, z1 - z0)); }
  bx('solid', -9.25, 9.25, 2.70, 2.80, 1.6, 1.64, C.blue); bx('solid', -9.25, 9.25, 2.60, 2.70, 1.6, 1.64, C.white); bx('solid', -9.25, 9.25, 2.54, 2.60, 1.6, 1.64, C.blue);
  for (const x of [-9.2, 9.2]) { box('metal', x, 2.86, 1.17, .04, .05, 1, C.alu, 0, .25); }
  bx('solid', -9.12, 9.12, 2.92, 3.04, -.2, .72, '#f0f2f2'); for (let x = -8; x <= 8; x += 2) bx('lampW', x - .28, x + .28, 2.905, 2.925, .25, .4, '#fff4dc');

  /* ===== 落地玻璃立面 ===== */
  const D0 = 2.1, D1 = 4.3, gl = [];
  bx('solid', -9.12, -8.72, 0, 3, -.2, .06, C.white); bx('solid', 8.72, 9.12, 0, 3, -.2, .06, C.white);
  bx('solid', -8.72, D0 - .06, 0, .26, -.14, .04, '#868d92'); bx('solid', D1 + .06, 8.72, 0, .26, -.14, .04, '#868d92');
  bx('metal', -8.72, 8.72, 2.7, 2.94, -.16, .05, C.alu);
  const mull = [-8.72, -7.0, -5.28, -3.56, -1.84, -.12, 1.0, D0 - .04, D1 + .04, 5.4, 7.06, 8.72]; for (const x of mull) bx('metal', x - .03, x + .03, .24, 2.72, -.09, .05, C.alu);
  bx('metal', -8.72, D0, .25, .31, -.09, .06, C.alu); bx('metal', D1, 8.72, .25, .31, -.09, .06, C.alu);
  const pane = (x0, x1) => { const q = new THREE.PlaneGeometry(x1 - x0, 2.42); q.translate((x0 + x1) / 2, 1.5, -.02); gl.push(q); }; for (let i = 0; i < mull.length - 1; i++) if (i !== 7) pane(mull[i], mull[i + 1]);
  // 玻璃上的藍白腰帶與海報
  for (const [a, b] of [[-8.7, D0 - .08], [D1 + .08, 8.7]]) { quad('sign', S.white, (a + b) / 2, .92, .0, b - a, .05, 0, 0, '#ffffff'); quad('sign', S.white, (a + b) / 2, .85, .0, b - a, .07, 0, 0, C.blue); quad('sign', S.white, (a + b) / 2, .92, -.03, b - a, .05, Math.PI, 0, '#ffffff'); quad('sign', S.white, (a + b) / 2, .85, -.03, b - a, .07, Math.PI, 0, C.blue); }
  [[-7.86, 3], [-6.14, 0], [-4.42, 2], [.44, 4], [5.0, 1], [6.23, 5]].forEach(([x, i]) => { quad('sign', S.post[i], x, 1.42, .003, .62, .86); quad('sign', S.white, x, 1.42, -.035, .62, .86, Math.PI, 0, '#f6f8f9'); });
  quad('sign', S.svc, 0, 2.82, .056, 2.6, .30); quad('sign', S.svc, -6, 2.82, .056, 2.6, .30);
  quad('sign', S.auto, 3.2, 2.82, .056, .72, .22);
  // 感應器、除塵地墊、店外燈
  bx('gloss', 3.02, 3.38, 2.6, 2.7, .05, .14, C.dark); bx('solid', D0 + .1, D1 - .1, .0, .022, .25, 1.35, '#2d3a4a'); bx('solid', D0 + .1, D1 - .1, .0, .024, -1.75, -.35, '#28486e');
  bx('metal', D0, D1, 0, .012, -.12, .06, '#9aa1a7');

  // 自動門
  const doors = [-1, 1].map(s => {
    const d = new THREE.Group(), w = 1.1, b = new Bucket(BK.metal.m); const q = xf; for (const [a, bb, c, e] of [[-.55, -.49, 0, 2.62], [.49, .55, 0, 2.62], [-.55, .55, 0, .1], [-.55, .55, 2.54, 2.62]]) b.add(new THREE.BoxGeometry(1, 1, 1), q((a + bb) / 2, (c + e) / 2, 0, bb - a, e - c, .045), C.alu);
    const fm = b.mesh(); d.add(fm); const p = new THREE.Mesh(new THREE.PlaneGeometry(w - .1, 2.44).translate(0, 1.32, 0), null); p.renderOrder = 6; d.add(p); d.userData.pane = p;
    const sb = new Bucket(BK.sign.m, { cast: false }); for (const [z, ry] of [[.012, 0], [-.012, Math.PI]]) { sb.add(new THREE.PlaneGeometry(1, 1), q(0, 1.5, z, .2, .2, 1, ry), '#fff', S.push); sb.add(new THREE.PlaneGeometry(1, 1), q(0, .9, z, .98, .06, 1, ry), C.blue, S.white); sb.add(new THREE.PlaneGeometry(1, 1), q(0, .96, z, .98, .035, 1, ry), '#ffffff', S.white); } d.add(sb.mesh());
    d.position.set(3.2 + s * .55, .02, -.045); d.userData.s = s; g.add(d); return d;
  });
  const doorCol = solid(D0, D1, -.12, .04, 'door');

  const glass = glassMat(); const gb = new Bucket(glass, { cast: false, receive: false, order: 5 }); gl.forEach(q => gb.add(q, xf(0, 0, 0))); const gm = gb.mesh(); g.add(gm); doors.forEach(d => { d.userData.pane.material = glass; });
  solid(-9.15, D0, -.16, .1); solid(D1, 9.15, -.16, .1); solid(-9.15, -8.88, -13.2, .1); solid(8.88, 9.15, -13.2, .1); solid(-9.2, 9.2, -13.2, -12.94);

  /* ===== 內裝：地板、天花、燈排 ===== */
  const fl = new THREE.PlaneGeometry(17.84, 12.9); fl.rotateX(-Math.PI / 2); const fu = fl.attributes.uv; fl.setAttribute('uv1', fu.clone()); for (let i = 0; i < 4; i++) fu.setXY(i, fu.getX(i) * 17.84 / 1.8, fu.getY(i) * 12.9 / 1.8);
  const [ac, ag] = mkCanvas(714, 516); ag.fillStyle = '#fff'; ag.fillRect(0, 0, 714, 516); const sh = (x0, x1, z0, z1, a = .75, bl = 26) => { const X = v => (v + 8.92) * 40, Z = v => (v + 12.95) * 40; ag.shadowColor = `rgba(0,0,0,${a})`; ag.shadowBlur = bl; ag.shadowOffsetX = 2000; ag.fillStyle = '#000'; for (let k = 0; k < 2; k++) ag.fillRect(X(x0) - 2000, Z(z0), (x1 - x0) * 40, (z1 - z0) * 40); };
  const GX = [-5.3, -2.1, 1.1], gz0 = -9.6, gz1 = -3.2; GX.forEach(x => sh(x - .5, x + .5, gz0, gz1)); sh(-8.9, 5.35, -13, -12.0); sh(5.5, 6.3, -9.2, -2.4); sh(8.3, 8.9, -9.4, -2.6); sh(-8.9, -7.9, -7.5, -4); sh(-8.9, -8.35, -11.9, -7.9); sh(-7.6, -.3, -.75, -.15, .6); sh(-8.9, -8.2, -2.7, -1.7); sh(7.3, 8.5, -1.7, -.4); sh(-9.4, -8.9, -13, 0, .6, 30); sh(8.9, 9.4, -13, 0, .6, 30); sh(-9, 9, -13.4, -12.95, .6, 30);
  const ao = new THREE.CanvasTexture(ac); ao.channel = 1;
  const floor = new THREE.Mesh(fl, mat('MeshStandardMaterial', { map: toTex(T.floor, [1, 1]), roughness: .42, aoMap: ao, aoMapIntensity: 1 }, { tubes: 1 })); floor.position.set(0, .012, -6.5); floor.receiveShadow = true; g.add(floor);
  const ce = new THREE.PlaneGeometry(17.84, 12.9); ce.rotateX(Math.PI / 2); const cu = ce.attributes.uv; for (let i = 0; i < 4; i++) cu.setXY(i, cu.getX(i) * 17.84 / 1.2, cu.getY(i) * 12.9 / 1.2);
  const ceil = new THREE.Mesh(ce, mat('MeshLambertMaterial', { map: toTex(T.ceil, [1, 1]) }, { glow: '.42' })); ceil.position.set(0, 2.95, -6.5); g.add(ceil);
  for (let x = -6.9; x < 7; x += 3.2) for (let z = -1.2; z > -12.4; z -= 1.5) { bx('solid', x - .13, x + .13, 2.925, 2.95, z - .68, z + .68, '#ffffff'); bx('tube', x - .085, x + .085, 2.905, 2.93, z - .62, z + .62, '#ffffff'); }
  for (const [x, z] of [[-5.3, -2.2], [-.5, -10.6], [4.4, -6]]) { bx('solid', x - .5, x + .5, 2.9, 2.95, z - .5, z + .5, '#e6e9ea'); bx('solid', x - .28, x + .28, 2.89, 2.91, z - .28, z + .28, '#c4c9cc'); for (const k of [-.4, .4]) { bx('solid', x - .4, x + .4, 2.888, 2.9, z + k - .03, z + k + .03, C.dark); bx('solid', x + k - .03, x + k + .03, 2.888, 2.9, z - .35, z + .35, C.dark); } }
  // 內牆腰帶
  bx('solid', -8.9, -8.885, 2.3, 2.5, -12.95, -.2, C.blue); bx('solid', -8.9, -8.885, 2.2, 2.25, -12.95, -.2, C.sky); bx('solid', 8.885, 8.9, 2.75, 2.88, -12.95, -.2, C.blue);
  bx('solid', -8.92, -8.88, 0, .1, -12.95, -.2, '#59626a'); bx('solid', 8.88, 8.92, 0, .1, -12.95, -.2, '#59626a');

  /* ===== 三座中島貨架 ===== */
  const plan = [['bag', 'bag', 'box', 'box'], ['cup', 'cup', 'cup', 'box'], ['oni', 'sand', 'oni', 'bread']], names = ['snack', 'noodle', 'onigiri'];
  GX.forEach((x, gi) => {
    bx('solid', x - .5, x + .5, 0, .14, gz0, gz1, '#5d666d'); bx('solid', x - .025, x + .025, .14, 1.52, gz0, gz1, '#dfe3e6'); bx('solid', x - .06, x + .06, 1.5, 1.54, gz0, gz1, C.blue);
    for (const z of [gz0, gz1]) bx('solid', x - .5, x + .5, .14, 1.3, z - .02, z + .02, C.shelf);
    for (const z of [gz0 - .02, gz1 + .02]) { const s = z > -5 ? 1 : -1; bx('solid', x - .42, x + .42, 1.18, 1.5, z - .015, z + .015, C.blue); quad('sign', S.hang[names[gi]], x, 1.34, z + s * .02, .8, .2, s > 0 ? 0 : Math.PI); }
    const lv = [.14, .5, .82, 1.12], depth = [.46, .42, .38, .33];
    lv.forEach((y, l) => { for (const s of [-1, 1]) {
      const d = depth[l], xe = x + s * d; if (l) bx('solid', Math.min(x, xe), Math.max(x, xe), y - .025, y, gz0 + .03, gz1 - .03, C.shelf);
      for (let k = 0; k < 6; k++) quad('sign', S.price, xe + s * .004, y - .012 + (l ? 0 : -.02), mix(gz0, gz1, (k + .5) / 6), 6.34 / 6, .046, s * Math.PI / 2);
      const kind = plan[gi][l], back = { bag: .06, cup: .07, oni: .05, sand: .05, bread: .08, box: .05 }[kind];
      const rows = { bag: 2, cup: 3, oni: 4, sand: 3, bread: 2, box: 4 }[kind]; run('prod', kind, x + s * (d - back), gz1 - .05, [0, -1], s * Math.PI / 2, 6.28, y, { rows, jit: 1, gap: kind === 'oni' ? .02 : .01, rise: { oni: .055, sand: .05, bread: .07 }[kind] || 0 });
      if (kind === 'box') run('prod', 'box', x + s * (d - back), gz1 - .05, [0, -1], s * Math.PI / 2, 6.28, y + .087, { rows: 3, jit: 1, miss: .2 });
      if (kind === 'cup') run('prod', 'cup', x + s * (d - back), gz1 - .05, [0, -1], s * Math.PI / 2, 6.28, y + .106, { rows: 2, jit: 1, miss: .12 });
    } });
    // 走道端架
    for (const [z, s] of [[gz1 + .16, 1], [gz0 - .16, -1]]) { bx('solid', x - .4, x + .4, .0, .5, z - .14, z + .14, C.blue); bx('solid', x - .42, x + .42, .5, .52, z - .16, z + .16, C.white); run('prod', gi === 1 ? 'cup' : gi ? 'bread' : 'bag', x - s * .38, z + s * .07, [s, 0], s > 0 ? 0 : Math.PI, .76, .52, { rows: 2, jit: 1 }); }
    solid(x - .52, x + .52, gz0 - .32, gz1 + .32);
    cyl('metal', x, 2.72, -5, .006, .006, .5, '#aaa', 4); cyl('metal', x, 2.72, -7.4, .006, .006, .5, '#aaa', 4);
  });
  const hang = (r, x, y, z, w = 1.5) => { bx('solid', x - w / 2 - .02, x + w / 2 + .02, y - w * .1235 - .02, y + w * .1235 + .02, z - .018, z + .018, '#fff'); quad('signIn', r, x, y, z + .02, w, w * .247); quad('signIn', r, x, y, z - .02, w, w * .247, Math.PI); for (const k of [-.4, .4]) cyl('metal', x + k * w, (y + 2.95) / 2 + .09, z, .005, .005, 2.95 - y - .18, '#999', 4); };
  GX.forEach((x, i) => hang(S.hang[names[i]], x, 2.42, -3.3, 1.35)); hang(S.hang.reg, 5.9, 2.5, -2.1, 1.2); hang(S.hang.ice, -8.1, 2.45, -3.7, 1.1); hang(S.hang.atm, -8.2, 2.45, -1.4, 1.0); hang(S.hang.mag, -3.9, 2.45, -.95, 1.3);

  /* ===== 後牆：發光冷藏飲料櫃 ===== */
  const cz = -12.1; bx('solid', -8.9, .95, 0, .24, -12.95, cz, '#39424a'); bx('solid', -8.9, .95, 2.18, 2.95, -12.95, cz, C.white); bx('solid', -8.9, .95, .24, 2.18, -12.95, -12.86, '#f2f8fc');
  bx('fascia', -8.9, .95, 2.24, 2.62, cz, cz + .02, C.blue); bx('solid', -8.9, .95, 2.68, 2.74, cz, cz + .02, C.sky); quad('signIn', S.hang.drink, -6.4, 2.43, cz + .026, 1.5, .37); quad('signIn', S.hang.drink, -1.5, 2.43, cz + .026, 1.5, .37);
  const nd = 8, dw = 9.7 / nd; const coolG = [];
  for (let i = 0; i <= nd; i++) { const x = -8.85 + i * dw; bx('metal', x - .04, x + .04, .24, 2.18, cz - .05, cz + .015, '#c8ced3'); if (i < nd) { bx('cool', x + .06, x + .085, .3, 2.12, cz - .1, cz - .07, '#eaf6ff'); bx('cool', x + dw - .085, x + dw - .06, .3, 2.12, cz - .1, cz - .07, '#eaf6ff'); bx('metal', x + .04, x + dw - .04, .24, .3, cz - .03, cz + .015, '#c8ced3'); bx('metal', x + .04, x + dw - .04, 2.12, 2.18, cz - .03, cz + .015, '#c8ced3'); bx('gloss', x + (i % 2 ? .09 : dw - .12), x + (i % 2 ? .12 : dw - .09), .85, 1.5, cz + .015, cz + .05, '#31383e'); coolG.push(new THREE.PlaneGeometry(dw - .08, 1.82).translate(x + dw / 2, 1.21, cz)); } }
  [.3, .64, .95, 1.26, 1.57, 1.86].forEach((y, l) => { bx('solid', -8.85, .85, y - .015, y, -12.86, cz - .12, '#dfe8ee'); for (let i = 0; i < nd; i++) { const x = -8.85 + i * dw, kind = i === nd - 1 ? (l < 3 ? 'milk' : 'can') : i > 4 ? (l % 2 ? 'can' : 'bottle') : (l === 5 ? 'can' : 'bottle'); run('prodCold', kind, x + .07, cz - .17, [1, 0], 0, dw - .14, y, { rows: hq ? 3 : 2, gap: .006, miss: .015 }); if (kind === 'can') run('prodCold', 'can', x + .07, cz - .17, [1, 0], 0, dw - .14, y + .12, { rows: 1, gap: .006, miss: .1 }); quad('sign', S.price, x + dw / 2, y - .008, cz - .115, dw - .1, .03); } });
  solid(-8.95, .97, -13, cz + .04);
  // 開放式便當冷藏櫃
  bx('solid', 1.05, 5.35, 0, .3, -12.95, -11.95, C.white); bx('fascia', 1.05, 5.35, .06, .16, -11.95, -11.935, C.blue); bx('solid', 1.05, 5.35, 2.2, 2.95, -12.95, -12.25, C.white); bx('solid', 1.05, 5.35, .3, 2.2, -12.95, -12.85, '#f7fbfd'); for (const x of [1.03, 5.33]) bx('solid', x, x + .05, 0, 2.2, -12.95, -12.0, '#e4e8ea');
  bx('cool', 1.1, 5.3, 2.17, 2.2, -12.36, -12.27, '#f4fbff'); bx('fascia', 1.05, 5.35, 2.24, 2.62, -12.25, -12.235, '#b0581a'); quad('signIn', S.hang.bento, 3.2, 2.43, -12.23, 1.5, .37);
  [[.32, .82], [.74, .66], [1.14, .58], [1.52, .5], [1.86, .42]].forEach(([y, d], l) => { const ze = -12.85 + d; if (l) { bx('solid', 1.08, 5.32, y - .025, y, -12.85, ze, '#eef2f4'); bx('cool', 1.1, 5.3, y - .034, y - .024, ze - .08, ze - .05, '#f4fbff'); } for (let k = 0; k < 4; k++) quad('sign', S.price, 1.6 + k * 1.06, y - .012, ze + .004, 1.05, .045); const kind = ['bento', 'bento', 'oni', 'sand', 'oni'][l]; run('prodCold', kind, 1.1, ze - (l < 2 ? .12 : .05), [1, 0], 0, 4.18, y + .03 * (l < 2), { rows: l < 2 ? 3 : 5, gap: .018, tilt: l < 2 ? .5 : -.08, rise: l < 2 ? .085 : .048, miss: .02 }); });
  solid(1.0, 5.4, -13, -11.9);
  bx('solid', 6.4, 7.5, 0, 2.15, -12.95, -12.9, '#dfe4e6'); bx('metal', 6.52, 6.58, 1, 1.12, -12.9, -12.84, '#9aa1a7'); bx('solid', 6.34, 6.4, 0, 2.2, -12.95, -12.88, C.alu); bx('solid', 7.5, 7.56, 0, 2.2, -12.95, -12.88, C.alu); bx('solid', 6.34, 7.56, 2.15, 2.21, -12.95, -12.88, C.alu); quad('sign', S.staff, 6.95, 1.6, -12.895, .5, .19);

  /* ===== 左牆：冰淇淋冰櫃、麵包架、ATM ===== */
  bx('gloss', -8.88, -7.95, .08, .86, -7.4, -4.0, C.white); bx('solid', -8.84, -8.0, 0, .08, -7.35, -4.05, C.dark); bx('fascia', -7.95, -7.935, .3, .52, -7.4, -4.0, C.sky); bx('fascia', -7.95, -7.935, .56, .62, -7.4, -4.0, C.blue);
  bx('metal', -8.88, -7.95, .86, .9, -7.4, -7.34, C.alu); bx('metal', -8.88, -7.95, .86, .9, -4.06, -4.0, C.alu); bx('metal', -8.88, -8.82, .86, .9, -7.4, -4, C.alu); bx('metal', -8.01, -7.95, .86, .9, -7.4, -4, C.alu); bx('metal', -8.88, -7.95, .885, .905, -5.72, -5.68, C.alu);
  bx('cool', -8.82, -8.01, .861, .866, -7.34, -4.06, '#dff2ff'); for (let i = 0; i < 5; i++) run('prodCold', 'ice', -8.70 + i * .15, -4.12, [0, -1], Math.PI / 2, 3.2, .868, { rows: 1, jit: 1, hs: .1 });
  for (let i = 0; i < 24; i++) for (let j = 0; j < 5; j++) put('prodCold', 'tray', pick(P.ice), -8.72 + j * .155, .868, -4.16 - i * .134, .145, rr(.012, .022), .12, Math.PI / 2);
  coolG.push(new THREE.PlaneGeometry(.84, 3.3).rotateX(-Math.PI / 2).translate(-8.415, .9, -5.7)); solid(-8.95, -7.9, -7.45, -3.95);
  bx('solid', -8.9, -8.38, 0, .16, -11.85, -7.95, '#5d666d'); bx('solid', -8.9, -8.86, .16, 1.85, -11.85, -7.95, C.shelf); for (const z of [-11.87, -7.95]) bx('solid', -8.9, -8.4, 0, 1.85, z, z + .03, C.shelf);
  [.16, .56, .94, 1.3, 1.62].forEach((y, l) => { bx('solid', -8.88, -8.38, y - .025, y, -11.84, -7.94, C.shelf); for (let k = 0; k < 4; k++) quad('sign', S.price, -8.376, y - .012, -11.4 + k * .97, .97, .044, Math.PI / 2); run('prod', ['box', 'bread', 'bread', 'bread', 'bag'][l], -8.45, -7.98, [0, -1], Math.PI / 2, 3.82, y, { rows: l && l < 4 ? 3 : 2, jit: 1, rise: l && l < 4 ? .065 : 0 }); }); solid(-8.95, -8.33, -11.95, -7.9); quad('signIn', S.hang.bread, -8.875, 2.05, -9.9, 1.4, .345, Math.PI / 2);
  // ATM
  bx('gloss', -8.88, -8.3, 0, .95, -1.95, -1.15, '#e8ecee'); bx('gloss', -8.88, -8.45, .95, 1.72, -1.95, -1.15, '#dfe5e8'); box('gloss', -8.36, 1.0, -1.55, .42, .04, .72, '#aab3b8', 0, 0, -.25); quad('signIn', S.atm, -8.44, 1.33, -1.55, .44, .33, Math.PI / 2); bx('signInBox', -8.88, -8.4, 1.72, 1.98, -1.98, -1.12, '#187a6b'); quad('signIn', S.atmTop, -8.395, 1.85, -1.55, .8, .21, Math.PI / 2); bx('solid', -8.32, -8.29, .45, .7, -1.8, -1.3, '#187a6b'); solid(-8.95, -8.2, -2.0, -1.1);
  quad('sign', S.post[5], -8.88, 1.55, -5.0, .7, .97, Math.PI / 2); quad('sign', S.post[2], -8.88, 1.55, -6.1, .7, .97, Math.PI / 2);

  /* ===== 窗邊雜誌架 ===== */
  bx('solid', -7.6, -.35, 0, .3, -.72, -.22, '#5d666d'); bx('solid', -7.6, -.35, .3, 1.12, -.26, -.22, C.shelf); for (const x of [-7.6, -5.2, -2.78, -.38]) bx('solid', x, x + .03, 0, 1.12, -.72, -.22, C.shelf);
  [[.32, -.62, 0], [.62, -.46, .28], [.86, -.33, .28]].forEach(([y, z, t], l) => { bx('solid', -7.6, -.35, y - .02, y, z - .06, -.24, C.shelf); run('prod', 'mag', -.4, z, [-1, 0], Math.PI, 7.1, y, { rows: 3, gap: .025, tilt: -t * .8, jit: 0, miss: .04 }); }); solid(-7.65, -.3, -.8, -.1);

  /* ===== 結帳櫃檯 ===== */
  const cx0 = 5.55, cx1 = 6.25; bx('solid', cx0, cx1, 0, .9, -9.2, -2.4, '#f2f0ea'); bx('gloss', cx0 - .05, cx1 + .02, .9, .95, -9.25, -2.35, '#c9a878'); bx('solid', cx0 - .012, cx0, .55, .72, -9.2, -2.4, C.blue); bx('solid', cx0 - .012, cx0, .46, .5, -9.2, -2.4, C.sky); bx('solid', cx0 - .01, cx0, 0, .1, -9.2, -2.4, '#59626a'); solid(cx0 - .06, cx1 + .05, -9.28, -2.32);
  for (const z of [-5.0, -8.0]) { // POS 收銀機
    bx('gloss', 5.98, 6.24, .95, 1.03, z - .2, z + .2, '#2a3036'); box('gloss', 6.1, 1.22, z, .05, .3, .4, '#2a3036', 0, 0, .18); quad('signIn', S.pos, 6.139, 1.226, z, .37, .26, Math.PI / 2, -.18); box('gloss', 5.93, 1.33, z, .03, .17, .25, '#2a3036'); quad('signIn', S.pos, 5.912, 1.33, z, .23, .15, -Math.PI / 2);
    bx('gloss', 5.62, 5.72, .95, 1.09, z - .42, z - .33, '#1b2025'); bx('cool', 5.61, 5.615, 1.02, 1.07, z - .41, z - .34, '#7fe0b0'); bx('solid', 5.62, 5.86, .95, .965, z - .14, z + .14, '#1257b8'); cyl('gloss', 5.75, 1.0, z + .3, .05, .05, .1, '#e9ecee', 10);
    interact(5.5, 6.3, .9, 1.5, z - .45, z + .45, '收銀機', 'pos', 3.4);
  }
  // 炸雞保溫櫃
  const hz = -6.5; bx('metal', 5.6, 6.2, .95, 1.0, hz - .55, hz + .55, '#cfd4d7'); bx('metal', 5.6, 6.2, 1.56, 1.66, hz - .55, hz + .55, '#cfd4d7'); for (const [x, z] of [[5.61, -.54], [6.17, -.54], [5.61, .52], [6.17, .52]]) bx('metal', x, x + .02, 1, 1.56, hz + z, hz + z + .02, '#b0b6ba'); bx('hot', 5.7, 6.1, 1.545, 1.56, hz - .5, hz + .5, '#ffc46a'); bx('metal', 5.64, 6.16, 1.27, 1.28, hz - .52, hz + .52, '#c0c6ca');
  quad('signIn', S.menu[0], 5.595, 1.61, hz, .9, .1, -Math.PI / 2);
  const ck = new THREE.IcosahedronGeometry(1, 1); { const p = ck.attributes.position; for (let i = 0; i < p.count; i++) { const k = .82 + .3 * Math.abs(Math.sin(p.getX(i) * 9.1 + p.getY(i) * 7.3 + p.getZ(i) * 5.7)); p.setXYZ(i, p.getX(i) * k, p.getY(i) * k, p.getZ(i) * k); } ck.computeVertexNormals(); }
  for (const y of [1.0, 1.28]) for (let t = 0; t < 3; t++) { const zc = hz - .34 + t * .34; bx('solid', 5.68, 6.12, y, y + .015, zc - .15, zc + .15, '#2a2522'); for (let i = 0; i < 11; i++) { const fr = t === 1 && y < 1.1; BK.hotfood.add(ck, xf(5.75 + rr(0, .32), y + .045 + rr(0, .03), zc + rr(-.11, .11), fr ? .1 : rr(.035, .05), fr ? .022 : rr(.026, .036), fr ? .022 : rr(.03, .042), rr(0, 6)), pick(fr ? ['#b5502a', '#c25c30'] : ['#c17a2a', '#d08a36', '#b56d22', '#dc9a46'])); } }
  coolG.push(new THREE.PlaneGeometry(1.06, .56).rotateY(-Math.PI / 2).translate(5.602, 1.28, hz), new THREE.PlaneGeometry(.56, .56).translate(5.9, 1.28, hz + .548), new THREE.PlaneGeometry(.56, .56).translate(5.9, 1.28, hz - .548)); interact(5.5, 6.3, .95, 1.7, hz - .55, hz + .55, '炸雞保溫櫃', 'chicken', 3.4);
  // 咖啡機
  for (const [z, i] of [[-2.85, 0], [-3.55, 1]]) { bx('gloss', 5.68, 6.16, .95, 1.62, z - .26, z + .26, '#23282d'); bx('gloss', 5.64, 5.7, 1.36, 1.62, z - .24, z + .24, '#383f45'); bx('metal', 5.6, 5.72, .95, .985, z - .2, z + .2, '#9aa1a7'); bx('gloss', 5.62, 5.7, 1.3, 1.37, z - .06, z + .06, '#c0c6ca'); quad('signIn', S.menu[1], 5.637, 1.49, z, .4, .17, -Math.PI / 2); cyl('solid', 5.655, 1.035, z, .04, .03, .1, '#ffffff', 12); cyl('gloss', 5.655, 1.05, z, .0405, .036, .035, '#1257b8', 12); bx('cool', 5.636, 5.64, 1.4, 1.41, z - .2, z - .16, '#7fe0b0'); }
  for (let k = 0; k < 3; k++) cyl('solid', 5.74, 1.05 + 0, -4.05 - k * .1, .042, .036, .22, k % 2 ? '#fff' : '#eef3f8', 12); interact(5.5, 6.3, .95, 1.7, -3.9, -2.5, '自助咖啡機', 'coffee', 3.4);
  // 後方壁櫃與菜單燈箱
  bx('solid', 8.45, 8.9, 0, .92, -9.4, -2.6, '#e6e2da'); bx('gloss', 8.42, 8.9, .92, .96, -9.4, -2.6, '#c9a878'); for (const y of [1.25, 1.55, 1.85]) bx('solid', 8.6, 8.9, y - .02, y, -9.4, -4.6, C.shelf); for (const y of [.96, 1.25, 1.55, 1.85]) run('prod', 'box', 8.66, -9.35, [0, 1], -Math.PI / 2, 4.7, y, { rows: 2, gap: .004, miss: .01 });
  bx('metal', 8.45, 8.85, .96, 1.5, -3.9, -2.9, '#c0c6ca'); bx('gloss', 8.43, 8.46, 1.02, 1.36, -3.75, -3.05, '#2a3036'); bx('solid', 8.45, 8.5, 1.4, 1.46, -3.8, -3.0, '#c4262e'); solid(8.38, 8.95, -9.45, -2.55);
  for (const [z, i] of [[-3.7, 1], [-5.7, 0], [-7.7, 2]]) { bx('solid', 8.32, 8.44, 2.05, 2.75, z - .92, z + .92, '#3a4249'); quad('signIn', S.menu[i], 8.315, 2.4, z, 1.72, .66, -Math.PI / 2); }
  // 影印機、購物籃
  bx('gloss', 7.4, 8.4, .1, 1.0, -1.3, -.55, '#eceff1'); bx('gloss', 7.4, 8.4, 1.0, 1.12, -1.3, -.5, '#cfd5d9'); box('gloss', 7.75, 1.25, -1.2, .4, .26, .04, '#31383e', Math.PI, 0); quad('signIn', S.copy, 7.75, 1.25, -1.225, .36, .22, Math.PI); solid(7.3, 8.5, -1.4, -.1);
  for (let k = 0; k < 5; k++) { const y = .1 + k * .06; bx('solid', 1.05, 1.5, y, y + .035, -1.35, -1.02, k % 2 ? '#1c62c0' : '#1257b8'); } bx('solid', 1.05, 1.5, .4, .55, -1.35, -1.02, '#1257b8'); bx('solid', 1.08, 1.47, .5, .552, -1.32, -1.05, '#0a2f66'); solid(1.0, 1.55, -1.4, -.97);

  const inGlass = new Bucket(new THREE.MeshBasicMaterial({ color: '#cfeaff', transparent: true, opacity: .075, depthWrite: false, side: THREE.DoubleSide }), { cast: false, receive: false, order: 4 }); coolG.forEach(q => inGlass.add(q, xf(0, 0, 0))); g.add(inGlass.mesh());
  interact(-8.9, .95, .2, 2.2, -12.95, -12.05, '冷藏飲料櫃', 'cooler', 3.2); interact(1.0, 5.4, .2, 2.2, -12.95, -11.9, '便當展示櫃', 'bento', 3.2); interact(-8.9, -7.9, .2, 1.0, -7.4, -4, '冰淇淋冰櫃', 'ice', 3); interact(-8.9, -8.2, .6, 2, -2, -1.1, 'ATM', 'atm', 3); interact(-7.6, -.35, .3, 1.2, -.8, -.2, '雜誌架', 'mag', 2.6);
  interact(D0, D1, 0, 2.7, -.15, .1, '自動門', 'door', 40);
  return { group: g, doors, doorCol };
}
