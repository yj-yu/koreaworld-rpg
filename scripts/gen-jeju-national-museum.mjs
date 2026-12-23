// Jeju National Museum: one broad building under low thatch-shaped roofs, after
// the published note that its roofs take the form of Jeju folk houses. The plan
// follows the mapped outline (OpenStreetMap, about 90 x 90 m with a round hall
// to the north). Roof grouping, heights, basalt facing, openings and court are
// estimates. +Z faces the road to the south. Pivot ground is y = 6, floor G.
import { ShapeUtils, Vector2 } from 'three';
import { BOTH, GLOW, HUE, addPolyFrustum, addQuad, addStrut, addTri, bar, column, curtainWall, finishModel, handrail, jitter, panel, paving, shade, startModel, steps, wallFrame, addBox } from './lib/honam-kit.mjs';
import { hareubang, lavaFace, lavaWall, oldTree, runFrame } from './lib/jeju-kit.mjs';

const b = startModel(2001, [.74, .6, .38]), id = 'jeju-national-museum', G = 7.6;
const pale = 0xc4beb1, coping = 0x8b8880, roof = 0x74736c, glass = 0x39505a, LIT = 0x8f8566, metal = 0x596166;

// Rounded plan ring; the last one closes on the ridge.
const N = 28, corner = 3.2;
const ringAt = (R, inset) => { const A = Math.max(0, R.A - inset), B = Math.max(0, R.B - inset), c = Math.cos(R.rot || 0), s = Math.sin(R.rot || 0);
  return Array.from({ length: N }, (_, i) => { const t = (i + .5) / N * Math.PI * 2, u = Math.cos(t), v = Math.sin(t), k = (Math.abs(u) ** corner + Math.abs(v) ** corner) ** (-1 / corner), m = Math.max(A, B), q = R.round ? 1 : k;
    // Spread points evenly along the long sides: clamp a circle of the long radius.
    const x = Math.max(-A, Math.min(A, u * q * m)), z = Math.max(-B, Math.min(B, v * q * m)), soft = Math.min(A, B, 2.6), ex = Math.abs(x) - (A - soft), ez = Math.abs(z) - (B - soft);
    let X = x, Z = z; if (!R.round && ex > 0 && ez > 0) { const l = Math.hypot(ex, ez) / soft; if (l > 1) { X = Math.sign(x) * (A - soft + ex / l); Z = Math.sign(z) * (B - soft + ez / l); } }
    return [R.cx + X * c + Z * s, R.cz - X * s + Z * c]; }); };
function chogaRoof(R, { J = 4, over = 1.7, wall = null } = {}) {
  const M = Math.min(R.A, R.B) - .02, prof = t => R.eave + R.rise * (1 - (1 - t) ** 1.75), rows = [];
  for (let j = 0; j <= J; j++) { const t = (j / J) ** 1.15; rows.push([ringAt(R, M * t), prof(t)]); }
  const P = (j, i, up = 0) => { const p = rows[j][0][(i + N) % N]; return [p[0], rows[j][1] + up, p[1]]; };
  for (let j = 0; j < J; j++) for (let i = 0; i < N; i++) {
    addQuad(b, P(j, i + 1), P(j, i), P(j + 1, i), P(j + 1, i + 1), jitter(b, roof, .055));
    // Net of ropes: raised ribs up the slope and three around it.
    if (j < J - 1 && (J > 5 || i % 2)) { const q = (k, d) => { const a = P(k, i, .05), n = P(k, i + 1, .05), l = Math.hypot(n[0] - a[0], n[2] - a[2]) || 1; return [a[0] + (n[0] - a[0]) / l * d, a[1], a[2] + (n[2] - a[2]) / l * d]; }; addQuad(b, q(j, .1), q(j, -.1), q(j + 1, -.1), q(j + 1, .1), 0x55564f); }
    if (j === 1 || j === J - 2) { const a = P(j, i, .06), c = P(j, i + 1, .06), d = P(j + 1, i, .06), e = P(j + 1, i + 1, .06), m = (p, q) => p.map((v, k) => v + (q[k] - v) * .06); addQuad(b, c, a, m(a, d), m(c, e), 0x55564f); }
  }
  // Rolled eave edge and boarded soffit.
  const out = ringAt(R, 0), low = ringAt(R, .28), inn = ringAt(R, over + .1), y = R.eave;
  for (let i = 0; i < N; i++) { const k = (i + 1) % N, v = (r, q, h) => [r[q][0], h, r[q][1]];
    addQuad(b, v(low, k, y - .5), v(low, i, y - .5), v(out, i, y - .16), v(out, k, y - .16), 0x5f5d55); addQuad(b, v(out, k, y - .16), v(out, i, y - .16), v(out, i, y), v(out, k, y), 0x6d6b62);
    addQuad(b, v(inn, k, y - .42), v(inn, i, y - .42), v(low, i, y - .5), v(low, k, y - .5), 0x8a7a63);
    if (wall) { const w = ringAt(R, over), a = v(w, i, wall.y0), c = v(w, k, wall.y0), l = Math.hypot(c[0] - a[0], c[2] - a[2]); if (l < .05) continue;
      const g0 = y - .5 - (wall.band || 1.05), f = (u, h, d = 0) => { const dx = (a[0] - c[0]) / l, dz = (a[2] - c[2]) / l; return [c[0] + dx * u - dz * d, h, c[2] + dz * u + dx * d]; };
      panel(b, f, 0, l, wall.y0, g0, 0, pale); const on = wall.lit && i % 3 === 0; panel(b, f, 0, l, g0, y - .4, 0, on ? LIT : jitter(b, glass, .15), on ? GLOW : 0); panel(b, f, 0, .12, g0, y - .4, .03, metal); panel(b, f, 0, l, g0 - .12, g0, .04, coping); } }
}

