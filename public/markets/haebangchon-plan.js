// Plan of Sinheung Market (신흥시장, Haebangchon) in metres of the game: x east, z south. No THREE here, so that tests can read it.
//   A ring lane runs round a block of old houses. "Cloud" (2022) covers the lane: air filled film on white steel pipes 165 mm thick, 48 of them, that stand free of the houses.
//   Read by eye off satellite pictures (0.25 m a pixel): the middle line, the breadth of the roof, the two bends. Off photographs of the lane: legs in bunches of three that part high up,
//   grey slabs, warm bulbs on wires, silver ducts, benches and small tables before the shops. Off road view: the gate through the house on Sinheung-ro, the steps on Sowol-ro 20-gil.
//   Estimates: heights, where each leg and table stands, which shop is where. Shop names are real (haebangchon-signs.js); hours and what the rooms hold are not surveyed.
const { hypot, sin, cos, atan2, PI, min } = Math;
const LINE = [[622, 2346], [626.5, 2347.5], [630, 2349.6], [630.6, 2355], [630.4, 2362], [629.4, 2370], [627.8, 2377], [626.4, 2384], [624.4, 2388.2], [620, 2388.6], [615.6, 2387], [612.6, 2383.4], [609.7, 2379], [608.4, 2374.5], [609.6, 2369], [612.4, 2361], [615, 2353.5], [617.2, 2348], [619.2, 2345.6]];
export const MIDDLE = [620, 2367], CREST = 2.3, HALF = 3.3, EAVE = 10.9;

/** The middle line as a closed curve: at(s) = [x, z, ux, uz], clockwise on the map from the north bend, s in metres */
export function ring() {
  const n = LINE.length, P = [], S = [0];
  for (let i = 0; i < n; i++) {
    const [a, b, c, d] = [LINE[(i + n - 1) % n], LINE[i], LINE[(i + 1) % n], LINE[(i + 2) % n]];
    for (let k = 0; k < 12; k++) { const t = k / 12, f = j => .5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t * t * t); P.push([f(0), f(1)]); }
  }
  P.forEach((p, i) => { const q = P[(i + 1) % P.length]; S.push(S[i] + hypot(q[0] - p[0], q[1] - p[1])); });
  const L = S[P.length];
  return { length: L, at(s) { s = ((s % L) + L) % L; let i = 0, j = P.length; while (j - i > 1) { const m = (i + j) >> 1; S[m] <= s ? i = m : j = m; } const p = P[i], q = P[(i + 1) % P.length], l = S[i + 1] - S[i], t = (s - S[i]) / l, u = [(q[0] - p[0]) / l, (q[1] - p[1]) / l]; return [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, ...u]; } };
}
/** Breadth of the lane at 53 places of the ring: metres to the houses on the inner and on the outer side (tile 1_4 after scripts/markets/haebangchon-lots.mjs) */
export const IN = [1.8, 1.8, 1.8, 1.6, 1.4, 1.7, 2, 2.2, 2, 2.2, 2.2, 2.2, 2.2, 2.2, 2.3, 2.6, 3, 3, 3, 5.9, 5.8, 5.5, 5.1, 4.7, 4.6, 3.6, 2.8, 2.6, 2.2, 1.8, 2.1, 2.2, 2.3, 2.4, 2.3, 2.1, 2.1, 2.1, 1.9, 1.6, 2.2, 2.9, 3, 3.1, 3, 2.9, 2.8, 2.6, 2.4, 2.3, 2.1, 1.7, 1.7];
export const OUT = [3, 3.1, 3, 3, 2.6, 1.9, 1.4, 1.2, .9, 1.6, 2.2, 2.1, 2.1, 2, 2, 2.1, 1.9, 2.1, 2.2, 2.2, 2.3, 2.3, 2.5, 2.8, 4.2, 4.6, 3, 3.6, 2, .5, .8, 1.6, .2, .2, 1.6, .9, 1.7, 1.3, 1.2, 1.1, 1.1, 1.1, 1.1, 1.2, 1.2, 1.3, 1.3, 1.4, 1.4, 1.3, 1.3, 1.8, 3.4];
const lerp = (A, k) => { const i = Math.floor(k), t = k - i; return A[i % 53] * (1 - t) + A[(i + 1) % 53] * t; };
/** Reach of the free ground at s: [inwards, outwards] */
export const reach = (s, L) => { const k = (((s % L) + L) % L) / L * 53; return [lerp(IN, k), lerp(OUT, k)]; };

