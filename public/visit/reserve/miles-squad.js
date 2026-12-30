// The computer trainees of the MILES exercise and the bout itself. Everybody in the channel sees the same bout, although the server only
// passes on what players do: where a trainee runs, waits and looks out follows from the start time alone, and so does who of them hits whom.
// What a player hits travels as "these are out" (miles-rules.js pack), and the lists of all players are laid together.
// So trainees do not change their way because of a player; they do turn to a player they see and fire. SIMPLIFIED, and estimated: speeds,
// how long somebody waits behind cover, how well they shoot.
// No THREE and no DOM: tests/reserve-miles.mjs runs it.
import { SQUAD, BLUE, RED, RULE, SHAPE, LIGHT, SERIOUS, DEAD, FINE, lot, verdict, zoneOf, sideOf, count } from './miles-rules.js';

const { floor, ceil, hypot, max, min, abs, atan2, exp, sqrt } = Math;
const CELL = .5, BODY = .34;
export const TICK = .5, JOG = 2.7, STAND = [22, 44];

/** Where feet can go: a grid over the town, and the places behind cover */
export function createGround(arena, world) {
  const { x0, x1, z0, z1 } = arena.bounds, nx = ceil((x1 - x0) / CELL), nz = ceil((z1 - z0) / CELL), shut = new Uint8Array(nx * nz), Y = arena.ground;
  const at = (x, z) => { const i = floor((x - x0) / CELL), j = floor((z - z0) / CELL); return i < 0 || j < 0 || i >= nx || j >= nz ? -1 : j * nx + i; }, X = c => x0 + (c % nx + .5) * CELL, Z = c => z0 + (floor(c / nx) + .5) * CELL;
  for (const w of world.walls) {
    if (w.top < Y + .25 || w.low > Y + 1.7) continue;
    for (let j = max(0, floor((w.z0 - BODY - z0) / CELL)); j <= min(nz - 1, floor((w.z1 + BODY - z0) / CELL)); j++) for (let i = max(0, floor((w.x0 - BODY - x0) / CELL)); i <= min(nx - 1, floor((w.x1 + BODY - x0) / CELL)); i++) {
      const x = x0 + (i + .5) * CELL, z = z0 + (j + .5) * CELL; let out = -1e9; for (let k = 0; k < w.e.length; k += 3) out = max(out, w.e[k] * x + w.e[k + 1] * z - w.e[k + 2]); if (out < BODY) shut[j * nx + i] = 1;
    }
  }
  for (let i = 0; i < nx; i++) shut[i] = shut[(nz - 1) * nx + i] = 1; for (let j = 0; j < nz; j++) shut[j * nx] = shut[j * nx + nx - 1] = 1;
  const free = c => c >= 0 && !shut[c];
  function nearest(x, z, r = 12) { let best = -1, bd = 1e9; const c = at(x, z); if (free(c)) return c; for (let k = 1; k <= r && best < 0; k++) for (let j = -k; j <= k; j++) for (let i = -k; i <= k; i++) if (max(abs(i), abs(j)) === k) { const q = at(x + i * CELL, z + j * CELL); if (free(q)) { const d = i * i + j * j; if (d < bd) { bd = d; best = q; } } } return best; }
  // everything that can be reached from the middle of the first start, so that nobody waits inside a closed room
  const open = new Uint8Array(nx * nz), from = nearest(arena.starts[0].x, arena.starts[0].z), queue = from < 0 ? [] : [from]; if (from >= 0) open[from] = 1;
  for (let q = 0; q < queue.length; q++) for (const d of [1, -1, nx, -nx]) { const c = queue[q] + d; if (free(c) && !open[c]) { open[c] = 1; queue.push(c); } }
  const cover = []; for (let j = 2; j < nz - 2; j += 2) for (let i = 2; i < nx - 2; i += 2) { const c = j * nx + i; if (open[c] && [2, -2, 2 * nx, -2 * nx].some(d => shut[c + d] && !onEdge(c + d))) cover.push(c); }
  function onEdge(c) { const i = c % nx, j = floor(c / nx); return i < 1 || j < 1 || i >= nx - 1 || j >= nz - 1; }
  const line = (a, b) => { const ax = X(a), az = Z(a), dx = X(b) - ax, dz = Z(b) - az, n = ceil(hypot(dx, dz) / .2); for (let i = 1; i < n; i++) if (shut[at(ax + dx * i / n, az + dz * i / n)]) return false; return true; };
  const cost = new Float32Array(nx * nz), back = new Int32Array(nx * nz), seen = new Int32Array(nx * nz); let run = 0;
  /** Shortest way between two cells as [x, z, x, z, ...], or null */
  function way(a, b) {
    if (!open[a] || !open[b]) return null; run++; const heap = [], tx = b % nx, tz = floor(b / nx), guess = c => { const i = abs(c % nx - tx), j = abs(floor(c / nx) - tz); return max(i, j) + .4142 * min(i, j); };
    const push = (f, c) => { let i = heap.length; heap.push([f, c]); while (i) { const p = i - 1 >> 1; if (heap[p][0] <= heap[i][0]) break; [heap[p], heap[i]] = [heap[i], heap[p]]; i = p; } };
    const pop = () => { const top = heap[0], last = heap.pop(); if (heap.length) { heap[0] = last; for (let i = 0; ;) { let k = i * 2 + 1; if (k >= heap.length) break; if (k + 1 < heap.length && heap[k + 1][0] < heap[k][0]) k++; if (heap[i][0] <= heap[k][0]) break; [heap[k], heap[i]] = [heap[i], heap[k]]; i = k; } } return top; };
    cost[a] = 0; back[a] = -1; seen[a] = run; push(guess(a), a);
    while (heap.length) {
      const [f, c] = pop(); if (c === b) break; if (f > cost[c] + guess(c) + 1e-3) continue;
      for (const [d, l] of [[1, 1], [-1, 1], [nx, 1], [-nx, 1], [nx + 1, 1.4142], [nx - 1, 1.4142], [-nx + 1, 1.4142], [-nx - 1, 1.4142]]) {
        const q = c + d; if (shut[q] || l > 1 && (shut[c + d % nx] === 1 && shut[c + (d > 0 ? nx : -nx)] === 1 || shut[c + (d > 0 ? nx : -nx)] || shut[q - (d > 0 ? nx : -nx)])) continue; const g = cost[c] + l;
        if (seen[q] !== run || g < cost[q] - 1e-4) { seen[q] = run; cost[q] = g; back[q] = c; push(g + guess(q), q); }
      }
    }
    if (seen[b] !== run) return null; const all = []; for (let c = b; c >= 0; c = back[c]) all.push(c); all.reverse();
    const out = [X(all[0]), Z(all[0])]; for (let i = 0; i < all.length - 1;) { let k = all.length - 1; while (k > i + 1 && !line(all[i], all[k])) k = i + max(1, floor((k - i) * .7)); out.push(X(all[k]), Z(all[k])); i = k; }
    return out;
  }
  return { nearest, way, cover, X, Z, open: c => c >= 0 && !!open[c], at };
}

