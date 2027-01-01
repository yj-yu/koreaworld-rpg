// Daegu Stadium: athletics bowl under two membrane roofs hung between inclined steel arches.
import { createLeveled, addStrut, addBox, slab, surface, tube, GLASS, GLOW } from '../leveled-kit.mjs';
import { TAU, edge, lerp, mix } from './shapes.mjs';

// Rear edge of the west roof from the map outline (origin at the pitch centre), north to south.
const REAR = [[-32, -143.3], [-66, -125], [-88, -102], [-109.3, -67.2], [-118, -38], [-121, -8], [-118.6, 25.7], [-108.5, 60.7], [-94, 87], [-75.6, 111.7], [-60.8, 127.1], [-32, 143.4]];
const seg = REAR.slice(1).map((p, i) => Math.hypot(p[0] - REAR[i][0], p[1] - REAR[i][1])), total = seg.reduce((a, c) => a + c);
const rear = t => { let s = t * total; for (let i = 0; i < seg.length; i++) { if (s <= seg[i] || i === seg.length - 1) return mix(REAR[i], REAR[i + 1], Math.min(1, s / seg[i])); s -= seg[i]; } };

export function stadium() {
  const L = createLeveled({ matte: { rough: .8, metal: .03 }, emissive: [1, .95, .85] }), { b, d } = L;
  const C = { con: 0xbcb9b1, conD: 0x969590, white: 0xd8d6d0, steel: 0xcdd0d0, seat: [0x5d86ad, 0x6d95b8, 0x4f79a2, 0x8fa9b8], glass: 0x40555f };
  const N = 48, ell = (p, q, a) => { const c = Math.cos(a), s = Math.sin(a), k = 2 / 2.25; return [Math.sign(c) * Math.abs(c) ** k * p, Math.sign(s) * Math.abs(s) ** k * q]; };
  const side = a => Math.cos(a) ** 2; // 1 on the west and east sides
  const ringAt = (f, i) => { const a = (i + .5) / N * TAU; const p = ell(lerp(55, 113, f), lerp(98, 137, f), a); return p; };
  const gate = i => [5, 18, 29, 42].includes(i); // open corner ramps
  // Two seat tiers. Tread colours stand for seat blocks.
  const tier = (f0, f1, y0, y1, rows, only) => {
    for (let r = 0; r < rows; r++) for (let i = 0; i < N; i++) {
      if (only && !only(i)) continue;
      const a0 = (i + .5) / N * TAU, a1 = (i + 1.5) / N * TAU, F = lerp(f0, f1, r / rows), G = lerp(f0, f1, (r + 1) / rows);
      const h = (a, q) => lerp(y0(a), y1(a), q / (rows - 1));
      const p = ringAt(F, i), q = ringAt(F, i + 1), u = ringAt(G, i), v = ringAt(G, i + 1), n = [-(p[0] + q[0]), 0, -(p[1] + q[1])];
      b.pushQuad(0, [p[0], h(a0, r), p[1]], [q[0], h(a1, r), q[1]], [v[0], h(a1, r), v[1]], [u[0], h(a0, r), u[1]], gate(i) ? C.con : C.seat[(i * 5 + r * 3 + (i >> 2)) % 7 === 0 ? 3 : (i >> 1) % 3], [0, 1, 0]);
      if (r) b.pushQuad(0, [p[0], h(a0, r - 1), p[1]], [q[0], h(a1, r - 1), q[1]], [q[0], h(a1, r), q[1]], [p[0], h(a0, r), p[1]], C.conD, n);
      // Seat backs and aisles up close.
      if (!gate(i)) { const m = .55, s = mix(p, u, m), t = mix(q, v, m), s1 = mix(s, t, .06), t1 = mix(s, t, .94), ha = h(a0, r) + .02, hb = h(a1, r) + .02; d.pushQuad(0, [s1[0], ha, s1[1]], [t1[0], hb, t1[1]], [t1[0], hb + .75, t1[1]], [s1[0], ha + .75, s1[1]], C.seat[(i >> 1) % 3], n); }
    }
  };
  const loY = () => 2.2, loT = () => 10.5, upY = a => 14, upT = a => 14 + 13 * Math.min(1, side(a) * 1.5) ** .8;
  const upper = i => side((i + 1) / N * TAU) > .12;
  tier(0, .47, loY, loT, 8);
  tier(.52, .97, upY, upT, 7, upper);
  const wallRing = (f, y0, y1, hex, bk = 0, test = () => true, o = 0, bl = b) => { for (let i = 0; i < N; i++) if (test(i)) { const e = edge(ringAt(f, i), ringAt(f, i + 1), 1), a0 = (i + .5) / N * TAU, a1 = (i + 1.5) / N * TAU, g = (y, a) => typeof y === 'function' ? y(a) : y; const p = e.p(0, 0, o), q = e.p(e.len, 0, o); bl.pushQuad(bk, [p[0], g(y0, a0), p[2]], [q[0], g(y0, a1), q[2]], [q[0], g(y1, a1), q[2]], [p[0], g(y1, a0), p[2]], hex, e.p(0, 0, 1).map((v, k) => v - e.p(0, 0, 0)[k])); } };
  const flat = (f0, f1, y, hex, test = () => true) => { for (let i = 0; i < N; i++) if (test(i)) { const p = ringAt(f0, i), q = ringAt(f0, i + 1), u = ringAt(f1, i), v = ringAt(f1, i + 1), a0 = (i + .5) / N * TAU, a1 = (i + 1.5) / N * TAU, g = a => typeof y === 'function' ? y(a) : y; b.pushQuad(0, [p[0], g(a0), p[1]], [q[0], g(a1), q[1]], [v[0], g(a1), v[1]], [u[0], g(a0), u[1]], hex, [0, 1, 0]); } };
  wallRing(0, -1, 3.2, 0x5b7f9f); flat(.47, .6, 10.5, C.con);
  wallRing(.57, 10.5, 13.6, C.glass, GLASS, upper); wallRing(.52, 12.9, 14.6, 0x7e9cb4, 0, upper); flat(.52, .57, 12.9, C.conD, upper);
  flat(.97, 1, upT, C.con, upper); flat(.6, 1, 10.5, 0xaaa79f, i => !upper(i));
  // Outside: glazed ground floor, deck band, raking ribs and the underside of the upper tier.
  wallRing(.9, -20, 4.6, C.conD); wallRing(.9, .4, 4.2, C.glass, GLASS, i => !gate(i), .15);
  for (let i = 0; i < N; i += 1) if (i % 6 === 1 && !gate(i)) { const e = edge(ringAt(.9, i), ringAt(.9, i + 1), 1), n = 5, s = Math.sign((e.p(0, 0, 1)[0] - e.p(0, 0)[0]) * e.p(0, 0)[0] + (e.p(0, 0, 1)[2] - e.p(0, 0)[2]) * e.p(0, 0)[2]); e.quad(b, 1, e.len - 1, .6, 3.6, .25 * s, 0x7f8885, GLOW); }
  wallRing(.9, .4, 4.2, C.glass, GLASS, i => !gate(i), -.15);
  flat(.88, 1.04, 5.6, C.con); flat(.88, 1.04, 4.6, C.conD); wallRing(1.04, 4.6, 6.6, C.white);
  wallRing(.94, 5.6, 10.5, C.conD); wallRing(1, a => Math.max(10.4, upT(a) - 7), a => upT(a) + 1.1, C.con, 0, upper); wallRing(1, 9.6, 11.7, C.con, 0, i => !upper(i));
  for (let i = 0; i < N; i++) { // sloping soffit from the deck wall to the rim
    const p = ringAt(.94, i), q = ringAt(.94, i + 1), u = ringAt(1, i), v = ringAt(1, i + 1), a0 = (i + .5) / N * TAU, a1 = (i + 1.5) / N * TAU, y = a => upper(i) ? Math.max(10.4, upT(a) - 7) : 9.6;
    b.pushQuad(0, [p[0], 9.4, p[1]], [q[0], 9.4, q[1]], [v[0], y(a1), v[1]], [u[0], y(a0), u[1]], C.conD, [p[0], -60, p[1]]);
  }
  for (let i = 0; i < N; i++) { // ribs, one per bay
    const a = (i + .5) / N * TAU, p = ringAt(1.035, i), q = ringAt(1.005, i), l = Math.hypot(...p), n = [p[0] / l, p[1] / l], t = [-n[1], n[0]], top = upper(i) || upper(i - 1) ? upT(a) + .4 : 11, w = .45, D = 1.5;
    const P = (k, y, o, r) => [r[0] + t[0] * k * w + n[0] * o, y, r[1] + t[1] * k * w + n[1] * o];
    b.pushQuad(0, P(-1, -20, 0, p), P(1, -20, 0, p), P(1, top, .4, q), P(-1, top, .4, q), C.white, [n[0], 0, n[1]]);
    for (const k of [-1, 1]) b.pushQuad(0, P(k, -20, 0, p), P(k, top, .4, q), P(k, top, -D, q), P(k, -20, -D, p), C.con, [t[0] * k, 0, t[1] * k]);
  }
  wallRing(1, a => upT(a) - 4.6, a => upT(a) - 2.6, C.glass, GLASS, i => upper(i) && side((i + 1) / N * TAU) > .5, .12); wallRing(1, a => upT(a) - 4.6, a => upT(a) - 2.6, C.glass, GLASS, i => upper(i) && side((i + 1) / N * TAU) > .5, -.12);
  // Exterior joints and rails close up.
  wallRing(1.04, 7.6, 7.72, 0x8e969a, 0, () => true, 0, d); wallRing(1.04, 7.1, 7.18, 0x8e969a, 0, () => true, 0, d);
  for (let i = 0; i < N; i++) for (let k = 0; k < 3; k++) { const p = mix(ringAt(1.04, i), ringAt(1.04, i + 1), k / 3); addBox(d, p[0] - .05, p[0] + .05, 6.6, 7.7, p[1], p[1], 0x8e969a, 0, { top: false }); }
  for (let i = 0; i < N; i++) if (!gate(i)) { const e = edge(ringAt(.9, i), ringAt(.9, i + 1), 1); for (let k = 1; k < 5; k++) for (const o of [.3, -.3]) e.quad(d, k * e.len / 5 - .07, k * e.len / 5 + .07, .4, 4.2, o, C.steel); }

  // Roofs. s = 1 west, -1 east (mirror of the west outline).
  for (const m of [1, -1]) {
    const front = t => { const z = (t * 2 - 1) * 140, k = 1 - (t * 2 - 1) ** 2; return [m * -(30 + 15 * k), 15 + 28.3 * k, z]; };
    const back = t => { const [x, z] = rear(t), k = 1 - (t * 2 - 1) ** 2; return [m * x, 17 + 13 * k, z]; };
    // Membrane, folded up between the trusses, 24 panels.
    const mem = (t, v) => { const T = .02 + t * .96, f = front(T), r = back(T), lift = Math.abs(Math.sin(t * 12 * Math.PI)); const p = f.map((x, k) => lerp(x, r[k], .03 + v * .97)); p[1] += 1.6 + lift * 1.7 * Math.sin(Math.PI * (.12 + .76 * v)) ** .7 + Math.sin(Math.PI * v) * 1.2; return p; };
    if (m > 0) surface(b, mem, 48, 5, C.white); else surface(b, (t, v) => mem(1 - t, v), 48, 5, C.white);
    // Front arch: four tubes with bracing, 6 m deep and leaning outward.
    const n = 24, chord = (cx, cy) => Array.from({ length: n + 1 }, (_, i) => { const p = front(i / n), q = 2 * Math.abs(i / n - .5), w = 2.6 * (1 - .45 * q ** 4); return [p[0] - m * (cx * .87 * w + cy * .5 * w) - m * -.2, p[1] + cy * .87 * w - cx * .5 * w - 1.5, p[2]]; });
    const K = [[1, 1], [1, -1], [-1, -1], [-1, 1]].map(c => chord(...c));
    for (const c of K) tube(b, c, .42, C.steel, { sides: 4 });
    for (let k = 0; k < 4; k++) for (let i = 0; i < n; i++) { const p = K[k], q = K[(k + 1) % 4]; tube(k ? d : b, [i % 2 ? p[i] : q[i], i % 2 ? q[i + 1] : p[i + 1]], .16, C.steel, { sides: 3 }); if (i % 2) tube(d, [p[i], q[i]], .13, C.steel, { sides: 3 }); }
    // Rear arch and its raking columns.
    const R = Array.from({ length: n + 1 }, (_, i) => { const p = back(i / n); return [p[0], p[1] + .4, p[2]]; });
    tube(b, R, .5, C.steel, { sides: 4 }); tube(b, R.map(p => [p[0] * .972, p[1] - 2.6, p[2] * .985]), .4, C.steel, { sides: 3 });
    for (let i = 0; i < n; i++) { const g = p => [p[0] * .972, p[1] - 2.6, p[2] * .985]; tube(d, [i % 2 ? R[i] : g(R[i]), i % 2 ? g(R[i + 1]) : R[i + 1]], .13, C.steel, { sides: 3 }); }
    // Thirteen secondary trusses under the membrane folds.
    for (let k = 0; k <= 12; k++) {
      const T = .02 + k / 12 * .96, f = front(T), r = back(T), at = (v, y) => [lerp(f[0], r[0], v), lerp(f[1], r[1], v) + y, lerp(f[2], r[2], v)], dep = k % 12 ? 2.8 : 1.4;
      const top = [0, .25, .5, .75, 1].map(v => at(v, 1.3 + Math.sin(Math.PI * v) * 1.1)), low = [0, .25, .5, .75, 1].map(v => at(v, 1.3 - dep * Math.sin(Math.PI * (.12 + .76 * v)) - .2));
      tube(b, low, .26, C.steel, { sides: 3 }); tube(d, top, .2, C.steel, { sides: 3 });
      for (let q = 0; q < 4; q++) { tube(d, [top[q], low[q + 1]], .1, C.steel, { sides: 3 }); if (q) tube(d, [low[q], top[q]], .09, C.steel, { sides: 3 }); }
      if (k % 12) { // raking column from the rim to the rear arch
        const l = Math.hypot(r[0], r[2]), z = [r[0] / l, r[2] / l]; addStrut(b, [r[0] - z[0] * 9, 6, r[2] - z[1] * 9], [r[0], r[1], r[2]], .5, C.steel);
      }
    }
    // Floodlights along the front arch.
    for (let k = 0; k < 16; k++) { const f = front((k + 3.5) / 22), g = front((k + 4.2) / 22); b.pushQuad(GLOW, [f[0] + m * 2.4, f[1] - 4.4, f[2]], [g[0] + m * 2.4, g[1] - 4.4, g[2]], [g[0] + m * 2, g[1] - 3.3, g[2]], [f[0] + m * 2, f[1] - 3.3, f[2]], 0xb6bcb8, [m, -.8, 0]); }
    // Concrete towers that take the arch thrust.
    for (const z of [-1, 1]) { const x = -m * 32, zz = z * 141; const B = [[x - 5, zz - 4], [x + 5, zz - 4], [x + 5, zz + 4], [x - 5, zz + 4]], T = [[x - 3.2, zz - 3], [x + 3.2, zz - 3], [x + 3.2, zz + 3], [x - 3.2, zz + 3]]; for (let i = 0; i < 4; i++) { const j = (i + 1) % 4, o = [(B[i][0] + B[j][0]) / 2 - x, 0, (B[i][1] + B[j][1]) / 2 - zz]; b.pushQuad(0, [B[i][0], -20, B[i][1]], [B[j][0], -20, B[j][1]], [T[j][0], 17.6, T[j][1]], [T[i][0], 17.6, T[i][1]], C.con, o); } slab(b, T, 17.6, C.con); }
  }
  // Two scoreboards over the open ends, blank screens.
  for (const z of [-1, 1]) { const zz = z * 127; for (const x of [-12, 12]) addBox(b, x - .7, x + .7, 10, 15, zz - .7, zz + .7, C.steel); addBox(b, -17, 17, 14, 25, zz - .9, zz + .9, 0x56616a, 0, { bottom: true }); const f = zz - z * .96; b.pushQuad(0, [-16, 14.8, f], [16, 14.8, f], [16, 24.2, f], [-16, 24.2, f], 0x25323a, [0, 0, -z]); for (let r = 0; r < 5; r++) for (const [a, c] of [[-14, -9 + r % 3], [-5, 3 - r % 2], [6, 12 + r % 2]]) b.pushQuad(GLOW, [a, 15.8 + r * 1.6, f - z * .08], [c, 15.8 + r * 1.6, f - z * .08], [c, 16.6 + r * 1.6, f - z * .08], [a, 16.6 + r * 1.6, f - z * .08], 0x98a3a6, [0, 0, -z]); }
  // Track and pitch: blue eight-lane track, striped turf.
  const oval = (r, n = 14) => { const o = []; for (let k = 0; k <= n; k++) { const a = Math.PI * k / n; o.push([Math.cos(a) * r, 42.2 + Math.sin(a) * r]); } for (let k = 0; k <= n; k++) { const a = Math.PI + Math.PI * k / n; o.push([Math.cos(a) * r, -42.2 + Math.sin(a) * r]); } return o; };
  const apron = Array.from({ length: N }, (_, i) => ringAt(0, i));
  slab(b, apron, .0, 0x9fb0a0); slab(b, oval(47.5), .1, 0x4b7ba6); slab(b, oval(37), .2, 0x5f8a45);
  for (let k = 0; k < 6; k++) { const z = -52.5 + k * 17.5; slab(b, [[-34, z], [34, z], [34, z + 8.75], [-34, z + 8.75]], .3, 0x6c974f); }
  const W = 0xdad9d4, ln = (bl, x0, x1, z0, z1) => slab(bl, [[x0, z0], [x1, z0], [x1, z1], [x0, z1]], .4, W);
  ln(b, -34, 34, -52.6, -52.4); ln(b, -34, 34, 52.4, 52.6); ln(b, -34.1, -33.9, -52.5, 52.5); ln(b, 33.9, 34.1, -52.5, 52.5); ln(b, -34, 34, -.1, .1);
  for (const z of [-1, 1]) { ln(d, -20.2, 20.2, z * 36 - .08, z * 36 + .08); for (const x of [-20.2, 20.2]) ln(d, x - .08, x + .08, Math.min(z * 36, z * 52.5), Math.max(z * 36, z * 52.5)); for (const x of [-3.66, 3.66]) addBox(b, x - .08, x + .08, 0, 2.44, z * 52.5 - .08, z * 52.5 + .08, W); addBox(b, -3.66, 3.66, 2.36, 2.5, z * 52.5 - .08, z * 52.5 + .08, W); }
  for (let k = 0; k < 9; k++) { const o = oval(37.3 + k * 1.22, 10).map(([x, z]) => [x, .16, z]), p = oval(37.42 + k * 1.22, 10).map(([x, z]) => [x, .16, z]); for (let i = 0; i < o.length; i++) { const j = (i + 1) % o.length; d.pushQuad(0, o[i], o[j], p[j], p[i], W, [0, 1, 0]); } }
  { const c = Array.from({ length: 21 }, (_, i) => { const a = i / 20 * TAU; return [Math.cos(a) * 9.15, .4, Math.sin(a) * 9.15]; }); for (let i = 0; i < 20; i++) d.pushQuad(0, c[i], c[i + 1], c[i + 1].map((v, k) => k === 1 ? v : v * .98), c[i].map((v, k) => k === 1 ? v : v * .98), W, [0, 1, 0]); }
  // Collision: the bowl in twelve blocks, open at the four corner gates.
  const G = [5, 18, 29, 42], r1 = p => p.map(v => +v.toFixed(1)); L.coll = [];
  G.forEach((g, k) => { const from = g + 1, to = G[(k + 1) % 4] + (k === 3 ? N : 0), parts = 3; for (let q = 0; q < parts; q++) { const a = Math.round(lerp(from, to, q / parts)), z = Math.round(lerp(from, to, (q + 1) / parts)), mid = (a + z) >> 1; L.coll.push({ pts: [ringAt(0, a), ringAt(0, z), ringAt(1.04, z), ringAt(1.05, mid), ringAt(1.04, a)].map(r1), h: q === 1 && Math.abs(ringAt(1, mid)[0]) > 80 ? 27 : 12 }); } });
  L.plat = [{ pts: Array.from({ length: 24 }, (_, i) => r1(ringAt(1.05, i * 2))), h: .1 }];
  return L;
}
