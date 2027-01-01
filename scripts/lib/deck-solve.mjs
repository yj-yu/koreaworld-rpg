// Heights of the raised roads, solved together on the joined network.
// Each deck stays above the ground over its whole width, passes over or under the roads it crosses with room for a
// car or a bus, meets its neighbours at one height, and climbs no steeper than a real ramp where the ends allow it.
// Ground contacts, Han bridge decks and hand-fitted roads never move. A connected group is only changed when the
// count of faults a driver meets (steep, kinked, buried, blocked) falls. Heights are a model estimate, not a survey.
// 고가 높이를 이어진 도로망 전체에서 함께 푼다: 폭 전체가 땅 위, 교차하는 길과 차가 지날 높이, 이음점은 한 높이, 램프는 실제 경사 안.
import { nodeKey, segmentGrid } from './road-reference.mjs';
import { coarse, inspectProfile, sample, simplify } from './deck-grades.mjs';

const { abs, hypot, max, min } = Math;
const ROOM = 5.4, LEAST = 4.6; // surface to surface over a crossing: wanted, and counted as blocked below
const GRADE = c => c <= 1 ? .055 : .07;

export function solveDecks(rows, { ground, terrain, bridge, freeze, river = 0, log }) {
  const nodes = [], loose = [], joints = new Map();
  rows.forEach((r, i) => { r.id = i; });
  for (const r of rows) {
    r.start = Float64Array.from(r.target || r.Y);
    const last = r.P.length - 1;
    r.v = r.P.map(([x, z], i) => {
      const end = i === 0 || i === last, k = end && nodeKey(x, z);
      let v = end && joints.get(k);
      if (!v) {
        v = { x, z, y: r.start[i], low: -Infinity, near: [], end, arms: 0, over: [] };
        nodes.push(v);
        if (end) joints.set(k, v);
      }
      v.arms++;
      if (r.pinned || r.constrained || freeze(x, z)) v.fixed = true;
      return v;
    });
    for (const [v, bit] of [[r.v[0], 8], [r.v[last], 16]]) if (!(r.f & bit) || r.f >= 224) {
      if (river && r.f < 224 && !r.pinned && r.wet[v === r.v[0] ? 0 : last] && v.y < 8.5) loose.push(v); else v.fixed = true;
    }
    for (let i = 1; i <= last; i++) {
      const d = max(.05, r.d[i] - r.d[i - 1]);
      r.v[i - 1].near.push([r.v[i], d]); r.v[i].near.push([r.v[i - 1], d]);
    }
  }
  // a free end that touches nothing keeps its height, so does everything lying on a Han bridge
  // A bridge clipped in the river (no mark that it goes on, its end at the water) goes on in the piece in line with it.
  const ties = [], edge = u => abs(u / 500 - Math.round(u / 500)) < 1e-4;
  for (const v of loose) {
    let mate = null, gap = 9;
    const [n, d] = v.near[0], ux = (v.x - n.x) / d, uz = (v.z - n.z) / d;
    for (const o of joints.values()) {
      const g = hypot(o.x - v.x, o.z - v.z);
      if (o === v || o === n || g >= gap || g < .01) continue;
      const [m, e] = o.near[0], along = ((o.x - m.x) * ux + (o.z - m.z) * uz) / e;
      if (along < -.9 && ((o.x - v.x) * ux + (o.z - v.z) * uz) / g > .8) { mate = o; gap = g; }
    }
    if (mate) { ties.push([v, mate, mate, 0]); v.tied = mate.tied = true; } else if (edge(v.x) || edge(v.z)) v.tied = true; else v.fixed = true;
  }
  for (const v of joints.values()) if (v.arms < 2 && !v.tied) v.fixed = true;
  const deckGrid = segmentGrid(40);
  for (const r of rows) deckGrid.add({ row: r, pts: r.P.flat(), w: r.w });
  for (const r of rows) for (let i = 0; i < r.P.length; i++) {
    const v = r.v[i], [x, z] = r.P[i], a = r.P[max(0, i - 1)], b = r.P[min(r.P.length - 1, i + 1)];
    const L = hypot(b[0] - a[0], b[1] - a[1]) || 1, ux = (b[0] - a[0]) / L, uz = (b[1] - a[1]) / L;
    const h = bridge(x, z, r.w / 2);
    if (h != null && abs(h - v.y) < .15) v.fixed = true;
    // under a Han bridge: its slab is 2.2 m deep and a bus needs 4.6 m
    if (h != null && h - v.y > 3) v.high = min(v.high ?? Infinity, max(v.y, h - 6.8));
    // highest ground under the roadway, also halfway to the next sample
    let top = -Infinity;
    for (const s of [-1.5, 0, 1.5]) for (const l of [-.5, -.25, 0, .25, .5]) {
      const g = terrain(x + ux * s - uz * r.w * l, z + uz * s + ux * r.w * l);
      if (g != null) top = max(top, g);
    }
    v.ground = max(v.ground ?? -Infinity, top);
    v.low = max(v.low, top + .2);
    if (r.wet[i]) v.low = max(v.low, 8.05);
  }
  const pairs = ties, crossings = [];
  for (const r of rows) for (let i = 1; i < r.P.length; i++) {
    const [x, z] = r.P[i - 1], [X, Z] = r.P[i], dx = X - x, dz = Z - z, L = hypot(dx, dz);
    if (!L) continue;
    const visit = s => {
      const o = s.r.row;
      if (o === r) return;
      const det = dx * s.dz - dz * s.dx, sin = abs(det) / (L * s.L);
      if (sin < .3) return;
      const t = ((s.x - x) * s.dz - (s.z - z) * s.dx) / det, u = ((s.x - x) * dz - (s.z - z) * dx) / det;
      if (t < 0 || t >= 1 || u < 0 || u > 1) return;
      const cx = x + dx * t, cz = z + dz * t, j = s.k / 2;
      const y = r.start[i - 1] * (1 - t) + r.start[i] * t;
      if (o) {
        if (o.id < r.id) return; // once per pair
        const q = o.start[j - 1] * (1 - u) + o.start[j] * u;
        const a = [r.v[0], r.v.at(-1)], b = [o.v[0], o.v.at(-1)];
        const joint = a.find(v => b.includes(v)); // the two roads part here, that is no crossing
        if (joint && hypot(joint.x - cx, joint.z - cz) < r.w + o.w + 12) return;
        if (abs(y - q) < .8 && (r.v[0].arms > 1 || o.v[0].arms > 1) && min(hypot(r.v[0].x - cx, r.v[0].z - cz), hypot(r.v.at(-1).x - cx, r.v.at(-1).z - cz), hypot(o.v[0].x - cx, o.v[0].z - cz), hypot(o.v.at(-1).x - cx, o.v.at(-1).z - cz)) < 25) return;
        const tr = r.f >> 5 & 3, to = o.f >> 5 & 3, up = abs(y - q) > 2 || tr === to ? y >= q : tr > to;
        crossings.push(up ? { a: r, i, t, b: o, j, u, x: cx, z: cz, sin } : { a: o, i: j, t: u, b: r, j: i, u: t, x: cx, z: cz, sin });
      } else {
        const g = terrain(cx, cz);
        if (g == null || min(r.v[0].fixed ? hypot(r.v[0].x - cx, r.v[0].z - cz) : 99, r.v.at(-1).fixed ? hypot(r.v.at(-1).x - cx, r.v.at(-1).z - cz) : 99) < 25 && y - g < 2.5) return;
        if (y > g - .5) crossings.push({ a: r, i, t, g: g + .1, w: s.r.w, x: cx, z: cz, sin });
      }
    };
    ground.near((x + X) / 2, (z + Z) / 2, L / 2 + .1, visit);
    deckGrid.near((x + X) / 2, (z + Z) / 2, L / 2 + .1, visit);
  }
  // Two decks side by side that already share one surface must keep doing so.
  for (const r of rows) for (let i = 0; i < r.P.length; i++) {
    const v = r.v[i], p = r.P[max(0, i - 1)], q = r.P[min(r.P.length - 1, i + 1)], L = hypot(q[0] - p[0], q[1] - p[1]) || 1;
    deckGrid.near(v.x, v.z, 14, (s, d, t) => {
      const o = s.r.row, j = s.k / 2;
      if (o === r || d > (r.w + o.w) / 2 - .5 || abs((q[0] - p[0]) * s.u + (q[1] - p[1]) * s.v) / L < .93) return;
      const y = o.start[j - 1] * (1 - t) + o.start[j] * t;
      if (abs(y - r.start[i]) < .7) pairs.push([v, o.v[j - 1], o.v[j], t]);
    });
  }
  // Only what can move and what touches a fault takes part.
  const group = new Map();
  const comp = rows.map((_, i) => i), find = i => { while (comp[i] !== i) i = comp[i] = comp[comp[i]]; return i; };
  const by = new Map();
  for (const r of rows) for (const v of [r.v[0], r.v.at(-1)]) if (!v.fixed) { if (by.has(v)) comp[find(r.id)] = find(by.get(v)); else by.set(v, r.id); }
  for (const c of crossings) if (c.b) comp[find(c.a.id)] = find(c.b.id);
  for (const r of rows) for (const v of r.v) v.row ??= r;
  for (const [a, b] of pairs) if (!a.fixed || !b.fixed) comp[find(a.row.id)] = find(b.row.id);
  for (const r of rows) { const g = find(r.id); (group.get(g) || group.set(g, { rows: [], cross: [] }).get(g)).rows.push(r); }
  for (const c of crossings) group.get(find(c.a.id)).cross.push(c);

  const at = (r, i, t, y) => y(r, i - 1) * (1 - t) + y(r, i) * t;
  function faults(g, get) {
    let steep = 0, kinks = 0, buried = 0, blocked = 0, worst = 0;
    for (const r of g.rows) {
      const y = r.v.map((_, i) => get(r, i)), s = inspectProfile(r.d, y);
      steep += s.steep; kinks += s.kinks; worst += max(0, s.peak - .12) * 50;
      y.forEach((h, i) => { if (!r.v[i].fixed) buried += min(2, max(0, r.v[i].ground + .05 - h)); });
    }
    for (const c of g.cross) {
      const gap = at(c.a, c.i, c.t, get) - (c.b ? at(c.b, c.j, c.u, get) : c.g);
      blocked += max(0, LEAST - gap);
    }
    return { steep, kinks, buried, blocked, worst, sum: steep + 4 * kinks + 3 * buried + 6 * blocked + worst };
  }
  // reach: how high a point can be with every fixed point around it, at a grade of .07
  const free = nodes.filter(v => !v.fixed);
  for (const v of nodes) { v.base = v.y; v.cap = v.fixed ? v.y : Infinity; v.floor = v.fixed ? v.y : -Infinity; }
  for (let turn = 0; turn < 400; turn++) {
    let moved = 0;
    if (turn) free.reverse();
    for (const v of free) for (const [n, d] of v.near) {
      if (n.cap + .07 * d < v.cap - .001) { v.cap = n.cap + .07 * d; moved = 1; }
      if (n.floor - .07 * d > v.floor + .001) { v.floor = n.floor - .07 * d; moved = 1; }
    }
    if (!moved) break;
  }
  for (const v of free) { v.cap = max(v.cap, v.base); v.floor = min(v.floor, v.base); v.cap = min(v.cap, v.high ?? Infinity); v.low = min(v.low, max(v.cap, v.base)); }
  if (river) for (const r of rows) {
    // a crossing of the Han without a bridge record dived to the water at every seam
    for (let i = 0; i < r.wet.length; i++) if (r.wet[i] && !r.v[i].fixed && r.v[i].ground < 4.5) r.v[i].want = river;
  }
  // smoothed copy of today's heights: the shape to hold on to
  let keep = Float64Array.from(nodes, v => v.base);
  nodes.forEach((v, i) => { v.n = i; });
  for (let k = 0; k < 60; k++) for (const v of free) {
    let s = 0, w = 0;
    for (const [n, d] of v.near) { s += keep[n.n] / d; w += 1 / d; }
    if (w) keep[v.n] = .5 * keep[v.n] + .5 * s / w;
  }
  const shift = (a, i, t, d) => {
    const p = a.v[i - 1], q = a.v[i], w = (1 - t) ** 2 * !p.fixed + t * t * !q.fixed;
    if (!w) return 0;
    if (!p.fixed) p.y = min(p.y + d * (1 - t) / w, p.high ?? Infinity); if (!q.fixed) q.y = min(q.y + d * t / w, q.high ?? Infinity);
    return d;
  };
  // Grade and bend limits run over every pair and triple of neighbours, also through a joint into the road ahead.
  const links = [], bends = [];
  for (const r of rows) for (let i = 1; i < r.v.length; i++) {
    const a = r.v[i - 1], b = r.v[i], d = max(.05, r.d[i] - r.d[i - 1]);
    if (!a.fixed || !b.fixed) links.push([a, b, d]);
    if (i > 1) bends.push([r.v[i - 2], a, b, max(.05, r.d[i - 1] - r.d[i - 2]), d]);
  }
  for (const v of joints.values()) if (!v.fixed) for (let i = 0; i < v.near.length; i++) for (let j = 0; j < i; j++) {
    const [a, d] = v.near[i], [b, e] = v.near[j];
    if (((a.x - v.x) * (b.x - v.x) + (a.z - v.z) * (b.z - v.z)) / (d * e) < -.9) bends.push([a, v, b, d, e]);
  }
  const live = bends.filter(([a, b, c]) => !a.fixed || !b.fixed || !c.fixed);
  const BEND = .0042, TOP = .088; // change of grade per metre (a 240 m vertical curve), steepest climb allowed when squeezed
  const limit = back => {
    const n = live.length;
    for (let m = 0; m < n; m++) {
      const [a, b, c, d, e] = live[back ? n - 1 - m : m], bend = (c.y - b.y) / e - (b.y - a.y) / d, most = max(BEND * (d + e) / 2, .004);
      const over = bend > most ? bend - most : bend < -most ? bend + most : 0;
      if (!over) continue;
      const wa = a.fixed ? 0 : 1 / d, wb = b.fixed ? 0 : -1 / d - 1 / e, wc = c.fixed ? 0 : 1 / e, q = wa * wa + wb * wb + wc * wc;
      if (!q) continue;
      const k = over / q;
      a.y -= k * wa; b.y -= k * wb; c.y -= k * wc;
    }
    const l = links.length;
    for (let m = 0; m < l; m++) {
      const [a, b, d] = links[back ? l - 1 - m : m], g = b.y - a.y, over = g > TOP * d ? g - TOP * d : g < -TOP * d ? g + TOP * d : 0;
      if (!over) continue;
      const k = over / (!a.fixed + !b.fixed);
      if (!a.fixed) a.y += k; if (!b.fixed) b.y -= k;
    }
  };
  const ROUNDS = 2600, SHAPE = 1500, LAST = 2300;
  for (let k = 0; k < ROUNDS; k++) {
    const shape = k > SHAPE, soft = shape ? max(0, 1 - (k - SHAPE) / (LAST - SHAPE)) : 1;
    if (k < LAST) for (let m = 0; m < free.length; m++) {
      const v = free[k & 1 ? free.length - 1 - m : m];
      let s = 0, w = 0, span = 0;
      for (const [n, d] of v.near) { s += n.y / d; w += 1 / d; span += d; }
      const pull = span / (2 * 55 * 55), aim = v.want ? max(keep[v.n], min(v.want, v.cap)) : keep[v.n];
      let y = (s + pull * aim) / (w + pull);
      y = v.y + (shape ? .3 * soft : 1.6) * (y - v.y);
      if (!shape) for (const [n, d] of v.near) { const g = GRADE(v.row.c) * d; if (abs(n.y - y) > g) y += .5 * (n.y + (y > n.y ? g : -g) - y); }
      v.y = min(y < v.low ? y + (v.low - y) * soft : y, v.high ?? Infinity);
    }
    if (k < LAST) for (const c of crossings) {
      const hi = at(c.a, c.i, c.t, (r, i) => r.v[i].y), lo = c.b ? at(c.b, c.j, c.u, (r, i) => r.v[i].y) : c.g, miss = (c.a.constrained || c.b?.constrained ? 6.5 : ROOM) - (hi - lo);
      if (miss <= 0) continue;
      const step = miss * .5 * soft, up = shift(c.a, c.i, c.t, c.b ? step * .6 : step);
      if (c.b) {
        const p = c.b.v[c.j - 1], q = c.b.v[c.j], room = min(p.y - p.low, q.y - q.low), down = min(max(0, room), up ? step * .4 : step);
        if (down > 0) shift(c.b, c.j, c.u, -down);
      }
    }
    for (const [v, p, q, t] of pairs) {
      const e = p.y * (1 - t) + q.y * t - v.y;
      if (!v.fixed) v.y += e * .5;
      if (!p.fixed) p.y -= e * .5 * (1 - t); if (!q.fixed) q.y -= e * .5 * t;
    }
    if (shape) for (let j = 0; j < (k > LAST ? 4 : 2); j++) limit((k + j) & 1);
  }
  const totals = { groups: group.size, changed: 0, before: {}, after: {} };
  const add = (t, f) => { for (const k in f) t[k] = (t[k] || 0) + f[k]; };
  const profiles = new Map();
  for (const g of group.values()) {
    const old = (r, i) => r.start[i], was = faults(g, old);
    let best, tried;
    if (was.sum > .01 || g.rows.some(r => r.v.some(v => v.want))) for (const blend of [1, .75, .5, .25]) {
      const next = new Map(g.rows.map(r => {
        const y = r.v.map((v, i) => r.start[i] + blend * (v.y - r.start[i]));
        if (y.every((h, i) => abs(h - r.start[i]) < .02)) return [r, { y: r.start }];
        const p = coarse(simplify(r.d, y, .04));
        return [r, { p, y: sample(p, r.d) }];
      }));
      const now = faults(g, (r, i) => next.get(r).y[i]);
      const dive = g.rows.some(r => r.v.some(v => v.want && v.want < 99 && v.base < 8.5));
      const score = now.sum - (dive ? 200 * blend : 0);
      if (score < was.sum * .97 - .3 && (!best || score < tried)) { best = { next, now }; tried = score; }
    }
    add(totals.before, was); add(totals.after, best ? best.now : was);
    if (!best) continue;
    totals.changed++;
    for (const [r, { p, y }] of best.next) if (p) { profiles.set(r, p); r.target = y; }
  }
  log?.(JSON.stringify(totals, (k, v) => typeof v === 'number' ? +v.toFixed(1) : v));
  return { profiles, totals, crossings, find };
}
