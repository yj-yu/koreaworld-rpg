// Gatbawi, Mokpo (natural monument): two weathered tuff rocks about 8 and 6 m
// high that look like a father and son under wide bamboo hats, on the shore below a
// wooded headland, seen from an angular walkway on the water. The bearing of the
// pair, the pale shore slabs and the plan of the walkway (floating decks between two
// gangways, a wide viewing deck facing the rocks) follow a satellite view. Hats,
// hollows and honeycomb pits are free forms after descriptions, not a scan.
// x east, z south, y = 2 is sea level, the shore under the rocks is y = 3.
import { signText } from './lib/hangul-mesh.mjs';
import { BOTH, addBox, addPolyFrustum, addQuad, addStrut, bar, finishModel, jitter, panel, shade, startModel, steps } from './lib/honam-kit.mjs';

const b = startModel(500), id = 'mokpo-gatbawi', G = 3;
const mix = (a, c, t) => a + (c - a) * t, clamp = v => Math.min(1, Math.max(0, v)), sm = v => { v = clamp(v); return v * v * (3 - 2 * v); };
const hash = (i, j, k) => { const s = Math.sin(i * 127.1 + j * 311.7 + k * 74.7) * 43758.5453; return s - Math.floor(s); };
const noise = (x, y, z) => { const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z), u = sm(x - i), v = sm(y - j), w = sm(z - k), h = (a, c, e) => hash(i + a, j + c, k + e); return mix(mix(mix(h(0, 0, 0), h(1, 0, 0), u), mix(h(0, 1, 0), h(1, 1, 0), u), v), mix(mix(h(0, 0, 1), h(1, 0, 1), u), mix(h(0, 1, 1), h(1, 1, 1), u), v), w); };
const curve = (P, t) => { let i = 0; while (i < P.length - 2 && P[i + 1][0] < t) i++; const [a, u] = P[i], [c, v] = P[i + 1]; return mix(u, v, sm((t - a) / (c - a)) * .5 + clamp((t - a) / (c - a)) * .5); };

