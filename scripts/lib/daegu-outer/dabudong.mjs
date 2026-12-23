// Dabudong war memorial hall, Gasan: a hall built in the shape of a tank, with tanks, a
// jet on a stand and a memorial stele in the terraced yard north and east of it.
// Position, direction, body size and the places of the jet and tanks: aerial view. The 6.5 m body height is estimated. The
// tank shape is general knowledge, not read from a drawing; turret, gun, openings, colours and exhibits are estimated.
// Frame: front toward -z (turned by the placement), origin in the middle of the hall.
import { createLeveled, addBox, addTaperedBox, addPolyFrustum, addStrut, ribbon, slab, tube, walls, edge, GLASS, GLOW } from '../leveled-kit.mjs';
import { place, boxPts, tone } from './hanok.mjs';
import { write, textWidth } from './letters.mjs';

const OLIVE = 0x8f927b, OLIVE2 = 0x7d806b, TRACK = 0x5b5e53, STEEL = 0x6b7062, CONC = 0xa8a498, GRAN = 0xb3aea3, GL = 0x55707a, LIT = 0xaaa68f, DARK = 0x3a3e39, ARMY = 0x59624a;
export const RING = [[-6.8, 13.4], [-6.8, -4], [-7.4, -5], [-7.2, -10.6], [7.2, -10.6], [7, 13.4]];
const MID = [-.6, 1.6], inset = (r, k) => r.map(([x, z]) => { const l = Math.hypot(x - MID[0], z - MID[1]); return [x - (x - MID[0]) / l * k, z - (z - MID[1]) / l * k]; });
const T = { x: 0, z: 4, ry: 0 }; // turret, aimed along the front

/** Ring wall leaning from one outline to another. */
function band(b, r0, y0, r1, y1, hex) { r0.forEach((p, i) => { const q = r0[(i + 1) % r0.length], s = r1[(i + 1) % r0.length], t = r1[i], n = [(p[0] + q[0]) / 2 - MID[0], .3, (p[1] + q[1]) / 2 - MID[1]]; const e = [q[1] - p[1], p[0] - q[0]], k = e[0] * n[0] + e[1] * n[2] > 0 ? 1 : -1; b.pushQuad(0, [p[0], y0, p[1]], [q[0], y0, q[1]], [s[0], y1, s[1]], [t[0], y1, t[1]], hex, [e[0] * k, Math.hypot(...e) * .3, e[1] * k]); }); }
/** Round plate standing on a wall: s along, y centre. */
function disc(b, e, s, y, r, o, hex, n = 14) { const c = e.p(s, y, o), out = e.p(0, 0, 1).map((v, k) => v - e.p(0, 0, 0)[k]); for (let i = 0; i < n; i++) { const P = (j, q = o) => e.p(s + Math.cos(j / n * Math.PI * 2) * r, y + Math.sin(j / n * Math.PI * 2) * r, q); b.pushTri(0, c, P(i), P(i + 1), hex, out); b.pushQuad(0, P(i), P(i + 1), P(i + 1, o - .18), P(i, o - .18), tone(hex, .8)); } }

