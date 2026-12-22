// 共用工具：著色器光照注入、幾何合併桶、圖集、亂數與噪聲
import * as THREE from 'three';

/* ---------- 亂數與噪聲 ---------- */
let seed = 20240419;
export const rnd = () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
export const rr = (a, b) => a + (b - a) * rnd();
export const pick = a => a[Math.floor(rnd() * a.length)];
export const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
export const mix = (a, b, t) => a + (b - a) * t;
export const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

const perm = new Uint8Array(512);
{ const p = [...Array(256).keys()]; for (let i = 255; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [p[i], p[j]] = [p[j], p[i]]; } for (let i = 0; i < 512; i++) perm[i] = p[i & 255]; }
const grad = (h, x, y, z) => { h &= 15; const u = h < 8 ? x : y, v = h < 4 ? y : (h === 12 || h === 14 ? x : z); return ((h & 1) ? -u : u) + ((h & 2) ? -v : v); };
const fade = t => t * t * t * (t * (t * 6 - 15) + 10);
export function noise3(x, y, z) {
  const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z); x -= X; y -= Y; z -= Z;
  const u = fade(x), v = fade(y), w = fade(z), a = X & 255, b = Y & 255, c = Z & 255;
  const A = perm[a] + b, AA = perm[A & 255] + c, AB = perm[A + 1 & 255] + c, B = perm[a + 1] + b, BA = perm[B & 255] + c, BB = perm[B + 1 & 255] + c;
  const l = (p, q, t) => p + t * (q - p);
  return l(l(l(grad(perm[AA & 255], x, y, z), grad(perm[BA & 255], x - 1, y, z), u), l(grad(perm[AB & 255], x, y - 1, z), grad(perm[BB & 255], x - 1, y - 1, z), u), v),
    l(l(grad(perm[AA + 1 & 255], x, y, z - 1), grad(perm[BA + 1 & 255], x - 1, y, z - 1), u), l(grad(perm[AB + 1 & 255], x, y - 1, z - 1), grad(perm[BB + 1 & 255], x - 1, y - 1, z - 1), u), v), w);
}

// 可無縫拼接的四通道雲霧噪聲貼圖
export function noiseTexture(size = 256) {
  const layer = (freq, oct) => {
    const out = new Float32Array(size * size);
    for (let o = 0, a = 0.55, f = freq; o < oct; o++, a *= 0.5, f *= 2) {
      const g = new Float32Array(f * f).map(() => rnd());
      for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
        const fx = x / size * f, fy = y / size * f, x0 = Math.floor(fx), y0 = Math.floor(fy), tx = fade(fx - x0), ty = fade(fy - y0);
        const x1 = (x0 + 1) % f, y1 = (y0 + 1) % f;
        out[y * size + x] += a * mix(mix(g[y0 * f + x0], g[y0 * f + x1], tx), mix(g[y1 * f + x0], g[y1 * f + x1], tx), ty);
      }
    }
    return out;
  };
  const L = [layer(4, 5), layer(8, 5), layer(16, 4), layer(64, 2)], d = new Uint8Array(size * size * 4);
  L.forEach((l, c) => { let lo = 9, hi = -9; for (const v of l) { lo = Math.min(lo, v); hi = Math.max(hi, v); } for (let i = 0; i < l.length; i++) d[i * 4 + c] = 255 * (l[i] - lo) / (hi - lo); });
  const t = new THREE.DataTexture(d, size, size); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t;
}

/* ---------- 共用 uniform：所有時段光照都由這裡驅動 ---------- */
export const U = {
  uTime: { value: 0 }, uNoise: { value: null },
  uIn: { value: new THREE.Color(1, 1, 1) },     // 店內日光燈照度
  uSpill: { value: 0 },                         // 櫥窗外溢光
  uSign: { value: 0 }, uVend: { value: 0 }, uLamp: { value: 0 },
};

export const LAMPS = [[-14.2, 6.5, 10.6], [18.2, 6.5, 10.6], [-29, 6.5, 20.2], [31, 6.5, 20.2]];