const RY = .72, RC = Math.cos(RY), RS = Math.sin(RY);
// A closed rock: rings of points, smooth normals, colour by hollow and stain.
function rock({ cx, cz, y0, H, rx, rz, sides, rings, front, back, lean = [0, 0], turn = 0, rough = .09, pits = 0, flute = 0, base = [.47, .42, .335], levels, free = false }) {
  const pos = [], raw = [], T = levels || Array.from({ length: rings + 1 }, (_, i) => i / rings);
  for (const t of T) for (let i = 0; i < sides; i++) {
    const a = i / sides * Math.PI * 2, f = sm((Math.sin(a - turn) + .55) / 1.35);
    let r = mix(curve(back, t), curve(front, t), f);
    const x = Math.cos(a) * rx, z = Math.sin(a) * rz, y = t * H, X = x + cx * 3.1, Z = z + cz;
    const big = noise(X * .55, y * .5, Z * .55) - .5, fine = noise(X * 1.5, y * 1.9, Z * 1.5) - .5, strata = (Math.abs(Math.sin(y * 2.5 + big * 4)) - .6) * -.05 * (pits ? 1 : .3), brim = pits * sm((t - .56) / .1) * (1 - sm((t - .8) / .2)) * (Math.sin(a * 2 + cx) * .22 + Math.sin(a * 3 - cx * 2) * .3 + Math.sin(a * 7 + cx) * .12);
    const under = f * sm((t - .16) / .12) * (1 - sm((t - .6) / .08));
    const pit = pits * under * sm((noise(X * 1.7, y * 1.5, Z * 1.7) - .47) * 7);
    const fold = flute * under * (Math.abs(Math.sin(a * 5.5 + big * 3)) - .5);
    r *= 1 + (big * 2.6 + fine) * rough + strata - pit + fold + brim;
    pos.push([cx + x * r + lean[0] * t * t, y0 + y + (t > .9 ? 0 : big * .25), cz + z * r + lean[1] * t * t]); raw.push([under, pit, fine, y, big, t]);
  }
  const n = T.length, idx = [], nor = pos.map(() => [0, 0, 0]);
  for (let k = 0; k + 1 < n; k++) for (let i = 0; i < sides; i++) { const j = (i + 1) % sides, p = k * sides + i, q = k * sides + j, s = q + sides, w = p + sides; idx.push(p, w, s, p, s, q); }
  for (let i = 0; i < idx.length; i += 3) { const [p, q, s] = [pos[idx[i]], pos[idx[i + 1]], pos[idx[i + 2]]], u = q.map((v, m) => v - p[m]), v = s.map((c, m) => c - p[m]), c = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]; for (let m = 0; m < 3; m++) for (let e = 0; e < 3; e++) nor[idx[i + m]][e] += c[e]; }
  const col = pos.map((p, i) => {
    const [under, pit, fine, y, big, t] = raw[i], streak = noise(p[0] * 2.2, y * .35, p[2] * 2.2), l = Math.hypot(...nor[i]) || 1, up = nor[i][1] / l;
    const crust = pits ? sm((t - .56) / .2) * .3 * (.45 + noise(p[0] * 1.3, p[1] * 1.3, p[2] * 1.3) * 1.1) : .12;
    let g = 1.08 + fine * .7 + big * .5 - under * .2 - pit * 2.6 + up * .1 - crust;
    const damp = 1 - .42 * (1 - sm((y - .5) / 1.5)), dark = sm((streak - .5) * 5) * .42 * (1 - under * .4); g *= damp * (1 - dark);
    return base.map((v, m) => clamp(v * g * (m === 2 ? 1 - .22 * under + crust * .5 : m === 0 ? 1 + .06 * under - crust * .12 : 1)));
  });
  // The pair and its shelf are drawn facing +Z, then turned to look south east.
  if (!free) for (const [list, ox] of [[pos, -1.3], [nor, 0]]) for (const p of list) { const [x, , z] = p; p[0] = ox + x * RC + z * RS; p[2] = -x * RS + z * RC; }
  // Loose slabs keep hard edges: every face gets its own corners and normal.
  if (free) { const P2 = [], N2 = [], C2 = []; for (let i = 0; i < idx.length; i += 3) { const t = idx.slice(i, i + 3), [p, q, s] = t.map(k => pos[k]), u = q.map((v, m) => v - p[m]), v = s.map((c, m) => c - p[m]), c = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], g = .9 + hash(i, cx, cz) * .2, m = [0, 1, 2].map(e => (col[t[0]][e] + col[t[1]][e] + col[t[2]][e]) / 3 * g); for (const k of t) { P2.push(pos[k]); N2.push(c); C2.push(m); } } b.pushIndexedMesh(0, P2, N2, C2, P2.map((_, i) => i)); return; }
  b.pushIndexedMesh(0, pos, nor, col, idx);
}
const L = [0, .05, .1, .15, .19, .23, .27, .31, .35, .39, .43, .47, .51, .55, .585, .615, .64, .665, .69, .72, .755, .79, .83, .87, .91, .95, .985, 1.0];
// Father: a broad hat with a drooping brim over a hollowed body.
const hat = [[0, 1.12], [.12, .98], [.24, .72], [.38, .56], [.5, .6], [.585, .72], [.65, 1.12], [.7, 1.16], [.78, 1.02], [.88, .8], [.95, .52], [1, .01]];
const nape = [[0, 1.12], [.2, .97], [.42, .8], [.56, .82], [.67, 1.04], [.76, 1.0], [.87, .7], [.96, .33], [1, .01]];
rock({ cx: -4.2, cz: -.6, y0: G - .55, H: 8.5, rx: 3.75, rz: 3.05, sides: 44, front: hat, back: nape, levels: L, lean: [.35, .55], turn: 1.57 - .12 * 3, rough: .15, pits: .3, flute: .13 });
// Son: lower, narrower, its hat tipped towards the father.
const cap = [[0, 1.2], [.12, 1.02], [.24, .8], [.36, .64], [.5, .58], [.57, .68], [.64, 1.08], [.7, 1.14], [.8, .98], [.9, .62], [.96, .33], [1, .01]];
rock({ cx: 4.8, cz: .1, y0: G - .55, H: 6.5, rx: 2.9, rz: 2.5, sides: 34, front: cap, back: nape, levels: L, lean: [-.5, .45], turn: 1.57 + .3, rough: .15, pits: .32, flute: .14, base: [.45, .4, .32] });
// Shelf of layered rock under both, and blocks that tie them to the bank behind.
const low = [[0, 1], [.55, .97], [.75, .9], [.93, .72], [1, .01]], lo = [0, .55, .8, .94, 1];
for (const [x, z, y0, H, rx, rz, s] of [[0, 1.2, .4, 3.2, 12, 5.2, 24], [-1, 4, .2, 2.6, 8.4, 4.2, 20], [-10, -1.5, 1, 3.6, 4.2, 3.6, 14], [10, -1.6, 1, 3.5, 4, 3.4, 14], [-7.6, -5.4, 1, 6, 4.8, 3.4, 16], [.6, -4.8, 1, 5.6, 4.4, 3, 14], [7.6, -5, 1, 5.2, 4.4, 3.2, 14]])
  rock({ cx: x, cz: z, y0, H, rx, rz, sides: s, front: low, back: low, levels: lo, rough: .2, base: [.39, .355, .285] });
