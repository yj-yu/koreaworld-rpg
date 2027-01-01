// What shops and households leave on the pavement (props-ext/street-clutter.js, house-goods.js) has weight: signs rock and fall over,
// crates and parcels slide or topple, rubbish bags are shoved aside, a shared scooter lies on its side until somebody stands it up.
// Each thing is a box that rolls about its own lower edges. A push below what it takes to lift that edge only rocks it, so how hard
// one has to walk into something follows from its height, its foot and its weight. Next to a wall it stays leaning there.
// Nothing is drawn or stored twice: the matrix of the instance itself moves. `moved` keeps the few that no longer stand where the
// street was laid out, so that the next layout puts them back where they fell.
// Weights, friction and how much is lost in a fall are estimates; the boxes are those of the models (tests/knock.mjs).
import { touch } from '../app-ext/prop-levels.js';
const { sin, cos, PI, hypot, max, min, abs, floor, sqrt, sign } = Math, G9 = 9.81, Q = PI / 2, ME = 70, FORCE = 230;
const clamp = (x, a, b) => min(b, max(a, x));

// part of street-clutter.js: [x0, x1, z0, z1, height, kg, soft: only slides, label]
const SIGN = '간판 세우기', BOX = '상자 세우기', POT = '화분 세우기';
export const THINGS = {
  0: [-.33, .33, -.24, .24, 1.08, 6, 0, SIGN], 1: [-.28, .74, -.22, .22, .71, 11, 0, BOX], 2: [-.21, .68, -.17, .17, 1.0, 20, 0, BOX],
  3: [-.59, .57, -.25, .25, 1.2, 20, 0, '킥보드 세우기'], 4: [-.84, .60, -.27, .47, .69, 14, 1], 5: [-.36, .36, -.92, .92, 1.1, 115, 0],
  6: [-.31, .31, -.22, .02, 1.93, 3, 0, SIGN], 8: [-.25, .25, -.25, .25, 1.38, 15, 0, SIGN],
  9: [-.26, .24, -.19, .21, .43, 5, 1], 10: [-.15, .13, -.11, .12, .24, 1.5, 1], 11: [-.14, .14, -.12, .12, .35, 3, 0, '통 세우기'], 12: [-.35, .34, -.26, .26, .21, 4, 1],
  13: [-.23, .17, -.17, .19, .82, 6, 0, POT], 14: [-.17, .17, -.15, .15, .60, 4, 0, POT], 15: [-.15, .17, -.18, .15, .45, 3, 0, POT], 16: [-.31, .31, -.20, .20, .33, 7, 1],
  18: [-.85, .85, -.35, .22, 1.0, 15, 0, '자전거 세우기'],
};
// What a shop puts out. Its own people look after it (shopkeeper.js); the rest is left to whoever walks past (npc/street-scenes.js)
export const SHOP = new Set([0, 1, 2, 6, 8]);          // board, parcels, crates, banner, light box
export const keyOf = (part, x, z) => (part * 4096 + (Math.round(x * 20) & 4095)) * 65536 + (Math.round(z * 20) & 65535);