// 以解析式面光源取代十多盞 PointLight：店內天花燈、落地窗外溢、招牌、販賣機、路燈
const PARS = /* glsl */`
uniform vec3 uIn; uniform float uSpill,uSign,uVend,uLamp,uTime; uniform sampler2D uNoise;
float rectGlow(vec3 P, vec3 N, vec3 lo, vec3 hi, float k){
  vec3 L = clamp(P,lo,hi)-P; float d2 = dot(L,L);
  return max(dot(N,L/sqrt(d2+1e-4))*.75+.25,0.)/(1.+d2*k);
}
float lampGlow(vec3 P, vec3 N, vec3 c){
  vec3 L=c-P; float d2=dot(L,L); vec3 l=L/sqrt(d2);
  return max(dot(N,l),0.)*smoothstep(.25,.8,l.y)*62./(12.+d2);
}
vec3 wPos(){ return cameraPosition + (vec4(-vViewPosition,0.)*viewMatrix).xyz; }
float inStore(vec3 P){ return step(abs(P.x),8.97)*step(-13.02,P.z)*step(P.z,-.06)*step(P.y,3.02); }
`;
const LIGHT = /* glsl */`
{
  vec3 wP=wPos(); vec3 wN=inverseTransformDirection(normal,viewMatrix);
  if(inStore(wP)>.5){
    irradiance*=.35;
    #ifdef STANDARD
      radiance=mix(radiance,uIn*.3,.92);
    #endif
    float e=(.64+.36*wN.y)*mix(.7,1.,smoothstep(0.,1.6,wP.y));
    float cold=rectGlow(wP,wN,vec3(-8.8,.3,-12.6),vec3(5.3,2.2,-12.5),.9);
    irradiance+=uIn*e+uIn*vec3(.75,.9,1.)*cold*.55;
  } else {
    vec3 warm=vec3(1.,.97,.9);
    irradiance+=warm*uSpill*rectGlow(wP,wN,vec3(-8.7,.3,.0),vec3(8.7,2.7,.05),.05)*step(-.3,wP.z);
    irradiance+=vec3(.72,.86,1.)*uSign*1.1*rectGlow(wP,wN,vec3(-9.2,3.1,.9),vec3(9.2,4.2,1.),.16);
    irradiance+=vec3(.85,.93,1.)*uVend*1.3*rectGlow(wP,wN,vec3(10.1,.7,.15),vec3(13.4,1.8,.2),.45)*step(-.2,wP.z);
    irradiance+=vec3(1.,.8,.55)*uLamp*(${LAMPS.map(l => `lampGlow(wP,wN,vec3(${l.map(v => v.toFixed(2)).join(',')}))`).join('+')});
  }
}
`;