// Mapped outline from the south-west corner, eastwards, with the entry bay cut in.
const front = 44.1, bay = 39.6, E0 = -21.4, E1 = 5.4, H = 4.4;
const plan = [[-45.1, front], [E0, front], [E0, bay], [E1, bay], [E1, front], [29.2, front], [20.5, 27.7], [21, 8.1], [32.1, -3.6], [43.6, -20.3], [31.9, -20.5], [20.6, -32.5], [20.6, -45.1], [4.8, -32.1], [-6.6, -20.3], [-24.8, -20.4], [-37.9, -34.4], [-37.9, 23.8]];
const low = [6.2, 6.2, 6.2, 6.2, 5, 4, 3.6, 3.2, 1.5, 0, 0, 0, 0, 1.4, 3, 4, 5.4, 5.8]; // buried foot of each side
plan.forEach((p, i) => {
  if (i === 2) return;
  const q = plan[(i + 1) % plan.length], { l, f } = runFrame(p, q), south = i < 5, L = G + 3.35;
  lavaFace(b, f, 0, l, low[i], L, 0, south ? { course: .48, size: .85 } : { course: .92, size: 2.5 });
  bar(b, f, -.02, l + .02, L, L + .14, -.05, .12, coping); panel(b, f, 0, l, L + .14, G + H + .35, 0, pale);
  bar(b, f, -.1, l + .1, G + H + .35, G + H + .55, -.35, .14, coping); addQuad(b, f(l, G + H - .15, -.3), f(0, G + H - .15, -.3), f(0, G + H + .4, -.3), f(l, G + H + .4, -.3), shade(pale, .8));
  if (l < 7) return;
  // Tall slots in pale stone surrounds; every third one is lit.
  const n = Math.max(1, Math.floor(l / 4.4)); for (let k = 0; k < n; k++) { const u = (k + .5) * l / n, w = south ? .62 : .5, on = (k + i) % 3 === 0;
    bar(b, f, u - w - .16, u + w + .16, G + .75, L - .3, -.02, .14, 0xaaa598); for (const s of BOTH) panel(b, f, u + s * w / 2 - w / 2 + .03, u + s * w / 2 + w / 2 - .03, G + .95, L - .48, .15, on ? LIT : jitter(b, glass, .14), on ? GLOW : 0); panel(b, f, u - w, u + w, G + 2.25, G + 2.31, .17, metal); }
});
const pts = plan.map(p => new Vector2(p[0], p[1]));
for (const t of ShapeUtils.triangulateShape(pts, [])) { const [a, c, d] = t.map(i => [plan[i][0], G + H - .1, plan[i][1]]); const up = (c[2] - a[2]) * (d[0] - a[0]) - (c[0] - a[0]) * (d[2] - a[2]) > 0; addTri(b, ...(up ? [a, c, d] : [a, d, c]), 0x85827a); }

