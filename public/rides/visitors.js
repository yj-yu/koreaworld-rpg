// The visitors of Magic Island: couples, friends and families who stroll over the promenade, stop to watch, wait for a ride, get on and off.
// They are street guests of npc.js (N.guests), so the realistic people draw them and they cost no draw call of their own.
// Where they can walk comes with the shapes (visitors_map() in scripts/blender/gen_a79_magic_island.py). How many there are is an ESTIMATE by hour.
import { stage, LENGTH, STAY, OPEN, CLOSE } from './ride-motion.js';
const { hypot, sin, cos, atan2, PI, min, max, floor, round, abs, sqrt } = Math;
export const SIT = .46, PACE = 1.15, REACH = 75, THIN = .35; // metres a second towards a seat; how far away visitors are still worked out; share of the far street crowd that stays while they are here, so that the total does not grow
const rnd = n => { const v = sin(n * 127.1 + 11.7) * 43758.5453; return v - floor(v); };
const wrap = a => atan2(sin(a), cos(a)), ease = k => (k = max(0, min(1, k)), k * k * (3 - 2 * k));
/** share of the usual crowd at an hour (estimate: fullest in the afternoon, thin before closing) */
export const crowd = h => (h < OPEN || h >= CLOSE ? 0 : h < 11 ? .5 : h < 13 ? .8 : h < 18 ? 1 : h < 20 ? .85 : h < 21.5 ? .55 : .25);

/** Groups of visitors: [[{ age, sex }, ...], ...], the first one leads. Shares are an estimate. */
export function groups(n, seed = 7) {
  const out = []; let k = seed * 100, left = n;
  while (left > 0) {
    const kind = rnd(++k), a = rnd(++k), s = rnd(++k) < .5 ? '남자' : '여자', o = s === '남자' ? '여자' : '남자';
    const g = kind < .4 ? [{ age: 19 + round(a * 11), sex: s }, { age: 19 + round(a * 10), sex: o }]
      : kind < .72 ? [0, 1, 2].slice(0, 2 + (a > .55)).map(i => ({ age: 14 + round(a * 9) + (i & 1), sex: s }))
      : [{ age: 34 + round(a * 9), sex: s }, { age: 7 + round(a * 4), sex: rnd(++k) < .5 ? '남자' : '여자' }, ...(a > .4 ? [{ age: 33 + round(a * 8), sex: o }] : [])];
    out.push(g.slice(0, left)); left -= g.length;
  }
  return out;
}

/** The map of the promenade: which places are open, and the way from everywhere to one place */
export function createMap({ x: x0, z: z0, step, rows }) {
  const W = rows[0].length, H = rows.length, open = new Uint8Array(W * H), cells = [];
  rows.forEach((r, j) => { for (let i = 0; i < W; i++) if (r[i] === '.') { open[j * W + i] = 1; cells.push(j * W + i); } });
  const at = c => [x0 + (c % W) * step, z0 + floor(c / W) * step], near8 = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];
  // the open place next to a point
  const cell = (x, z) => { const i = round((x - x0) / step), j = round((z - z0) / step); let best = -1, d = 1e9; for (let r = 0; r < 6 && best < 0; r++) for (let b = -r; b <= r; b++) for (let a = -r; a <= r; a++) { const u = i + a, v = j + b; if (u < 0 || v < 0 || u >= W || v >= H || !open[v * W + u]) continue; const e = hypot(x0 + u * step - x, z0 + v * step - z); if (e < d) { d = e; best = v * W + u; } } return best; };
  function next(c, u, v) { const i = c % W + u, j = floor(c / W) + v; if (i < 0 || j < 0 || i >= W || j >= H || !open[j * W + i]) return -1; return u && v && !(open[c + u] && open[c + v * W]) ? -1 : j * W + i; }
  /** steps from every place to `goal` */
  function field(goal) { const f = new Uint16Array(W * H).fill(65535), q = [goal]; f[goal] = 0; for (let k = 0; k < q.length; k++) { const c = q[k]; for (let e = 0; e < 4; e++) { const n = next(c, ...near8[e]); if (n >= 0 && f[n] === 65535) { f[n] = f[c] + 1; q.push(n); } } } return f; }
  /** one place further along a field, by a way that differs from person to person */
  function down(f, c, luck) { let best = -1, v = 1e9; near8.forEach(([a, b], k) => { const n = next(c, a, b); if (n < 0 || f[n] >= f[c]) return; const w = f[n] + (k > 3 ? -.1 : 0) + .6 * rnd(luck + n * 3.7); if (w < v) { v = w; best = n; } }); return best; }
  const isOpen = (x, z) => { const i = round((x - x0) / step), j = round((z - z0) / step); return i >= 0 && j >= 0 && i < W && j < H && !!open[j * W + i]; };
  return { cells, at, cell, field, down, isOpen };
}