// opt: glow(自發光 GLSL 運算式) / ground(地面大尺度色差) / tubes(地板反射燈管) / flag(旗幟擺動)
export function mat(type, params, opt = {}) {
  const m = new THREE[type](params);
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, U);
    let f = s.fragmentShader.replace('#include <common>', '#include <common>\n').replace('void main() {', PARS + 'void main() {')
      .replace('#include <lights_fragment_maps>', '#include <lights_fragment_maps>\n' + LIGHT);
    if (opt.glow) f = f.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\n totalEmissiveRadiance+=diffuseColor.rgb*(${opt.glow});`);
    if (opt.raw) f = f.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\n { vec3 g=floor(wPos()*.45); totalEmissiveRadiance+=vec3(1.,.70,.36)*(${opt.raw})*(.55+.75*fract(sin(dot(g,vec3(12.9,78.2,37.7)))*43758.5)); }`);
    if (opt.ground) f = f.replace('#include <map_fragment>', `#include <map_fragment>
      { vec3 g=wPos(); float a=texture2D(uNoise,g.xz*.021).r, b=texture2D(uNoise,g.xz*.13+.3).g; diffuseColor.rgb*=(.74+.36*a+.16*b); }`);
    if (opt.tubes) f = f.replace('#include <opaque_fragment>', `
      { vec3 P=wPos(); vec3 V=normalize(P-cameraPosition); vec3 R=vec3(V.x,-V.y,V.z); vec2 h=P.xz+R.xz*(2.93/max(R.y,.03));
        float bl=.05+.10*length(h-P.xz)*.4; float dx=abs(mod(h.x+8.5,3.2)-1.6); float dz=abs(mod(h.y+.45,1.5)-.75);
        float t=(1.-smoothstep(.09-bl*.3,.12+bl,dx))*(1.-smoothstep(.6-bl,.66+bl,dz))*step(abs(h.x),8.8)*step(-12.6,h.y)*step(h.y,-.4);
        float F=.05+.6*pow(1.-R.y,4.); outgoingLight+=uIn*t*F*.42*(.75+.5*texture2D(uNoise,P.xz*.7).b); }
      #include <opaque_fragment>`);
    s.fragmentShader = f;
    if (opt.flag) s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uTime;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        { float k=clamp(position.x/.57,0.,1.); transformed.z+=k*(sin(uTime*2.6+position.y*2.2+modelMatrix[3].x*3.)*.07+sin(uTime*4.1+k*4.)*.03); transformed.x-=k*k*.03; }`);
  };
  m.customProgramCacheKey = () => type + JSON.stringify(opt);
  return m;
}

/* ---------- 幾何合併：同材質全部併成一次 draw call ---------- */
const _v = new THREE.Vector3(), _nm = new THREE.Matrix3(), _c = new THREE.Color();
export class Bucket {
  constructor(material, o = {}) { this.m = material; this.o = o; this.p = []; this.n = []; this.u = []; this.c = []; this.i = []; }
  add(geo, m4, color = 0xffffff, rect) {
    const P = geo.attributes.position, N = geo.attributes.normal, T = geo.attributes.uv, C = geo.attributes.color, base = this.p.length / 3;
    _nm.getNormalMatrix(m4); _c.set(color);
    for (let i = 0; i < P.count; i++) {
      _v.fromBufferAttribute(P, i).applyMatrix4(m4); this.p.push(_v.x, _v.y, _v.z);
      _v.fromBufferAttribute(N, i).applyMatrix3(_nm).normalize(); this.n.push(_v.x, _v.y, _v.z);
      let u = T ? T.getX(i) : 0, v = T ? T.getY(i) : 0; if (rect) { u = mix(rect.u0, rect.u1, u); v = mix(rect.v0, rect.v1, v); } this.u.push(u, v);
      if (C) this.c.push(_c.r * C.getX(i), _c.g * C.getY(i), _c.b * C.getZ(i)); else this.c.push(_c.r, _c.g, _c.b);
    }
    if (geo.index) for (let i = 0; i < geo.index.count; i++) this.i.push(base + geo.index.getX(i)); else for (let i = 0; i < P.count; i++) this.i.push(base + i);
  }
  geometry() {
    const g = new THREE.BufferGeometry(), F = THREE.Float32BufferAttribute;
    g.setAttribute('position', new F(this.p, 3)); g.setAttribute('normal', new F(this.n, 3)); g.setAttribute('uv', new F(this.u, 2)); g.setAttribute('color', new F(this.c, 3));
    g.setIndex(this.p.length / 3 > 65535 ? new THREE.Uint32BufferAttribute(this.i, 1) : new THREE.Uint16BufferAttribute(this.i, 1)); return g;
  }
  mesh() { const m = new THREE.Mesh(this.geometry(), this.m); m.castShadow = this.o.cast !== false; m.receiveShadow = this.o.receive !== false; if (this.o.order) m.renderOrder = this.o.order; m.matrixAutoUpdate = false; this.p = this.n = this.u = this.c = this.i = null; return m; }
}
export const BK = {};
export const bucket = (name, material, o) => (BK[name] = new Bucket(material, o));

const UB = new THREE.BoxGeometry(1, 1, 1), UQ = new THREE.PlaneGeometry(1, 1), cylCache = {};
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _s = new THREE.Vector3(), _t = new THREE.Vector3();
export const xf = (x, y, z, sx = 1, sy = 1, sz = 1, ry = 0, rx = 0, rz = 0) => _m.compose(_t.set(x, y, z), _q.setFromEuler(_e.set(rx, ry, rz, 'YXZ')), _s.set(sx, sy, sz));
const bk = b => typeof b === 'string' ? BK[b] : b;
export const box = (b, x, y, z, w, h, d, col, ry, rx, rz) => bk(b).add(UB, xf(x, y, z, w, h, d, ry, rx, rz), col);
export const bx = (b, x0, x1, y0, y1, z0, z1, col) => box(b, (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, x1 - x0, y1 - y0, z1 - z0, col);
export const quad = (b, rect, x, y, z, w, h, ry = 0, rx = 0, col = 0xffffff, rz = 0) => bk(b).add(UQ, xf(x, y, z, w, h, 1, ry, rx, rz), col, rect);
export function cyl(b, x, y, z, rt, rb, h, col, seg = 12, rx = 0, rz = 0, ry = 0) {
  const k = (rt / rb).toFixed(3) + '_' + seg; const g = cylCache[k] ||= new THREE.CylinderGeometry(rt / rb, 1, 1, seg);
  bk(b).add(g, xf(x, y, z, rb, h, rb, ry, rx, rz), col);
}

/* ---------- 圖集 ---------- */
export const FONT = '"Hiragino Sans","Hiragino Kaku Gothic ProN","Yu Gothic UI","Yu Gothic","Noto Sans JP","Noto Sans CJK JP","Noto Sans TC","PingFang TC","Microsoft JhengHei",IPAGothic,sans-serif';
export const mkCanvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; };
export function toTex(c, rep) { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...rep); } return t; }
export class Atlas {
  constructor(w, h) { [this.c, this.g] = mkCanvas(w, h); this.s = w; this.h = h; this.x = this.y = 4; this.r = 0; }
  add(w, h, draw) {
    if (this.x + w + 4 > this.s) { this.x = 4; this.y += this.r + 8; this.r = 0; }
    if (this.y + h > this.h) console.warn('atlas full');
    const g = this.g, x = this.x, y = this.y; g.save(); g.translate(x, y); g.beginPath(); g.rect(-3, -3, w + 6, h + 6); g.clip(); draw(g, w, h); g.restore();
    this.x += w + 8; this.r = Math.max(this.r, h); const s = this.s, H = this.h;
    return { u0: (x + .5) / s, u1: (x + w - .5) / s, v0: 1 - (y + h - .5) / H, v1: 1 - (y + .5) / H };
  }
}
export function text(g, s, x, y, size, col, { w = 900, align = 'center', max, stroke, sw, font = FONT, ls } = {}) {
  g.font = `${w} ${size}px ${font}`; g.textAlign = align; g.textBaseline = 'middle'; if (ls && 'letterSpacing' in g) g.letterSpacing = ls + 'px';
  if (stroke) { g.lineJoin = 'round'; g.lineWidth = sw || size * .16; g.strokeStyle = stroke; g.strokeText(s, x, y, max); }
  g.fillStyle = col; g.fillText(s, x, y, max); if (ls && 'letterSpacing' in g) g.letterSpacing = '0px';
}
export function vtext(g, s, x, y, size, col, o = {}) { [...s].forEach((ch, i) => text(g, ch, x, y + i * size * 1.08, size, col, o)); }

/* ---------- 碰撞與互動登錄 ---------- */
export const colliders = [];
export const solid = (x0, x1, z0, z1, tag) => { const c = { x0, x1, z0, z1, tag, on: true }; colliders.push(c); return c; };
export const hot = [];
export const interact = (x0, x1, y0, y1, z0, z1, label, act, dist = 4) => hot.push({ b: new THREE.Box3(new THREE.Vector3(x0, y0, z0), new THREE.Vector3(x1, y1, z1)), label, act, dist });