// The house group: tall hall in the middle, long wings around it.
const hall = { cx: -8.4, cz: 5.5, A: 13.6, B: 16.5, eave: G + 7.5, rise: 4.1 };
chogaRoof(hall, { J: 6, wall: { y0: G + H - .2, lit: 1, band: 1.5 } });
chogaRoof({ cx: -30.4, cz: 1.8, A: 8.2, B: 23.2, eave: G + 5.75, rise: 3.3 }, { wall: { y0: G + H - .2, lit: 1, band: .6 } });
chogaRoof({ cx: 13.3, cz: 13.2, A: 7.1, B: 12.6, eave: G + 5.75, rise: 3 }, { wall: { y0: G + H - .2, band: .6 } });
chogaRoof({ cx: 16.6, cz: -14.8, A: 16.6, B: 7.8, rot: -Math.PI / 4, eave: G + 5.75, rise: 3.2 }, { wall: { y0: G + H - .2, lit: 1, band: .6 } });
for (const [cx, A] of [[-32.6, 10.6], [16.6, 10.2]]) chogaRoof({ cx, cz: 36.2, A, B: 7.4, eave: G + 5.55, rise: 3.1 }, { wall: { y0: G + H - .2, lit: 1, band: .6 } });
// Entrance house: open eaves on round columns before a glazed lobby.
const M = (E0 + E1) / 2, porch = { cx: M, cz: 41.4, A: 14.4, B: 6.9, eave: G + 5.15, rise: 3.7 };
chogaRoof(porch, { J: 6, over: 3.4 });
{
  const f = wallFrame('front', bay, M), U = (E1 - E0) / 2;
  addBox(b, E0 + .02, E1 - .02, G - 1, G + .04, bay, front, 0x8d8a82); addBox(b, E0, E1, G + 4.5, G + 4.72, bay - 5, 45.4, 0x9b8a6d, 0, { bottom: true });
  curtainWall(b, f, -U, -3.2, G + .05, G + 4.5, { cols: 6, rows: 3, glass, frame: metal, lit: .3 }); curtainWall(b, f, 3.2, U, G + .05, G + 4.5, { cols: 6, rows: 3, glass, frame: metal, lit: .3 }); curtainWall(b, f, -3.2, 3.2, G + 2.75, G + 4.5, { cols: 4, rows: 1, glass, frame: metal, lit: .5 });
  // Glazed vestibule with four leaves.
  bar(b, f, -3.2, 3.2, G + 2.65, G + 2.9, 0, 1.9, 0x6b6f6f); for (const s of BOTH) { addQuad(b, ...(s > 0 ? [f(3.1, G, 1.8), f(3.1, G, 0), f(3.1, G + 2.65, 0), f(3.1, G + 2.65, 1.8)] : [f(-3.1, G, 0), f(-3.1, G, 1.8), f(-3.1, G + 2.65, 1.8), f(-3.1, G + 2.65, 0)]), glass); }
  for (let i = 0; i < 4; i++) { const u = -2.35 + i * 1.57; panel(b, f, u - .76, u + .76, G + .05, G + 2.65, 1.78, i === 1 || i === 2 ? LIT : glass, i === 1 || i === 2 ? GLOW : 0); for (const k of BOTH) bar(b, f, u + k * .74 - .04, u + k * .74 + .04, G + .05, G + 2.65, 1.78, 1.86, metal); bar(b, f, u + (i % 2 ? -.5 : .5) - .02, u + (i % 2 ? -.5 : .5) + .02, G + .8, G + 1.7, 1.84, 1.92, 0xa8adad); }
  for (let i = 0; i < 6; i++) { const x = M - 11.6 + i * 4.64; if (i === 2 || i === 3) { column(b, x + (i === 2 ? -.6 : .6), 45, G, G + 4.55, .3, { hex: 0xaaa598, foot: 0x4d4c4d, sides: 12, footH: .5 }); continue; } column(b, x, 45, G, G + 4.55, .3, { hex: 0xaaa598, foot: 0x4d4c4d, sides: 12, footH: .5 }); }
  for (let i = 0; i < 7; i++) addPolyFrustum(b, { cx: M - 9 + i * 3, cz: 42.4, y0: G + 4.46, y1: G + 4.52, r0: .16, r1: .16, sides: 8, hex: 0xd6c795, bucket: GLOW, capBot: true });
}
// Glazed cupola over the central hall, whose ceiling is stained glass.
{ const R = { cx: hall.cx, cz: hall.cz, A: 2.7, B: 5.2 }, r = ringAt(R, 0), y = G + 11.05, tint = [0x8f8566, 0x6f8c86, 0x9a6f4c, 0x7d8a6a];
  for (let i = 0; i < N; i++) { const p = r[i], q = r[(i + 1) % N], v = (o, h) => [o[0], h, o[1]]; if (Math.hypot(p[0] - q[0], p[1] - q[1]) < .05) continue; addQuad(b, v(q, y - .4), v(p, y - .4), v(p, y + .55), v(q, y + .55), i % 2 ? tint[(i >> 1) % 4] : glass, i % 2 ? GLOW : 0); addStrut(b, v(p, y - .4), v(p, y + .55), .04, metal); }
  chogaRoof({ ...R, A: 3.1, B: 5.6, eave: y + .78, rise: .62 }, { J: 2, over: .4 }); }