/**
 * Where somebody with a seat in a ride is, u seconds into the run (the first STAY seconds are for getting off and on).
 * Two companies take turns: `mine` rides this run and waited for it, the other one has just been round. Returns { k, move }: k 0 at the edge, 1 in the seat.
 */
export function boarding(mine, u, far, late) {
  const T = far / PACE, t = mine ? u - 10 - late : u - .8 - late;
  if (u >= STAY) return { k: mine ? 1 : 0, move: false };
  const k = max(0, min(1, t / T)); return { k: mine ? k : 1 - k, move: t > 0 && t < T };
}
const BARS = { name: 'hold_bars', hold: true, two: true }, LAP = { name: 'hands_lap', hold: true, two: true };
export const LATE = 3; // seconds over which a company sets off

/**
 * The seats somebody can get to: [{ i, e, a0, a, far, back }], in by the open side at angle a0 and e metres from the middle, then round the ring to
 * the seat at angle a. `back`: how far behind the first of a line they wait. Only the great swing has room to walk round it (its platform).
 */
export function seatWays(kind, [r, , count], ways) {
  const out = ways.map(([i, e]) => { const a = 2 * PI * i / count; return { i, e, a0: a, a, far: e - r, back: 0 }; }); if (kind !== 'swing') return out;
  const used = new Map(), had = new Set(ways.map(w => w[0]));
  for (let i = 0; i < count; i++) {
    if (had.has(i)) continue; const a = 2 * PI * i / count; let best = null;
    for (const w of out) { if (w.back) continue; const far = w.e - r + abs(wrap(a - w.a)) * (r + ROUND); if (far < 11 && (!best || (used.get(w) || 0) < (used.get(best.w) || 0))) best = { w, far }; }
    if (!best) continue; const n = (used.get(best.w) || 0) + 1; if (n > 2) continue; used.set(best.w, n); out.push({ i, e: best.w.e, a0: best.w.a, a, far: best.far, back: .85 * n });
  }
  return out;
}
/** Height of the platform of the great swing over the promenade at a place measured from its middle (its corners are in the generator) */
export function platform(kind, x, z) { if (kind !== 'swing') return 0; const u = abs(x * .8473 - z * .5312), v = abs(x * .5312 + z * .8473); return .5 * ease(min((9.6 - u) / .3, (8.4 - v) / .3)); }
const ROUND = 1; // metres outside the seats on which people walk round

/**
 * @param host { X, Y, Z, walk, parts: { kind: part }, tours: { kind: { seats, size (of a car), act, out(t, car) } }, now(kind), seat(kind, i) -> { p, q }, mine() -> { kind, i } | null, player() -> Vector3, hour(), phone }
 */
