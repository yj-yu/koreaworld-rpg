// Everything on a night street that gives light, read from the running game: street lamps, alley and shelter lamps, shop
// windows, signs, cars. Strengths are estimates on one scale: 1 is the pavement below a street lamp, about 30 lux.
import { BEAM, HALF, LAMP, PANEL } from './clusters.js';

// Only with ?lamps=1 until their cost on real graphics cards is known. Without it nothing here runs or is compiled.
export const WANTED = !globalThis.location || new URLSearchParams(location.search).get('lamps') === '1';
export const LUX = 1 / 30;
export const SPREAD = .75, EVEN = .3, MAST = 9.9, POOL = .95, CORE = .8; // falloff and levelling of the ground map in street-glow.js
const WARM = [1, .80, .58], SHOP = [1, .91, .78]; // the colours of public/app-ext/street-glow.js
const LAMP_REACH = 44, CANDELA = 110; // a lit sign, per square metre and at white. Real ones give several times
// more (estimate), but the picture shows signs dimmer than they are, and nothing may be lit brighter than its lamp looks
const { min, max, hypot, sqrt } = Math;

// How far a face of this strength still matters. Below this share of the lamp light it drowns.
const reachOf = power => min(16, sqrt(power / .03));

// What a shop sign gives off, noted while it is built (scripts/vite-webgpu.mjs puts the call into src/signs.js).
const linear = hex => [1, 3, 5].map(i => (parseInt(hex.slice(i, i + 2), 16) / 255) ** 2.2);
export function signLamp(item, style, board) {
  if (!WANTED) return null;
  const [f, t, hw, h, yB, yT, floor] = item, x = f[0] + f[8] * t, z = f[1] + f[9] * t, y = (yB + yT) / 2;
  // Boards on edge shine both ways along the wall.
  if (floor === 5) { const c = linear(board || '#b0503a'); return [x + f[6] * .45, y, z + f[7] * .45, 0, 0, 1, ...c.map(v => (v * .5 + .1) * .62 * h * .35), .2 * h]; }
  const plate = linear(style.bg), text = linear(style.face), area = 2 * hw * (yT - yB);
  // As painted in bakeGlyphSign: a lit acrylic plate, only a halo, or free letters.
  const own = style.style === 'panel' ? .45 : style.style === 'halo' ? .12 : 0, share = style.style === 'win' ? .08 : .2;
  return [x + f[6] * .3, y, z + f[7] * .3, f[6], f[7], 0, ...plate.map((v, i) => (v * own + text[i] * share) * area), area / Math.PI];
}

// The share of its strength a mast keeps where masts stand close together, as the ground map does for the sum.
export function level(lamps, falloff) {
  const cells = new Map(), at = (i, j) => i * 65536 + j, S = 50;
  lamps.forEach(p => { const k = at(Math.floor(p.x / S), Math.floor(p.z / S)); (cells.get(k) || cells.set(k, []).get(k)).push(p); });
  for (const p of lamps) {
    let sum = 0;
    const i = Math.floor(p.x / S), j = Math.floor(p.z / S);
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (const q of cells.get(at(i + a, j + b)) || []) {
      const d = hypot(q.x - p.x, q.z - p.z);
      if (d < q.r) sum += q.k * falloff(d, q.h) * (1 - (d / q.r) ** 2) ** 2;
    }
    p.k /= 1 + EVEN * sum;
  }
  return lamps;
}

export const falloff = (r, h) => (1 + SPREAD * (r / h) ** 2) ** -1.5 + (Math.abs(h - MAST) < .01 ? POOL * Math.exp(-((r / h / CORE) ** 2)) : 0);
// A shopping street has more signs than anyone could tell apart by their light. Those within a few metres on one wall
// shine as one, from their common middle.
const PATCH = 5; // metres
export function gather(signs, near) {
  const patches = new Map();
  for (const { lit = [] } of signs) for (const s of lit) {
    if (!near(s[0], s[2])) continue;
    const w = max(s[6], s[7], s[8]);
    if (!(w > 0)) continue;
    const key = [s[0] / PATCH, s[1] / 3.5, s[2] / PATCH].map(Math.floor).join() + (s[5] ? '|' : `|${Math.round(Math.atan2(s[4], s[3]) * 4 / Math.PI) & 7}`);
    let p = patches.get(key);
    if (!p) patches.set(key, p = [0, 0, 0, 0, 0, s[5], 0, 0, 0, 0, 0]);
    for (let i = 0; i < 5; i++) p[i] += s[i] * w;
    for (let i = 6; i < 10; i++) p[i] += s[i];
    p[10] += w;
  }
  return [...patches.values()].map(p => { for (let i = 0; i < 5; i++) p[i] /= p[10]; return p; });
}

// The media poles of Gangnam-daero, found by the paint of their screens as in public/props-ext/media-poles.js.
export function screens(mesh) {
  const { position: at, color } = mesh.geometry.attributes, found = [];
  if (!at?.array?.length || !color) return found;
  const e = mesh.matrixWorld.elements;
  for (let i = 0; i < at.count; i++) {
    if (color.getZ(i) < .52 || color.getX(i) > .69) continue;
    const a = at.getX(i), b = at.getY(i), c = at.getZ(i), x = e[0] * a + e[4] * b + e[8] * c + e[12], y = e[1] * a + e[5] * b + e[9] * c + e[13], z = e[2] * a + e[6] * b + e[10] * c + e[14];
    let p = found.find(q => hypot(q.x0 - x, q.z0 - z) < 3);
    if (!p) found.push(p = { x0: x, z0: z, x: 0, z: 0, n: 0, low: y, high: y });
    p.x += x; p.z += z; p.n++; p.low = min(p.low, y); p.high = max(p.high, y);
  }
  for (const p of found) { p.x /= p.n; p.z /= p.n; }
  return found.filter(p => p.high - p.low > 2);
}

