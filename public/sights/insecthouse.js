// Insect and plant house (곤충식물원) and butterfly garden (나비정원) of Seoul Forest: the walk-in greenhouse and what one does there. Out of the bundle,
// loaded by ./index.js when the player comes near. The outside is public/nature/insecthouse.js, plan and model of the room ./insecthouse-room.js.
// Inside: cross the damp hall on foot, over the pond by the bridge (the carp gather under whoever stands still), up the deck stairs to the picture chairs; set two
//   rhinoceros beetles against each other on the log, let one walk over the hand; hold a leaf to the sulcata tortoise. In the garden, May to October, butterflies
//   settle on a hand held still.
// SOURCED (mediahub.seoul.go.kr/archives/2013157, /2013179, /2013195): free, closed on Mondays, March to October 10:00 to 17:00, November to February to 16:00
//   (one sentence of the source says from 11:00, its table 10:00, used here); garden May to October. Animals and plants as named in insecthouse-room.js.
// ESTIMATE and play: the wrestling match and its rhythm, that visitors may hand the tortoise a leaf and lift a beetle (a keeper stands by), speed of the animals
//   (the tortoise walks a little faster than in life), kinds and number of butterflies, number of visitors. Holidays that fall on a Monday are not known: closed.
// Drawing: while inside the city is not drawn. The room is a scene with two meshes and one 256 px picture drawn here, its light is painted into the corners.
import { open as openPlace, roomId } from '../online/place.js';
import { visitor } from '../lib/visitor.js';
import { roomShaders } from '../lib/room-shaders.js';
import { model, step, open, SOLIDS, CELL, SIGNS, signCell, X0, X1, D, PART, UP, DECK, DOOR, POND, BRIDGE, PEN, LOG, CHAIRS, STAIR } from './insecthouse-room.js';
import { HOUSE, GARDEN, GATE, PORCH, BEDS, world, butterflies } from '../nature/insecthouse.js';
const { hypot, sin, cos, atan2, PI, min, max, abs, floor, round, exp, sqrt } = Math;
const wrap = a => atan2(sin(a), cos(a)), clamp = (v, a, b) => max(a, min(b, v));

// ---- rules, plain arithmetic
/** hours of a month and weekday (0 Sunday), or null when shut */
export const hours = (month, wd) => (wd === 1 ? null : [10, month >= 3 && month <= 10 ? 17 : 16]);
export function state(h, month, wd) { const t = hours(month, wd); return !t ? 'closed' : h < t[0] ? 'early' : h >= t[1] ? 'late' : 'open'; }
export const gardenOpen = (h, month, wd) => butterflies(month) && state(h, month, wd) === 'open';
/** match on the log. p: -1 (mine falls) to 1 (the rival falls). The rival braces, then rears up; a shove counts while it is up */
export const newBout = (seed = 1) => ({ p: 0, t: 0, up: false, left: 1.6, seed, shoves: 0, hit: 0, slip: 0, wait: 0, over: 0 });
const roll = b => (b.seed = (b.seed * 16807) % 2147483647) / 2147483647;
export function boutStep(b, dt) {
  if (b.over) return b; b.t += dt; b.hit = max(0, b.hit - dt); b.slip = max(0, b.slip - dt); b.wait = max(0, b.wait - dt); b.p -= (b.up ? 0 : .035) * dt;
  if ((b.left -= dt) <= 0) { if (b.up && !b.shoved) b.p -= .2; b.up = !b.up; b.shoved = false; b.left = b.up ? .75 + .45 * roll(b) : .8 + 1.3 * roll(b); }
  if (b.p <= -1) b.over = -1; return b;
}
/** true when the shove told */
export function shove(b) { if (b.over || b.wait > 0) return false; b.wait = .28; if (b.up) { b.shoved = true; b.p += .19; b.hit = .25; b.shoves++; if (b.p >= 1) b.over = 1; return true; } b.p -= .17; b.slip = .35; if (b.p <= -1) b.over = -1; return false; }
/** tortoise: walks to a leaf that is held out, eats it in bites; dozes under its lamp and strolls a little otherwise */
export const newTortoise = () => ({ x: PEN.hut[0] - 2.4, z: PEN.hut[1] - 1.7, yaw: -2, v: 0, ph: 0, neck: .5, pitch: 0, eat: 0, bites: 0, goal: null, rest: 6 });
const PENR = [PEN.x0 + .55, X1 - .55, PEN.z0 + .5, D - 1.3];
export function tortoiseStep(t, dt, leaf, rand = Math.random) {
  let gx, gz, want = 0; if (leaf) { gx = leaf.x; gz = leaf.z; } else if (t.goal) [gx, gz] = t.goal; else if ((t.rest -= dt) < 0) { t.goal = [PENR[0] + (PENR[1] - PENR[0]) * .55 * rand(), PENR[2] + (PENR[3] - PENR[2]) * rand()]; }
  t.at = false; if (gx != null) { const dx = gx - t.x, dz = gz - t.z, d = hypot(dx, dz), turn = wrap(atan2(dx, dz) - t.yaw), stop = leaf ? .42 : .15; if (d > stop) { t.yaw += clamp(turn, -.9 * dt, .9 * dt); want = abs(turn) > .9 ? .05 : leaf ? .42 : .12; if (leaf && d < stop + .5) want = min(want, .1 + (d - stop) * .6); } else { t.yaw += clamp(turn, -.7 * dt, .7 * dt); if (leaf) t.at = abs(turn) < .5; else { t.goal = null; t.rest = 8 + 14 * rand(); } } }
  t.v += (want - t.v) * min(1, dt * 3); t.x = clamp(t.x + sin(t.yaw) * t.v * dt, PENR[0], PENR[1]); t.z = clamp(t.z + cos(t.yaw) * t.v * dt, PENR[2], PENR[3]); t.ph += t.v * dt * 13;
  if (gx != null && !leaf && (t.x === PENR[0] || t.x === PENR[1] || t.z === PENR[2] || t.z === PENR[3])) { t.goal = null; t.rest = 5; }
  const n = t.at ? 1 : t.v > .03 ? .75 : t.rest > 4 && !leaf ? .15 : .55; t.neck += (n - t.neck) * min(1, dt * 1.6); t.pitch += ((t.at ? .55 : 0) - t.pitch) * min(1, dt * 2);
  if (t.at && t.neck > .85) { t.eat += dt; const b = floor(t.eat / 1.5); if (b > t.bites) { t.bites = b; return true; } } else if (!leaf) { t.eat = 0; t.bites = 0; } return false;
}
/** carp: rounds of the pond, or together at the point where somebody stands still */
export const newCarp = n => Array.from({ length: n }, (_, i) => ({ a: i * 2.4, x: POND.x + cos(i * 2.4) * 3, z: POND.z + sin(i * 2.4) * 2, yaw: i, v: .3, ph: i, y: -.14, k: .45 + .4 * ((i * .618) % 1), s: i % 2 ? 1 : -1 }));
const inPond = (x, z, k = .86) => ((x - POND.x) / POND.a) ** 2 + ((z - POND.z) / POND.b) ** 2 < k * k;
export function carpStep(F, dt, call) {
  F.forEach((f, i) => { let gx, gz, v = .28; if (call) { const a = i * 2.4 + f.ph * .02, r = .34 + .1 * (i % 3); gx = call.x + cos(a) * r; gz = call.z + sin(a) * r; const d = hypot(gx - f.x, gz - f.z); v = min(1, .1 + d * .9); } else { f.a += f.s * dt * .1; gx = POND.x + cos(f.a) * POND.a * f.k; gz = POND.z + sin(f.a) * POND.b * f.k; v = .22 + .1 * sin(f.ph * .1 + i); }
    const w = wrap(atan2(gx - f.x, gz - f.z) - f.yaw); f.yaw += clamp(w, -2.2 * dt, 2.2 * dt); f.v += (v - f.v) * min(1, dt * 2); const nx = f.x + sin(f.yaw) * f.v * dt, nz = f.z + cos(f.yaw) * f.v * dt; if (inPond(nx, nz)) { f.x = nx; f.z = nz; } else f.yaw += f.s * 2.5 * dt; f.ph += dt * (3 + f.v * 9); f.y += ((call ? -.055 : -.15 - .02 * (i % 3)) - f.y) * min(1, dt); }); return F;
}
/** point of the water that calls the carp: before the rail of the bridge or at the kerb nearest to somebody who stands still */
export function callAt(x, z, yaw) { if (abs(x - BRIDGE.x) < BRIDGE.hw + .2 && z > BRIDGE.z0 && z < BRIDGE.z1) { const e = sin(yaw) < 0 ? -1 : 1, q = { x: BRIDGE.x + e * 1.75, z: clamp(z, POND.z - 2.2, POND.z + 2.2) }; return q; } const t = atan2((z - POND.z) / POND.b, (x - POND.x) / POND.a), ex = POND.x + cos(t) * POND.a, ez = POND.z + sin(t) * POND.b; return hypot(x - ex, z - ez) < 1.3 ? { x: POND.x + cos(t) * POND.a * .78, z: POND.z + sin(t) * POND.b * .74 } : null; }