/** Outdoor tank, about 6.5 m of hull, nose toward -z. */
function tank(L, f, hex) {
  place(L, f, ({ b, d }) => {
    addBox(b, -2.3, 2.3, -.8, .1, -4.2, 4.2, 0x9c988c);
    for (const s of [-1, 1]) { const x0 = s * 1.05, x1 = s * 1.75, t = [[-3.3, .75], [-2.7, .2], [2.5, .2], [3.3, .7], [2.9, 1.15], [-2.9, 1.15]]; t.forEach(([z, y], i) => { const [w, v] = t[(i + 1) % 6]; b.pushQuad(0, [x0, y, z], [x1, y, z], [x1, v, w], [x0, v, w], 0x3f423b); });
      const side = [...t]; for (let i = 1; i + 1 < 6; i++) b.pushTri(0, [x1, side[0][1], side[0][0]], [x1, side[i][1], side[i][0]], [x1, side[i + 1][1], side[i + 1][0]], 0x33362f, [s, 0, 0]);
      for (let i = 0; i < 6; i++) { const z = -2.35 + i * .92, n = 8; for (let k = 0; k < n; k++) { const P = j => [x1 + s * .03, .55 + Math.sin(j / n * 6.2832) * .33, z + Math.cos(j / n * 6.2832) * .33]; d.pushTri(0, [x1 + s * .03, .55, z], P(k), P(k + 1), tone(hex, .9), [s, 0, 0]); } }
      addBox(b, Math.min(x0, x1 + s * .08), Math.max(x0, x1 + s * .08), 1.16, 1.24, -3.2, 3.2, tone(hex, .9), 0, { bottom: true }); addBox(d, Math.min(x0 + s * .15, x1), Math.max(x0 + s * .15, x1), 1.24, 1.5, .4, 2.4, tone(hex, .85)); }
    addTaperedBox(b, -1.1, 1.1, -3, 3.1, -1.1, 1.1, -2.1, 3, .55, 1.5, hex);
    addPolyFrustum(b, { cx: 0, cz: .1, y0: 1.5, y1: 2.3, r0: 1.45, r1: .95, sides: 8, hex: tone(hex, 1.06) }); addBox(b, -.35, .35, 1.65, 2.1, -1.55, -.9, tone(hex, .9));
    tube(b, [[0, 1.9, -1.4], [0, 2, -5]], .09, tone(hex, .85), { sides: 6 }); tube(d, [[0, 1.99, -4.95], [0, 2, -5.35]], .15, tone(hex, .7), { sides: 6 });
    addPolyFrustum(b, { cx: .4, cz: .35, y0: 2.28, y1: 2.55, r0: .4, r1: .34, sides: 8, hex: tone(hex, .95) }); addStrut(d, [.4, 2.65, .35], [.4, 2.75, -.7], .035, DARK); addStrut(d, [-.6, 2.2, .8], [-.7, 3.9, 1.1], .012, DARK);
  });
}