export function stillLamps(grid, { lamps = [], low = [[], []], signs = [], poles = [], open = 1 }) {
  const [cx, , cz] = grid.middle, list = [], R = HALF;
  const near = (x, z) => Math.abs(x - cx) < R && Math.abs(z - cz) < R;
  // A mast with two arms gets a lamp at each end, so a car between them shows two highlights.
  for (const p of lamps) {
    if (!near(p.x, p.z)) continue;
    const dx = p.hx - p.x, dz = p.hz - p.z, arm = hypot(dx, dz) || 1;
    if (p.tee) for (const s of [-1, 1]) list.push({ x: p.x + dx * .5 * s, z: p.z + dz * .5 * s, y: p.y, h: MAST, r: 50, k: .62, ax: dx * s / arm, az: dz * s / arm });
    else list.push({ x: p.hx, z: p.hz, y: p.y, h: MAST, r: 50, k: 1, ax: dx / arm, az: dz / arm });
  }
  for (const some of low) for (const p of some || []) if (near(p.hx, p.hz)) list.push({ x: p.hx, z: p.hz, y: p.y, h: p.h, r: p.h * 3.2, k: p.dim * 1.3 });
  for (const p of level(list, falloff)) {
    const { k } = p;
    grid.add(LAMP, p.x, p.y + p.h, p.z, min(LAMP_REACH, p.h * 4.4), k * WARM[0], k * WARM[1], k * WARM[2], p.ax || 0, -1, p.az || 0, p.h);
  }
  // Screens change their pictures all the time, so they shine in the pale blue that all of them add up to (estimate).
  // Tall as they are, they count as large, or their own steel frame would glare.
  for (const p of poles) if (near(p.x, p.z)) grid.add(PANEL, p.x, (p.low + p.high) / 2, p.z, 16, 7, 7.6, 9, 0, 9, 0, 1);
  const faces = [], far = (x, z) => (x - cx) ** 2 + (z - cz) ** 2;
  // Light falling out of the shop window under the sign. Rows as in glowSources of street-glow.js
  for (const { info = [] } of signs) {
    for (const s of info) if (s[7] === 1 && near(s[0], s[1])) {
      const k = 2.8 * (s[10] ? 1 : open) * (s[8] ?? 1.2);
      faces.push([far(s[0], s[1]), s[0] + s[5] * .25, s[2] - 1.1, s[1] + s[6] * .25, 8 * (s[9] ?? 1.3), k * SHOP[0], k * SHOP[1], k * SHOP[2], s[5], 1, s[6], 0]);
    }
  }
  const k = CANDELA * LUX * open;
  for (const s of gather(signs, near)) {
    const power = k * max(s[6], s[7], s[8]);
    if (power > .3) faces.push([far(s[0], s[2]), s[0], s[1], s[2], reachOf(power), k * s[6], k * s[7], k * s[8], s[3], s[9], s[4], s[5]]);
  }
  // There is room for a limited number. The farthest go first.
  faces.sort((a, b) => a[0] - b[0]);
  for (const [, ...face] of faces) grid.add(PANEL, ...face);
}

const CAR = 95, FULL = 60; // metres: cars further away light nothing, and from here on they fade
export function movingLamps(grid, cars, x, z) {
  const near = [];
  for (const c of cars) { const d = hypot(c.x - x, c.z - z); if (d < CAR) near.push([d, c]); }
  near.sort((a, b) => a[0] - b[0]);
  for (const [d, c] of near) {
    const k = c.night * min(1, (CAR - d) / (CAR - FULL)), fx = Math.sin(c.yaw) * Math.cos(c.pitch), fz = Math.cos(c.yaw) * Math.cos(c.pitch), fy = -Math.sin(c.pitch);
    const l = c.len / 2 - .12, up = c.big ? .95 : .66, side = c.wid * .37;
    // Both lenses in one. The pair is told apart in the shader only where it shows, close to the car.
    const q = 320 * k;
    grid.add(BEAM, c.x + fx * l, c.y + up + fy * l, c.z + fz * l, 42, q * .97, q * .98, q, fx, fy, fz, side);
    const t = (c.brake ? 2.8 : .75) * k;
    grid.add(PANEL, c.x - fx * (l + .3), c.y + up + .18 - fy * l, c.z - fz * (l + .3), c.brake ? 9 : 5.5, t, t * .035, t * .012, -Math.sin(c.yaw), .15, -Math.cos(c.yaw), 0);
  }
}

// Cars as the traffic keeps them, and the one the player drives.
export function drivingCars(game, night, out = []) {
  out.length = 0;
  for (const a of game?.traffic?.agents || []) {
    const m = a.motion;
    if (!a.active || a.wid < 1 || a.im && a.slot >= a.im.count) continue;
    const M = a.im?.instanceMatrix?.array, s = a.slot * 16;
    if (M && M[s] * M[s] + M[s + 2] * M[s + 2] < 1e-6) continue; // hidden in its pool
    out.push({ x: m[4], y: m[5], z: m[6], yaw: m[9], pitch: m[10] || 0, len: a.len, wid: a.wid, big: a.len > 6.5, brake: !!(a.brk || m[2] > 0), night });
  }
  const st = game?.st, car = st?.mode === 'drive' && st.car;
  if (car?.pos) out.push({ x: car.pos.x, y: car.pos.y, z: car.pos.z, yaw: car.yaw ?? st.yaw ?? 0, pitch: 0, len: car.spec?.len || 4.6, wid: car.spec?.wid || 1.85, big: false, brake: !!car.braking, night });
  return out;
}