// Grey slabs with clefts and pale bluffs along the shore to the north east, a low
// bank to the west and the reef that dries at its foot.
const slab = [[0, 1.02], [.5, .96], [.86, .78], [1, .06]], grey = [.29, .285, .265], pale = [.47, .43, .35], reef = [.25, .245, .215];
for (const [x, z, y0, H, rx, rz, s, c] of [[9.6, -9.6, 1, 4.1, 3.4, 2.7, 12, grey], [14, -15.5, 1, 4.5, 4.6, 3.9, 14, grey], [17.6, -24.5, 1, 4.2, 5, 4.4, 14, grey], [23.6, -33, 1, 4.6, 5.2, 4, 14, pale], [28, -42, 1, 5.4, 6.4, 4.6, 16, pale], [28.6, -51, 1, 5, 4.6, 4, 14, pale], [29.5, -60, 1, 4.6, 4, 4.2, 13, grey], [6, -13, 1, 5.2, 5, 3.6, 13, pale],
  [-13.6, 1.4, 1, 3.2, 4.4, 2.1, 13, pale], [-21, 1, 1, 3, 4.6, 1.9, 13, pale], [-28, -2.6, 1, 2.6, 3.8, 1.8, 12, pale], [-33, 9.5, .3, 2.3, 7, 3, 14, reef], [-24, 15.2, .2, 2.2, 6, 2.6, 14, reef], [-41, 3, .4, 2.2, 5, 2.8, 12, reef], [-14, 9.6, .2, 2.3, 5.6, 2.8, 13, reef]])
  rock({ free: true, cx: x, cz: z, y0, H, rx, rz, sides: s - 4, front: slab, back: slab, levels: [0, .5, .86, 1], rough: .42, turn: x, base: c });
for (let i = 0; i < 10; i++) { const a = -.1 + b.rng() * 3.3, r = 9 + b.rng() * 5; rock({ cx: Math.cos(a) * r * 1.2, cz: 1 + Math.sin(a) * r * .75, y0: 1.7, H: 1 + b.rng() * .9, rx: .5 + b.rng() * .8, rz: .5 + b.rng() * .6, sides: 7, front: low, back: low, levels: [0, .6, .9, 1], rough: .3, base: [.33, .3, .25] }); }