export function dabudong() {
  const L = createLeveled({ flat: true, matte: { rough: .82, metal: .02 }, emissive: [1, .86, .6], seed: 9 }), { b, d } = L;
  // Lower body: the running gear, sunk back under the fenders.
  const low = inset(RING, .9), up = inset(RING, 1.5);
  band(b, low, -5, low, .5, CONC); band(b, low, .5, low, 3.4, TRACK);
  slab(b, inset(RING, -.25), 3.95, OLIVE); slab(b, inset(RING, -.25), 3.4, 0x6d6f62, { down: true }); band(b, inset(RING, -.25), 3.4, inset(RING, -.25), 3.95, OLIVE);
  band(b, RING, 3.95, up, 6.5, OLIVE); slab(b, up, 6.5, 0x9a9b8a);
  band(d, inset(up, .1), 6.52, inset(up, .4), 6.75, OLIVE2);
  walls(low, (e, i) => {
    if (i === 0 || i === 4) { const n = 5; for (let k = 0; k < n; k++) { const s = e.len * (k + .5) / n; disc(b, e, s, 1.75, 1.32, .22, STEEL); disc(d, e, s, 1.75, .95, .27, TRACK); disc(d, e, s, 1.75, .36, .34, OLIVE, 8); for (let j = 0; j < 6; j++) { const a = j / 6 * 6.2832; d.pushQuad(0, ...[[-.05, .42], [.05, .42], [.05, .9], [-.05, .9]].map(([u, r]) => e.p(s + Math.cos(a) * r - Math.sin(a) * u, 1.75 + Math.sin(a) * r + Math.cos(a) * u, .29)), STEEL, e.p(0, 0, 1).map((v, q) => v - e.p(0, 0, 0)[q])); } } e.bar(b, 0, e.len, .5, .78, 0, .5, DARK); for (let s = .2; s < e.len; s += .7) e.quad(d, s, s + .4, .52, .76, .52, TRACK); }
    if (i === 5) { for (let k = 0; k < 4; k++) { const s = e.len * (k + .5) / 4; e.quad(b, s - 1.2, s + 1.2, 1.3, 2.9, .04, GL, GLASS); e.bar(d, s - 1.3, s + 1.3, 1.15, 1.3, 0, .16, CONC); e.quad(d, s - .04, s + .04, 1.3, 2.9, .07, DARK); } }
  });
  // Slit windows in the leaning upper body.
  RING.forEach((p, i) => { const q = RING[(i + 1) % 6], len = Math.hypot(q[0] - p[0], q[1] - p[1]); if (len < 6 || i === 3) return; const n = Math.round(len / 2.6), t0 = [p, q, up[(i + 1) % 6], up[i]], o = [(p[1] - q[1]) / len, (q[0] - p[0]) / len], k = (o[0] * ((p[0] + q[0]) / 2 - MID[0]) + o[1] * ((p[1] + q[1]) / 2 - MID[1])) > 0 ? .13 : -.13;
    const P = (u, v) => [0, 1].map(m => (t0[0][m] * (1 - u) + t0[1][m] * u) * (1 - v) + (t0[3][m] * (1 - u) + t0[2][m] * u) * v + o[m] * k), Q = (u, v) => { const w = P(u, v); return [w[0], 3.95 + 2.55 * v, w[1]]; };
    for (let j = 0; j < n; j++) { const a = (j + .2) / n, c = (j + .8) / n; b.pushQuad(j % 3 === 1 ? GLOW : GLASS, Q(a, .4), Q(c, .4), Q(c, .66), Q(a, .66), j % 3 === 1 ? LIT : GL, [o[0] * k, .02, o[1] * k]); } for (const v of [.18, .84]) ribbon(d, [Q(.02, v), Q(.98, v)], .05, OLIVE2); });
  // Front: glass doors under the overhang, name on a stone beam, low steps.
  const A = low[3], B = low[4], e0 = edge(A, B, 1), F0 = e0.p(0, 0, 1)[2] < e0.p(0, 0)[2] ? e0 : edge(A, B, -1), m = F0.len / 2;
  F0.quad(b, m - 3.2, m + 3.2, .5, 3.1, .05, GL, GLASS); F0.quad(b, m - 1.4, m + 1.4, .55, 2.7, .08, LIT, GLOW); for (const s of [-3.2, -1.4, 0, 1.4, 3.2]) F0.bar(d, m + s - .05, m + s + .05, .5, 3.1, .05, .14, DARK); F0.bar(b, m - 3.4, m + 3.4, 3.1, 3.4, 0, .5, OLIVE2);
  for (let i = 0; i < 3; i++) F0.bar(b, m - 3 - i * .3, m + 3 + i * .3, -1.7, .5 - i * .17, 0, 1.1 + i * .32, tone(GRAN, 1 - i * .04));
  for (const s of [-5.4, 5.4]) { F0.bar(b, m + s - .35, m + s + .35, -1.7, 3.4, 0, .7, OLIVE); }
  { const f = inset(RING, -.25), e = edge(f[3], f[4], 1), g = e.p(0, 0, 1)[2] < e.p(0, 0)[2] ? e : edge(f[3], f[4], -1), name = '다부동전적기념관', size = 1.05, tw = textWidth(name, size, .2);
    g.bar(b, g.len / 2 - tw / 2 - .6, g.len / 2 + tw / 2 + .6, 3.7, 5.25, -.6, .06, 0xc4bfb2); write(b, g, name, { s: g.len / 2 + tw / 2, y: 3.95, size, gap: .2, dir: -1, o: .075, hex: 0x34382f }); }
  // Turret, mantlet and gun on the roof.
  place(L, T, ({ b, d }) => {
    const oct = (w, l, c) => [[-w + c, -l], [w - c, -l], [w, -l + c], [w, l - c * .6], [w - c * .6, l], [-w + c * .6, l], [-w, l - c * .6], [-w, -l + c]];
    const r0 = oct(5, 6, 2.6), r1 = oct(4, 4.9, 2.2), ringBand = (g, p, y0, q, y1, hex) => p.forEach((u, i) => { const j = (i + 1) % 8, n = [(u[0] + p[j][0]) / 2, 1.5, (u[1] + p[j][1]) / 2]; g.pushQuad(0, [u[0], y0, u[1]], [p[j][0], y0, p[j][1]], [q[j][0], y1, q[j][1]], [q[i][0], y1, q[i][1]], hex, n); });
    ringBand(b, oct(4.6, 5.5, 2.4), 6.5, oct(4.6, 5.5, 2.4), 6.9, DARK); ringBand(b, r0, 6.85, r1, 9.1, tone(OLIVE, 1.03)); slab(b, r1, 9.1, 0x9a9b8a); slab(b, r0, 6.85, DARK, { down: true });
    ringBand(d, oct(4.66, 5.63, 2.47), 7.62, oct(4.62, 5.58, 2.45), 7.7, OLIVE2);
    addTaperedBox(b, -1.3, 1.3, -6.5, -4.6, -.9, .9, -6.1, -4.6, 7.2, 8.7, OLIVE2);
    tube(b, [[0, 7.95, -6.1], [0, 8.1, -8.8]], .42, OLIVE2, { sides: 10 }); tube(b, [[0, 8.1, -8.8], [0, 8.55, -14.6]], .28, OLIVE2, { sides: 10 }); tube(b, [[0, 8.55, -14.6], [0, 8.63, -15.6]], .44, DARK, { sides: 10 }); d.pushQuad(0, [-.2, 8.45, -15.61], [.2, 8.45, -15.61], [.2, 8.83, -15.61], [-.2, 8.83, -15.61], 0x202220, [0, 0, -1]);
    addPolyFrustum(b, { cx: 1.5, cz: .8, y0: 9.1, y1: 9.9, r0: 1.35, r1: 1.15, sides: 12, hex: OLIVE2 }); addPolyFrustum(d, { cx: 1.5, cz: .8, y0: 9.9, y1: 10.05, r0: .75, r1: .65, sides: 10, hex: OLIVE }); addPolyFrustum(b, { cx: -1.7, cz: 1.2, y0: 9.1, y1: 9.35, r0: .9, r1: .8, sides: 10, hex: OLIVE2 });
    addStrut(d, [1.5, 10.2, .4], [1.5, 10.3, -2], .07, DARK); addBox(d, 1.35, 1.65, 9.9, 10.3, .2, .9, DARK); addStrut(b, [-3, 9, 3.6], [-3.2, 13.6, 4], .045, DARK);
    for (const s of [-1, 1]) for (let i = 0; i < 3; i++) tube(d, [[s * 4.75, 7.6 + i * .12, -1.2 + i * .75], [s * 5.25, 7.85 + i * .12, -1.35 + i * .75]], .16, DARK, { sides: 6 });
    for (let i = 0; i < 4; i++) { const z = 2 + i * .7; for (const s of [-1, 1]) addStrut(d, [s * 4.3, 8.7, z], [s * 4.3, 9.3, z], .025, DARK); } for (const s of [-1, 1]) addStrut(d, [s * 4.3, 9.3, 2], [s * 4.3, 9.3, 4.1], .025, DARK);
  });
  // Yard inside the loop road: tanks, jet on a stand, stele, flags.
  tank(L, { x: 22.2, y: -2.6, z: -21.9, ry: -1.4 }, ARMY); tank(L, { x: 22.2, y: -1.7, z: -13.6, ry: -1.4 }, 0x6d6f56);
  place(L, { x: 19.8, y: -3.6, z: -35.5, ry: .1 }, ({ b, d }) => {
    addBox(b, -1.1, 1.1, -.9, .5, -1.5, 1.5, GRAN); addTaperedBox(b, -.4, .4, -.7, .9, -.22, .22, -.5, .5, .5, 3.4, CONC);
    const G = 0xa7adb0, G2 = 0x8b9296, Y = v => 4 - v * .1, R = [.2, .42, .6, .66, .66, .6, .5, .42], pts = [-5.4, -4.6, -3.2, -1.4, .6, 2.6, 4.2, 5.2].map(z => [0, Y(z), z]);
    tube(b, pts, t => R[Math.round(t * 7)], G, { sides: 8 });
    const pane = (p, hex, g = b) => { g.pushQuad(0, ...p, hex, [0, 1, 0]); };
    for (const s of [-1, 1]) { pane([[s * .5, 3.95, -1.3], [s * 5, 4.05, 2.3], [s * 5, 4, 3.3], [s * .5, 3.8, 1.9]], G2); pane([[s * .3, 4.1, 3.3], [s * 2.1, 4.25, 4.7], [s * 2.1, 4.2, 5.3], [s * .3, 3.95, 4.8]], G2); for (const [x, z] of [[3, 1.2]]) tube(b, [[s * x, 3.6, z - 1.2], [s * x, 3.55, z + 1.3]], .2, G2, { sides: 6 }); d.pushQuad(0, [s * .68, 3.95, 1.7], [s * .68, 4.35, 1.7], [s * .62, 4.35, 2.6], [s * .62, 3.95, 2.6], 0x3f6fa0, [s, 0, 0]); }
    b.pushQuad(0, [0, 4.2, 2.7], [0, 5.9, 4.7], [0, 5.9, 5.5], [0, 3.9, 5], G, [1, 0, 0]); addTaperedBox(b, -.36, .36, -3.4, -1, -.2, .2, -2.9, -1.6, 4.6, 5.12, 0x3f5560);
    d.pushQuad(0, [-.17, 4.38, -5.42], [.17, 4.38, -5.42], [.17, 4.7, -5.42], [-.17, 4.7, -5.42], 0x222527, [0, 0, -1]);
  });
  { const x = -10, z = -26.6, y = -1.7; // stele on three granite steps
    for (let i = 0; i < 3; i++) addBox(b, x - 3 + i * .55, x + 3 - i * .55, y - 2 + (i ? 1.8 : 0), y + .28 * (i + 1), z - 2.4 + i * .5, z + 2.4 - i * .5, tone(GRAN, .94 + i * .04));
    for (const s of [-1, 1]) addTaperedBox(b, x + (s < 0 ? -1.15 : .2), x + (s < 0 ? -.2 : 1.15), z - .65, z + .65, x + (s < 0 ? -.7 : .16), x + (s < 0 ? -.16 : .7), z - .38, z + .38, y + .84, y + 10.2 + s * .5, 0xbab5aa); addBox(b, x - .2, x + .2, y + .84, y + 7.6, z - .3, z + .3, 0x77736a);
    addBox(b, x - .95, x + .95, y + 1.6, y + 3, z - .82, z - .6, 0x4c4f4a, 0, { bottom: true }); for (let i = 0; i < 4; i++) d.pushQuad(0, [x - .75, y + 1.8 + i * .3, z - .83], [x + .75, y + 1.8 + i * .3, z - .83], [x + .75, y + 1.86 + i * .3, z - .83], [x - .75, y + 1.86 + i * .3, z - .83], 0xb9b4a4, [0, 0, -1]);
    for (let i = 1; i < 7; i++) for (const s of [-1, 1]) d.pushQuad(0, ...[[-1, 0], [1, 0], [1, 1], [-1, 1]].map(([a, c]) => { const v = i * 1.35 + c * .03, k = v / 9.4; return [x + s * (.67 - k * .24) + a * (.47 - k * .2), y + .84 + v, z - .66 + k * .27]; }), 0x8d887d, [0, 0, -1]); }
  for (let i = 0; i < 3; i++) { const x = -11.8, z = -18 + i * 2.2; addStrut(b, [x, -1, z], [x, 7.6, z], .055, 0xc4c6c4); addBox(b, x - .3, x + .3, -1.8, .1, z - .3, z + .3, GRAN); addPolyFrustum(d, { cx: x, cz: z, y0: 7.6, y1: 7.78, r0: .1, r1: .04, sides: 6, hex: 0xc6a24a }); }
  return { L, coll: [{ pts: RING.map(p => p.map(v => +v.toFixed(2))), h: 6.5 }, ...[[22.2, -21.9], [22.2, -13.6]].map(([x, z]) => ({ pts: boxPts({ x, z, ry: -1.4 }, -1.9, 1.9, -3.5, 3.5), h: 1 })), [18.6, 21, -36.9, -34.1, 1], [-13, -7, -29, -24.2, 5]], poly: [[-8.4, 14.8], [-8.4, -13], [8.4, -13], [8.4, 14.8]] };
}
