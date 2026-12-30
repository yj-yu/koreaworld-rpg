// The Hyundai Seoul, Yeouido (Parc1): the inside. Out of the bundle, loaded by ./index.js when the player comes near. The street level is
// public/nature/hyundai-seoul.js, the building itself the landmark model parc1; the plan and model of the room are ./hyundai-seoul-room.js.
// A visitor goes in at one of the two canopies on Gukjegeumyung-ro (E), walks about 1F, 2F and the 5F indoor forest, rides the escalator (step on it) or the
// glass lift up through the void, sits down, buys a coffee, has a picture taken (in winter in front of the Christmas village) and leaves by the door.
// SOURCED: hours 10:30 to 20:00, Friday to Sunday 10:30 to 20:30 (ehyundai.com, branch B00140000, read December 2026). The village opens on 10 November
//   (news.bizwatch.co.kr 2026/11/09); the real one needs a reservation, here one walks in.
// ESTIMATE: price of a coffee; closed on the day of Seollal and of Chuseok. The store also closes about one Monday a month on dates it announces month by
//   month: they are not known here, so those Mondays are open. Number of shoppers by eye. Escalator .5 m/s, lift faster than the real one (12 s to 5F).
// Drawing: the world is not drawn while inside. The room is a scene of its own with two meshes (stone and leaves, glass and water) and one 256 px picture drawn here (leaves, stone, signs), its
//   light is painted into the corners. The people are those of the street (public/npc/npc.js guests).
import { open as openPlace, roomId, seatedAt } from '../online/place.js';
import { visitor } from '../lib/visitor.js';
import { roomShaders } from '../lib/room-shaders.js';
import { model, solids, free, open, hits, inVoid, wallD, escY, xmasAt, Y, W, D, DOOR, LIFT, ESC, CAFE, PHOTO, SEATS, TREE, BEDS, EAVE, POOL } from './hyundai-seoul-room.js';
const { hypot, sin, cos, atan2, PI, min, max, abs, round, floor, exp } = Math;