// Round hall to the north with its short link, half a storey lower.
{ const R = { cx: -13.4, cz: -48, A: 7.2, B: 7.2, round: 1 }, y = G - 2.4;
  const r = ringAt(R, .9); for (let i = 0; i < N; i++) { const p = r[(i + 1) % N], q = r[i], { l, f } = runFrame(p, q), on = i % 4 === 1;
    lavaFace(b, f, 0, l, 1.2, y + 1.5, 0, { course: 1, size: 2.4 }); panel(b, f, 0, l, y + 1.5, y + 3.4, 0, on ? LIT : jitter(b, glass, .12), on ? GLOW : 0); panel(b, f, 0, .2, y + 1.5, y + 3.4, .04, 0xaaa598); }
  chogaRoof({ ...R, eave: y + 3.55, rise: 2.1 }, { J: 5, over: .9 });
  for (const [p, q] of [[[-18.4, -41.8], [-18.4, -20.4]], [[-9.3, -20.4], [-9.3, -41.8]]]) { const { l, f } = runFrame(p, q); lavaFace(b, f, 0, l, 1.5, y + 1, 0, { course: .9, size: 2.2 }); curtainWall(b, f, 0, l, y + 1, y + 3, { cols: 4, rows: 1, glass, frame: metal, lit: .3 }); bar(b, f, 0, l, y + 3, y + 3.3, -.3, .3, coping); }
  addBox(b, -18.5, -9.2, y + 3, y + 3.2, -42, -20.4, 0x85827a); }

// Forecourt with basalt edges, stone guardians, lamps and old evergreens.
const Z1 = 54.4; addBox(b, -24, 8, 5.2, G - .03, front - .5, Z1, 0x7c7973); paving(b, -23.8, 7.8, front, Z1 - .1, G + .01, { size: 2.5, hex: 0x99958b });
for (let i = 0; i < 4; i++) addQuad(b, [M - 2.2 + i * 1.2, G + .025, Z1 - .2], [M - 1.6 + i * 1.2, G + .025, Z1 - .2], [M - 1.6 + i * 1.2, G + .025, 46], [M - 2.2 + i * 1.2, G + .025, 46], 0x5e5d5b);
steps(b, { u: M, w: 14, edge: Z1, y0: G - .8, y1: G, n: 4, tread: .36, hex: 0x99958b, base: 5 });
for (const s of BOTH) { const x0 = M + s * 7.6, x1 = M + s * 15.6; lavaWall(b, [[Math.min(x0, x1), Z1 - .3], [Math.max(x0, x1), Z1 - .3]], G, .7, { t: .5, size: .55 });
  hareubang(b, M + s * 8.6, 52.7, G, 1.1); handrail(b, [[M + s * 3.6, G, Z1 - .1], [M + s * 3.6, G - .8, Z1 + 1.4]], { h: .9, step: 1.5, rails: 2 });
  for (const z of [47.6, 51.4]) { const x = M + s * 13; addStrut(b, [x, G, z], [x, G + 3.4, z], .06, 0x454b4e); addPolyFrustum(b, { cx: x, cz: z, y0: G + 3.4, y1: G + 3.8, r0: .16, r1: .16, sides: 8, hex: 0xd6c795, bucket: GLOW }); addPolyFrustum(b, { cx: x, cz: z, y0: G + 3.8, y1: G + 3.86, r0: .3, r1: .3, sides: 8, hex: 0x454b4e, capBot: true }); }
  const tx = M + s * 21, tz = 48.6; addBox(b, tx - 2.6, tx + 2.6, 5, G - .2, 46.2, 51, 0x565641); lavaWall(b, [[tx - 2.7, 51.1], [tx + 2.7, 51.1]], 5.6, 2.1, { size: .85, course: .42 }); oldTree(b, tx, tz, G - .3, { h: 6.2, spread: 2.3, lean: [s * .5, -.3], leaves: 36, blobs: 6, hex: 0x46603a }); }
for (const x of [M - 11, M + 11]) { addBox(b, x - 1.1, x + 1.1, G + .1, G + .46, 48.9, 49.5, 0x5c5a57); }
await finishModel(b, id, { quantum: .002, fine: 2 });