// ---- Walkway. Plan corners [x, z, deck height, kind of the run that follows].
const way = [[-46.5, -17.5, 4.4, 'pile'], [-28.4, 5.5, 4.4, 'gang'], [-6.5, 25.4, 3.7, 'float'], [1.1, 32.4, 3.7, 'float'], [28.6, 13, 3.7, 'float'], [37, -13.6, 3.7, 'float'], [43.8, -27.3, 3.7, 'float'], [50.2, -46.9, 3.7, 'float'], [45.2, -60, 3.7, 'float'], [41.5, -67.2, 3.7, 'gang'], [34, -80, 6.4, 'pile'], [23.8, -97, 11.2, 'end']];
const HALF = { pile: 1.7, gang: 1.25, float: 2 }, deck = 0x6b5146, steel = 0x7f8688, alu = 0x9da4a5;
const dir = i => { const [p, q] = [way[i], way[i + 1]], l = Math.hypot(q[0] - p[0], q[1] - p[1]); return [(q[0] - p[0]) / l, (q[1] - p[1]) / l, l]; };
// Unit offset to the right hand at a corner, mitred between the two runs.
const miter = i => { const a = dir(Math.max(0, i - 1)), c = dir(Math.min(way.length - 2, i)), n = [-a[1] - c[1], a[0] + c[0]], k = n[0] * -c[1] + n[1] * c[0]; return [n[0] / k, n[1] / k]; };
let total = 0;
for (let i = 0; i + 1 < way.length; i++) {
  const [p, q, kind] = [way[i], way[i + 1], way[i][3]], w = HALF[kind], L = dir(i)[2], n = Math.max(1, Math.round(L / 3)), m0 = miter(i), m1 = miter(i + 1); total += L;
  const at = (t, k, up = 0) => { const a = t, c = [mix(m0[0], m1[0], a), mix(m0[1], m1[1], a)]; return [mix(p[0], q[0], a) + c[0] * k, mix(p[2], q[2], a) + up, mix(p[1], q[1], a) + c[1] * k]; };
  const skin = [[-.32, 0, kind === 'gang' ? alu : 0x4f433b]]; if (kind === 'float') skin.push([-2, -.32, 0x8f8d85]);
  for (let j = 0; j < n; j++) { const a = j / n, e = (j + 1) / n, h = (a + e) / 2; for (const [u, v] of [[a, h], [h, e]]) addQuad(b, at(u, w), at(v, w), at(v, -w), at(u, -w), kind === 'gang' ? jitter(b, 0x90959a, .05) : jitter(b, deck, .1)); }
  for (const [y0, y1, c] of skin) { addQuad(b, at(0, w, y0), at(1, w, y0), at(1, w, y1), at(0, w, y1), c); addQuad(b, at(1, -w, y0), at(0, -w, y0), at(0, -w, y1), at(1, -w, y1), c); }
  if (kind !== 'float') addQuad(b, at(1, w, -.32), at(0, w, -.32), at(0, -w, -.32), at(1, -w, -.32), 0x4c4a46);
  for (const k of BOTH) { const r = k * (w - .08), wide = i === 3 && k < 0;
    if (wide) continue;                                        // the viewing deck opens here
    const rail = kind === 'gang' ? alu : 0x8d7657; addStrut(b, at(0, r, 1.12), at(1, r, 1.12), .05, rail);
    for (const y of [.3, .57, .84]) { const v = [at(0, r, y - .02), at(1, r, y - .02), at(1, r, y + .02), at(0, r, y + .02)]; addQuad(b, ...v, steel); addQuad(b, ...v.reverse(), steel); }
    const g = Math.max(1, Math.round(L / 2.6)); for (let j = 0; j < g; j++) { const s = at(j / g, r), t = at(j / g, r, 1.1); addStrut(b, s, t, .045, kind === 'gang' ? alu : steel); if (kind === 'gang') addStrut(b, s, at((j + 1) / g, r, 1.1), .03, alu); } }
  if (kind === 'pile') for (let j = 0; j <= n; j += 2) for (const k of BOTH) { const s = at(Math.min(.97, Math.max(.03, j / n)), k * (w - .4), -.3); addPolyFrustum(b, { cx: s[0], cz: s[2], y0: 0, y1: s[1], r0: .22, r1: .22, sides: 6, hex: 0x8d8a82, capTop: false }); }
  if (kind === 'float') for (let j = 0; j < Math.max(1, Math.round(L / 15)); j++) for (const k of BOTH) { if (i === 3 && k < 0) continue; const s = at((j + .5) / Math.max(1, Math.round(L / 15)), k * (w + .3)); addPolyFrustum(b, { cx: s[0], cz: s[2], y0: 0, y1: 6.7, r0: .24, r1: .24, sides: 7, hex: 0x5f655f }); addPolyFrustum(b, { cx: s[0], cz: s[2], y0: 6.7, y1: 6.95, r0: .28, r1: .03, sides: 7, hex: 0xa9aca6 }); }
}
// Viewing deck: the wide float on the inner side of the run that faces the rocks.
{ const p = way[3], q = way[4], [dx, dz, l] = dir(3), s = -1, f = (u, y, d) => [p[0] + dx * u + dz * d, y, p[1] + dz * u - dx * d], u0 = 6.4, u1 = l - 3.6, W = 6.3, Y = 3.7, I = 2;
  for (let j = 0; j < 7; j++) { const a = mix(u0, u1, j / 7), e = mix(u0, u1, (j + 1) / 7); addQuad(b, f(a, Y, I), f(e, Y, I), f(e, Y, W), f(a, Y, W), jitter(b, deck, .1)); }
  for (const [y0, y1, c] of [[1.7, 3.38, 0x8f8d85], [3.38, 3.7, 0x4f433b]]) { const face = (g, h) => addQuad(b, f(g[0], y0, g[1]), f(h[0], y0, h[1]), f(h[0], y1, h[1]), f(g[0], y1, g[1]), c); face([u1, W], [u0, W]); face([u0, W], [u0, I]); face([u1, I], [u1, W]); face([u0, I], [0, I]); face([l, I], [u1, I]); }
  const pts = [[1.6, I - .08], [u0 + .08, I - .08], [u0 + .08, W - .08], [u1 - .08, W - .08], [u1 - .08, I - .08], [l - 1.4, I - .08]];
  for (let j = 0; j + 1 < pts.length; j++) { const [a, c] = [pts[j], pts[j + 1]], g = Math.max(1, Math.round(Math.hypot(c[0] - a[0], c[1] - a[1]) / 2.6)); addStrut(b, f(a[0], Y + 1.12, a[1]), f(c[0], Y + 1.12, c[1]), .05, 0x8d7657); for (const y of [.3, .57, .84]) { const v = [f(a[0], Y + y - .02, a[1]), f(c[0], Y + y - .02, c[1]), f(c[0], Y + y + .02, c[1]), f(a[0], Y + y + .02, a[1])]; addQuad(b, ...v, steel); addQuad(b, ...v.reverse(), steel); } for (let k = 0; k < g; k++) { const u = mix(a[0], c[0], k / g), d = mix(a[1], c[1], k / g); addStrut(b, f(u, Y, d), f(u, Y + 1.1, d), .045, steel); } }
  // Reading panel and three benches that look at the rocks.
  { const m = (u0 + u1) / 2; for (const u of [m - .9, m + .9]) addStrut(b, f(u, Y, W - .6), f(u, Y + .85, W - .6), .05, 0x4f433b); const v = [f(m - 1.1, Y + .75, W - 1.05), f(m + 1.1, Y + .75, W - 1.05), f(m + 1.1, Y + 1.15, W - .4), f(m - 1.1, Y + 1.15, W - .4)]; addQuad(b, ...v, 0x8a8f86); addQuad(b, ...v.reverse(), 0x55504a); }
  for (const u of [u0 + 3, u1 - 3]) { for (const e of BOTH) { const [ax, , az] = f(u + e * .7, 0, 3.6); addBox(b, ax - .16, ax + .16, Y, Y + .4, az - .16, az + .16, 0x4f433b, 0); } const v = [f(u - 1, Y + .46, 3.35), f(u + 1, Y + .46, 3.35), f(u + 1, Y + .46, 3.85), f(u - 1, Y + .46, 3.85)]; addQuad(b, ...v, 0x8c7350); addStrut(b, f(u - 1, Y + .42, 3.6), f(u + 1, Y + .42, 3.6), .16, 0x7c6547); } }