// How far the middle has moved along the fall and how high it is, when the box has rolled by an angle t. a: half height, b: half depth
export function roll(a, b, t, out = {}) {
  const s = t < 0 ? -1 : 1, u = abs(t), q = floor(u / Q + 1e-9), f = max(0, u - q * Q), A = q & 1 ? b : a, B = q & 1 ? a : b;
  out.go = s * (q * (a + b) + A * sin(f) + B * (1 - cos(f))); out.up = A * cos(f) + B * sin(f); out.slope = s * (B * cos(f) - A * sin(f)); out.q = q; out.f = f; return out;
}
const rl = {};
// What stands on two wheels in a line turns on them, not on the edge of the box round its handlebar: how much lower it is while it
// tips over or comes up, as far as the end of the handlebar allows. It falls to its left or right, wherever the push comes from
const WHEELS = new Set([3, 18]);
export const sunk = (o, r) => (WHEELS.has(o.part) && !r.q && o.b < .45 ? min(max(0, o.b - .07) * sin(r.f), 2 * o.a * cos(r.f)) : 0);
// One step of the rolling. Returns the speed of an edge that came down hard, else 0.
export function turn(o, dt) {
  const { a, b } = o; let hit = 0; roll(a, b, o.t, rl);
  if (!o.w && rl.f < 1e-4) return 0;
  const was = floor(abs(o.t) / Q + 1e-9), side = sign(o.t || o.w); if (!o.air) o.w -= G9 * (rl.f < 1e-4 ? side * (rl.q & 1 ? a : b) * sign(o.w * side || 1) : rl.slope) / (4 / 3 * (a * a + b * b)) * dt;
  const t = o.t, n = t + o.w * dt, edge = n * t < 0 ? 0 : floor(abs(n) / Q + 1e-9) !== was && abs(t) - was * Q > 1e-4 ? side * Q * max(was, floor(abs(n) / Q + 1e-9)) : null;
  o.t = n; if (abs(n) >= o.most && !o.air) { o.t = side * o.most; hit = abs(o.w) * a * 2; o.w *= -.2; if (abs(o.w) < .5) { roll(a, b, o.t, rl); if (rl.slope * side < 0) { o.w = 0; o.lean = true; } } return hit; }
  if (edge !== null && !o.air) { hit = abs(o.w) * hypot(a, b) * 2; o.w *= edge ? .22 : .5; if (abs(o.w) < (edge ? .9 : .25)) { o.w = 0; o.t = edge; } else o.t = edge + sign(o.w) * 2e-4; }
  return hit;
}
// The speed about its lower edge that somebody walking into it at `v` gives it, 0 when it only slides or does not budge
export function shove(o, v, m = ME, force = FORCE) {
  const at = min(1.05, o.a * 1.8); if (o.soft || at < o.b / .6 || o.kg * G9 * o.b > force * at) return 0;
  const inert = o.kg * 4 / 3 * (o.a * o.a + o.b * o.b); return v * m / (m + inert / (at * at)) / at;
}

// Room between two capsules { ax, az, bx, bz, r }
const off = (x, z, o) => { const ex = o.bx - o.ax, ez = o.bz - o.az, l = ex * ex + ez * ez, t = l ? max(0, min(1, ((x - o.ax) * ex + (z - o.az) * ez) / l)) : 0; return hypot(x - o.ax - ex * t, z - o.az - ez * t); };
const gap = (a, b) => min(off(a.ax, a.az, b), off(a.bx, a.bz, b), off(b.ax, b.az, a), off(b.bx, b.bz, a)) - a.r - b.r;