// House walls on the lane, those the city gives a shop front of its own included: [ax, az, bx, bz, 'trade:board' from a to b]. Boards: haebangchon-signs.js. A shop stands on the wall nearest
//   to its place in the map data; where it opens to the road in reality, this is its side towards the lane (estimate)
export const WALLS = [
  [617.6, 2343.5, 613.8, 2352.5, ['shop:unframe', 'toast:torre', 'shut:food']], // west row
  [613.8, 2352.6, 612.4, 2356.9, ['arcade:komkom']], // then the door to the floors above
  [611.1, 2361, 607.8, 2370.7, ['knit', 'wine:chakoli', 'toast:neighbours']],
  [606.6, 2375, 608.8, 2378.5, ['wine:tipsy']],
  [612.9, 2385.4, 616.5, 2388.6, ['shut:upstanding']],
  [619.1, 2390.6, 623.5, 2394.3, ['grill:nogari']], // south bend
  [628.4, 2387.2, 627.4, 2392.2, ['noodle:hoe']], // east row
  [629.8, 2378.9, 628.6, 2386.4, ['grill:manjo', 'toast:jireum']],
  [630.9, 2371.9, 630.2, 2376.9, ['toast:bing']],
  [633, 2359.2, 632.4, 2363.6, ['grill:hong']],
  [632.2, 2350.2, 631.85, 2353.7, ['den:cueva']], // then the door to the flats
  [623.9, 2343.1, 630.1, 2345.6, ['toast:sobok', 'shop:mono']], // north bend
  [619.7, 2347.2, 628.8, 2350.1, ['shut:jojo', 'wine:oriole', 'shop:unine']], // inner block
  [610.4, 2375.4, 616.6, 2385.6, ['noodle:sowol', 'shut:inico', 'wine:goodness']],
  [611.4, 2368.1, 610.4, 2375.4, ['meat:chungnam', 'grill:biflor']], [615.4, 2362.2, 613.4, 2366.9, ['wine:oldvic']], [617.5, 2354.6, 615.4, 2362.2, ['shop:arkedit', 'shut:hello']], [619.7, 2347.2, 617.7, 2353.5, ['toast:waio', 'grill:rilla']], // its west side
  [628.8, 2350.1, 628.3, 2355.1, ['grill:donki']], [628.6, 2356.1, 627.5, 2367.9, ['toast:oriolcoffee', 'noodle:gochang', 'shut:danhee']], [625, 2373.2, 624.8, 2376.4, ['toast:orang']], [621.5, 2375.4, 621.2, 2385.8, ['shop:tltc', 'grill:gilbadak', 'wine:bangbang']], // its east side
];
const AWN = { toast: '#d7c7a0', grill: '#a8281f', noodle: '#2f6a49', shop: 'stripe', wine: null, shut: null }, BARE = new Set(['neighbours', 'oriole', 'hoe', 'mono', 'manjo', 'torre', 'bing', 'sobok', 'unine']); // no cloth over these
/** The fronts: { x, z, w, yaw (looks into the lane), kind, board, awning, i } */
export function fronts() {
  const R = ring(), out = [], near = (x, z) => { let b = 1e9, q; for (let s = 0; s < R.length; s += 1) { const p = R.at(s), d = hypot(p[0] - x, p[1] - z); if (d < b) b = d, q = p; } return q; };
  for (const [ax, az, bx, bz, kinds] of WALLS) {
    const L = hypot(bx - ax, bz - az), w = L / kinds.length, q = near((ax + bx) / 2, (az + bz) / 2); let nx = (bz - az) / L, nz = -(bx - ax) / L;
    if ((q[0] - ax) * nx + (q[1] - az) * nz < 0) nx = -nx, nz = -nz;
    kinds.forEach((k, i) => { const [kind, b] = k.split(':'), t = (i + .5) / kinds.length; out.push({ x: ax + (bx - ax) * t, z: az + (bz - az) * t, w, yaw: atan2(nx, nz), nx, nz, kind, board: b ?? null, awning: BARE.has(b) ? null : AWN[kind] ?? null, i: out.length }); });
  }
  return out;
}
/** Legs of the roof in bunches of three: [x, z, s]. Beside the walls, now on one side of the lane, now on the other */
export function legs() {
  const R = ring(), out = [], n = 16, F = fronts(), at = s => { const i = Math.round(s / R.length * n - .35), [x, z, ux, uz] = R.at(s), [a, b] = reach(s, R.length), o = i % 2 && b > .8 || a < .8 ? b - .42 : -(min(a, 3.1) - .42); return [x + uz * o, z - ux * o, s]; };
  // a leg stands where two shops meet, not before the middle of a board
  for (let i = 0; i < n; i++) { const s = (i + .35) * R.length / n, way = [0, .5, -.5, 1, -1, 1.4, -1.4].map(d => at(s + d)), free = p => min(9, ...F.map(f => hypot(f.x + f.nx * .6 - p[0], f.z + f.nz * .6 - p[1]) - f.w * .42)); out.push(way.find(p => free(p) > 0) || way.sort((p, q) => free(q) - free(p))[0]); }
  return out;
}
/** Tables: [x, z, yaw, seats]. Three on the wide ground before the inner block, small ones before the shops */
export const TABLES = [[622.6, 2378.6, .2, 4], [622.5, 2381.3, -.3, 4], [622.3, 2383.9, .4, 4], [625.4, 2390.2, .7, 2], [622.9, 2391.1, .7, 2], [628.9, 2346.8, -.4, 2], [627.4, 2385.4, 1.7, 2], [616, 2356.3, 1.3, 2], [631.8, 2361.3, 1.5, 2]];
/** The bench of the old man: x, z, yaw */
export const BENCH = [607.75, 2373.3, 1.31];
// The gate on Sinheung-ro leads through the ground floor of the house: corners of the way, street side first, and the steps to the east
export const PASSAGE = [612.1, 2337.5, 610.1, 2341.1, 617.6, 2343.5, 618.9, 2339.2], STAIR = [641.6, 2344.9, 636.4, 2344.7];
/** Rooms behind a front: the prompt stands before it, the way out leads back there */
export const ROOMS = { arcade: ['arc', '🕹️', '콤콤오락실 들어가기'], knit: ['knit', '🧶', '편직 공장 들어가기'], den: ['den', '🧱', '옷장 문 열고 들어가기'] };
/** Clock hours when the shops are open: noon to 23:00, food from 11:30 (estimate from visitors' reports) */
export const open = h => h >= 11.5 && h < 23;
/** Who stands and sits where. Merchants: rows of merchants.js without the height. Guests sit at the tables from noon, more in the evening */
export function people() {
  const F = fronts(), G = legs(), men = F.filter(f => f.kind !== 'shut' && !ROOMS[f.kind]).map(f => { const spot = side => [f.x + f.nx * .5 + f.nz * f.w * .2 * side, f.z + f.nz * .5 - f.nx * f.w * .2 * side], free = s => { const p = spot(s); return !G.some(l => hypot(l[0] - p[0], l[1] - p[1]) < .55); }, own = f.i % 2 ? 1 : -1, [x, z] = spot(free(own) ? own : -own); return { id: 'front-' + f.i, x, z, yaw: atan2(f.nx, f.nz), trade: f.kind === 'shop' ? 'goods' : 'food', work: f.kind === 'shop' ? ['shelve', 'shelve', null, 'till'] : ['prep', 'prep', 'serve', null, 'call'], age: 24 + (f.i * 7) % 34 }; });
  const seats = []; TABLES.forEach(([x, z, yaw, n], i) => { for (let k = 0; k < n; k++) { const a = yaw + (n > 2 ? (k >> 1) * PI + (k % 2 ? .42 : -.42) : k * PI), r = n > 2 ? .92 : .72; seats.push({ id: `seat-${i}-${k}`, x: x + sin(a) * r, z: z + cos(a) * r, yaw: a + PI, table: i }); } });
  return { men, seats };
}
/** The way strollers take round the lane, clear of legs, tables and boards: at(s) = metres outwards of the middle line. solids: [{ x0, x1, z0, z1 }] */
export function walkway(solids) {
  const R = ring(), n = 212, m = 25, ds = R.length / n, cost = [], O = k => -3 + k * .25;
  for (let i = 0; i < n; i++) {
    const s = i * ds, [x, z, ux, uz] = R.at(s), [a, b] = reach(s, R.length), row = [];
    for (let k = 0; k < m; k++) { const o = O(k), X = x + uz * o, Z = z - ux * o; let c = Math.max(0, .55 - (b - o)) * 40 + Math.max(0, .55 - (a + o)) * 40 + Math.abs(o) * .02; for (const q of solids) { if (q.low) continue; const d = hypot(Math.max(q.x0 - X, X - q.x1, 0), Math.max(q.z0 - Z, Z - q.z1, 0)); if (d < .45) c += (.45 - d) * 90; } row.push(c); }
    cost.push(row);
  }
  // cheapest closed line, at most a quarter of a metre sideways in each step of half a metre. Two rounds close the ring
  let best = cost[0].map(() => 0); const back = [];
  for (let r = 0; r < 2 * n; r++) { const row = cost[r % n], next = [], from = []; for (let k = 0; k < m; k++) { let v = 1e9, f = k; for (const j of [k, k - 1, k + 1]) if (j >= 0 && j < m && best[j] + (j === k ? 0 : .06) < v) v = best[j] + (j === k ? 0 : .06), f = j; next.push(v + row[k]); from.push(f); } best = next; back.push(from); }
  let k = best.indexOf(min(...best)); const raw = []; for (let r = 2 * n - 1; r >= n / 2; r--) { raw[r % n] = O(k); k = back[r][k]; }
  const off = raw.map((_, i) => { let v = 0; for (let j = -2; j <= 2; j++) v += raw[(i + j + n) % n]; return v / 5; });
  return s => { const q = (((s % R.length) + R.length) % R.length) / ds, i = q | 0, t = q - i; return off[i % n] * (1 - t) + off[(i + 1) % n] * t; };
}