/** One bout. start: in steps of ten seconds since 1970 (miles-rules.js), which is also the seed */
export function createBout(arena, world, ground, start) {
  const seed = start | 0, Y = arena.ground, plans = [], taken = new Set(), S = arena.starts, F = arena.flag;
  const spot = slot => { const s = sideOf(slot), i = slot % SQUAD, A = S[s], c = Math.cos(A.yaw), n = Math.sin(A.yaw), across = (i % 5 - 2) * 1.5, behind = i < 5 ? 0 : -2.8; return { x: A.x + c * across + n * behind, z: A.z - n * across + c * behind, yaw: A.yaw }; };
  // Four of each squad go for the flag, six cover the streets on the way to the other side
  function plan(slot) {
    const side = sideOf(slot), i = slot % SQUAD, A = S[side], B = S[1 - side], at = spot(slot), dx = B.x - A.x, dz = B.z - A.z, L = hypot(dx, dz), ux = dx / L, uz = dz / L, flag = i < 4, b = arena.bounds, half = min(24, (abs(ux) > .7 ? b.z1 - b.z0 : b.x1 - b.x0) / 2 - 4), lane = flag ? 0 : (i - 6.5) / 2.5 * half;
    const goal = flag ? F : { x: A.x + dx * .58 - uz * lane, z: A.z + dz * .58 + ux * lane }, legs = []; let cell = ground.nearest(at.x, at.z), t = 1 + lot(seed, slot, 1) * 5;
    for (let k = 1; k <= 4; k++) {
      const f = [.3, .55, .8, 1][k - 1], bend = flag ? (i - 1.5) * 5 * (1 - f) : 0, tx = A.x + (goal.x - A.x) * f - uz * bend, tz = A.z + (goal.z - A.z) * f + ux * bend; let best = -1, bd = 1e9;
      if (flag && k === 4) best = ground.nearest(F.x + (i % 2 ? .8 : -.8), F.z + (i < 2 ? .8 : -.8));
      else for (const c of ground.cover) { if (taken.has(k + ':' + c)) continue; const d = hypot(ground.X(c) - tx, ground.Z(c) - tz) + lot(seed, slot, k, c) * 4; if (d < bd) { bd = d; best = c; } }
      const pts = best >= 0 && best !== cell ? ground.way(cell, best) : null; if (!pts) continue; taken.add(k + ':' + best);
      const len = [0]; for (let q = 2; q < pts.length; q += 2) len.push(len.at(-1) + hypot(pts[q] - pts[q - 2], pts[q + 1] - pts[q - 1])); const v = JOG * (.9 + .2 * lot(seed, slot, k, 2)), t1 = t + len.at(-1) / v;
      legs.push({ t0: t, t1, v, pts, len }); cell = best; t = t1 + (STAND[0] + (STAND[1] - STAND[0]) * lot(seed, slot, k, 3)) * (flag && k === 3 ? 1.6 : flag ? 1 : 1.5);
    }
    return { slot, at, legs, seen: 0, beat: 4.2 + 2.6 * lot(seed, slot, 9), side, flag };
  }
  /** Where a trainee is t seconds after the start */
  function pose(slot, t, out = {}) {
    const p = plans[slot]; out.moving = false; out.low = false; if (!p) { Object.assign(out, spot(slot)); out.y = Y; return out; }
    let last = null; for (const l of p.legs) { if (t < l.t0) break; last = l; }
    out.y = Y; if (!last) { out.x = p.at.x; out.z = p.at.z; out.yaw = p.at.yaw; return out; }
    const { pts, len } = last; let d = (t - last.t0) * last.v; const all = len.at(-1);
    if (d < all) { let i = 1; while (len[i] < d) i++; const k = (d - len[i - 1]) / (len[i] - len[i - 1] || 1), a = i * 2 - 2; out.x = pts[a] + (pts[a + 2] - pts[a]) * k; out.z = pts[a + 1] + (pts[a + 3] - pts[a + 1]) * k; out.yaw = atan2(pts[a + 2] - pts[a], pts[a + 3] - pts[a + 1]); out.moving = true; return out; }
    out.x = pts.at(-2); out.z = pts.at(-1); const B = S[1 - p.side], to = p.flag && hypot(out.x - F.x, out.z - F.z) > 3 ? { x: (B.x + F.x) / 2, z: (B.z + F.z) / 2 } : B; out.yaw = atan2(to.x - out.x, to.z - out.z);
    out.low = ((t - last.t1) / p.beat + .4) % 1 < .48; return out;
  }

  let down = 0, tick = -1, over = null; const lights = new Uint8Array(20), P = Array.from({ length: 20 }, () => ({})), aim = Array(20).fill(null), flag = { side: null, held: 0 };
  const isDown = s => !!(down >> s & 1), a = {}, b = {};
  const eye = (p, o) => { o.x = p.x; o.y = p.y + (p.low ? SHAPE.low : SHAPE.up).eye; o.z = p.z; return o; }, part = (p, o, head) => { const q = p.low ? SHAPE.low : SHAPE.up; o.x = p.x; o.y = p.y + (head ? q.head : (q.trunk[0] + q.trunk[1]) / 2); o.z = p.z; return o; };
  /** 0 when p does not see q, 1 when the whole of q shows, less when only the head does */
  function sees(p, q) { const d = hypot(p.x - q.x, p.z - q.z); if (d > RULE.range) return 0; eye(p, a); if (!world.clear(a, part(q, b, true))) return 0; return world.clear(a, part(q, b, false)) ? 1 : .35; }
  // the chance that one aimed laser of a trainee meets somebody: distance, both of them moving, how much shows
  const chance = (p, q, shows) => .10 * exp(-hypot(p.x - q.x, p.z - q.z) / 28) * shows * (q.speed > 3.5 ? .45 : q.moving ? .65 : 1) * (p.moving ? .25 : 1);

  /** Goes on to t seconds after the start. humans: Map slot -> { x, y, z, low, moving, speed, state, mine }. on(event): { k: 'fire', slot, to, near, hit } */
  function advance(t, humans, on = () => {}) {
    if (over) return over; const last = min(floor(t / TICK), floor(RULE.bout / TICK)); if (tick < 0 || last - tick > 20) tick = Math.max(tick, last - 1); // joined late: the others say who is out
    for (; tick < last && !over;) {
      tick++; const now = tick * TICK; for (let s = 0; s < 20; s++) if (!humans.has(s)) pose(s, now, P[s]);
      const alive = s => humans.has(s) ? humans.get(s).state < SERIOUS : !isDown(s), who = s => humans.get(s) || P[s], fell = [];
      for (let s = 0; s < 20; s++) {
        if (humans.has(s) || !alive(s) || P[s].low || lot(seed, tick, s, 5) > .42) continue; const foes = []; // about every 1.2 seconds
        for (let q = s < SQUAD ? SQUAD : 0, n = q + SQUAD; q < n; q++) if (alive(q)) { const w = who(q), d = hypot(w.x - P[s].x, w.z - P[s].z); if (d < RULE.range) foes.push([d, q]); }
        foes.sort((x, y) => x[0] - y[0] || x[1] - y[1]); let to = -1, shows = 0; for (const [, q] of foes.slice(0, 5)) if ((shows = sees(P[s], who(q)))) { to = q; break; }
        if (to < 0) continue; const w = who(to), hit = lot(seed, tick, s, 6) < chance(P[s], w, shows); aim[s] = { x: w.x, z: w.z, until: now + 1.6 };
        if (humans.has(to)) { on({ k: 'fire', slot: s, to, hit: hit && !!w.mine, zone: zoneOf(lot(seed, tick, s, 7)), r: lot(seed, tick, s, 8) }); continue; }          // a player's own vest decides
        on({ k: 'fire', slot: s, to, hit: false }); if (hit) fell.push([to, verdict(zoneOf(lot(seed, tick, s, 7)), lot(seed, tick, s, 8), lights[to])]);
      }
      for (const [q, v] of fell) if (v === LIGHT) lights[q]++; else down |= 1 << q;
      judge(now, alive, who);
    }
    return over;
  }
  function judge(now, alive, who) {
    const left = [0, 0]; for (let s = 0; s < 20; s++) if (alive(s)) left[sideOf(s)]++;
    if (!left[0] || !left[1]) return end(left[0] ? BLUE : left[1] ? RED : null, 'out', now);
    const near = [0, 0], held = [0, 0]; for (let s = 0; s < 20; s++) if (alive(s)) { const w = who(s), d = hypot(w.x - F.x, w.z - F.z); if (d < RULE.clearR) near[sideOf(s)]++; if (d < RULE.flagR) held[sideOf(s)]++; }
    const side = held[0] && !near[1] ? BLUE : held[1] && !near[0] ? RED : null; if (side !== flag.side) { flag.side = side; flag.held = 0; } else if (side != null) flag.held += TICK;
    if (flag.held >= RULE.flagHold) return end(side, 'flag', now); if (now >= RULE.bout) end(left[0] === left[1] ? null : left[0] > left[1] ? BLUE : RED, 'time', now);
  }
  const end = (won, why, at) => { over ||= { won, why, at }; };
  return {
    start, seed, spot, pose, sees, advance, flag, aim, lights,
    /** Works out the way of one trainee. Call it with 0 to 19, one a frame */
    prepare(slot) { return plans[slot] ||= plan(slot); }, get ready() { let n = 0; for (let i = 0; i < 20; i++) if (plans[i]) n++; return n; },
    get down() { return down; }, isDown, put(bits) { down |= bits; },
    /** A player's laser met a trainee */
    hit(slot, zone, r) { if (isDown(slot)) return FINE; const v = verdict(zone, r, lights[slot]); if (v === LIGHT) lights[slot]++; else down |= 1 << slot; return v; },
    end, get over() { return over; },
    left(humans) { const n = [0, 0]; for (let s = 0; s < 20; s++) if (humans.has(s) ? humans.get(s).state < SERIOUS : !isDown(s)) n[sideOf(s)]++; return n; },
  };
}
export { count, DEAD };