export function createKnock({ st, g, coll, hands, G = () => globalThis.__game }) {
  const row = [], cars = [];
  const P = st.pos, near = [], cand = { x: 0, y: 0, z: 0 }; let down = null, at = { x: NaN, z: 0 }, seen = -1, scan = 0, noise = -9, clock = 0, quiet = 0, heavy = 0;
  const store = () => G()?.scene?.userData?.clutter;
  const cue = (o, v, name = o.soft ? 'hit_person_2' : 'hit_prop') => { if (quiet > 0 || v < .5) return; quiet = .12; if (v > 1.6) noise = clock; globalThis.__koopSfx?.cue?.(name, clamp(v / 9, .05, .55), o.x, o.z, { rate: clamp(1.5 - o.kg / 40, .8, 1.45) * (.94 + Math.random() * .12) }); };

  function take(S, part, m, i) {
    const T = THINGS[part], e = m.instanceMatrix.array, k = i * 16, s = hypot(e[k], e[k + 1], e[k + 2]) || 1, down = e[k + 5] / s < .5;
    const c = down ? hypot(e[k], e[k + 2]) / s : 1, X = e[k] / s / c, Z = -e[k + 2] / s / c, lx = (T[0] + T[1]) / 2 * s, lz = (T[2] + T[3]) / 2 * s;
    const o = { S, part, i, v: S.version, key: keyOf(part, e[k + 12], e[k + 14]), cos: X, sin: Z, s, lx, lz, a: T[4] / 2 * s, hx: (T[1] - T[0]) / 2 * s, hz: (T[3] - T[2]) / 2 * s, b: 0, kg: T[5], soft: T[6], label: T[7], ox: 0, oz: 0, dx: 0, dz: 1, w: 0, t: 0, vx: 0, vz: 0, spin: 0, vy: 0, up: 0, air: false, most: 9, lean: false, live: false, raise: null, tilt: 0, x: 0, z: 0, y: e[k + 13], since: 0, by: 0, held: 0 };
    face(o, 0, 1); o.ox = o.x = e[k + 12] + X * lx + Z * lz; o.oz = o.z = e[k + 14] - Z * lx + X * lz;
    if (down) { o.t = Q; o.y -= .08; const h = o.a - (T[4] / 2) * s; o.ox = o.x = e[k + 12] + X * lx + o.dx * (o.a - h); o.oz = o.z = e[k + 14] - Z * lx + o.dz * (o.a - h); roll(o.a, o.b, Q, rl); o.ox -= o.dx * rl.go; o.oz -= o.dz * rl.go; }          // laid out lying on its side
    o.x0 = o.x; o.z0 = o.z; o.y0 = o.y; return o;
  }
  // The side it falls to: one of its own four. Only while it stands on a face.
  function face(o, x, z) { const gx = x * o.cos + z * o.sin, gz = z * o.cos - x * o.sin; o.dx = gx; o.dz = gz; o.b = x ? o.hx : o.hz; o.wide = x ? o.hz : o.hx; o.fx = x; o.fz = z; }
  function look() {
    const S = store(); if (!S?.kinds) { near.length = 0; return; } const R = st.mode === 'drive' ? 16 : 7; if (S.version === seen && hypot(P.x - at.x, P.z - at.z) < 1.5) return;
    seen = S.version; at = { x: P.x, z: P.z }; near.length = 0; const mine = new Set();
    for (const o of S.moved.values()) { if (o.v !== S.version) { if (hypot(o.x - P.x, o.z - P.z) > 200) S.moved.delete(o.key); continue; } mine.add(o.part * 4096 + o.i); if (hypot(o.x - P.x, o.z - P.z) < R + 4 || o.live) near.push(o); }
    gather(S, P, R, mine); for (const c of cars) c.x = NaN;
  }
  function gather(S, p, R, mine) {
    for (const part in THINGS) { const m = S.mesh(+part), e = m?.instanceMatrix?.array; if (e) for (let i = 0; i < m.count; i++) if (abs(e[i * 16 + 12] - p.x) < R && abs(e[i * 16 + 14] - p.z) < R && abs(e[i * 16 + 13] - p.y) < 4 && !mine.has(part * 4096 + i)) near.push(take(S, +part, m, i)); }
  }
  // Writes the pose into the instance that is drawn, and into the copy that the next layout of the street reads.
  function write(o) {
    const S = o.S; roll(o.a, o.b, o.t, rl); o.x = o.ox + o.dx * rl.go; o.z = o.oz + o.dz * rl.go; const y = o.y + o.up + rl.up - sunk(o, rl) + (rl.q & 1 ? .012 : 0), ct = cos(o.t + o.tilt), sn = sin(o.t + o.tilt), ux = o.dz, uz = -o.dx, M = o.m ||= new Float32Array(16);
    const col = (k, x, yy, z, s) => { const d = (ux * x + uz * z) * (1 - ct); M[k] = (x * ct + (-uz * yy) * sn + ux * d) * s; M[k + 1] = (yy * ct + (uz * x - ux * z) * sn) * s; M[k + 2] = (z * ct + ux * yy * sn + uz * d) * s; };          // turned about the edge
    col(0, o.cos, 0, -o.sin, o.s); col(4, 0, 1, 0, o.s); col(8, o.sin, 0, o.cos, o.s); const lx = o.lx / o.s, ly = o.a / o.s, lz = o.lz / o.s;
    M[12] = o.x - M[0] * lx - M[4] * ly - M[8] * lz; M[13] = y - M[1] * lx - M[5] * ly - M[9] * lz; M[14] = o.z - M[2] * lx - M[6] * ly - M[10] * lz; M[15] = 1;
    if (o.v === S.version) { const m = S.mesh(o.part); m.instanceMatrix.array.set(M, o.i * 16); touch(m.instanceMatrix, o.i); if (m.boundingSphere) m.boundingSphere = null; }
  }
  function wake(o) {
    if (!o.live) { o.live = true; if (!o.S.moved.has(o.key)) { if (o.S.moved.size > 160) o.S.moved.delete(o.S.moved.keys().next().value); o.S.moved.set(o.key, o); } } o.since = 0;
  }
  // Room to fall into: the angle at which its upper edge meets a wall
  function room(o) {
    const y = o.y + .4; let d = 0; for (; d < o.a * 2; d += .08) { cand.x = o.ox + o.dx * (o.b + d); cand.z = o.oz + o.dz * (o.b + d); cand.y = o.y; const x = cand.x, z = cand.z; coll?.push?.(cand, .04, y); if (abs(cand.x - x) + abs(cand.z - z) > .001) break; }
    o.most = d >= o.a * 2 ? 9 : Math.asin(clamp(d / (o.a * 2), 0, 1)); o.lean = false;
  }
  function pushed(o, nx, nz, v, force) {          // n: the way it is pushed
    const lx = nx * o.cos - nz * o.sin, lz = nx * o.sin + nz * o.cos; wake(o); o.by = 1; const still = !o.t && !o.w;
    if (still) { const x = !WHEELS.has(o.part) && abs(lx) > abs(lz); face(o, x ? sign(lx) : 0, x ? 0 : sign(lz) || 1); const w = shove(o, v * max(abs(lx), abs(lz)), ME, force); if (w) { room(o); o.w = w; return true; } }
    else if (abs(o.t) < Q * .7 && !o.lean) { const c = nx * o.dx + nz * o.dz, w = shove(o, v * abs(c), ME, force); if (w && c * (o.t || o.w) > 0 && abs(o.w) < w) o.w = sign(c) * w; return true; }
    if (o.kg * G9 * .5 > force) return false; const go = v * ME / (ME + o.kg) * (o.soft ? .5 : .9), was = o.vx * nx + o.vz * nz; if (was < go) { o.vx += nx * (go - was); o.vz += nz * (go - was); } return true;
  }

  // ---- the player on foot
  function body(dt) {
    const V = g.velVec || { x: 0, z: 0 }, R = .27; for (const o of near) {
      if (o.raise || o.air || o.v !== o.S.version || abs(o.y - P.y) > 1.2) continue; const dx = P.x - o.x, dz = P.z - o.z; if (abs(dx) > 1.6 || abs(dz) > 1.6) continue;
      roll(o.a, o.b, o.t, rl); const odd = rl.q & 1, tilt = rl.f > .02, high = (odd ? o.b : o.a) * 2; if (P.y > o.y + high - .06) continue; const held = o.lean || o.live && o.most < 1.3; if (tilt && rl.f > .5 && !held) continue;          // held: a wall is behind it, so nobody gets through
      // in the box's own frame: along the fall and across it
      const u = dx * o.dx + dz * o.dz, w = dx * o.dz - dz * o.dx, hu = odd ? o.a : o.b, hw = o.wide, qu = clamp(u, -hu, hu), qw = clamp(w, -hw, hw); let nu = u - qu, nw = w - qw, d = hypot(nu, nw), out = R - d; if (out <= 0) continue;
      if (d > 1e-4) { nu /= d; nw /= d; } else if (hu - abs(u) < hw - abs(w)) { nu = sign(u) || 1; nw = 0; out = R + hu - abs(u); } else { nu = 0; nw = sign(w) || 1; out = R + hw - abs(w); }
      const nx = nu * o.dx + nw * o.dz, nz = nu * o.dz - nw * o.dx, into = -(V.x * nx + V.z * nz);          // n: from it to the player
      if (high < .30) { if (into > 1 && !o.vx && !o.vz) { wake(o); o.vx -= nx * into * .45; o.vz -= nz * into * .45; cue(o, into * .6); } continue; }          // low enough to step over: a foot catches it
      if (tilt && !o.lean && nu * o.t < 0) out -= min(1.05, o.a * 1.8) * sin(rl.f);          // it leans away already
      if (out <= 0) continue; const first = !o.live, moves = into > .6 && pushed(o, -nx, -nz, into, into > 3 ? FORCE * 1.7 : FORCE), k = moves && !(o.live && o.most < 1.3) ? clamp(o.kg / (o.kg + 14), .12, .8) : 1;
      P.x += nx * min(out, .3) * k; P.z += nz * min(out, .3) * k; if (into > .6 && (first || o.quiet !== true)) { cue(o, into * (moves ? .8 : .5)); o.quiet = true; if (into > 3 && o.kg > 12 && clock > heavy) { heavy = clock + 1.2; hands?.react?.('bumped', { arg: { x: 0, z: 1, hard: min(.6, into / 9) }, seconds: .8 }); } }
    }
  }
  // ---- a car: whatever it meets flies. b: { x, y, z, fx, fz (where its nose points), L, W (half length, half width), vx, vz, kg }.
  // Returns the share of its speed that it keeps.
  function rammed(b, by) {
    const v = hypot(b.vx, b.vz); let keep = 1; if (v < 1) return keep; const nx = b.vx / v, nz = b.vz / v;
    for (const o of near) {
      if (o.air || o.raise || o.v !== o.S.version || abs(o.y - b.y) > 1.6) continue; const dx = o.x - b.x, dz = o.z - b.z, l = dx * b.fx + dz * b.fz, s = dx * b.fz - dz * b.fx, r = min(o.hx, o.hz); if (abs(l) > b.L + r || abs(s) > b.W + r || hypot(o.vx, o.vz) > v) continue;
      const k = b.kg / (b.kg + o.kg), out = clamp((dx * nz - dz * nx) / b.W, -1, 1) * v * .25; roll(o.a, o.b, o.t, rl); wake(o); if (rl.f < 1e-3 && !(rl.q & 1)) { const x = nx * o.cos - nz * o.sin, z = nx * o.sin + nz * o.cos, big = !WHEELS.has(o.part) && abs(x) > abs(z); if (!o.t) face(o, big ? sign(x) : 0, big ? 0 : sign(z) || 1); }
      o.most = 9; o.lean = false; o.by = by; const side = o.dx * nx + o.dz * nz < 0 ? -1 : 1; o.vx = b.vx * k * 1.05 + nz * out; o.vz = b.vz * k * 1.05 - nx * out; o.vy = min(5, v * .24) * (o.soft || o.kg > 60 ? .5 : 1); o.air = o.vy > .8; if (!o.soft) o.w = side * min(9, v / (o.a * 2)) * (o.kg > 60 ? .4 : 1);
      keep *= 1 - o.kg / b.kg; globalThis.__koopSfx?.impact?.('prop', v, o.x, o.z, v > 6); noise = clock;
    }
    return keep;
  }
  const hull = { x: 0, y: 0, z: 0, fx: 0, fz: 0, L: 0, W: 0, vx: 0, vz: 0, kg: 1500 };
  function driven() {
    const c = st.car, v = c?.speed || 0; if (!c?.pos || abs(v) < 1 || c.agl > 2) return; const sp = G()?.fleet?.specs?.[G().fleet.currentId], fx = -sin(c.yaw), fz = -cos(c.yaw);
    hull.x = c.pos.x; hull.y = c.pos.y; hull.z = c.pos.z; hull.fx = fx; hull.fz = fz; hull.L = (sp?.length || 4.7) / 2; hull.W = (sp?.width || 1.9) / 2; hull.vx = fx * v; hull.vz = fz * v; hull.kg = 1500;
    c.speed *= rammed(hull, 1);
  }
  // Other cars keep to the road. One that a crash has thrown off it (traffic-ext/impacts.js, `skid`) takes along what stands there.
  function others(dt) {
    if ((scan -= dt) < 0) { scan = .1; const was = cars.splice(0); const T = G()?.traffic; for (const L of [T?.agents, T?.parked]) if (L) for (const ag of L) { const k = ag.skid; if (k && ag.motion && hypot(k.vx, k.vz) > 1 && abs(ag.motion[4] - P.x) < 80 && abs(ag.motion[6] - P.z) < 80) cars.push(was.find(c => c.ag === ag) || { ag, x: NaN, z: 0 }); } }
    const S = cars.length && store(); if (!S?.kinds) return;
    for (const c of cars) {
      const { ag } = c, m = ag.motion, k = ag.skid; if (!k || k.height > 1) continue;
      if (!(hypot(m[4] - c.x, m[6] - c.z) < 2)) { c.x = m[4]; c.z = m[6]; const mine = new Set(); for (const o of near) if (o.v === S.version) mine.add(o.part * 4096 + o.i); for (const o of S.moved.values()) if (o.v === S.version && !mine.has(o.part * 4096 + o.i)) { mine.add(o.part * 4096 + o.i); if (hypot(o.x - c.x, o.z - c.z) < 8) near.push(o); } gather(S, { x: m[4], y: m[5], z: m[6] }, 8, mine); }
      hull.x = m[4]; hull.y = m[5]; hull.z = m[6]; hull.fx = m[7]; hull.fz = m[8]; hull.L = (ag.len || 4.7) / 2; hull.W = (ag.wid || 1.9) / 2; hull.vx = k.vx; hull.vz = k.vz; hull.kg = ag.isBus ? 11000 : ag.len > 5.5 ? 5000 : 1500;
      const q = rammed(hull, 2); k.vx *= q; k.vz *= q;
    }
  }
  // What has come to lie follows the fall of the pavement, or its far end would sink into it
  function slope(o, lying, dt) {
    let to = 0; if (lying) { const S = G()?.surfaceAt, l = o.a * .9, x = o.ox + o.dx * rl.go, z = o.oz + o.dz * rl.go, p = S?.(x + o.dx * l, z + o.dz * l, o.y + .3, 1.2), q = S?.(x - o.dx * l, z - o.dz * l, o.y + .3, 1.2); if (Number.isFinite(p) && Number.isFinite(q) && abs(p - q) < l) { to = -Math.atan2(p - q, 2 * l); o.y = max(o.y, (p + q) / 2 - .005); } }
    o.tilt += (to - o.tilt) * min(1, dt * 14);
  }
  function move(o, dt) {
    if (o.raise) { slope(o, false, dt); const r = o.raise; r.t += dt; const k = min(1, r.t / r.of), e = k * k * (3 - 2 * k); o.t = r.from + (r.to - r.from) * e; o.y = r.y0 + (r.y1 - r.y0) * e; if (k >= 1) { o.t = r.to; o.w = 0; if (r.to) { roll(o.a, o.b, o.t, rl); o.ox += o.dx * rl.go; o.oz += o.dz * rl.go; o.t = 0; } o.raise = null; cue(o, 1.2); o.live = false; } write(o); return; }
    const v = hypot(o.vx, o.vz);
    if (v) { cand.x = o.x + o.vx * dt; cand.y = o.y; cand.z = o.z + o.vz * dt; const x = cand.x, z = cand.z; coll?.push?.(cand, min(o.hx, o.hz), o.y + .3); const ex = cand.x - x, ez = cand.z - z, e = hypot(ex, ez); o.ox += cand.x - o.x; o.oz += cand.z - o.z; if (e > 1e-4) { const n = (o.vx * ex + o.vz * ez) / e; if (n < 0) { cue(o, -n); o.vx -= ex / e * n * 1.2; o.vz -= ez / e * n * 1.2; } } }
    if (o.air) { o.vy -= G9 * dt; o.up += o.vy * dt; if (o.up <= 0) { o.up = 0; cue(o, abs(o.vy)); o.vx *= .62; o.vz *= .62; o.w *= .6; o.vy *= -.28; if (o.vy < .7) { o.vy = 0; o.air = false; } } }
    else if (v) { const k = max(0, v - .5 * G9 * dt) / v; o.vx *= k; o.vz *= k; }
    const hit = turn(o, dt); if (hit > .4) cue(o, hit);
    roll(o.a, o.b, o.t, rl); const X = o.ox + o.dx * rl.go, Z = o.oz + o.dz * rl.go, h = G()?.surfaceAt?.(X, Z, o.y + .3, 1.2); if (Number.isFinite(h) && abs(h - .005 - o.y) < 1.5) { const y = h - .005; o.y = y > o.y ? min(y, o.y + 2 * dt) : max(y, o.y - 4 * dt); }
    slope(o, rl.q & 1 && !o.lean && !o.air, dt); write(o); if (!o.w && !o.air && !o.vx && !o.vz && (rl.f < 1e-3 || o.lean)) { if ((o.since += dt) > .3) { o.live = false; o.quiet = false; if (lies(o)) down?.(o); } } else o.since = 0;
  }

  const lies = o => { roll(o.a, o.b, o.t, rl); return !o.live && !o.raise && !o.soft && o.label && (rl.q & 1 || rl.q === 2 || o.lean); };
  // Up again: the hand takes its upper end and follows it
  async function stand(o) {
    if (hands.busy || !lies(o)) return; const full = 2 * PI * Math.round(o.t / (2 * PI)), top = () => { roll(o.a, o.b, o.t, rl); const n = o.t < 0 ? -1 : 1, l = o.a * .8; return { x: o.x + o.dx * sin(o.t) * l, y: o.y + rl.up - sunk(o, rl) + cos(o.t) * l * (abs(o.t - full) < 1.6 ? 1 : -1), z: o.z + o.dz * sin(o.t) * l, n }; };
    const s = top(), e = hypot(P.x - o.x, P.z - o.z) || 1, stay = { x: s.x + (P.x - s.x) / (hypot(P.x - s.x, P.z - s.z) || 1) * .42, z: s.z + (P.z - s.z) / (hypot(P.x - s.x, P.z - s.z) || 1) * .42 }; void e;
    await hands.do('pick_up', top, { stand: stay, reach: .45, hold: 1.0, back: .35, arg: { two: true, wide: .16, k: 0 }, touch: () => { raise(o); } });
  }
  // It comes from the height it lies at to the ground where it will stand, which may be on the other side of a kerb
  function raise(o, of = .9) {
    wake(o); o.lean = false; o.most = 9; o.held = clock + of + .5; const to = 2 * PI * Math.round(o.t / (2 * PI)); roll(o.a, o.b, to, rl); const h = G()?.surfaceAt?.(o.ox + o.dx * rl.go, o.oz + o.dz * rl.go, o.y + .3, 1.2);
    o.raise = { t: 0, of, from: o.t, to, y0: o.y, y1: Number.isFinite(h) && abs(h - .005 - o.y) < .4 ? h - .005 : o.y };
  }
  // For somebody else who takes hold of it (shopkeeper.js): the upper end, and the thing on its feet moved to (x, z)
  function grip(o) { roll(o.a, o.b, o.t, rl); const l = o.a * .8; return { x: o.x + o.dx * sin(o.t) * l, y: o.y + rl.up - sunk(o, rl) + abs(cos(o.t)) * l, z: o.z + o.dz * sin(o.t) * l }; }
  // Where to stand for that: beyond the upper end, or beside it if a wall is there
  function places(o) {
    const t = grip(o), l = hypot(t.x - o.x, t.z - o.z), ux = l > .05 ? (t.x - o.x) / l : o.dx, uz = l > .05 ? (t.z - o.z) / l : o.dz;
    return [[.5, 0], [0, .55 + o.wide], [0, -.55 - o.wide]].map(([a, b]) => ({ x: t.x + ux * a + uz * b, z: t.z + uz * a - ux * b }));
  }
  function drag(o, x, z) { if (o.t || o.raise || o.v !== o.S.version) return; wake(o); o.vx = o.vz = 0; o.ox += x - o.x; o.oz += z - o.z; }
  return {
    all: near, stand, lies, raise, grip, places, there: o => o.v === o.S.version, drag, set down(f) { down = f; }, get noise() { return clock - noise; },
    near(x, z, out) { if (hands.busy || G()?.loose?.held || G()?.loose?.load) return; let best = null, bd = 1.3; for (const o of near) { if (o.v !== o.S.version || abs(o.y - P.y) > .8 || !lies(o)) continue; const d = max(0, hypot(o.x - x, o.z - z) - .3); if (d < bd) { bd = d; best = o; } } if (best) out.push({ kind: 'upright', x: best.x, z: best.z, d: bd + .45, r: 1.4, icon: '🫴', label: best.label, thing: best }); },
    // For citizens, who walk around them (carjack.js): put({ ax, az, bx, bz, r, y0, y1, pk }), pk 2: the player is not simply pushed off, unlike by a lamp post
    bodies(R, put) {
      const S = store(); if (!S?.kinds) return; row.length = 0; let held = null; for (const o of near) if (clock < o.held && o.v === S.version) (held ||= new Set()).add(o.part * 4096 + o.i);          // in somebody's hands: they stand close to it
      for (const part in THINGS) { const T = THINGS[part], m = S.mesh(+part), e = m?.instanceMatrix?.array; if (!e) continue; const X = (T[1] - T[0]) / 2, Z = (T[3] - T[2]) / 2, long = X > Z, r = min(X, Z), l = max(X, Z) - r, cx = (T[0] + T[1]) / 2, cz = (T[2] + T[3]) / 2;
        for (let i = 0; i < m.count; i++) { const k = i * 16, x = e[k + 12], z = e[k + 14]; if (abs(x - P.x) > R || abs(z - P.z) > R || held?.has(part * 4096 + i)) continue; const mx = x + e[k] * cx + e[k + 8] * cz + e[k + 4] * T[4] / 2, mz = z + e[k + 2] * cx + e[k + 10] * cz + e[k + 6] * T[4] / 2, q = long ? 0 : 8, ux = e[k + q] * l, uz = e[k + q + 2] * l; const o = { ax: mx - ux, az: mz - uz, bx: mx + ux, bz: mz + uz, r, y0: e[k + 13] - .5, y1: e[k + 13] + 1.5, pk: 2 }; row.push(o); put(o); } }
      // two things with less room between them than a body needs are one thing to walk around, or somebody ends up wedged between them
      for (let i = 1, n = row.length; i < n; i++) for (let j = 0; j < i; j++) { const a = row[i], b = row[j]; if (abs(a.ax - b.ax) > 4 || abs(a.az - b.az) > 4 || gap(a, b) > .66) continue; const r = min(a.r, b.r), y0 = min(a.y0, b.y0), y1 = max(a.y1, b.y1);
        for (let k = 0; k < 4; k++) put({ ax: k & 1 ? a.bx : a.ax, az: k & 1 ? a.bz : a.az, bx: k & 2 ? b.bx : b.ax, bz: k & 2 ? b.bz : b.az, r, y0, y1, pk: 2 }); } // all round, so no corner is left to walk into
    },
    step(dt, hidden) {
      if (!(dt > 0) || hidden) return; dt = min(dt, .05); clock += dt; quiet -= dt; look(); others(dt); if (!near.length) return;
      if (st.mode === 'walk' && !st.seat && !st.bike) body(dt); else if (st.mode === 'drive') driven();
      for (const o of near) if (o.live) move(o, dt);
    },
  };
}