export const COFFEE = 5500;
// doors: the canopies of the model, metres from 37.5259, 126.9284 (east, south); out: the way out of the building
export const DOORS = [[-63.4, -8.5], [-11.4, 59.8]], OUT = [-.795, .607];
/** opening hours of a weekday (0 Sunday); festival: Seollal or Chuseok itself */
export const hours = (wd, festival = false) => (festival ? null : [10.5, wd === 0 || wd >= 5 ? 20.5 : 20]);
/** 'open', 'early', 'late' or 'closed' */
export function state(h, wd, festival) { const t = hours(wd, festival); return !t ? 'closed' : h < t[0] ? 'early' : h >= t[1] ? 'late' : 'open'; }
/** how many shoppers there are (estimate) */
export const crowd = (h, wd, low) => round((low ? 6 : 16) * (h < 11.5 ? .5 : h < 13 ? .8 : h < 19 ? 1 : .6) * (wd === 0 || wd === 6 ? 1 : .75));
/** lift: height after t seconds between two floors, soft at both ends; returns [y, done] */
export function liftY(y0, y1, t) { const L = abs(y1 - y0), T = L / LIFT.speed + 2, u = min(1, t / T), s = u * u * (3 - 2 * u); return [y0 + (y1 - y0) * s, u >= 1]; }
/** where the lift goes from a floor */
export const liftTo = l => (l === 4 ? 0 : 4);
/** light of the sky and of the lamps by time of day */
export const LIGHT = { noon: [[1.5, 1.56, 1.66], [.94, .84, .7]], morning: [[1.4, 1.34, 1.26], [.95, .84, .69]], sunset: [[.85, .6, .46], [1.08, .87, .64]], night: [[.05, .07, .13], [1.2, .96, .7]] };
/** the one picture of the room: a spray of leaves with clear gaps, polished stone, four signs, and a white corner for everything else */
export function picture(T) {
  const N = 256, c = document.createElement('canvas'); c.width = c.height = N; const g = c.getContext('2d'); let q = 7; const r = () => (q = (q * 16807) % 2147483647) / 2147483647;
  g.fillStyle = '#fff'; g.fillRect(128, 0, 128, 128);
  for (let i = 0; i < 210; i++) { const a = r() * 6.28, d = 56 * Math.sqrt(r()), x = 64 + cos(a) * d, y = 64 + sin(a) * d, l = 4 + 3.4 * r(), t = a + (r() - .5) * 2, v = floor(165 + 90 * r()); if (hypot(x - 64, y - 64) > 60 - l) continue; g.save(); g.translate(x, y); g.rotate(t); g.fillStyle = `rgb(${v},${v},${floor(v * .9)})`; g.beginPath(); g.moveTo(-l, 0); g.quadraticCurveTo(0, -l * .62, l, 0); g.quadraticCurveTo(0, l * .62, -l, 0); g.fill(); g.strokeStyle = `rgba(60,70,40,.35)`; g.lineWidth = .8; g.beginPath(); g.moveTo(-l, 0); g.lineTo(l, 0); g.stroke(); g.restore(); }
  g.save(); g.beginPath(); g.rect(128, 0, 114, 64); g.clip(); g.fillStyle = '#f6f4f0'; g.fillRect(128, 0, 114, 64); for (let i = 0; i < 26; i++) { g.strokeStyle = `rgba(${i % 3 ? '150,138,122' : '255,255,255'},${.05 + .13 * r()})`; g.lineWidth = .6 + 3.4 * r() * r(); let x = 118 + 130 * r(), y = -6; g.beginPath(); g.moveTo(x, y); while (y < 70) { x += (r() - .35) * 16; y += 5 + 10 * r(); g.lineTo(x, y); } g.stroke(); } g.strokeStyle = 'rgba(150,140,126,.5)'; g.lineWidth = 1.2; g.strokeRect(129.2, 1.2, 111, 61); g.restore(); g.fillStyle = '#cfc6bc'; g.fillRect(128, 64, 114, 64); for (let j = 0; j < 10; j++) for (let i = -1; i < 6; i++) { const x = 128 + i * 22.8 + (j % 2) * 11.4, v = 195 + 60 * r(); g.fillStyle = `rgb(${v | 0},${v * .97 | 0},${v * .95 | 0})`; const a = max(128, x + .8), b = min(242, x + 22); if (b > a) g.fillRect(a, 64 + j * 6.4 + .7, b - a, 5.2); } g.fillStyle = '#fff'; g.fillRect(243, 0, 13, 128);
  ['1F  워터폴 가든', '5F  사운즈 포레스트', 'COFFEE  커피', '승강기  1F  5F'].forEach((t, i) => { g.fillStyle = '#23262a'; g.fillRect(0, 128 + i * 32, 256, 32); g.fillStyle = '#fff'; g.font = '600 21px "Pretendard Variable",Pretendard,"Noto Sans KR",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t, 128, 145 + i * 32, 246); });
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t;
}
const SKY = { noon: 0x8fb6dc, morning: 0xa9c4dc, sunset: 0xd99a72, night: 0x0b1020 };
const GO = ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'], wrap = a => atan2(sin(a), cos(a));
const floorName = l => ['1층', '2층', '3층', '4층', '5층'][l];

export async function create(ctx) {
  const G = () => ctx.G(), o0 = ctx.xz(37.5259, 126.9284), doors = DOORS.map(([x, z]) => ({ x: o0[0] + x, z: o0[1] + z }));
  const [hol, ui] = await Promise.all([import('../lib/kr-holidays.js'), import('../interact/indoor-ui.js')]);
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
  const now = () => { const g = G()?.weekday, k = new Date(Date.now() + 324e5); return { wd: Number.isInteger(g) ? g : k.getUTCDay(), fest: hol.lunarPhase?.() === 2, month: k.getUTCMonth() + 1, day: k.getUTCDate() }; };
  const st0 = () => { const n = now(); return state(ctx.hour, n.wd, n.fest); };
  const npc = () => { const g = G(); return typeof g.npc === 'function' ? g.npc() : g.npc; };

  // ---- meshes
  async function build(xmas, month, valid) {
    const T = ctx.THREE, it = model({ xmas, month, low: ctx.low }); let r, t0 = performance.now();
    do { r = it.next(); if (performance.now() - t0 > 10) { await wait(0); if (!valid()) return null; t0 = performance.now(); } } while (!r.done);
    const m = r.value, S = m.S, g = new T.BufferGeometry(), n = S.pos.length / 3, col = new Uint8Array(n * 4);
    const pos = new T.BufferAttribute(new Float32Array(S.pos), 3), colour = new T.BufferAttribute(col, 4, true);
    g.setAttribute('position', pos); g.setAttribute('color', colour); g.setAttribute('uv', new T.BufferAttribute(new Float32Array(m.uv), 2)); g.setIndex(new T.BufferAttribute(new Uint32Array(m.order), 1)); g.boundingSphere = new T.Sphere(new T.Vector3(0, 20, 0), 90);
    const mat = new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide, map: picture(T), alphaTest: .4 }), solid = new T.Mesh(g, mat); solid.name = 'hyundai-seoul-room'; solid.frustumCulled = false;
    const gg = new T.BufferGeometry(), gn = m.G.length / 3, gp = new T.BufferAttribute(new Float32Array(m.G), 3), gc = new T.BufferAttribute(new Uint8Array(gn * 4), 4, true);
    for (let i = 0; i < gn; i++) { for (let k = 0; k < 3; k++) gc.array[i * 4 + k] = m.Gc[i * 4 + k] ** 2.2 * 255; gc.array[i * 4 + 3] = m.Gc[i * 4 + 3] * 255; }
    gg.setAttribute('position', gp); gg.setAttribute('color', gc);
    const glass = new T.Mesh(gg, new T.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: T.DoubleSide })); glass.name = 'hyundai-seoul-glass'; glass.frustumCulled = false; glass.renderOrder = 3;
    const base = new Float32Array(S.col), light = new Float32Array(m.lights), rest = pos.array.slice(m.steps[0] * 3, m.steps[1] * 3), cab = pos.array.slice(m.cabin[0] * 3, m.cabin[1] * 3);
    return { m, solid, glass, pos, colour, gc, base, light, rest, cab, cabY: 0, shown: '' };
  }
  // mixes the two lights into the colours. The colours hold at most 1, so they are stored as a share of 'top' and the material multiplies it back
  function paint(B, tod) {
    const [d, l] = LIGHT[tod] || LIGHT.noon, a = B.colour.array, top = 1.6;
    for (let i = 0, n = a.length / 4; i < n; i++) { const u = B.light[i * 2], v = B.light[i * 2 + 1]; for (let k = 0; k < 3; k++) a[i * 4 + k] = min(255, B.base[i * 3 + k] * (u * d[k] + v * l[k]) / top * 255); a[i * 4 + 3] = 255; }
    B.colour.clearUpdateRanges?.(); B.colour.needsUpdate = true; B.solid.material.color.setScalar(top);
    const q = tod === 'night' ? .55 : tod === 'sunset' ? .8 : 1; B.glass.material.color.setScalar(q); B.tod = tod;
  }
  const part = (B, l) => { const [a, b, c] = B.m.part, k = l === 'all' ? 'all' : l === 4 ? 'top' : 'low'; if (B.shown === k) return; B.shown = k; k === 'all' ? B.solid.geometry.setDrawRange(0, a + b + c) : k === 'low' ? B.solid.geometry.setDrawRange(0, a + b) : B.solid.geometry.setDrawRange(a, b + c); };
  function touch(attr, from, n) { attr.addUpdateRange?.(from, n); attr.needsUpdate = true; }

  // ---- what moves: water, escalator steps, lift, twinkling lamps
  function animate(c, dt) {
    const B = c.B, m = B.m, t = c.t; B.pos.clearUpdateRanges?.(); B.gc.clearUpdateRanges?.();
    const near = c.level !== 4 || c.ride, a = B.gc.array;
    if ((c.wt = (c.wt || 0) + dt) > 1 / 30) { c.wt = 0; for (const f of m.falls) { // each strip of water falls at its own pace and tears towards the foot
      for (let i = 0; i < f.n; i++) for (let j = 0; j < f.rows; j++) { const s = (f.start + (i * f.rows + j) * 6) * 4, al = v => { const h = v / f.rows, q = sin(i * 2.7) * .5 + .5, w = sin(v * 1.25 - t * (9 + 3 * q) + i * 1.9) * .5 + .5, e = sin(v * .5 - t * 4.2 + i * .83) * .5 + .5; return 255 * max(0, min(.92, (.34 + .3 * q) * (1 - .3 * h) + .34 * w * (.4 + h) * e)); }, A = al(j), Z = al(j + 1); a[s + 3] = a[s + 7] = a[s + 15] = A; a[s + 11] = a[s + 19] = a[s + 23] = Z; } touch(B.gc, f.start * 4, f.n * f.rows * 24); } }
    if (near) { const [v0, v1, n] = m.steps, d = (ESC.x1 - ESC.x0) / n, s = (t * ESC.speed * cos(PI / 6) / d) % 1, p = B.pos.array, up = (ESC.y1 - ESC.y0) / (ESC.x1 - ESC.x0);
      for (let i = 0, k = v0 * 3; k < v1 * 3; i += 3, k += 3) { const lane = i < B.rest.length / 2 ? s : 1 - s; p[k] = B.rest[i] + lane * d; p[k + 1] = B.rest[i + 1] + lane * d * up; } touch(B.pos, v0 * 3, (v1 - v0) * 3); }
    if (B.cabY !== c.cabY) { B.cabY = c.cabY; const [v0, v1] = m.cabin, p = B.pos.array; for (let i = 1, k = v0 * 3 + 1; k < v1 * 3; i += 3, k += 3) p[k] = B.cab[i] + c.cabY; touch(B.pos, v0 * 3, (v1 - v0) * 3); }
    if (m.bulbs.length && c.level === 4 && (c.bt = (c.bt || 0) + dt) > .3) { c.bt = 0; B.colour.clearUpdateRanges?.(); const q = B.colour.array, k0 = m.bulbs[0], from = c.bk = ((c.bk || 0) + 1) % 7; for (let i = from; i < m.bulbs.length; i += 7) { const dim = sin(t * 3 + i) > 0 ? 1 : .45; for (let v = m.bulbs[i]; v < m.bulbs[i] + 6; v++) for (let k = 0; k < 3; k++) q[v * 4 + k] = min(255, B.base[v * 3 + k] * 255 * dim); } touch(B.colour, k0 * 4, (m.bulbs.at(-1) + 6 - k0) * 4); }
    // the waterfall is heard on every floor, loudest beside the pool
    if (t > c.snd) { c.snd = t + 3.7; const d = hypot(c.x - POOL.x, c.z - POOL.z, (c.y - 3) * 1.2); const v = .42 * min(1, 9 / max(4, d)); c.prev = c.src; c.src = globalThis.__koopSfx?.cue?.('waterfall', v, undefined, undefined, { dur: 4, own: true }) || null; }
  }

  // ---- shoppers: people of the neighbourhood on short rounds, some on the benches
  const ROUNDS = { 0: [[[-19, 12], [-6, 14], [9, 15], [18, 11], [27, 5], [27, -6], [18, -12], [4, -13.5], [-8, -13.4], [-19, -11.6], [-27.4, -4], [-27.4, 6]]], 1: [[[-24.4, 9], [-10, 15], [8, 15], [22, 11], [28.4, 0], [22, -11], [6, -15], [-10, -15], [-24.4, -9]]],
    4: [[[-23, -4], [-20.6, 9], [-5, 12.4], [11.4, 12.2], [14.4, 3], [14.4, -4], [10, -12.4], [-5, -12.4], [-19, -11]], [[20.4, -4.6], [20.6, -12], [26.4, -10], [28.6, -4.4], [28.8, 4.8], [26.4, 10], [20.6, 12], [20.4, 5.4]]] };
  function people(c, N) {
    if (!N?.citizens?.length || !N.pool) return; const n = now(), num = crowd(ctx.hour, n.wd, ctx.low), pool = (N.pool(c.O.x, c.O.z) || N.citizens || []).filter(p => p?.uuid), out = [], used = new Set([N.life?.n?.uuid]);
    const S = SEATS.map((s, i) => [s, i]).filter(([s]) => s.l !== 1), pick = i => { for (let k = 0; k < 40; k++) { const p = pool[floor(Math.random() * pool.length)]; if (p && !used.has(p.uuid) && (+p.age || 30) > 12) { used.add(p.uuid); return p; } } return null; };
    for (let i = 0; i < num; i++) {
      const p = pick(i); if (!p) break; const q = { npc: p, guestScene: c.scene, inside: true, guestLow: ctx.low, id: p.uuid, x: 0, y: 0, z: 0, yaw: 0, mode: 'stand', p: Math.random() }, w = { q, l: [4, 0, 4, 1, 0][i % 5] };
      if (i % 4 === 3 && S.length) { const [s, k] = S.splice(floor(Math.random() * S.length), 1)[0]; c.taken.add(k); w.seat = s; q.mode = 'sit'; q.seatHeight = s.h; q.x = c.O.x + s.x; q.z = c.O.z + s.z; q.y = c.O.y + Y[s.l]; q.yaw = s.yaw; }
      else { const R = ROUNDS[w.l], P = R[(i / 5 | 0) % R.length]; w.P = i % 2 ? [...P].reverse() : P; w.k = floor(Math.random() * P.length); [w.x, w.z] = w.P[w.k]; w.off = (Math.random() - .5) * 1.1; w.v = .75 + .4 * Math.random(); w.hold = Math.random() * 6; w.yaw = 0; }
      c.crew.push(w); out.push(q);
    }
    // the clerk of the cafe
    const s = pick(0); if (s) { const q = { npc: s, guestScene: c.scene, inside: true, guestLow: ctx.low, duty: 'clerk', col: 0x34404a, id: s.uuid, x: c.O.x + CAFE.x - CAFE.w / 2 - .5, y: c.O.y + Y[4], z: c.O.z + CAFE.z, yaw: PI / 2, mode: 'stand', p: 0 }; out.push(q); }
    c.npc = N; c.guests = out; N.guests = out; N.guestOnly = true;
  }
  function stepPeople(c, dt) {
    for (const w of c.crew) {
      if (!w.P || w.q.held) continue; const q = w.q;
      if (w.hold > 0) { w.hold -= dt; q.mode = 'stand'; }
      else { const p = w.P[w.k], tx = p[0], tz = p[1], dx = tx - w.x, dz = tz - w.z, d = hypot(dx, dz), me = w.l === c.level ? hypot(c.x - w.x - dx / (d || 1) * .5, c.z - w.z - dz / (d || 1) * .5) : 9;
        if (d < .3) { w.k = (w.k + 1) % w.P.length; if (Math.random() < .3) w.hold = 2 + Math.random() * 6; }
        else if (me < .5) q.mode = 'stand'; else { w.x += dx / d * w.v * dt; w.z += dz / d * w.v * dt; w.yaw += wrap(atan2(dx, dz) - w.yaw) * min(1, dt * 5); q.mode = 'walk'; } }
      q.x = c.O.x + w.x; q.z = c.O.z + w.z; q.y = c.O.y + Y[w.l]; q.yaw = w.yaw;
    }
  }

  // ---- walking: walking.js calls this every frame and leaves the walker alone while it answers true
  function control(dt) {
    const c = cur;
    if (!live(c)) { if (c) leave(true); return false; }
    const { g, s } = c;
    dt = min(dt || 1 / 60, .1); c.t += dt; const k = g.keys, mv = g.mobile?.axes?.();
    let f = (k.has('KeyW') || k.has('ArrowUp') ? 1 : 0) - (k.has('KeyS') || k.has('ArrowDown') ? 1 : 0), e = (k.has('KeyD') || k.has('ArrowRight') ? 1 : 0) - (k.has('KeyA') || k.has('ArrowLeft') ? 1 : 0);
    if (mv && (abs(mv[0]) > .15 || abs(mv[1]) > .15)) { e = mv[0]; f = -mv[1]; } const go = !!(f || e); let vx = 0, vz = 0;
    if (c.photo) { if ((c.photo.t += dt) > c.photo.end || go && c.photo.t > .5) endPhoto(c); }
    else if (c.ride) ride(c, dt, go);
    else if (c.seat) { if (go) stand(c); }
    else if (go) {
      const pace = k.has('ShiftLeft') || k.has('ShiftRight') ? 4.4 : 2.3, a = s.camYaw + PI - atan2(e, f), v = pace * (g.npc?.room?.ease(sin(a), cos(a)) ?? 1), n = max(1, Math.ceil(v * dt / .1)), x0 = c.x, z0 = c.z;
      for (let i = 0; i < n; i++) { const nx = c.x + sin(a) * v * dt / n, nz = c.z + cos(a) * v * dt / n; if (free(c.list, c.level, nx, c.z)) c.x = nx; if (free(c.list, c.level, c.x, nz)) c.z = nz; }
      vx = (c.x - x0) / dt; vz = (c.z - z0) / dt; c.yaw += wrap(a - c.yaw) * min(1, dt * 12); board(c, sin(a));
    }
    if (c.cup > 0) { c.cup -= dt; if ((c.sip -= dt) < 0) c.sip = 14; }
    g.velVec?.set(vx, 0, vz); place(c); stepPeople(c, dt); hour(c, dt); return true;
  }
  // a body on the steps, on a bench, before the camera or with a cup in the hand
  control.walks = () => !!cur && !cur.photo && !cur.ride && !cur.seat; // npc/room-reacts.js
  // who comes in: npc/room-help.js. The store has guards of its own
  control.indoor = () => { const c = cur; if (!live(c) || c.ride) return null; const lv = y => Y.findIndex(q => abs(q - y) < .6);
    return { kind: 'terminal', where: { type: 'store' }, scene: c.scene, at: { x: c.O.x, y: c.O.y, z: c.O.z, yaw: 0 }, call: c.from, hit: (x, z, y) => !free(c.list, lv(y), x, z), level: (x, z, y) => { const l = lv(y); return l < 0 ? null : Y[l]; },
      me: () => ({ y: c.y, look: [-sin(ctx.st.camYaw), -cos(ctx.st.camYaw)] }), out: () => { if (cur === c) leave(); } }; };
  Object.defineProperties(control, { indoors: { get: () => !!cur }, focusY: { get: () => 1.5 },
    doing: { get() { const c = cur; if (!c) return null; if (c.photo) return POSE; if (c.cup > 0) return c.seat ? (c.sip < 4.2 ? SIPS : CUPS) : c.sip < 4.2 ? SIP : CUP; return c.seat ? SIT : null; } } });
  const POSE = { do: 'wave', side: 'R' }, CUP = { do: 'cup', side: 'R', over: true }, SIP = { do: 'sip', side: 'R', over: true }, SIT = { sit: .46 }, CUPS = { do: 'cup', side: 'R', sit: .46 }, SIPS = { do: 'sip', side: 'R', sit: .46 };
  function place(c) { const s = ctx.st; s.pos.set(c.O.x + c.x, c.O.y + c.y, c.O.z + c.z); c.px = s.pos.x; c.py = s.pos.y; c.pz = s.pos.z; s.yaw = c.yaw; s.vy = 0; s.onGround = true; }
  // stepping on an escalator is enough: it carries the visitor, walking on makes it quicker
  function board(c, dx) { for (const i of [0, 1]) { const z = ESC.z[i], up = i === 0; if (abs(c.z - z) > ESC.hw + .15) continue; if (up ? c.level === 0 && c.x > ESC.x0 - 1.15 && c.x < ESC.x0 && dx > .3 : c.level === 1 && c.x < ESC.x1 + 1.5 && c.x > ESC.x1 && dx < -.3) step(c, i); } }
  function step(c, i) { c.ride = { esc: i, x: i ? ESC.x1 + .9 : ESC.x0 - .9 }; c.x = c.ride.x; c.z = ESC.z[i]; c.yaw = i ? -PI / 2 : PI / 2; }
  function ride(c, dt, go) {
    const r = c.ride;
    if (r.esc != null) { const d = r.esc ? -1 : 1, s = ctx.st, ahead = go ? .9 : 0; c.x += d * (ESC.speed + ahead) * dt * cos(PI / 6); c.y = escY(c.x); c.z = ESC.z[r.esc]; c.yaw += wrap(d * PI / 2 - c.yaw) * min(1, dt * 6); if (r.esc ? c.x < ESC.x0 - 1 : c.x > ESC.x1 + 1) { c.ride = null; c.level = r.esc ? 0 : 1; c.y = Y[c.level]; c.x += d * .5; arrive(c); } return; }
    r.t += dt; if (r.t < 1) { const u = r.t; c.x = r.x + (LIFT.x - r.x) * u; c.z = r.z * (1 - u); return; } // walks in
    const [y, end] = liftY(Y[r.from], Y[r.to], r.t - 1.4 > 0 ? r.t - 1.4 : 0); c.y = c.cabY = y; c.x = LIFT.x;
    if (end) { r.out = (r.out || 0) + dt; c.x = LIFT.x - 2.3 * min(1, r.out / 1.1); c.yaw += wrap(-PI / 2 - c.yaw) * min(1, dt * 6); if (r.out > 1.1) { c.ride = null; c.level = r.to; c.y = Y[r.to]; arrive(c); } else if (!r.rang) { r.rang = 1; ctx.cue('lift_ding', .4); } }
  }
  function arrive(c) { part(c.B, c.level); c.home.room = c.rooms[c.level]; draw(c); if (c.level === 4 && !c.seen) { c.seen = 1; ctx.say(c.xmas ? '5층 사운즈 포레스트예요. 유리 지붕 아래 숲에 크리스마스 마을이 열렸어요' : '5층 사운즈 포레스트예요. 유리 지붕 아래 실내 숲이에요'); const v = ctx.save('hyundai-seoul'); if (!v.forest) { v.forest = 1; ctx.keep(); ctx.xp(20, '더현대 서울 실내 숲에 처음 올라감'); } } }
  function call(c) { c.cabY = c.y; const to = liftTo(c.level); c.ride = { t: 0, x: c.x, z: c.z, from: c.level, to }; part(c.B, 'all'); c.yaw = PI / 2; ctx.st.camYaw = -PI / 2; ctx.st.camPitch = .02; ctx.cue('lift_ding', .35); }
  function sit(c, i) { const s = SEATS[i]; c.seat = { i, x: c.x, z: c.z }; c.x = s.x; c.z = s.z; c.yaw = s.yaw; SIT.sit = CUPS.sit = SIPS.sit = s.h; ctx.st.camYaw = s.yaw + PI + .5; place(c); }
  function stand(c) { const s = c.seat; if (!s) return; c.seat = null; c.x = s.x; c.z = s.z; }
  const cafeDistance = c => max(abs(c.z - CAFE.z) - CAFE.d / 2, 0) + max(abs(c.x - CAFE.x) - CAFE.w / 2, 0);
  async function coffee(c) {
    const valid = () => live(c) && c.level === 4 && !c.ride && !c.photo && cafeDistance(c) < 1.1 && st0() === 'open';
    if (c.paying || !valid()) return;
    c.paying = true;
    try {
      if (await ctx.pay(COFFEE, '따뜻한 커피를 받았어요. 벤치에 앉아 천천히 드세요', undefined, valid) && valid()) { c.cup = 180; c.sip = 6; const v = ctx.save('hyundai-seoul'); if (!v.coffee) { v.coffee = 1; ctx.keep(); ctx.xp(10, '숲 옆에서 커피 한 잔'); } }
    } finally { c.paying = false; }
  }
  function photo(c) { if (c.photo) return; const s = ctx.st; c.photo = { t: 0, end: 5.2, yaw: s.camYaw, pitch: s.camPitch }; c.x = PHOTO.x; c.z = PHOTO.z; c.yaw = -PI / 2; place(c); c.shutter = setTimeout(() => { if (!live(c) || !c.photo) return; ctx.cue('shutter', .6); flash.style.opacity = .9; c.flashing = setTimeout(() => { flash.style.opacity = 0; }, 90); const v = ctx.save('hyundai-seoul'); v.photos = (v.photos || 0) + 1; ctx.keep(); if (v.photos === 1) ctx.xp(20, '더현대 서울에서 기념사진'); ctx.say('사진 {n}장째를 찍었어요', { n: v.photos }); }, 2200); }
  function endPhoto(c) { clearTimeout(c.shutter); clearTimeout(c.flashing); const s = ctx.st; s.camYaw = c.photo.yaw; s.camPitch = c.photo.pitch; c.photo = null; flash.style.opacity = 0; }
  const flash = document.createElement('div'); flash.style.cssText = 'position:fixed;inset:0;background:#fff;opacity:0;pointer-events:none;z-index:30;transition:opacity .35s'; const fade = document.createElement('div'); fade.style.cssText = 'position:fixed;inset:0;background:#0b0d10;opacity:0;pointer-events:none;z-index:60;transition:opacity .3s';
  // closing time: a word ten minutes before, and at the hour the doors
  function hour(c, dt) { if ((c.ht = (c.ht || 0) - dt) > 0) return; c.ht = 2; const n = now(), t = hours(n.wd, n.fest), h = ctx.hour; if (!t) return; if (h >= t[1] || h < t[0]) { ctx.say('영업이 끝나서 밖으로 나왔어요'); leave(); } else if (h > t[1] - 1 / 6 && !c.told) { c.told = 1; ctx.say('곧 문을 닫습니다. 오늘도 찾아 주셔서 고맙습니다'); } const tod = G().env?.tod || 'noon'; if (cur === c && c.B.tod !== tod) dress(c, tod); }
  function dress(c, tod) { paint(c.B, tod); c.scene.background.set(SKY[tod] ?? SKY.noon); const day = tod === 'night' ? .3 : tod === 'sunset' ? .7 : 1; c.hemi.intensity = 1.5 + .9 * day; c.sun.intensity = .5 + 1.1 * day; }

  // ---- camera: behind the walker, kept out of slabs, walls and trees
  const V = {};
  function frame(c, cam, person) {
    const s = ctx.st, T = ctx.THREE, d = V.d ||= new T.Vector3(), p = V.p ||= new T.Vector3(), O = c.O, own = !!G().cj?.fp && !c.photo || c.ride && c.ride.esc == null && c.ride.t > .6;
    p.set(c.x, c.y + (c.seat ? 1.15 : 1.5), c.z); const cp = cos(s.camPitch); d.set(sin(s.camYaw) * cp, sin(s.camPitch), cos(s.camYaw) * cp);
    if (c.photo) { const k = min(1, c.photo.t / 1.4), q = k * k * (3 - 2 * k); d.set(-1, .02 + .1 * (1 - q), .16 * (1 - q) + .1).normalize(); p.y += -.05 + .55 * q; }
    if (own) { p.y = c.y + (c.seat ? 1.2 : 1.6); cam.near = .08; cam.updateProjectionMatrix(); cam.position.copy(p).add(O); cam.lookAt(V.q = (V.q || new T.Vector3()).copy(cam.position).sub(d)); }
    else { const want = c.photo ? 4.4 : min(s.camDist, 7); let r = .3; while (r < want && open(c.list, p.x + d.x * r, p.y + d.y * r, p.z + d.z * r)) r += .1; r = max(.4, min(want, r - .15)); c.cr = r < (c.cr ?? r) ? r : (c.cr ?? r) + (r - (c.cr ?? r)) * .12; cam.position.copy(p).addScaledVector(d, c.cr).add(O); cam.lookAt((V.q ||= new T.Vector3()).copy(p).add(O)); if (cam.near > .1) { cam.near = .1; cam.updateProjectionMatrix(); } }
    cam.updateMatrixWorld(); if (person) { person.position.set(O.x + c.x, O.y + c.y, O.z + c.z); person.rotation.set(0, c.yaw, 0); if (c.seat) { const av = typeof G().avatar === 'function' ? G().avatar() : G().avatar; av?.sit?.(SEATS[c.seat.i].h); } person.visible = !own && (c.cr ?? 1) > .45; }
  }

  function near5(c) { return c.level; }
  /** E key inside: called through st.home by the interaction module */
  function inner(out) {
    const c = cur; if (!live(c)) return; const L = near5(c), at = (x, z) => hypot(c.x - x, c.z - z), add = (d, r, icon, label, run) => out.push({ kind: 'sight', d, r, icon, label: ctx.tr(label), run: () => live(c) && run() });
    if (c.photo || c.ride) return;
    if (c.seat) { add(0, 1, '🪑', '일어나기', () => stand(c)); return; }
    if (L === 0 && at(...DOOR) < 3.2) add(at(...DOOR), 3.2, '🚪', '밖으로 나가기', () => leave());
    const lift = at(LIFT.x - 2.3, LIFT.z); if (lift < 2) add(lift, 2, '🛗', L === 4 ? '유리 승강기로 1층 내려가기' : '유리 승강기로 5층 숲에 올라가기', () => call(c));
    if (L === 0 && at(ESC.x0 - 1.4, ESC.z[0]) < 1.8) add(at(ESC.x0 - 1.4, ESC.z[0]), 1.8, '⤴️', '에스컬레이터로 2층 올라가기', () => step(c, 0));
    if (L === 1 && at(ESC.x1 + 1.5, ESC.z[1]) < 1.8) add(at(ESC.x1 + 1.5, ESC.z[1]), 1.8, '⤵️', '에스컬레이터로 1층 내려가기', () => step(c, 1));
    if (L === 4) { const d = cafeDistance(c); if (d < 1.1) add(d, 1.1, '☕', ctx.tr('커피 한 잔 사기 ({n}원)', { n: COFFEE.toLocaleString('en-US') }), () => coffee(c)); if (at(PHOTO.x, PHOTO.z) < 1.7) add(at(PHOTO.x, PHOTO.z), 1.7, '📸', c.xmas ? '크리스마스 마을 앞에서 사진 찍기' : '실내 숲에서 사진 찍기', () => photo(c)); }
    let b = -1, bd = 1.15; SEATS.forEach((s, i) => { if (s.l === L && !c.taken.has(i) && !seatedAt(s.x, s.z)) { const d = at(s.x, s.z); if (d < bd) { bd = d; b = i; } } }); if (b >= 0) add(bd, 1.15, '🪑', '벤치에 앉기', () => sit(c, b));
  }
  // floor plan of the minimap (public/ui/indoor-map.js reads built.ext, walls and solid): the void and round things as strips
  function plans(list, O) {
    const o = {}; for (const l of [0, 1, 4]) { const wall = [], solid = []; for (let z = -D; z < D; z++) { const m = z + .5; let a = -W; while (a < W && wallD(a, m) < .3) a += .25; if (a > -W) wall.push([-W, z, a, z + 1], [-a, z, W, z + 1]); const strip = (f, into) => { let x0 = null; for (let x = -W; x <= W; x += .5) { const y = x < W && f(x + .25, m); if (y && x0 == null) x0 = x; else if (!y && x0 != null) { into.push([x0, z, x, z + 1]); x0 = null; } } }; if (l) strip((x, y) => inVoid(l, x, y), wall); strip((x, y) => hits(list, l, x, y), solid); }
      o[l] = { O, act: null, built: { ext: [-W, W, -D, D], walls: wall.length ? wall : [[-W, -D, W, -D + .2]], solid, spots: l ? [{ id: 'door', x: LIFT.x - 1.4, z: 0 }] : [{ id: 'door', x: DOOR[0], z: DOOR[1] - 1 }] } }; } return o;
  }
  function draw(c) { panel ||= make(); panel.draw(['🏬', ctx.tr('더현대 서울 {f}', { f: ctx.tr(floorName(c.level)) })], [['x', ctx.tr('밖으로 나가기'), () => leave()]]); }
  function make() { css = document.createElement('style'); css.textContent = 'body.hs-in #hs-ui{display:flex}body.hs-in #hm-ui{display:none!important}'; document.head.append(css); return ui.indoorUi({ cls: 'hm-in', id: 'hs-ui', active: () => !!live(cur), isBusy: () => false, toast: m => G().toast?.(m), noOut: ctx.tr('밖으로 나가면 쓸 수 있어요') }); }

  async function enter(door) {
    if (dead || cur || busy || ctx.signal?.aborted) return;
    const s = ctx.st, g = G(), R = g.renderer;
    if (st0() !== 'open' || !R || !ctx.foot) return;
    cancel();
    const request = busy = {}, valid = visitor(ctx);
    const from = { x: s.pos.x, y: s.pos.y, z: s.pos.z }, n = now(), xmas = xmasAt(n.month, n.day), T = ctx.THREE;
    let prepared;
    try {
      document.body.append(fade, flash); fade.style.opacity = 1; ctx.cue('door_open', .4);
      const here = () => busy === request && valid() && ctx.foot && !s.home && st0() === 'open' &&
        hypot(s.pos.x - from.x, s.pos.y - from.y, s.pos.z - from.z) <= 5;
      const [B] = await Promise.all([build(xmas, n.month, here), wait(320)]);
      prepared = B;
      if (!B || !here()) return;
      const O = new T.Vector3(o0[0] - 4, g.heightAt(o0[0] - 4, o0[1]), o0[1]), scene = new T.Scene(), list = solids(xmas); scene.background = new T.Color(SKY.noon);
      const hemi = new T.HemisphereLight(0xf4f7ff, 0xcfc4b4, 2.4), sun = new T.DirectionalLight(0xfff4e2, 1.6); sun.position.set(O.x + 12, O.y + 40, O.z + 16); sun.target.position.copy(O); B.solid.position.copy(O); B.glass.position.copy(O); scene.add(hemi, sun, sun.target, B.solid, B.glass);
      if (!await roomShaders(R, scene, g.camera, { guests: [g.getPerson?.()], quit: () => !here(), name: '더현대 서울' }) || !here()) return;
      const c = cur = { g, s, R, valid, camera: g.camera, B, O, scene, list, xmas, hemi, sun, door, from, level: 0, x: 0, z: D - 2.6, y: 0, yaw: PI, t: 0, snd: 0, cabY: 0, cup: 0, sip: 0, ride: null, seat: null, photo: null, taken: new Set(), crew: [], guests: null, meshes: [], px: 0, pz: 0, back: { camYaw: s.camYaw, camPitch: s.camPitch, camDist: s.camDist, near: g.camera.near }, bg: R.render, rooms: plans(list, O) };
      prepared = null;
      dress(c, g.env?.tod || 'noon'); part(B, 0); place(c); s.camYaw = 0; s.camPitch = .1; s.camDist = 4.2;
      c.home = { active: true, room: c.rooms[0], near: o => { if (cur === c) inner(o); }, exit: stay => { if (cur === c) leave(stay); } }; s.home = c.home; s.seat = control; g.velVec?.set(0, 0, 0);
      c.company = openPlace({ id: roomId('sight', 'hyundai', O.x, O.z), scene, o: O, at: { x: O.x, z: O.z } });
      const load = npc() || (!/[?&]npc=0(?:&|$)/.test(location.search) && g.ensureNpc?.().catch?.(() => null));
      // 방문이 끝나면 주민 준비나 다음 점검을 기다리지 않고 실내 참조를 놓는다.
      const stopped = new Promise(done => { c.stopGuests = done; });
      Promise.race([Promise.resolve(load).then(v => v?.readyPromise), stopped]).then(() => { if (live(c)) people(c, npc()); }).catch(e => console.warn('[hyundai-seoul]', e));
      const draw0 = R.render; c.render = R.render = function (sc, cam) {
        if (cur !== c || sc !== g.scene) return draw0.call(R, sc, cam);
        if (!live(c)) { leave(true); return draw0.call(R, sc, cam); }
        const person = g.getPerson?.() || null, par = person?.parent, visible = person?.visible, t = performance.now(), dt = min(.1, (t - (c.last || t)) / 1000); c.last = t; animate(c, dt); frame(c, cam, person); if (cam === c.camera) c.near = cam.near;
        if (person) scene.add(person); const e = R.toneMappingExposure; R.toneMappingExposure = .72;
        try { draw0.call(R, scene, cam); } finally { R.toneMappingExposure = e; if (person) { if (par) par.add(person); else person.removeFromParent(); person.visible = visible; } }
      }; c.draw0 = draw0;
      document.body.classList.add('hm-in', 'hs-in'); draw(c); ctx.say(xmas ? '더현대 서울에 들어왔어요. 5층 숲에 크리스마스 마을이 있어요' : '더현대 서울에 들어왔어요. 폭포 정원을 지나 5층 숲까지 올라가 보세요');
    } catch (e) { console.warn('[hyundai-seoul]', e); if (cur) leave(); } finally {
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
    for (const src of [c.src, c.prev]) try { src?.stop?.(); } catch { /* already silent */ }
    const own = s.home === c.home && s.seat === control && G() === g && g.st === s;
    if (s.home === c.home) s.home = null;
    if (s.seat === control) s.seat = null;
    if (panel?.dispose) panel.dispose(); else panel?.el?.remove();
    panel = null; css?.remove(); css = null;
    if (!document.getElementById('hs-ui')) document.body.classList.remove('hs-in');
    if (!G()?.st?.home?.active) document.body.classList.remove('hm-in');
    flash.style.opacity = 0;
    if (own && (back || s.camDist === 4.2)) s.camDist = c.back.camDist;
    if (own && g.camera === c.camera && (back || g.camera.near === c.near)) {
      g.camera.near = c.back.near; g.camera.updateProjectionMatrix();
    }
    if (back) {
      s.pos.set(c.from.x, c.from.y, c.from.z); s.yaw = atan2(OUT[0], OUT[1]); s.camYaw = s.yaw + PI; s.camPitch = c.back.camPitch; s.vy = 0;
      fade.style.opacity = 1; closeTimer = setTimeout(() => { fade.style.opacity = 0; }, 260); ctx.cue('door_close', .35);
      g.velVec?.set(0, 0, 0);
      const p = g.getPerson?.(); if (p) { p.visible = true; p.position.copy(s.pos); p.rotation.set(0, s.yaw, 0); }
    }
    drop(c.B);
  }
  const WHY = { early: '아직 문을 열지 않았어요. 10시 30분에 열어요', closed: '오늘은 명절이라 쉬어요' };
  function knock(door) { const w = st0(), n = now(); if (w === 'open') return enter(door); if (w === 'late') ctx.say('오늘 영업이 끝났어요. {t}까지 열어요', { t: hours(n.wd)[1] === 20 ? '20:00' : '20:30' }); else ctx.say(WHY[w]); }
  return {
    near(x, z, out) { if (dead || ctx.signal?.aborted || cur || busy || !ctx.foot) return; for (const d of doors) { const r = hypot(x - d.x, z - d.z); if (r < 4.2) out.push({ kind: 'sight', s: d, x: d.x, z: d.z, d: r, r: 4.2, icon: '🏬', name: ctx.tr('더현대 서울'), label: ctx.tr(st0() === 'open' ? '더현대 서울에 들어가기' : '더현대 서울 영업시간 보기'), run: nearby(d, 4.2, () => knock(d)) }); } },
    poll() { if (cur && !live(cur)) leave(true); },
    leave: () => leave(true),
    dispose() { if (!dead) { dead = true; leave(true); fade.remove(); flash.remove(); } },
    /** for tests: the visit now going on, and doors */
    get visit() { return cur; }, enter, doors, control, act: { call: () => cur && call(cur), photo: () => cur && photo(cur), coffee: () => cur && coffee(cur), sit: i => cur && sit(cur, i), inner, to(l, x, z, yaw = 0) { const c = cur; if (!c) return; c.level = l; c.x = x; c.z = z; c.y = Y[l]; c.yaw = yaw; c.cr = undefined; arrive(c); place(c); } },
  };
}
export { TREE, BEDS, EAVE };
