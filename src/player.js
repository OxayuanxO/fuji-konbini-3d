// 第一人稱控制：鍵盤、滑鼠拖曳／鎖定、搖桿、方向鍵，含圓柱對 AABB 碰撞
import { colliders, clamp, mix, smooth } from './kit.js';
import * as sfx from './audio.js';

export const pl = { x: 0, z: 21.9, y: 1.32, yaw: 0, pitch: .3, hero: 1, inside: false, moved: false, vx: 0, vz: 0, dist: 0, ground: .13 };
export const input = { keys: new Set(), joyX: 0, joyY: 0, pad: new Set(), look: 0 };
const R = .27, BOUNDS = [-26.5, 26.5, -16.7, 22.5];

export const baseFov = asp => asp < 1.5 ? mix(73, 54, clamp((asp - .46) / 1.04, 0, 1)) : 54 - Math.max(0, asp - 1.78) * 18;
// 經典機位：求出讓屋頂線剛好落在畫面下三分之一的仰角
export function heroPitch(fov) { const h = Math.tan(fov * Math.PI / 360); return Math.atan((4.42 - 1.32 - .13) / (21.9 - .76)) + Math.atan(h / 3); }
export function heroPose(asp) { Object.assign(pl, { x: 0, z: 21.9, yaw: 0, pitch: heroPitch(baseFov(asp)), hero: 1, moved: false, vx: 0, vz: 0, ground: .13 }); }
export function place(v) { Object.assign(pl, { x: v.x, z: v.z, yaw: v.yaw, pitch: v.pitch, hero: 0, moved: true, vx: 0, vz: 0 }); }

export function collide(p) {
  for (let it = 0; it < 3; it++) for (const c of colliders) {
    if (!c.on) continue; const nx = clamp(p.x, c.x0, c.x1), nz = clamp(p.z, c.z0, c.z1), dx = p.x - nx, dz = p.z - nz, d2 = dx * dx + dz * dz; if (d2 >= R * R) continue;
    if (d2 > 1e-9) { const d = Math.sqrt(d2), k = (R - d) / d; p.x += dx * k; p.z += dz * k; }
    else { const o = [p.x - c.x0 + R, c.x1 - p.x + R, p.z - c.z0 + R, c.z1 - p.z + R], m = Math.min(...o), i = o.indexOf(m); if (i === 0) p.x = c.x0 - R; else if (i === 1) p.x = c.x1 + R; else if (i === 2) p.z = c.z0 - R; else p.z = c.z1 + R; }
  }
  p.x = clamp(p.x, BOUNDS[0], BOUNDS[1]); p.z = clamp(p.z, BOUNDS[2], BOUNDS[3]);
}
const K = (...a) => a.some(k => input.keys.has(k) || input.pad.has(k));
export function updatePlayer(dt, reduced) {
  let f = (K('KeyW', 'ArrowUp') ? 1 : 0) - (K('KeyS', 'ArrowDown') ? 1 : 0) - input.joyY, s = (K('KeyD', 'ArrowRight') ? 1 : 0) - (K('KeyA', 'ArrowLeft') ? 1 : 0) + input.joyX; const l = Math.hypot(f, s); if (l > 1) { f /= l; s /= l; }
  pl.yaw += ((K('KeyQ') ? 1 : 0) - (K('KeyE2') ? 1 : 0)) * dt * 1.7;
  const sp = K('ShiftLeft', 'ShiftRight') ? 5.2 : (pl.inside ? 2.3 : 3.1), sn = Math.sin(pl.yaw), cs = Math.cos(pl.yaw), tx = (-sn * f + cs * s) * sp, tz = (-cs * f - sn * s) * sp, k = 1 - Math.exp(-dt * 11);
  pl.vx += (tx - pl.vx) * k; pl.vz += (tz - pl.vz) * k; if (l > .05) pl.moved = true;
  const ox = pl.x, oz = pl.z, n = Math.max(1, Math.ceil(Math.hypot(pl.vx, pl.vz) * dt / .12)); for (let i = 0; i < n; i++) { pl.x += pl.vx * dt / n; pl.z += pl.vz * dt / n; collide(pl); }
  const d = Math.hypot(pl.x - ox, pl.z - oz), pd = pl.dist; pl.dist += d; if (Math.floor(pl.dist / .74) !== Math.floor(pd / .74)) sfx.step(pl.inside);
  if (pl.moved && pl.hero > 0) { const h0 = pl.hero; pl.hero = Math.max(0, pl.hero - dt * .55 * (.25 + Math.min(1, d / dt / 2))); if (!input.look) pl.pitch = mix(.05, pl.pitch, pl.hero > .001 ? Math.pow(pl.hero / h0, .8) : 1); }
  pl.inside = Math.abs(pl.x) < 9 && pl.z < -.05 && pl.z > -13;
  pl.ground += ((smooth(19.0, 19.35, pl.z) * .13) - pl.ground) * (1 - Math.exp(-dt * 12));
  const bob = reduced ? 0 : Math.sin(pl.dist / .74 * Math.PI) * .014 * Math.min(1, Math.hypot(pl.vx, pl.vz) / 2);
  pl.y = pl.ground + mix(1.6, 1.32, smooth(0, 1, pl.hero)) + bob;
}