export const LIGHT = { noon: [[1.62, 1.66, 1.5], [.92, .80, .62]], morning: [[1.5, 1.42, 1.2], [.95, .82, .62]], sunset: [[1.1, .78, .52], [1.02, .82, .58]], night: [[.06, .09, .14], [1.05, .84, .58]] };
const SKY = { noon: 0xbdd3da, morning: 0xc9d4d2, sunset: 0xd8a47c, night: 0x0d1420 };
/** the one picture: a spray of small leaves, a feather leaf, a banana leaf, paving, planks, bark, six signs, white */
export function picture(T) {
  const N = 256, c = document.createElement('canvas'); c.width = c.height = N; const g = c.getContext('2d'); let q = 7; const r = () => (q = (q * 16807) % 2147483647) / 2147483647, put = (k, f) => { const [x0, y0, x1, y1] = CELL[k]; g.save(); g.beginPath(); g.rect(x0, y0, x1 - x0, y1 - y0); g.clip(); g.translate(x0, y0); f(x1 - x0, y1 - y0); g.restore(); };
  const oval = (x, y, l, w, t, v) => { g.save(); g.translate(x, y); g.rotate(t); g.fillStyle = `rgb(${v},${v},${v * .92 | 0})`; g.beginPath(); g.moveTo(-l, 0); g.quadraticCurveTo(0, -w, l, 0); g.quadraticCurveTo(0, w, -l, 0); g.fill(); g.strokeStyle = 'rgba(50,70,40,.4)'; g.lineWidth = .8; g.beginPath(); g.moveTo(-l, 0); g.lineTo(l, 0); g.stroke(); g.restore(); };
  put('spray', (w, h) => { for (let i = 0; i < 120; i++) { const a = r() * 6.28, d = 42 * sqrt(r()), l = 6 + 4 * r(); oval(w / 2 + cos(a) * d, h / 2 + sin(a) * d, l, l * .75, a + (r() - .5) * 1.8, 155 + 100 * r() | 0); } });
  put('frond', (w, h) => { g.lineCap = 'round'; for (let i = 0; i < 27; i++) { const t = i / 27, y = h - 3 - t * (h - 12), l = (w / 2 - 2) * sin(PI * min(1, .16 + t * .86)) ** .7; for (const e of [-1, 1]) { const v = 165 + 85 * r() | 0; g.strokeStyle = `rgb(${v},${v},${v * .9 | 0})`; g.lineWidth = 3.3; g.beginPath(); g.moveTo(w / 2, y); g.quadraticCurveTo(w / 2 + e * l * .5, y - 9, w / 2 + e * l, y - 5 - 5 * r()); g.stroke(); } } g.strokeStyle = '#e8e6c0'; g.lineWidth = 3; g.beginPath(); g.moveTo(w / 2, h); g.lineTo(w / 2, 6); g.stroke(); });
  put('blade', (w, h) => { g.fillStyle = '#d6d6cc'; g.beginPath(); g.moveTo(w / 2, 1); g.bezierCurveTo(w + 7, h * .22, w + 3, h * .8, w / 2, h); g.bezierCurveTo(-3, h * .8, -7, h * .22, w / 2, 1); g.fill(); g.globalCompositeOperation = 'source-atop'; for (let i = 0; i < 40; i++) { const y = i * h / 38; for (const e of [-1, 1]) { g.strokeStyle = r() > .5 ? 'rgba(255,255,240,.45)' : 'rgba(80,100,60,.35)'; g.lineWidth = 1 + r(); g.beginPath(); g.moveTo(w / 2, y + 6); g.lineTo(w / 2 + e * w * .6, y - 3); g.stroke(); } } g.strokeStyle = '#fffbe0'; g.lineWidth = 2.4; g.beginPath(); g.moveTo(w / 2, 0); g.lineTo(w / 2, h); g.stroke(); g.globalCompositeOperation = 'destination-out'; g.lineWidth = 1.6; for (let i = 0; i < 6; i++) { const y = 20 + r() * (h - 40), e = r() > .5 ? 1 : -1; g.beginPath(); g.moveTo(w / 2 + e * w * .55, y - 4); g.lineTo(w / 2 + e * 9, y + 2); g.stroke(); } });
  put('paver', (w, h) => { g.fillStyle = '#eeeae2'; g.fillRect(0, 0, w, h); for (let i = 0; i < 420; i++) { const v = 170 + 85 * r() | 0; g.fillStyle = `rgba(${v},${v},${v},.35)`; g.fillRect(r() * w, r() * h, 1 + 2 * r(), 1 + 2 * r()); } g.strokeStyle = 'rgba(96,88,76,.75)'; g.lineWidth = 1.6; g.strokeRect(.8, .8, w - 1.6, h - 1.6); g.beginPath(); g.moveTo(0, h / 2); g.lineTo(w, h / 2); g.moveTo(w / 2, 0); g.lineTo(w / 2, h / 2); g.moveTo(w / 4, h / 2); g.lineTo(w / 4, h); g.moveTo(w * .75, h / 2); g.lineTo(w * .75, h); g.stroke(); });
  put('plank', (w, h) => { g.fillStyle = '#e8e2d8'; g.fillRect(0, 0, w, h); for (let i = 0; i < 60; i++) { g.strokeStyle = `rgba(${r() > .4 ? '96,74,52' : '255,250,236'},${.06 + .16 * r()})`; g.lineWidth = .6 + 1.5 * r(); const y = r() * h; g.beginPath(); g.moveTo(0, y); g.bezierCurveTo(w * .3, y + 5 * (r() - .5), w * .6, y + 5 * (r() - .5), w, y); g.stroke(); } g.fillStyle = 'rgba(46,34,22,.8)'; for (let i = 0; i <= 4; i++) g.fillRect(0, i * h / 4 - .8, w, 1.6); });
  put('bark', (w, h) => { g.fillStyle = '#c4bcae'; g.fillRect(0, 0, w, h); g.lineCap = 'round'; for (let i = 0; i < 230; i++) { const v = r() > .55 ? 235 : 70 + 60 * r() | 0; g.strokeStyle = `rgba(${v},${v * .93 | 0},${v * .85 | 0},${.12 + .25 * r()})`; g.lineWidth = .6 + 1.8 * r(); const x = r() * w, y = r() * h, l = 4 + 18 * r(); g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + 4 * (r() - .5), y + l / 2, x + 3 * (r() - .5), y + l); g.stroke(); } });
  g.fillStyle = '#fff'; g.fillRect(...CELL.white.slice(0, 2), 256, 16); SIGNS.forEach((t, i) => { const [x, y, a, b] = signCell(i); g.fillStyle = '#2f4a38'; g.fillRect(x, y, a - x, b - y); g.fillStyle = '#fff'; g.font = '600 16px "Pretendard Variable",Pretendard,"Noto Sans KR",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t, (x + a) / 2, (y + b) / 2 + 1, a - x - 10); });
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t;
}
// eyes of the visitors: rounds on the ground floor, x and z
export const ROUND = [[-11.8, 5], [-8.6, 5.8], [-4, 4.6], [2.6, 4.5], [7, 4], [12, 3.9], [18, 4], [18.6, -1], [18.2, -7.6], [14.8, -8.1], [11, -8.4], [7, -8.1], [2.6, -8.4], [-3, -7.6], [-8.4, -6], [-9.2, -1], [-9.4, 3]];
const LOBBY = [[-15.6, 4.4], [-16.6, 8], [-17.4, 1], [-17, -6], [-17.6, -10.6], [-21.8, -8.6], [-22.6, -2], [-22.4, 4.4]];
/** butterflies commonly seen in the parks of Seoul (an estimate for this garden): name, wing colour, edge, half span */
export const KINDS = [['배추흰나비', [.95, .95, .90], [.40, .40, .38], .028], ['호랑나비', [.93, .82, .40], [.12, .11, .10], .045], ['노랑나비', [.94, .86, .32], [.32, .25, .14], .026], ['암끝검은표범나비', [.90, .52, .18], [.20, .16, .22], .036]];

export async function create(ctx) {
  const { G, tr, say } = ctx, P0 = world(HOUSE, PORCH[0] - 3.4, PORCH[1]), P1 = world(GARDEN, GATE[0] - 1, GATE[1]), out = atan2(P0[0] - HOUSE.x, P0[1] - HOUSE.z);
  const ui = await import('../interact/indoor-ui.js');
  if (ctx.signal?.aborted) return { dispose() {} };
  let cur = null, busy = null, panel = null, css = null, dead = false, closeTimer;
  const waits = new Map();
  // 생성기가 대기 중이면 타이머와 함께 풀어 다음 단계에서 방문을 다시 확인한다.
  function wait(ms) {
    return new Promise(done => {
      const id = setTimeout(() => { waits.delete(id); done(); }, ms);
      waits.set(id, done);
    });
  }
  function cancel() {
    busy = null;
    for (const [id, done] of waits) { clearTimeout(id); done(); }
    waits.clear(); clearTimeout(closeTimer); fade.style.opacity = 0;
  }
  const live = c => c && cur === c && !dead && c.valid() && c.s.home === c.home && c.s.seat === control &&
    c.s.mode === 'walk' && hypot(c.s.pos.x - c.px, c.s.pos.y - c.py, c.s.pos.z - c.pz) <= 3;
  function nearby(d, r, run) {
    const valid = visitor(ctx);
    return () => {
      if (dead || cur || busy || !valid() || !ctx.foot) return;
      const p = ctx.st.pos;
      if (hypot(p.x - d.x, p.z - d.z) < r) return run();
    };
  }
  const door = { x: P0[0], z: P0[1] }, gate = { x: P1[0], z: P1[1] };
  const wd = () => { const g = G()?.weekday; return Number.isInteger(g) ? g : new Date(Date.now() + 324e5).getUTCDay(); }, st0 = () => state(ctx.hour, ctx.month, wd());
  const npc = () => { const g = G(); return typeof g.npc === 'function' ? g.npc() : g.npc; }, rec = () => ctx.save('insecthouse'), once = (k, n, why) => { const r = rec(); if (r[k]) return false; r[k] = 1; ctx.keep(); ctx.xp(n, why); return true; };

  // ---- meshes
  async function build(valid) {
    const T = ctx.THREE, it = model({ low: ctx.low }); let r, t0 = performance.now(); do { r = it.next(); if (performance.now() - t0 > 10) { await wait(0); if (!valid()) return null; t0 = performance.now(); } } while (!r.done);
    const m = r.value, S = m.S, g = new T.BufferGeometry(), n = S.pos.length / 3, pos = new T.BufferAttribute(new Float32Array(S.pos), 3), colour = new T.BufferAttribute(new Uint8Array(n * 4), 4, true);
    g.setAttribute('position', pos); g.setAttribute('color', colour); g.setAttribute('uv', new T.BufferAttribute(new Float32Array(m.uv), 2)); g.setIndex(new T.BufferAttribute(new Uint32Array(S.idx), 1));
    const solid = new T.Mesh(g, new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide, map: picture(T), alphaTest: .4 })); solid.name = 'insecthouse-room'; solid.frustumCulled = false;
    const gg = new T.BufferGeometry(), gn = m.G.length / 3, gc = new T.BufferAttribute(new Uint8Array(gn * 4), 4, true); for (let i = 0; i < gn; i++) { for (let k = 0; k < 3; k++) gc.array[i * 4 + k] = m.Gc[i * 4 + k] ** 2.2 * 255; gc.array[i * 4 + 3] = m.Gc[i * 4 + 3] * 255; } gg.setAttribute('position', new T.BufferAttribute(new Float32Array(m.G), 3)); gg.setAttribute('color', gc);
    const glass = new T.Mesh(gg, new T.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: T.DoubleSide })); glass.name = 'insecthouse-glass'; glass.frustumCulled = false; glass.renderOrder = 3;
    const rest = {}; for (const k in m.parts) if (k !== 'water') { const [a, b] = m.parts[k]; rest[k] = { a, b, p: pos.array.slice(a * 3, b * 3) }; }
    return { m, solid, glass, pos, colour, gc, base: new Float32Array(S.col), light: new Float32Array(m.lights), rest, gcA: m.Gc };
  }
  function paint(B, tod) { const [d, l] = LIGHT[tod] || LIGHT.noon, a = B.colour.array, top = 1.6; for (let i = 0, n = a.length / 4; i < n; i++) { const u = B.light[i * 2], v = B.light[i * 2 + 1]; for (let k = 0; k < 3; k++) a[i * 4 + k] = min(255, B.base[i * 3 + k] * (u * d[k] + v * l[k]) / top * 255); a[i * 4 + 3] = 255; } B.colour.needsUpdate = true; B.solid.material.color.setScalar(top); B.glass.material.color.setScalar(tod === 'night' ? .3 : tod === 'sunset' ? .75 : 1); B.tod = tod; }
  /** carries one part to its place: turn about x (pitch), then z (roll), then y (yaw). bend: a swimming body. size 0 hides it */
  function put(B, k, x, y, z, yaw, pitch = 0, rollA = 0, bend = 0, ph = 0, size = 1) {
    const q = B.rest[k], p = B.pos.array, cy = cos(yaw), sy = sin(yaw), cp = cos(pitch), sp = sin(pitch), cr = cos(rollA), sr = sin(rollA); for (let i = 0, o = q.a * 3; i < q.p.length; i += 3, o += 3) { let X = q.p[i] * size, Y = q.p[i + 1] * size, Z = q.p[i + 2] * size; if (bend) X += bend * sin(ph + Z * 9) * (.35 - Z); const Y1 = Y * cp - Z * sp, Z1 = Y * sp + Z * cp, X1_ = X * cr - Y1 * sr, Y2 = X * sr + Y1 * cr; p[o] = x + cy * X1_ + sy * Z1; p[o + 1] = y + Y2; p[o + 2] = z - sy * X1_ + cy * Z1; }
    B.pos.addUpdateRange?.(q.a * 3, q.p.length);
  }
  const topOf = () => LOG.h - .035 + LOG.r;
  function beetle(B, k, x, y, z, yaw, pitch, walk, rollA = 0) { put(B, k, x, y + (pitch < 0 ? .012 * -pitch * 2.5 : 0), z, yaw, pitch, rollA); for (const e of [0, 1]) put(B, k + e, x + sin(yaw) * .003 * sin(walk + e * PI), y + max(0, sin(walk + e * PI)) * .002, z + cos(yaw) * .003 * sin(walk + e * PI), yaw + .1 * sin(walk + e * PI), pitch * .55, rollA); }
  function animate(c, dt) {
    const B = c.B; B.pos.clearUpdateRanges?.(); const t = c.t;
    if (hypot(c.x - 18, c.z - 9) < 22) { const q = c.tor, s = sin(q.yaw), k = cos(q.yaw), gait = q.v > .02 ? 1 : 0, sway = .012 * sin(q.ph) * gait; put(B, 'shell', q.x, .055 + abs(sway), q.z, q.yaw, 0, sway * 2.2); const h = .2 + .13 * q.neck; put(B, 'head', q.x + s * h, .15 + .02 * q.neck + .012 * sin(t * 1.3) + (q.at ? .02 * sin(q.eat * 4.2) : 0), q.z + k * h, q.yaw + .2 * sin(t * .4) * (q.at ? .2 : 1), -q.pitch * .6); for (let i = 0; i < 4; i++) { const e = i % 2 ? 1 : -1, f = i < 2, a = q.ph + (i === 0 || i === 3 ? 0 : PI), lx = e * .165, lz = (f ? .185 : -.2) + .035 * sin(a) * gait; put(B, 'leg' + i, q.x + k * lx + s * lz, .125 + .022 * max(0, cos(a)) * gait, q.z - s * lx + k * lz, q.yaw + e * (f ? .5 : 2.6), .18 * sin(a) * gait); } }
    // the leaf in the hand grows shorter with each bite
    const L = c.leaf; if (L || c.leafOn) { c.leafOn = !!L; L ? put(B, 'green', c.hand.x - c.O.x, c.hand.y - c.O.y, c.hand.z - c.O.z, L.yaw, .15, 0, 0, 0, max(.05, 1 - c.tor.bites * .22)) : put(B, 'green', 0, -5, 0, 0); }
    if (hypot(c.x - POND.x, c.z - POND.z) < 15) { for (let i = 0; i < c.fish.length; i++) { const f = c.fish[i]; put(B, 'fish' + i, f.x, f.y - .02 * (i % 2), f.z, f.yaw, c.call && f.v < .3 ? -.22 : 0, 0, .10 + .12 * min(1, f.v), -f.ph); }
      if ((c.wt = (c.wt || 0) + dt) > .06) { c.wt = 0; const [a, b] = B.m.parts.water, A = B.gc.array, p = B.m.G; for (let i = a; i < b; i++) { const x = p[i * 3], z = p[i * 3 + 2]; let w = .30 + .07 * sin(x * 1.7 + t * .8) * sin(z * 2.1 - t * .6); if (c.call) w += .10 * exp(-((x - c.call.x) ** 2 + (z - c.call.z) ** 2) / 1.6) * sin(t * 7); A[i * 4 + 3] = clamp(w, .1, .55) * 255; } B.gc.clearUpdateRanges?.(); B.gc.addUpdateRange?.(a * 4, (b - a) * 4); B.gc.needsUpdate = true; } }
    if (c.x < PART + 2) for (let i = 0; i < 6; i++) { const a = t * (.22 + .05 * (i % 3)) * (i % 2 ? 1 : -1) + i * 1.05, x = -18.4 + cos(a) * 2.5, z = -12.55 + sin(a) * .42; put(B, 'small' + i, x, 1.12 + .11 * (i % 5) + .03 * sin(t + i), z, atan2(-sin(a) * 2.5, cos(a) * .42) + (i % 2 ? 0 : PI), 0, 0, .12, -t * 9 - i, 1.7); }
    if (hypot(c.x - LOG.x, c.z - LOG.z) < 7 || c.bug) beetles(c, t);
    B.pos.needsUpdate = true;
    if (t > c.snd) { c.snd = t + 5 + 4 * Math.random(); if (hypot(c.x - POND.x, c.z - POND.z) < 9) ctx.cue('puddle', .05); }
  }
  function beetles(c, t) {
    const B = c.B, y = topOf() + .001, b = c.bug; if (b && b.kind === 'hand') { const q = c.hand, u = min(1, b.t / 6.5), a = b.yaw + 1.2 - u * 2.4; beetle(B, 'mine', q.x - c.O.x + sin(a) * (-.035 + .07 * u), q.y - c.O.y + .012, q.z - c.O.z + cos(a) * (-.035 + .07 * u), a, 0, t * 9); beetle(B, 'rival', LOG.x - .2, y, LOG.z, -PI / 2, 0, 0); return; }
    if (!b) { const w = sin(t * .35); beetle(B, 'mine', LOG.x - .16 + .03 * w, y, LOG.z, PI / 2 + .3 * sin(t * .5), 0, t * (abs(cos(t * .35)) > .5 ? 6 : 0)); beetle(B, 'rival', LOG.x + .30 + .02 * sin(t * .27 + 1), y, LOG.z + .012, PI / 2 + .25 * sin(t * .3), 0, 0); return; }
    const o = b.bout, m = LOG.x + o.p * .40, up = o.up ? min(1, (b.upT || 0) / .16) : 0, jab = o.hit > 0 ? sin(o.hit / .25 * PI) : 0, slip = o.slip > 0 ? sin(o.slip / .35 * PI) : 0; if (o.over && b.end > .1) { const f = b.end - .1, side = o.over, win = side > 0 ? 'mine' : 'rival', lose = side > 0 ? 'rival' : 'mine', e = LOG.x + side * .4; beetle(B, win, e - side * .052, y, LOG.z, side * PI / 2, -.35 * max(0, sin(b.end * 3)), 0); const fall = min(1, f / .42); beetle(B, lose, e + side * (.054 + .05 * fall), y - .148 * fall * fall, LOG.z + .175 * fall, -side * PI / 2, -2.4 * fall, t * 16); return; } // it lands on its back on the board and kicks
    beetle(B, 'mine', m - .052 + .012 * jab - .008 * slip, y, LOG.z, PI / 2, .10 + -.22 * jab, o.hit > 0 || o.slip > 0 ? t * 26 : t * 5); beetle(B, 'rival', m + .054 + .012 * jab, y, LOG.z + .001 * sin(t * 40) * (o.up ? 1 : 0), -PI / 2, -.62 * up + .06, o.up ? t * 22 : t * 4);
  }

  // ---- visitors
  function people(c, N) {
    if (!N?.citizens?.length || !N.pool) return; const pool = (N.pool(c.O.x, c.O.z) || N.citizens || []).filter(p => p?.uuid), used = new Set([N.life?.n?.uuid]), outL = [], num = ctx.low ? 3 : 7, pick = old => { for (let k = 0; k < 40; k++) { const p = pool[floor(Math.random() * pool.length)]; if (p && !used.has(p.uuid) && (+p.age || 30) > (old || 8)) { used.add(p.uuid); return p; } } return null; };
    for (let i = 0; i < num; i++) { const p = pick(); if (!p) break; const q = { npc: p, guestScene: c.scene, inside: true, guestLow: ctx.low, id: p.uuid, x: 0, y: c.O.y, z: 0, yaw: 0, mode: 'stand', p: Math.random() }, R = i % 4 === 3 ? LOBBY : ROUND, w = { q, P: i % 2 ? [...R].reverse() : R, k: floor(Math.random() * R.length), v: .55 + .35 * Math.random(), hold: 2 + Math.random() * 8, yaw: Math.random() * 6 }; [w.x, w.z] = w.P[w.k]; c.crew.push(w); outL.push(q); }
    const s = pick(20); if (s) outL.push({ npc: s, guestScene: c.scene, inside: true, guestLow: ctx.low, duty: 'clerk', col: 0x4d7a4e, id: s.uuid, x: c.O.x + LOG.x - 1.5, y: c.O.y, z: c.O.z + LOG.z - .5, yaw: .8, mode: 'stand', p: 0 }); // the keeper beside the log
    c.npc = N; c.guests = outL; N.guests = outL; N.guestOnly = true;
  }
  function stepPeople(c, dt) { for (const w of c.crew) { const q = w.q; if (q.held) continue; if (w.hold > 0) { w.hold -= dt; q.mode = 'stand'; } else { const p = w.P[w.k], dx = p[0] - w.x, dz = p[1] - w.z, d = hypot(dx, dz), me = c.y < 1 ? hypot(c.x - w.x - dx / (d || 1) * .5, c.z - w.z - dz / (d || 1) * .5) : 9; if (d < .25) { w.k = (w.k + 1) % w.P.length; if (Math.random() < .4) w.hold = 3 + Math.random() * 9; } else if (me < .55) q.mode = 'stand'; else { w.x += dx / d * w.v * dt; w.z += dz / d * w.v * dt; w.yaw += wrap(atan2(dx, dz) - w.yaw) * min(1, dt * 5); q.mode = 'walk'; } } q.x = c.O.x + w.x; q.z = c.O.z + w.z; q.yaw = w.yaw; } }

  // ---- walking: walking.js calls this every frame and leaves the walker alone while it answers true
  function control(dt) {
    const c = cur;
    if (!live(c)) { if (c) leave(true); return false; }
    const { g, s } = c;
    dt = min(dt || 1 / 60, .1); c.t += dt; const k = g.keys, mv = g.mobile?.axes?.(); let f = (k.has('KeyW') || k.has('ArrowUp') ? 1 : 0) - (k.has('KeyS') || k.has('ArrowDown') ? 1 : 0), e = (k.has('KeyD') || k.has('ArrowRight') ? 1 : 0) - (k.has('KeyA') || k.has('ArrowLeft') ? 1 : 0); if (mv && (abs(mv[0]) > .15 || abs(mv[1]) > .15)) { e = mv[0]; f = -mv[1]; }
    const go = !!(f || e), fresh = go && !c.went; c.went = go; let vx = 0, vz = 0;
    if (c.photo) { if ((c.photo.t += dt) > c.photo.end || fresh && c.photo.t > .5) endPhoto(c); }
    else if (c.bug) bug(c, dt, f, e, fresh);
    else if (c.leaf) feed(c, dt, go);
    else if (go) {
      const v = (k.has('ShiftLeft') || k.has('ShiftRight') ? 3.8 : 2.1), a = s.camYaw + PI - atan2(e, f), n = max(1, Math.ceil(v * dt / .08)), x0 = c.x, z0 = c.z; for (let i = 0; i < n; i++) { const nx = c.x + sin(a) * v * dt / n, nz = c.z + cos(a) * v * dt / n; let h = step(nx, c.z, c.y); if (h !== null) { c.x = nx; c.y = h; } h = step(c.x, nz, c.y); if (h !== null) { c.z = nz; c.y = h; } }
      vx = (c.x - x0) / dt; vz = (c.z - z0) / dt; c.yaw += wrap(a - c.yaw) * min(1, dt * 12); c.still = 0; if (c.y > UP - .1 && !c.seen) { c.seen = 1; c.home.room = c.rooms[1]; } else if (c.y < 2 && c.seen) { c.seen = 0; c.home.room = c.rooms[0]; }
    } else c.still += dt;
    // carp come to whoever stands still at the water
    const q = c.still > 1.2 && c.y < 2 && !c.leaf && !c.bug ? callAt(c.x, c.z, c.yaw) : null; if (q && !c.call) { c.call = q; c.callT = 0; } else if (!q) c.call = null; if (c.call && (c.callT += dt) > 3 && !c.carpSaid) { c.carpSaid = 1; ctx.cue('puddle', .2); say('잉어들이 발소리를 알아듣고 모여들었어요. 입을 뻐끔거려요'); once('carp', 10, '연못 잉어와 눈 맞추기'); }
    if (hypot(c.x - 18, c.z - 9) < 22) { const bite = tortoiseStep(c.tor, dt, c.leaf ? c.leaf : null); if (bite && c.leaf) munch(c); } if (hypot(c.x - POND.x, c.z - POND.z) < 15) carpStep(c.fish, dt, c.call);
    g.velVec?.set(vx, 0, vz); place(c); stepPeople(c, dt); clock(c, dt); return true;
  }
  const HAND = { do: 'use_at', side: 'R', still: true, arg: { k: 1, palm: [0, 1, .15], fingers: [0, .05, 1], hand: 'cup' }, at: null }, POSE = { do: 'wave', side: 'R', sit: .5 }, GRIP = { do: 'use_at', side: 'R', still: true, arg: { k: 1, palm: [-.7, -.5, 0], hand: 'pinch' }, at: null };
  control.walks = () => !!cur && !cur.photo && !cur.bug && !cur.leaf; // npc/room-reacts.js
  Object.defineProperties(control, { indoors: { get: () => !!cur }, focusY: { get: () => 1.5 }, doing: { get() { const c = cur; if (!c) return null; if (c.photo) return POSE; if (c.leaf || c.bug?.kind === 'hand') { const d = c.leaf ? GRIP : HAND; d.at = c.at; d.arg.k = min(1, (c.reach || 0) / .5); return d; } return null; } } });
  function place(c) { const s = ctx.st; s.pos.set(c.O.x + c.x, c.O.y + c.y, c.O.z + c.z); c.px = s.pos.x; c.py = s.pos.y; c.pz = s.pos.z; s.yaw = c.yaw; s.vy = 0; s.onGround = true; }

  // ---- beetles
  const swing = (c, x, z, yaw) => { c.x = x; c.z = z; c.yaw = yaw; c.y = 0; place(c); };
  function look(c) { const s = ctx.st; return { yaw: s.camYaw, pitch: s.camPitch }; }
  function match(c) { c.bug = { kind: 'bout', bout: newBout(1 + floor(Math.random() * 1e6)), end: 0, cam: look(c), k: 0 }; swing(c, LOG.x - .1, LOG.z + .72, PI); say('상대가 앞몸을 번쩍 들 때 미세요 (E 또는 앞으로). 버틸 때 밀면 미끄러져요'); ctx.cue('switch', .25); }
  function lift(c) { c.bug = { kind: 'hand', t: 0, yaw: PI + .3, cam: look(c), k: 0 }; swing(c, LOG.x - .1, LOG.z + .72, PI); c.reach = 0; handAt(c, .30, 1.10, .12); say('장수풍뎅이가 손바닥으로 올라와요. 발톱이 갈고리 같아서 조금 따끔해요'); }
  /** the open hand: ahead metres before the body, height, to the right */
  function handAt(c, ahead, h, right) { const s = sin(c.yaw), k = cos(c.yaw); c.hand.set(c.O.x + c.x + s * ahead - k * right, c.O.y + c.y + h, c.O.z + c.z + k * ahead + s * right); c.at = { point: c.hand }; }
  function push(c) { const b = c.bug; if (!b || b.kind !== 'bout' || b.bout.over || b.k < .8) return; const ok = shove(b.bout); if (b.bout.wait < .27) return; ctx.cue(ok ? 'kiosk_tap' : 'switch', ok ? .4 : .15); }
  function bug(c, dt, f, e, fresh) {
    const b = c.bug; b.k = min(1, b.k + dt * 1.8); if (b.kind === 'hand') { b.t += dt; c.reach = b.t < 6.4 ? min(.5, c.reach + dt) : c.reach - dt; if (b.t > 7 || fresh && b.t > .6) { if (b.t > 3) once('lift', 15, '장수풍뎅이를 손에 올려 봄'); done(c); } return; }
    const o = b.bout; if (b.k < .8) return; if (fresh && f > 0) push(c); else if (fresh && !b.end) { done(c); say('두 마리를 떼어 놓았어요'); return; }
    if (o.over) { if (!b.end) { ctx.cue(o.over > 0 ? 'ripple_chime' : 'hit_pole', o.over > 0 ? .5 : .12); if (o.over > 0) { const r = rec(), t = round(o.t * 10) / 10, best = !r.best || t < r.best; r.wins = (r.wins || 0) + 1; if (best) r.best = t; ctx.keep(); say(best && r.wins > 1 ? '{t}초 만에 밀어냈어요. 새 기록이에요!' : '{t}초 만에 상대를 통나무 밖으로 밀어냈어요!', { t }); if (r.wins === 1) ctx.xp(25, '장수풍뎅이 씨름에서 이김'); } else say('밀려났어요. 상대가 몸을 들 때까지 참았다가 미세요'); } if ((b.end += dt) > 3) done(c); return; }
    boutStep(o, dt); b.upT = o.up ? (b.upT || 0) + dt : 0; if (o.up && !b.was) ctx.cue('switch', .1); b.was = o.up;
  }
  function done(c) { const s = ctx.st; if (!c.bug) return; s.camYaw = c.bug.cam.yaw; s.camPitch = c.bug.cam.pitch; c.bug = null; c.reach = 0; c.cr = undefined; c.went = true; }

  // ---- tortoise
  function offer(c) { const west = c.x < PEN.x0 + .1; c.yaw = west ? PI / 2 : 0; c.tor.eat = 0; c.tor.bites = 0; c.reach = 0; handAt(c, .62, .62, .1); const x = c.hand.x - c.O.x, z = c.hand.z - c.O.z; ctx.st.camYaw = c.yaw + (west ? .95 : -.95); ctx.st.camPitch = .3; // seen from the side of the tortoise
    c.leaf = { x: max(PEN.x0 + .32, x), z: max(PEN.z0 + .3, z), yaw: c.yaw, t: 0 }; if (west) c.hand.x = c.O.x + c.leaf.x; else c.hand.z = c.O.z + c.leaf.z; c.hand.y = c.O.y + .30; c.at = { point: c.hand }; say('사육사가 건넨 잎을 내밀었어요. 거북이가 냄새를 맡고 천천히 걸어와요'); }
  function munch(c) { ctx.cue('step_land', .1); if (c.tor.bites === 1) say('아삭! 설가타육지거북이 잎을 베어 물었어요'); if (c.tor.bites >= 4) { say('잎을 다 먹었어요. 아프리카 사바나에서 온 거북이라 풀을 가장 좋아해요'); once('fed', 20, '설가타육지거북에게 잎 먹이기'); c.leaf = null; c.reach = 0; c.tor.goal = null; c.tor.rest = 5; } }
  function feed(c, dt, go) { c.leaf.t += dt; c.reach = min(.5, c.reach + dt); if (go && c.leaf.t > .5 || c.leaf.t > 60) { c.leaf = null; c.reach = 0; c.tor.rest = 3; } }

  // ---- picture on the chair, second storey
  const flash = document.createElement('div'); flash.style.cssText = 'position:fixed;inset:0;background:#fff;opacity:0;pointer-events:none;z-index:30;transition:opacity .35s'; const fade = document.createElement('div'); fade.style.cssText = 'position:fixed;inset:0;background:#0b0d10;opacity:0;pointer-events:none;z-index:60;transition:opacity .3s';
  function photo(c, i) { if (c.photo) return; const q = CHAIRS[i], s = ctx.st; c.photo = { t: 0, end: 5.4, i, x: c.x, z: c.z, cam: look(c) }; c.x = q.x - .08; c.z = q.z; c.y = UP; c.yaw = -PI / 2; place(c); c.shutter = setTimeout(() => { if (!live(c) || !c.photo) return; ctx.cue('shutter', .6); flash.style.opacity = .9; c.flashing = setTimeout(() => { flash.style.opacity = 0; }, 90); const v = rec(); v.photos = (v.photos || 0) + 1; ctx.keep(); if (v.photos === 1) ctx.xp(15, '온실 2층 의자에서 기념사진'); say('사진 {n}장째를 찍었어요', { n: v.photos }); }, 2400); }
  function endPhoto(c) { clearTimeout(c.shutter); clearTimeout(c.flashing); const p = c.photo; ctx.st.camYaw = p.cam.yaw; ctx.st.camPitch = p.cam.pitch; c.x = p.x; c.z = p.z; c.photo = null; c.cr = undefined; flash.style.opacity = 0; }
  function clock(c, dt) { if ((c.ht = (c.ht || 0) - dt) > 0) return; c.ht = 2; const t = hours(ctx.month, wd()), h = ctx.hour; if (!t || h >= t[1] || h < t[0]) { say('관람 시간이 끝나서 밖으로 나왔어요'); leave(); return; } if (h > t[1] - 1 / 6 && !c.told) { c.told = 1; say('곧 문을 닫아요. 천천히 나가 주세요'); } const tod = G().env?.tod || 'noon'; if (c.B.tod !== tod) dress(c, tod); }
  function dress(c, tod) { paint(c.B, tod); c.scene.background.set(SKY[tod] ?? SKY.noon); c.scene.fog?.color.set(tod === 'night' ? 0x10181a : tod === 'sunset' ? 0xc79a78 : 0xc4d6c8); const day = tod === 'night' ? .25 : tod === 'sunset' ? .7 : 1; c.hemi.intensity = 1.1 + 1.1 * day; c.sun.intensity = .3 + 1.1 * day; }

  // ---- camera: behind the walker, kept out of walls, beds and columns; near the log when beetles are out
  const V = {};
  function frame(c, cam, person) {
    const s = ctx.st, T = ctx.THREE, d = V.d ||= new T.Vector3(), p = V.p ||= new T.Vector3(), q = V.q ||= new T.Vector3(), O = c.O, own = !!G().cj?.fp && !c.photo && !c.bug, b = c.bug; let vis = true;
    if (b) { const k = b.k * b.k * (3 - 2 * b.k), near = .012; if (cam.near !== near) { cam.near = near; cam.updateProjectionMatrix(); } if (b.kind === 'hand') { p.copy(c.hand); d.set(sin(c.yaw) * .34 - cos(c.yaw) * .26, .26, cos(c.yaw) * .34 + sin(c.yaw) * .26); cam.position.copy(p).addScaledVector(d, 1.25 - .35 * k); q.copy(p); q.y += .012; cam.lookAt(q); }
      else { const m = LOG.x + b.bout.p * .3, over = b.end ? min(1, b.end) : 0; q.set(m + b.bout.over * .12 * over, topOf() + .005 - .03 * over, LOG.z).add(O); cam.position.set(O.x + m - .05 + .25 * (1 - k), O.y + topOf() + .125 + .3 * (1 - k), O.z + LOG.z + .33 + .5 * (1 - k)); cam.lookAt(q); vis = false; } }
    else {
      p.set(c.x, c.y + 1.5, c.z); const cp = cos(s.camPitch); d.set(sin(s.camYaw) * cp, sin(s.camPitch), cos(s.camYaw) * cp); if (c.photo) { const k = min(1, c.photo.t / 1.4), e = k * k * (3 - 2 * k); d.set(-1, .06 + .2 * (1 - e), .22 * (1 - e) - .06).normalize(); p.y += -.35 + .3 * (1 - e); }
      if (own) { p.y = c.y + 1.6; cam.position.copy(p).add(O); q.copy(cam.position).sub(d); cam.lookAt(q); vis = false; }
      else { const want = c.photo ? 3.9 : c.leaf ? min(s.camDist, 2.7) : min(s.camDist, 6); if (c.leaf) p.y -= .35; let r = c.photo ? 4.2 : .3; while (r < want && open(p.x + d.x * r, p.y + d.y * r, p.z + d.z * r)) r += .08; r = max(.35, min(want, r - .12)); c.cr = r < (c.cr ?? r) ? r : (c.cr ?? r) + (r - (c.cr ?? r)) * .12; cam.position.copy(p).addScaledVector(d, c.cr).add(O); q.copy(p).add(O); cam.lookAt(q); vis = c.cr > .5; } if (cam.near !== .06) { cam.near = .06; cam.updateProjectionMatrix(); }
    }
    cam.updateMatrixWorld(); if (person) { person.position.set(O.x + c.x, O.y + c.y, O.z + c.z); person.rotation.set(0, c.yaw, 0); if (c.photo) { const av = typeof G().avatar === 'function' ? G().avatar() : G().avatar; av?.sit?.(.5); } person.visible = vis; }
  }
  /** E key inside: called through st.home by the interaction module */
  function inner(o) {
    const c = cur; if (!live(c)) return; const at = (x, z) => hypot(c.x - x, c.z - z), add = (d, r, icon, label, run) => o.push({ kind: 'sight', d, r, icon, label: tr(label), run: () => live(c) && run() }); if (c.photo) return;
    if (c.bug) { if (c.bug.kind === 'bout' && !c.bug.bout.over) add(0, 1, '🪲', '지금 밀기', () => push(c)); else if (c.bug.kind === 'hand') add(0, 1, '🪵', '통나무에 내려 주기', () => { if (c.bug.t > 3) once('lift', 15, '장수풍뎅이를 손에 올려 봄'); done(c); }); return; }
    if (c.leaf) { add(0, 1, '🌿', '잎 거두기', () => { c.leaf = null; c.reach = 0; c.tor.rest = 3; }); return; }
    if (c.y > UP - .1) { CHAIRS.forEach((q, i) => { const d = at(q.x - .8, q.z); if (d < 1.3) add(d, 1.3, '📸', '의자에 앉아 사진 찍기', () => photo(c, i)); }); return; } if (c.y > .3) return;
    let d = at(...DOOR); if (d < 2.6) add(d, 2.6, '🚪', '밖으로 나가기', () => leave());
    d = hypot(max(0, abs(c.x - LOG.x) - .7), max(0, abs(c.z - LOG.z) - .25)); if (d < 1) { add(d, 1, '🪲', '장수풍뎅이 씨름 붙이기', () => match(c)); add(d + .05, 1, '✋', '장수풍뎅이 손에 올리기', () => lift(c)); }
    d = c.x < PEN.x0 ? max(PEN.x0 - c.x, PEN.z0 + .4 - c.z) : c.z < PEN.z0 ? PEN.z0 - c.z : 9; if (d < .95 && c.x < X1 - 1 && c.z < D - 1.2) add(d, .95, '🐢', '거북이에게 잎 내밀기', () => offer(c));
  }
  // floor plan of the minimap (public/ui/indoor-map.js)
  function plans(O) { const box = s => [s.x - s.a, s.z - s.b, s.x + s.a, s.z + s.b], mk = up => ({ O, act: null, built: { ext: up ? [DECK - 7, DECK, -D, D] : [X0, X1, -D, D], walls: [[X0, -D, X1, -D + .2], [X0, D - .2, X1, D], [X0, -D, X0 + .2, D], [X1 - .2, -D, X1, D]], solid: [...SOLIDS.filter(s => (s.y0 > 2) === up).map(box), ...(up ? [] : [[STAIR.x0, STAIR.z0, STAIR.x1, STAIR.z1]])], spots: up ? [{ id: 'door', x: STAIR.x0 - .6, z: STAIR.z0 + .9 }] : [{ id: 'door', x: DOOR[0], z: DOOR[1] - 1 }] } }); return [mk(false), mk(true)]; }
  function draw() { panel ||= make(); panel.draw(['🌿', tr('서울숲 곤충식물원')], [['x', tr('밖으로 나가기'), () => leave()]]); }
  function make() { css = document.createElement('style'); css.textContent = 'body.ih-in #ih-ui{display:flex}body.ih-in #hm-ui{display:none!important}'; document.head.append(css); return ui.indoorUi({ cls: 'hm-in', id: 'ih-ui', active: () => !!live(cur), isBusy: () => false, toast: m => G().toast?.(m), noOut: tr('밖으로 나가면 쓸 수 있어요') }); }

  async function enter() {
    if (dead || cur || busy || ctx.signal?.aborted) return;
    const s = ctx.st, g = G(), R = g.renderer;
    if (st0() !== 'open' || !R || !ctx.foot) return;
    cancel();
    const request = busy = {}, valid = visitor(ctx);
    const from = { x: s.pos.x, y: s.pos.y, z: s.pos.z }, T = ctx.THREE;
    let prepared;
    try {
      document.body.append(fade, flash); fade.style.opacity = 1; ctx.cue('door_open', .4);
      const here = () => busy === request && valid() && ctx.foot && !s.home && st0() === 'open' &&
        hypot(s.pos.x - from.x, s.pos.y - from.y, s.pos.z - from.z) <= 5;
      const [B] = await Promise.all([build(here), wait(320)]);
      prepared = B;
      if (!B || !here()) return;
      const O = new T.Vector3(HOUSE.x, g.heightAt(HOUSE.x, HOUSE.z), HOUSE.z), scene = new T.Scene(); scene.background = new T.Color(SKY.noon); const Fog = g.scene.fog?.constructor; scene.fog = Fog ? new Fog(0xc4d6c8, 5, 90) : null; // damp air
      const hemi = new T.HemisphereLight(0xeff7ee, 0xa9b08c, 2.2), sun = new T.DirectionalLight(0xfff4e0, 1.4); sun.position.set(O.x + 8, O.y + 40, O.z + 14); sun.target.position.copy(O); B.solid.position.copy(O); B.glass.position.copy(O); scene.add(hemi, sun, sun.target, B.solid, B.glass);
      if (!await roomShaders(R, scene, g.camera, { guests: [g.getPerson?.()], quit: () => !here(), name: '서울숲 곤충식물원' }) || !here()) return;
      const c = cur = { g, s, R, valid, camera: g.camera, B, O, scene, hemi, sun, from, x: DOOR[0], y: 0, z: D - 1.5, yaw: PI, t: 0, snd: 3, still: 0, tor: newTortoise(), fish: newCarp(B.m.FISH), hand: new T.Vector3(), at: null, bug: null, leaf: null, photo: null, call: null, crew: [], guests: null, meshes: [], px: 0, pz: 0, back: { camPitch: s.camPitch, camDist: s.camDist, near: g.camera.near }, rooms: plans(O) };
      prepared = null;
      dress(c, g.env?.tod || 'noon'); put(B, 'green', 0, -5, 0, 0); place(c); s.camYaw = .25; s.camPitch = .12; s.camDist = 3.8; c.home = { active: true, room: c.rooms[0], near: o => { if (cur === c) inner(o); }, exit: stay => { if (cur === c) leave(stay); } }; s.home = c.home; s.seat = control; g.velVec?.set(0, 0, 0);
      c.company = openPlace({ id: roomId('sight', 'insecthouse', O.x, O.z), scene, o: O, at: { x: O.x, z: O.z } });
      const load = npc() || (!/[?&]npc=0(?:&|$)/.test(location.search) && g.ensureNpc?.().catch?.(() => null));
      // 방문이 끝나면 주민 준비나 다음 점검을 기다리지 않고 실내 참조를 놓는다.
      const stopped = new Promise(done => { c.stopGuests = done; });
      Promise.race([Promise.resolve(load).then(v => v?.readyPromise), stopped]).then(async () => { for (let i = 0; i < 40 && live(c) && !c.guests; i++) { people(c, npc()); if (!c.guests) await wait(500); } }).catch(e => console.warn('[insecthouse]', e));
      const draw0 = R.render; c.render = R.render = function (sc, cam) {
        if (cur !== c || sc !== g.scene) return draw0.call(R, sc, cam);
        if (!live(c)) { leave(true); return draw0.call(R, sc, cam); } const person = g.getPerson?.() || null, par = person?.parent, visible = person?.visible, t = performance.now(), dt = min(.1, (t - (c.last || t)) / 1000); c.last = t; animate(c, dt); frame(c, cam, person); if (cam === c.camera) c.near = cam.near;
        if (person) scene.add(person); const e = R.toneMappingExposure; R.toneMappingExposure = .72; try { draw0.call(R, scene, cam); } finally { R.toneMappingExposure = e; if (person) { if (par) par.add(person); else person.removeFromParent(); person.visible = visible; } }
      }; c.draw0 = draw0; document.body.classList.add('hm-in', 'ih-in'); draw(); say('곤충식물원에 들어왔어요. 유리문을 지나면 따뜻하고 촉촉한 온실이에요'); once('in', 10, '서울숲 곤충식물원 첫 관람');
    } catch (e) { console.warn('[insecthouse]', e); if (cur) leave(); } finally {
      if (prepared) drop(prepared);
      if (busy === request) cancel();
    }
  }
  function drop(B) { for (const m of [B.solid, B.glass]) { m.removeFromParent(); m.geometry.dispose(); m.material.map?.dispose(); m.material.dispose(); } }
  /** out of the door, back to where the visitor came in. stay: the visitor is already somewhere else */
  function leave(stay = false) {
    cancel();
    const c = cur; if (!c) return;
    const back = stay !== true && live(c), { g, s, R, npc: N } = c;
    cur = null; c.company?.(); c.stopGuests?.(); clearTimeout(c.shutter); clearTimeout(c.flashing);
    if (c.render && R.render === c.render) R.render = c.draw0;
    if (N && N.guests === c.guests) { N.guests = []; N.guestOnly = false; }
    const own = s.home === c.home && s.seat === control && G() === g && g.st === s;
    if (s.home === c.home) s.home = null;
    if (s.seat === control) s.seat = null;
    if (panel?.dispose) panel.dispose(); else panel?.el?.remove();
    panel = null; css?.remove(); css = null;
    if (!document.getElementById('ih-ui')) document.body.classList.remove('ih-in');
    if (!G()?.st?.home?.active) document.body.classList.remove('hm-in');
    flash.style.opacity = 0;
    if (own && (back || s.camDist === 3.8)) s.camDist = c.back.camDist;
    if (own && g.camera === c.camera && (back || g.camera.near === c.near)) {
      g.camera.near = c.back.near; g.camera.updateProjectionMatrix();
    }
    if (back) {
      s.pos.set(c.from.x, c.from.y, c.from.z); s.yaw = out; s.camYaw = s.yaw + PI; s.camPitch = c.back.camPitch; s.vy = 0;
      fade.style.opacity = 1; closeTimer = setTimeout(() => { fade.style.opacity = 0; }, 260); ctx.cue('door_close', .35);
      g.velVec?.set(0, 0, 0);
      const p = g.getPerson?.(); if (p) { p.visible = true; p.position.copy(s.pos); p.rotation.set(0, s.yaw, 0); }
    }
    drop(c.B);
  }
  function knock() { const w = st0(); if (w === 'open') return enter(); const t = hours(ctx.month, wd()); say(w === 'closed' ? '월요일은 쉬는 날이에요. 화요일부터 일요일까지 열어요' : w === 'early' ? '아직 문을 열지 않았어요. 오전 10시에 열어요' : '오늘 관람이 끝났어요. {t}까지 열어요', { t: t?.[1] === 17 ? '17:00' : '16:00' }); }

  // ---- butterflies of the garden: one small mesh, only in season, by day and with somebody near
  const F = { mesh: null, on: false, list: [], hold: false, still: 0, land: null, pos: null, flowers: [], tick: 0, said: 0 }, WING = [[.0, .0, .25, .1, .95, 1.0, 1.0, .35], [.0, .0, .9, .3, .65, -.75, .12, -.85]]; // two wings a side: x and z of the corners, as a share of the half span
  function flies(on) {
    if (!on && F.hold) release(); if (on === F.on) return; F.on = on; if (!on) { F.mesh?.removeFromParent(); return; }
    if (!F.mesh) { const S = ctx.sculpt(), H = (x, z) => G().heightAt(x, z), n = ctx.low ? 9 : 16; for (const [x, z, a, b] of BEDS) for (let i = 0; i < 7; i++) { const [X, Z] = world(GARDEN, x + a * .8 * sin(i * 2.3 + x), z + b * .8 * cos(i * 2.9 + z)); F.flowers.push([X, H(X, Z) + .95, Z]); } const q = [0, 0]; F.flowers.push([...world(GARDEN, ...q)].flatMap((v, i, A) => i ? [] : [A[0], H(A[0], A[1]) + 1.06, A[1]]));
      for (let i = 0; i < n; i++) { const k = i % 5 === 0 ? 1 : i % 7 === 3 ? 3 : i % 3 === 1 ? 2 : 0, [, c, e] = KINDS[k]; for (const sd of [1, -1]) for (const up of [1, -1]) for (const w of [0, 1]) { const T = (a, b, d, col) => up * sd > 0 ? S.tri([a, 0, 0], [b, 0, 0], [d, 0, 1], col, [[0, up, 0], [0, up, 0], [0, up, 0]]) : S.tri([a, 0, 0], [d, 0, 1], [b, 0, 0], col, [[0, up, 0], [0, up, 0], [0, up, 0]]); T(0, .1, .2, c); T(0, .1, .2, w ? c : e); } const f = F.flowers[(i * 5) % F.flowers.length]; F.list.push({ k, r: KINDS[k][3] * 1.25, x: f[0], y: f[1], z: f[2], yaw: i, t: i, rest: 1 + (i % 4), to: null, u: 0, from: [...f], ph: i }); }
      F.mesh = ctx.mesh(S, 'butterflies'); const g = F.mesh.geometry, T = ctx.THREE; F.pos = g.attributes.position; F.pos.setUsage(T.DynamicDrawUsage); g.boundingSphere = new T.Sphere(new T.Vector3(GARDEN.x, H(GARDEN.x, GARDEN.z) + 2, GARDEN.z), 20); F.mesh.castShadow = false; F.mesh.userData.shade = false; F.tris = 16; }
    ctx.scene.add(F.mesh);
  }
  function fly(dt, P) {
    const A = F.pos.array; F.list.forEach((b, i) => {
      if (b.rest > 0) { b.rest -= dt; if (b.hand && !F.hold) { b.hand = false; b.rest = 0; } if (b.rest <= 0) { const f = F.flowers[floor(Math.random() * F.flowers.length)]; b.from[0] = b.x; b.from[1] = b.y; b.from[2] = b.z; b.to = f; b.u = 0; b.T = max(1.6, hypot(f[0] - b.x, f[2] - b.z) / (1 + .5 * Math.random())); if (F.land === b) F.land = null; } }
      else { const h = F.land === b ? F.point : null; if (h) b.to = h; const o = b.to; b.u = min(1, b.u + dt / b.T); const u = b.u, e = u * u * (3 - 2 * u), x = b.from[0] + (o[0] - b.from[0]) * e, z = b.from[2] + (o[2] - b.from[2]) * e, w = sin(PI * u); b.ph += dt; const nx = x + w * .35 * sin(b.ph * 2.7 + i), nz = z + w * .35 * cos(b.ph * 2.1 + i * 2); if (hypot(nx - b.x, nz - b.z) > 1e-4) b.yaw += wrap(atan2(nx - b.x, nz - b.z) - b.yaw) * min(1, dt * 6); b.x = nx; b.z = nz; b.y = b.from[1] + (o[1] - b.from[1]) * e + w * (.7 + .25 * sin(b.ph * 5.3 + i)); if (u >= 1) { b.rest = h ? 9 : 1.5 + 4 * Math.random(); if (h) { b.hand = true; settled(b); } } }
      const flap = b.rest > 0 ? .75 + .55 * sin(F.t * 1.6 + i) : .15 + 1.05 * sin(F.t * 34 + i), cy = cos(b.yaw), sy = sin(b.yaw), cf = cos(flap), sf = sin(flap); let v = i * F.tris * 9;
      for (const sd of [1, -1]) for (const up of [1, -1]) for (let w = 0; w < 2; w++) { const W = WING[w]; for (let t = 0; t < 2; t++) { const I = t ? [0, 2, 3] : [0, 1, 2], q = up * sd > 0 ? I : [I[0], I[2], I[1]]; for (const j of q) { const X = W[j * 2] * b.r * sd, Z = W[j * 2 + 1] * b.r, x = X * cf, y = abs(X) * sf + up * .0004; A[v++] = b.x + cy * x + sy * Z; A[v++] = b.y + .012 + y; A[v++] = b.z - sy * x + cy * Z; } } }
    }); F.pos.needsUpdate = true;
    if (F.hold) { F.wait += dt; if (!F.land && F.wait > 2.2) { let best = null, bd = 1e9; for (const b of F.list) { const d = hypot(b.x - P.x, b.z - P.z); if (d < bd) { bd = d; best = b; } } F.land = best; best.from[0] = best.x; best.from[1] = best.y; best.from[2] = best.z; best.rest = 0; best.u = 0; best.T = max(2.6, bd / 1.1); best.to = F.point; } if (F.done && (F.done -= dt) <= 0) release(); }
  }
  function settled(b) { ctx.cue('note', .3); say('{name} 한 마리가 손끝에 내려앉았어요. 숨을 죽여요', { name: tr(KINDS[b.k][0]) }); const r = rec(), a = r.kinds ||= {}; if (!a[b.k]) { a[b.k] = 1; ctx.keep(); ctx.xp(15, '손에 앉은 나비'); } F.done = 6; }
  function release() {
    const job = F.job; F.job = F.land = null; F.hold = false; F.done = 0;
    if (job && job.hands.busy !== false) job.hands.stop?.();
  }
  function invite() { const h = G().hands, s = ctx.st; if (!h || h.busy || F.hold || !F.on || !inGarden(s.pos.x, s.pos.z)) return; const x = s.pos.x + sin(s.yaw) * .5, z = s.pos.z + cos(s.yaw) * .5, y = s.pos.y + 1.22; F.point = [x, y + .02, z]; F.hold = true; F.wait = 0; F.done = 0; F.land = null; say('손을 내밀고 가만히 기다려요. 움직이면 나비가 날아가요'); const job = F.job = { hands: h, valid: visitor(ctx) };
    h.do('use_at', { x, y, z }, { away: .5, hold: 1, hand: 'point', palm: [0, -1, 0], reach: .7, back: .4, until: () => F.job !== job }).then(() => {
      if (F.job === job) { F.hold = false; F.job = F.land = null; }
    });
  }
  const inGarden = (x, z) => { const dx = x - GARDEN.x, dz = z - GARDEN.z, a = world({ x: 0, z: 0 }, 1, 0), u = dx * a[0] + dz * a[1], v = dx * a[1] - dz * a[0]; return max(abs(u), abs(v)) < GARDEN.h - .3; };

  return {
    near(x, z, o) {
      if (dead || ctx.signal?.aborted || cur || busy || !ctx.foot && !F.hold) return; const r = hypot(x - door.x, z - door.z); if (r < 3.4) o.push({ kind: 'sight', s: door, x: door.x, z: door.z, d: r, r: 3.4, icon: '🪲', name: tr('곤충식물원'), label: tr(st0() === 'open' ? '곤충식물원에 들어가기 (무료)' : '곤충식물원 관람 시간 보기'), run: nearby(door, 3.4, knock) });
      const q = hypot(x - gate.x, z - gate.z); if (q < 2.4 && !gardenOpen(ctx.hour, ctx.month, wd())) o.push({ kind: 'sight', s: gate, x: gate.x, z: gate.z, d: q, r: 2.4, icon: '🦋', name: tr('나비정원'), label: tr('나비정원 안내 보기'), run: nearby(gate, 2.4, () => say(butterflies(ctx.month) ? '나비들이 쉬는 시간이에요. 화요일부터 일요일, 10시부터 17시까지 만날 수 있어요' : '나비정원은 5월부터 10월까지 열어요. 겨울에는 볏짚을 덮고 쉬어요')) });
      if (F.on && inGarden(x, z)) {
        const job = F.job;
        o.push(F.hold ? { kind: 'sight', s: F, x, z, d: 0, r: 1, icon: '🦋', label: tr('손 거두기'), run: () => { if (F.job === job) release(); } } : { kind: 'sight', s: F, x, z, d: 1, r: 2, icon: '🦋', label: tr('손 내밀고 나비 기다리기'), run: nearby({ x, z }, 2, invite) });
      }
    },
    tick(dt, P) {
      if (dead || ctx.signal?.aborted) return;
      if (cur) { if (!live(cur)) leave(true); if (F.on) flies(false); return; }
      if (F.job && (!F.job.valid() || !inGarden(P.x, P.z))) release();
      if ((F.tick -= dt) <= 0) { F.tick = .7; flies(hypot(P.x - GARDEN.x, P.z - GARDEN.z) < 60 && gardenOpen(ctx.hour, ctx.month, wd())); } if (F.on) { F.t = (F.t || 0) + dt; fly(dt, P); } },
    leave() { leave(true); flies(false); },
    dispose() {
      if (dead) return;
      dead = true; leave(true); flies(false); F.mesh?.geometry.dispose(); F.mesh = F.pos = null;
      fade.remove(); flash.remove();
    },
    /** for tests */
    get visit() { return cur; }, enter, door, gate, control, F, act: { inner, match: () => match(cur), lift: () => lift(cur), push: () => push(cur), offer: () => offer(cur), photo: i => photo(cur, i), invite, to(x, z, y = 0, yaw = 0) { const c = cur; c.x = x; c.z = z; c.y = y; c.yaw = yaw; c.cr = undefined; c.still = 0; place(c); } },
  };
}