export function createVisitors(host) {
  const { X, Y, Z, walk, phone } = host, map = createMap(walk), list = [], riders = [], packs = [], fields = new Map(), ground = walk.y;
  const SEATS = phone ? 3 : 5, STROLL = phone ? 10 : 24;
  let clock = 0, shown = false; list.thin = THIN; const tours = [];
  const person = (id, age, sex) => { const q = { id: 'island/' + id, npc: { uuid: 'island/' + id, age, sex }, age, sex, x: X, y: -1e4, z: Z, yaw: 0, mode: 'stand', seatHeight: SIT, smile: .55 }; list.push(q); return q; };
  const hide = q => { q.y = -1e4; q.tip = null; };

  // ---- two companies for every ride ----
  Object.entries(host.parts).forEach(([kind, p], r) => {
    const [radius] = p.seats, ways = seatWays(kind, p.seats, walk.ways[p.name]), n = min(kind === 'swing' ? 2 * SEATS : SEATS, ways.length), [cx, , cz] = p.at;
    for (const side of [0, 1]) for (let s = 0; s < n; s++) {
      const w = ways[floor((s + .5) * ways.length / n)], k = r * 100 + side * 40 + s, age = kind === 'chairs' ? 8 + round(rnd(k + .3) * 26) : 14 + round(rnd(k + .3) * 22);
      const q = person(`${kind}${side}${s}`, age, rnd(k + .7) < .5 ? '남자' : '여자'), off = side ? .42 : -.42;
      q.free = true; const E = w.e + w.back; riders.push({ q, kind, side, i: w.i, a: w.a, a0: w.a0, r: radius, e: E, cx, cz, off, far: w.far + w.back, late: rnd(k + .1) * LATE, ex: cx + sin(w.a0) * E + cos(w.a0) * off, ez: cz + cos(w.a0) * E - sin(w.a0) * off, luck: rnd(k + .9) });
    }
  });
  // ---- boats and trains: people get in and out inside the rock or the building, so they are only there while their car is in the open ----
  // Nobody fills a train to the last seat: every third one stays free. A phone shows fewer.
  Object.entries(host.tours || {}).forEach(([kind, T], r) => { for (let i = 0; i < T.seats; i++) {
    if (T.seats > 6 ? i % 3 === 2 || phone && i % 3 : phone && i % 2 && i > 1) continue; const k = 900 + r * 20 + i;
    const q = person(kind + i, (T.act ? 13 : 7) + round(rnd(k + .3) * (T.act ? 26 : 48)), rnd(k + .7) < .5 ? '남자' : '여자'); q.free = true; tours.push({ q, kind, i, T, car: floor(i / T.size), luck: rnd(k + .9) });
  } });
  function tour(o, now, share, P) { const s = host.now(o.kind), me = host.mine(); if (!s.on || o.luck > share || me && me.kind === o.kind && me.i === o.i || !o.T.out(s.t, o.car)) return hide(o.q); const seat = host.seat(o.kind, o.i); if (hypot(seat.p.x - P.x, seat.p.z - P.z) > REACH) return hide(o.q); sit(o.q, seat, .06, o.T.act ? BARS : LAP); }
  /** in a seat, tilted with it, and with the back against the rest */
  function sit(q, seat, b, act) {
    const f = seat.q, u = SIT, yaw = atan2(2 * (f.x * f.z + f.w * f.y), 1 - 2 * (f.x * f.x + f.y * f.y));
    q.x = seat.p.x - u * 2 * (f.x * f.y - f.w * f.z) - b * 2 * (f.x * f.z + f.w * f.y); q.y = seat.p.y - u * (1 - 2 * (f.x * f.x + f.z * f.z)) - b * 2 * (f.y * f.z - f.w * f.x); q.z = seat.p.z - u * 2 * (f.y * f.z + f.w * f.x) - b * (1 - 2 * (f.x * f.x + f.y * f.y));
    q.mode = 'sit'; q.an = 0; q.tableYaw = yaw; q.act = act; q.yaw = yaw; const c = cos(yaw / 2), n = -sin(yaw / 2); // what is left of the turn beside the yaw
    q.tip = [c * f.x + n * f.z, c * f.y + n * f.w, c * f.z - n * f.x, c * f.w - n * f.y];
  }
  const run = (kind, now) => { const D = LENGTH[kind] + STAY, s = stage(kind, now); return { n: round((now - (s.on ? s.t + STAY : STAY - s.left)) / D), u: s.on ? s.t + STAY : STAY - s.left }; };
  function ride(o, now, share, P) {
    const { q } = o, s = run(o.kind, now), mine = (s.n & 1) === o.side, me = host.mine(), b = boarding(mine, s.u, o.far, o.late);
    if (o.luck > share || hypot(X + o.ex - P.x, Z + o.ez - P.z) > REACH || me && me.kind === o.kind && me.i === o.i && b.k > .2) return hide(q);
    q.tip = null; q.act = null; q.mode = 'stand';
    if (b.k === 0) { q.x = X + o.ex; q.z = Z + o.ez; q.y = Y + ground + platform(o.kind, o.ex - o.cx, o.ez - o.cz); q.yaw = o.a0 + PI; q.an = o.luck < share * .22 ? -1 : 0; return; }
    const seat = host.seat(o.kind, o.i), low = seat.p.y - SIT;
    if (b.k === 1) return sit(q, seat, o.kind === 'chairs' ? 0 : .09, o.kind === 'chairs' ? LAP : BARS);
    // in from the edge, round the ring if the seat is not on this side, and up to it
    const turn = wrap(o.a - o.a0), arc = abs(turn) * (o.r + ROUND), first = arc ? o.e - o.r - ROUND : o.far, s1 = b.k * o.far, rad = o.e - min(s1, first) - max(0, s1 - first - arc), t = arc ? max(0, min(1, (s1 - first) / arc)) : 0, an = o.a0 + turn * t, side = o.off * (1 - b.k), dir = mine ? 1 : -1;
    q.x = X + o.cx + sin(an) * rad + cos(an) * side; q.z = Z + o.cz + cos(an) * rad - sin(an) * side; { const f = Y + ground + platform(o.kind, q.x - X - o.cx, q.z - Z - o.cz); q.y = f + (low - f) * ease(1 - ((1 - b.k) * o.far - .15) / 1.25); }
    q.yaw = mine ? an + PI : an; if (t > 0 && t < 1) q.yaw = an + dir * (turn > 0 ? 1 : -1) * PI / 2; if (mine && b.k > .85 && (t === 1 || !arc)) q.yaw += PI * ease((b.k - .85) / .15); q.mode = b.move ? 'walk' : 'stand'; q.an = b.move ? undefined : 0;
  }

  // ---- strollers ----
  const goals = [...Object.values(host.parts).map(p => map.cell(p.at[0] + p.seats[0] + 5, p.at[2] + 5)), ...Array.from({ length: phone ? 6 : 11 }, (_, i) => map.cells[floor(rnd(i + 40) * map.cells.length)])];
  const way = g => { if (!fields.has(g)) fields.set(g, map.field(g)); return fields.get(g); };
  groups(STROLL).forEach((g, i) => { const c = map.cells[floor(rnd(i * 3 + 5) * map.cells.length)], [x, z] = map.at(c); packs.push({ c, to: c, x, z, yaw: rnd(i) * 6, goal: goals[i % goals.length], rest: 0, luck: rnd(i + 70) * 900, v: 0, pace: .85 + .3 * rnd(i + 90), share: rnd(i + 20), who: g.map((p, k) => person(`walk${i}-${k}`, p.age, p.sex)) }); });
  function stroll(p, dt, share, P) {
    if (p.rest > 0) { p.rest -= dt; if (p.rest <= 0) { p.goal = goals[floor(rnd(p.luck += 1.7) * goals.length)]; if (p.goal === p.c) p.rest = 5; } }
    const [tx, tz] = map.at(p.to), dx = tx + .5 * (rnd(p.luck + p.to) - .5) - p.x, dz = tz + .5 * (rnd(p.luck - p.to) - .5) - p.z, d = hypot(dx, dz);
    if (p.rest <= 0 && d < .7) { p.c = p.to; const n = p.c === p.goal ? -1 : map.down(way(p.goal), p.c, p.luck); if (n < 0) p.rest = 9 + 22 * rnd(p.luck += 2.3); else p.to = n; }
    // stop for the player rather than walk through them
    const ax = P.x - X - p.x, az = P.z - Z - p.z, ahead = ax * sin(p.yaw) + az * cos(p.yaw), wait = abs(P.y - Y - ground) < 1.5 && ahead > 0 && ahead < 1.6 && abs(ax * cos(p.yaw) - az * sin(p.yaw)) < .9;
    const turn = d > .05 ? wrap(atan2(dx, dz) - p.yaw) : 0, want = p.rest > 0 || wait ? 0 : p.pace * max(.25, cos(min(1.4, abs(turn))));
    p.v += max(-2.2 * dt, min(1.4 * dt, want - p.v)); if (p.rest <= 0) p.yaw += max(-1.9 * dt, min(1.9 * dt, turn)); p.x += sin(p.yaw) * p.v * dt; p.z += cos(p.yaw) * p.v * dt;
    const n = p.who.length, still = p.rest > 0;
    p.who.forEach((q, k) => {
      if (p.share > share) return hide(q);
      // side by side where there is room, else behind one another; at rest they turn to each other
      let o = (k - (n - 1) / 2) * .62, b = k === 1 && n === 3 ? -.12 : 0; const c = cos(p.yaw), s = sin(p.yaw); if (!map.isOpen(p.x + c * o * 1.6, p.z - s * o * 1.6)) { b = -.8 * k; o *= .25; }
      const kx = p.x + c * o + s * b, kz = p.z - s * o + c * b, far = q.y === -1e4, px = far ? kx : q.x - X, pz = far ? kz : q.z - Z, e = min(1 - Math.exp(-dt * 5), 1.9 * dt / max(.001, hypot(kx - px, kz - pz))), nx = px + (kx - px) * e, nz = pz + (kz - pz) * e, v = far ? 0 : hypot(nx - px, nz - pz) / max(dt, .001);
      q.x = X + nx; q.z = Z + nz; q.y = Y + ground; const go = v > .22; q.mode = go ? 'walk' : 'stand'; q.an = go ? undefined : still && n === 1 && p.luck % 1 < .3 ? -1 : 0;
      const yaw = go ? atan2(nx - px, nz - pz) : still && n > 1 ? p.yaw - o * 1.5 : p.yaw; q.yaw = far ? yaw : q.yaw + wrap(yaw - q.yaw) * min(1, dt * (go ? 6 : 3));
      if (hypot(q.x - P.x, q.z - P.z) > REACH) hide(q);
    });
  }

  return {
    list, riders, tours, packs, map,
    get shown() { return shown; },
    /** is a seat taken, or about to be, in the run that is boarding now? */
    taken(kind, i, now) { const share = crowd(host.hour()); return riders.some(o => { if (o.kind !== kind || o.i !== i || o.luck > share) return false; return (run(kind, now).n & 1) === o.side; }); },
    /** people in the seats of a ride during this run, also those too far away to be shown */
    aboard(kind, now) { const share = crowd(host.hour()), side = run(kind, now).n & 1; let n = 0; for (const o of tours) if (o.kind === kind && o.luck <= share) n++; for (const o of riders) if (o.kind === kind && o.side === side && o.luck <= share) n++; return n; },
    update(dt, P, now) {
      clock += dt; const h = host.hour(), share = crowd(h), on = share > 0 && hypot(P.x - X - 22, P.z - Z - 25) < 190; if (!on) { if (shown) list.forEach(hide); shown = false; return false; }
      dt = min(dt, .1); for (const o of riders) ride(o, now, share, P); for (const o of tours) tour(o, now, share, P); for (const p of packs) stroll(p, dt, share, P); return shown = true;
    },
  };
}