// Paved landing where the shore path from the west meets the walkway.
{ const Q = [[-57.8, -22.9], [-42.8, -25], [-44.6, -15.4], [-54.5, -9.8]], Y = 4.4; addQuad(b, ...[3, 2, 1, 0].map(i => [Q[i][0], Y, Q[i][1]]), 0x6f5a50);
  for (let i = 0; i < 4; i++) { const p = Q[(i + 1) % 4], q = Q[i], l = Math.hypot(q[0] - p[0], q[1] - p[1]), f = (u, y, d = 0) => [p[0] + (q[0] - p[0]) / l * u - (q[1] - p[1]) / l * d, y, p[1] + (q[1] - p[1]) / l * u + (q[0] - p[0]) / l * d]; const out = i === 0 ? -1 : 1; void out; addQuad(b, f(l, 0), f(0, 0), f(0, Y), f(l, Y), 0x86817a); addQuad(b, f(0, 0), f(l, 0), f(l, Y), f(0, Y), 0x86817a); }
  const f = (u, y, d) => [-50.5 + u, y, -23.93 - d]; for (let k = 0; k < 6; k++) addBox(b, -53.6, -47.4, 1.4, Y - .16 * (k + 1), -24.1 - .34 * (k + 1), -23.4 - .34 * k, jitter(b, 0x918c83, .06), 0); void f; }
// Name stone on the landing.
{ const x = -53.4, z = -15.4, f = (u, y, d) => [x + u, 4.35 + y, z + d]; rock({ free: true, cx: x, cz: z, y0: 4.3, H: 2.3, rx: 1.7, rz: .42, sides: 14, front: [[0, 1], [.8, .95], [1, .3]], back: [[0, 1], [.8, .95], [1, .3]], levels: [0, .3, .6, .85, 1], rough: .06, base: [.4, .375, .33] });
  signText(b, f, '갓바위', 0, .85, .62, { d: .46, hex: 0x2f2d2a }); }
console.log('walkway', total.toFixed(0), 'm');
await finishModel(b, id, { quantum: .004, fine: .7, slack: .045 });
