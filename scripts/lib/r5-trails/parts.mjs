// Shared pieces of the trail stops: stamp booth, bikes, racks, shelters, boards, decks, log gates.
// Local frame: x along the front, front toward +z, y up.
import { addBox, addStrut, addPolyFrustum, ribbon, tube, edge, slab, hexToLinear, GLASS, GLOW } from '../leveled-kit.mjs';
import { text } from './letters.mjs';

export const C = { red: 0xae3228, cream: 0xd8d4c6, steel: 0x8f979a, dark: 0x3f454a, wood: 0x92694a, woodDark: 0x674a35, log: 0x9c7a57, pave: 0xa8a49a, granite: 0xa9a49a, stone: 0x8f897f, glass: 0x6a8791, blue: 0x34699c, brown: 0x5a4030, lit: 0xd6cba6, earth: 0x93815f, grass: 0x8a8a5c };
export const tone = (hex, f) => [16, 8, 0].reduce((s, k) => s | Math.min(255, Math.round((hex >> k & 255) * f)) << k, 0);

/** Run fn, then turn and move everything it added. */
export function place(L, { x = 0, y = 0, z = 0, ry = 0 }, fn) {
  const all = [...L.b.buckets, ...L.d.buckets], from = all.map(k => k.pos.length), c = Math.cos(ry), s = Math.sin(ry);
  fn(L);
  all.forEach((k, n) => {
    for (let i = from[n]; i < k.pos.length; i += 3) {
      const a = k.pos[i], b = k.pos[i + 2], p = k.norm[i], q = k.norm[i + 2];
      k.pos[i] = x + a * c + b * s; k.pos[i + 1] += y; k.pos[i + 2] = z - a * s + b * c;
      k.norm[i] = p * c + q * s; k.norm[i + 2] = -p * s + q * c;
    }
  });
}
export const at = ({ x = 0, z = 0, ry = 0 }, [a, b]) => [x + a * Math.cos(ry) + b * Math.sin(ry), z - a * Math.sin(ry) + b * Math.cos(ry)].map(v => +v.toFixed(2));
export const boxPts = (f, x0, x1, z0, z1) => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]].map(p => at(f, p));

/** Four faces of a box as outward edges: front, right, back, left. */
export const faces = (x0, x1, z0, z1) => [[[x0, z1], [x1, z1], 0, 1], [[x1, z1], [x1, z0], 1, 0], [[x1, z0], [x0, z0], 0, -1], [[x0, z0], [x0, z1], -1, 0]].map(([p, q, nx, nz]) => {
  const e = edge(p, q, 1), a = e.p(0, 0), c = e.p(0, 0, 1); return (c[0] - a[0]) * nx + (c[2] - a[2]) * nz > 0 ? e : edge(p, q, -1);
});
const rect = (b, x0, x1, z0, z1, y, hex, n = 1, bucket = 0) => b.pushQuad(bucket, [x0, y, z0], [x0, y, z1], [x1, y, z1], [x1, y, z0], hex, [0, n, 0]);
export { rect };

/** Paved floor with kerb, joint lines close up and side faces down to y0. */
export function floor({ b, d }, x0, x1, z0, z1, { y = 0, y0 = -2, hex = C.pave, side = C.granite, joint = 1.2 } = {}) {
  addBox(b, x0, x1, y0, y - .02, z0, z1, side, 0, { top: false });
  rect(b, x0 + .18, x1 - .18, z0 + .18, z1 - .18, y, hex);
  for (const [a, c, e, f] of [[x0, x1, z0, z0 + .18], [x0, x1, z1 - .18, z1], [x0, x0 + .18, z0 + .18, z1 - .18], [x1 - .18, x1, z0 + .18, z1 - .18]]) rect(b, a, c, e, f, y - .02, tone(side, 1.1));
  for (let x = x0 + joint; x < x1 - .2; x += joint) rect(d, x - .015, x + .015, z0 + .18, z1 - .18, y + .012, tone(hex, .8));
  for (let z = z0 + joint; z < z1 - .2; z += joint) rect(d, x0 + .18, x1 - .18, z - .015, z + .015, y + .016, tone(hex, .8));
}

/** Boards laid along x on a frame with posts. */
export function deck({ b, d }, x0, x1, z0, z1, { y = 0, y0 = -3, hex = C.wood, step = 2.4 } = {}) {
  const n = Math.round((z1 - z0) / .9); for (let i = 0; i < n; i++) rect(b, x0, x1, z0 + (z1 - z0) * i / n, z0 + (z1 - z0) * (i + 1) / n, y, tone(hex, i % 2 ? 1.05 : .97));
  for (let z = z0 + .15; z < z1; z += .15) rect(d, x0, x1, z - .006, z + .006, y + .008, tone(hex, .55));
  for (const e of faces(x0, x1, z0, z1)) e.quad(b, 0, e.len, y - .28, y, 0, tone(hex, .75)); rect(b, x0, x1, z0, z1, y - .28, tone(hex, .5), -1);
  const nx = Math.max(1, Math.round((x1 - x0) / step)), nz = Math.max(1, Math.round((z1 - z0) / step));
  for (let i = 0; i <= nx; i++) for (let j = 0; j <= nz; j++) { const x = x0 + .12 + (x1 - x0 - .24) * i / nx, z = z0 + .12 + (z1 - z0 - .24) * j / nz; addBox(b, x - .08, x + .08, y0, y - .28, z - .08, z + .08, C.woodDark, 0, { top: false }); }
}

/** Timber rail with square posts, a cap and thin lines. */
export function woodRail({ b, d }, pts, { h = 1.1, gap = 1.8, hex = C.wood, rope = false } = {}) {
  for (let i = 0; i + 1 < pts.length; i++) {
    const p = pts[i], q = pts[i + 1], n = Math.max(1, Math.round(Math.hypot(q[0] - p[0], q[2] - p[2]) / gap)), P = (t, y) => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t + y, p[2] + (q[2] - p[2]) * t];
    for (let k = i ? 1 : 0; k <= n; k++) { const [x, y, z] = P(k / n, 0); addBox(b, x - .06, x + .06, y - .3, y + h, z - .06, z + .06, tone(hex, .85)); }
    if (rope) for (let k = 0; k < n; k++) for (const u of [.92, .5]) tube(u > .6 ? b : d, [0, .5, 1].map(v => { const s = P((k + v) / n, h * u); s[1] -= v === .5 ? .1 : 0; return s; }), .02, 0xb9a77f, { sides: 3 });
    else { addStrut(b, P(0, h), P(1, h), .06, hex); for (const u of [.72, .46, .2]) ribbon(u === .46 ? b : d, [P(0, h * u), P(1, h * u)], .07, hex); }
  }
}
/** Steel pipe rail with thin balusters. */
export function steelRail({ b, d }, pts, { h = 1.1, gap = 1.6, hex = C.steel } = {}) {
  for (let i = 0; i + 1 < pts.length; i++) {
    const p = pts[i], q = pts[i + 1], l = Math.hypot(q[0] - p[0], q[2] - p[2]), n = Math.max(1, Math.round(l / gap)), P = (t, y) => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t + y, p[2] + (q[2] - p[2]) * t], across = [(q[0] - p[0]) / l, 0, (q[2] - p[2]) / l];
    addStrut(b, P(0, h), P(1, h), .04, hex); addStrut(b, P(0, .14), P(1, .14), .02, hex);
    for (let k = i ? 1 : 0; k <= n; k++) addStrut(b, P(k / n, 0), P(k / n, h), .032, tone(hex, .85));
    const m = Math.round(l / .16); for (let k = 1; k < m; k++) ribbon(d, [P(k / m, .14), P(k / m, h)], .018, hex, { across });
  }
}

/** Steps going down along +z from (z0, y0) to (z1, y1). */
export function steps({ b }, x0, x1, z0, y0, z1, y1, { n = 10, hex = C.granite, base = -2 } = {}) {
  const r = (y0 - y1) / n, t = (z1 - z0) / n;
  for (let i = 0; i < n; i++) { const y = y0 - r * (i + 1), a = z0 + t * i, c = a + t; b.pushQuad(0, [x0, y, a], [x1, y, a], [x1, y + r, a], [x0, y + r, a], tone(hex, .82), [0, 0, 1]); rect(b, x0, x1, a, c, y, tone(hex, i % 2 ? 1.02 : 1.08)); for (const [x, s] of [[x0, -1], [x1, 1]]) b.pushQuad(0, [x, y1 + base, a], [x, y1 + base, c], [x, y, c], [x, y, a], tone(hex, .92), [s, 0, 0]); }
  b.pushQuad(0, [x0, y1 + base, z1], [x1, y1 + base, z1], [x1, y1, z1], [x0, y1, z1], tone(hex, .9), [0, 0, 1]);
}

/** Red stamp booth: glazed on four sides like an old phone box, 1.1 m square, 2.65 m high. */
export function booth(L, f) {
  place(L, f, ({ b, d }) => {
    const w = .55, top = 2.2;
    addBox(b, -.72, .72, -.5, .12, -.72, .72, 0x9b978d); addBox(b, -w - .04, w + .04, .12, .24, -w - .04, w + .04, tone(C.red, .8));
    for (const x of [-1, 1]) for (const z of [-1, 1]) addBox(b, x * w - .07, x * w + .07, .2, top, z * w - .07, z * w + .07, C.red, 0, { top: false });
    addBox(b, -w - .1, w + .1, top, top + .3, -w - .1, w + .1, C.red, 0, { bottom: true });
    addBox(b, -w - .15, w + .15, top + .3, top + .36, -w - .15, w + .15, tone(C.red, .86), 0, { bottom: true });
    addPolyFrustum(b, { cx: 0, cz: 0, y0: top + .36, y1: top + .5, r0: .86, r1: .38, sides: 4, hex: C.red });
    faces(-w, w, -w, w).forEach((e, i) => {
      if (i) e.quad(b, .07, e.len - .07, .24, .62, .02, tone(C.red, .93));
      if (!i) { // The door side stands open: only the folded leaf at one side.
        b.pushQuad(0, [w - .06, .24, w], [w - .06, top, w], [w + .02, top, w + .62], [w + .02, .24, w + .62], tone(C.red, .95), [-1, 0, .1]);
        b.pushQuad(L.glass ?? GLASS, [w - .075, .75, w + .1], [w - .075, top - .15, w + .1], [w - .005, top - .15, w + .54], [w - .005, .75, w + .54], C.glass, [-1, 0, .1]);
        return;
      }
      e.quad(b, .07, e.len - .07, .62, top, -.01, i === 2 ? 0xb9c0ba : C.glass, i === 2 ? 0 : GLASS);
      for (let k = 1; k < 5; k++) { const y = .62 + (top - .62) * k / 5; e.quad(d, .07, e.len - .07, y - .015, y + .015, .015, C.red); }
      for (const u of [1 / 3, 2 / 3]) e.quad(b, e.len * u - .015, e.len * u + .015, .62, top, .012, C.red);
    });
    addBox(b, -.46, .46, .95, 1.01, -.5, -.08, 0xbfb9aa, 0, { bottom: true }); addBox(d, -.3, -.1, 1.01, 1.1, -.4, -.22, 0x2f3437); addBox(d, .1, .34, 1.01, 1.04, -.42, -.2, C.blue);
    d.pushQuad(0, [-.3, 1.3, -.52], [.3, 1.3, -.52], [.3, 1.95, -.52], [-.3, 1.95, -.52], 0xdcd9cc, [0, 0, 1]);
    rect(b, -.28, .28, -.28, .28, top - .01, C.lit, -1, GLOW);
  });
  for (let k = 0; k < 4; k++) place(L, { ...f, ry: (f.ry ?? 0) + k * Math.PI / 2 }, ({ b, d }) => text(k ? d : b, '인증센터', { y: 2.26, z: .66, size: .18, hex: 0xe6e2d6, w: .07 }));
}

/** Bicycle about 1.7 m long, along z. */
export function bike(L, x, z, hex, ry = 0) {
  place(L, { x, z, ry }, ({ b, d }) => {
    for (const zz of [-.52, .52]) { const r = .34, P = (a, q) => [0, .36 + Math.sin(a) * q, zz + Math.cos(a) * q];
      for (let i = 0; i < 12; i++) { const a = i / 6 * Math.PI, c = (i + 1) / 6 * Math.PI; b.pushQuad(0, P(a, r), P(c, r), P(c, r - .05), P(a, r - .05), 0x2d3032, [1, 0, 0]); }
      for (let i = 0; i < 4; i++) { const a = i * Math.PI / 4; ribbon(d, [P(a, r), P(a + Math.PI, r)], .012, 0x9a9fa1, { across: [0, Math.cos(a), -Math.sin(a)] }); } }
    const S = [0, .82, -.16], D = [0, .34, -.06], H = [0, .84, .36], R = [0, .36, -.52], W = [0, .36, .52];
    for (const [p, q] of [[S, D], [S, H], [D, H], [R, D], [R, S], [H, W]]) addStrut(b, p, q, .022, hex);
    addBox(b, -.07, .07, .96, 1.02, -.32, -.08, 0x26282a); addStrut(d, S, [0, .97, -.2], .015, C.dark); addStrut(d, H, [0, 1, .32], .016, C.dark); addStrut(b, [-.24, 1.02, .34], [.24, 1.02, .34], .016, 0x26282a);
    addStrut(d, [-.1, .2, -.06], [.1, .48, -.06], .012, C.steel);
  });
}
export function racks({ b }, x0, n, z, gap = 1.1) { for (let i = 0; i < n; i++) { const x = x0 + i * gap; tube(b, [[x, 0, z - .42], [x, .7, z - .42], [x, .82, z - .28], [x, .82, z + .28], [x, .7, z + .42], [x, 0, z + .42]], .028, 0xaeb4b5, { sides: 4 }); } }

export function bench({ b, d }, x, z, len = 1.8, y = 0, back = false) {
  for (let i = 0; i < 3; i++) addBox(b, x - len / 2, x + len / 2, y + .42, y + .47, z - .22 + i * .155, z - .09 + i * .155, tone(C.wood, 1 + (i % 2) * .08), 0, { bottom: true });
  for (const s of [-1, 1]) addBox(b, x + s * (len / 2 - .2) - .04, x + s * (len / 2 - .2) + .04, y, y + .42, z - .2, z + .2, C.dark, 0, { top: false });
  if (back) for (const u of [.62, .8]) addBox(b, x - len / 2, x + len / 2, y + u, y + u + .12, z - .28, z - .24, C.wood, 0, { bottom: true });
  if (back) for (const s of [-1, 1]) addBox(d, x + s * (len / 2 - .2) - .03, x + s * (len / 2 - .2) + .03, y + .42, y + .92, z - .24, z - .2, C.dark);
}

/** Map board on two posts. `lines` are coloured routes in board units (0..1). */
export function board(L, f, { w = 2.6, h = 1.4, y0 = .85, title = null, lines = [], ground = 0xcbd0ba, frame = C.brown, foot = -.6, roof = false } = {}) {
  place(L, f, ({ b, d }) => {
    for (const s of [-1, 1]) addBox(b, s * (w / 2 + .06) - .07, s * (w / 2 + .06) + .07, foot, y0 + h + .22, -.07, .07, frame);
    addBox(b, -w / 2, w / 2, y0, y0 + h, -.04, .04, frame, 0, { bottom: true });
    const t = title ? .3 : .08, X = u => -w / 2 + .1 + u * (w - .2), Y = v => y0 + .08 + v * (h - .08 - t);
    b.pushQuad(0, [X(0), Y(0), .05], [X(1), Y(0), .05], [X(1), Y(1), .05], [X(0), Y(1), .05], ground, [0, 0, 1]);
    if (title) text(b, title, { y: y0 + h - .24, z: .052, size: .17 });
    lines.forEach(({ pts, hex, t: th = .05 }, i) => ribbon(i ? d : b, pts.map(([u, v]) => [X(u), Y(v), .056 + i * .006]), th, hex));
    for (let i = 0; i < 4; i++) d.pushQuad(0, [X(.72), Y(.12 + i * .1), .057], [X(.95), Y(.12 + i * .1), .057], [X(.95), Y(.15 + i * .1), .057], [X(.72), Y(.15 + i * .1), .057], 0x6e7268, [0, 0, 1]);
    if (roof) for (const s of [-1, 1]) { const a = [y0 + h + .42, 0], c = [y0 + h + .18, s * .42]; for (const [u, n] of [[0, 1], [-.06, -1]]) b.pushQuad(0, [-w / 2 - .3, a[0] + u, 0], [w / 2 + .3, a[0] + u, 0], [w / 2 + .3, c[0] + u, c[1]], [-w / 2 - .3, c[0] + u, c[1]], n > 0 ? 0x5f5850 : frame, [0, n, s * n * .5]); b.pushQuad(0, [-w / 2 - .3, c[0] - .06, c[1]], [w / 2 + .3, c[0] - .06, c[1]], [w / 2 + .3, c[0], c[1]], [-w / 2 - .3, c[0], c[1]], C.brown, [0, 0, s]); }
  });
}

/** Rough standing stone with a cut face for a name. */
export function nameStone(L, f, { w = 2.4, h = 1.5, t = .6, name, size = .34, hex = C.granite, ink = 0x34383a }) {
  place(L, f, ({ b, d }) => {
    addBox(b, -w / 2 - .25, w / 2 + .25, -.6, .16, -t / 2 - .2, t / 2 + .2, tone(hex, .82));
    const out = [[-1, 0], [-1.03, .45], [-.9, .86], [-.45, 1], [.15, .95], [.62, 1.02], [.95, .8], [1.04, .4], [.98, 0]].map(([x, y]) => [x * w / 2, .16 + y * h]);
    const mid = [0, .16 + h * .5];
    for (const s of [1, -1]) { const ins = out.map(([x, y], i) => [mid[0] + (x - mid[0]) * .9, i && i < 8 ? mid[1] + (y - mid[1]) * .88 : y]);
      for (let i = 0; i < out.length; i++) { const j = (i + 1) % out.length, p = out[i], q = out[j], g = ins[i], k = ins[j]; b.pushTri(0, [...mid, s * t / 2], [...g, s * t / 2], [...k, s * t / 2], tone(hex, 1.06), [0, 0, s]); if (j) b.pushQuad(0, [...p, s * t * .28], [...q, s * t * .28], [...k, s * t / 2], [...g, s * t / 2], tone(hex, .9 + (i % 3) * .06), [(p[0] + q[0]) / w, (p[1] + q[1]) / 2 > h * .8 ? .8 : 0, s]); } }
    for (let i = 0; i + 1 < out.length; i++) { const p = out[i], q = out[i + 1]; b.pushQuad(0, [...p, -t * .28], [...p, t * .28], [...q, t * .28], [...q, -t * .28], tone(hex, .94), [-(q[1] - p[1]), q[0] - p[0], 0]); }
    text(b, name, { y: .16 + h * .5 - size / 2, z: t / 2 + .012, size, hex: ink, w: .065 });
    d.pushQuad(0, [-w * .28, .16 + h * .22, t / 2 + .012], [w * .28, .16 + h * .22, t / 2 + .012], [w * .28, .16 + h * .245, t / 2 + .012], [-w * .28, .16 + h * .245, t / 2 + .012], ink, [0, 0, 1]);
  });
}

/** Gable roof over x0..x1, z0..z1 with overhang, boarded underside, courses and barge boards. Ridge along x. */
export function gable({ b, d }, x0, x1, z0, z1, eave, rise, { over = .6, end = .6, t = .16, hex = 0x5b5650, wood = C.woodDark, wall = null, courses = 7 } = {}) {
  const zm = (z0 + z1) / 2, half = (z1 - z0) / 2, k = rise / half, a = x0 - end, c = x1 + end, low = eave - over * k, top = eave + rise;
  for (const s of [-1, 1]) {
    const ze = zm + s * (half + over), n = [0, 1, s * k];
    b.pushQuad(0, [a, top + t, zm], [c, top + t, zm], [c, low + t, ze], [a, low + t, ze], hex, n);
    b.pushQuad(0, [a, top, zm], [c, top, zm], [c, low, ze], [a, low, ze], wood, n.map(v => -v));
    b.pushQuad(0, [a, low, ze], [c, low, ze], [c, low + t, ze], [a, low + t, ze], wood, [0, 0, s]);
    for (const [x, m] of [[a, -1], [c, 1]]) b.pushQuad(0, [x, low - .05, ze], [x, low + t, ze], [x, top + t, zm], [x, top - .05, zm], tone(wood, 1.15), [m, 0, 0]);
    for (let i = 1; i < courses; i++) { const u = i / courses, y = top + (low - top) * u + t, z = zm + (ze - zm) * u; b.pushQuad(0, [a, y + .012, z - s * .03], [c, y + .012, z - s * .03], [c, y + .012, z + s * .03], [a, y + .012, z + s * .03], tone(hex, .78), n); }
    const m = Math.round((c - a) / .7); for (let i = 1; i < m; i++) { const x = a + (c - a) * i / m; addStrut(d, [x, low - .05, ze - s * .05], [x, eave - .05, zm + s * half], .05, wood); }
    if (wall !== null) for (const [x, m2] of [[x0, -1], [x1, 1]]) b.pushTri(0, [x, eave, zm + s * half], [x, top, zm], [x, eave, zm], wall, [m2, 0, 0]);
  }
  addBox(b, a, c, top + t - .04, top + t + .07, zm - .12, zm + .12, tone(hex, .85));
}

/** Door or window with frame. e = edge. */
export function opening({ b, d }, e, s0, s1, y0, y1, { frame = C.brown, lit = false, bars = 1, door = false } = {}) {
  e.bar(b, s0 - .08, s1 + .08, y0 - (door ? 0 : .08), y1 + .08, 0, .05, frame);
  e.quad(b, s0, s1, y0, y1, .055, lit ? C.lit : C.glass, lit ? GLOW : GLASS);
  for (let i = 1; i <= bars; i++) { const s = s0 + (s1 - s0) * i / (bars + 1); e.bar(d, s - .03, s + .03, y0, y1, .055, .09, frame); }
  e.bar(d, s0, s1, y0 + (y1 - y0) * (door ? .4 : .68), y0 + (y1 - y0) * (door ? .4 : .68) + .05, .055, .085, frame);
  if (!door) e.bar(d, s0 - .14, s1 + .14, y0 - .14, y0 - .06, 0, .14, frame);
}
/** Horizontal cladding lines, detail only. */
export function cladding(d, e, y0, y1, hex, step = .2, s0 = 0, s1 = e.len) { for (let y = y0 + step; y < y1 - .02; y += step) e.quad(d, s0, s1, y - .01, y + .01, .006, tone(hex, .62)); }

/** Irregular stone facing over a wall face: a few courses of blocks in close tones. */
export function stones({ b, d }, e, y0, y1, { hex = C.stone, h = .45, o = .02, seed = 3 } = {}) {
  e.quad(b, 0, e.len, y0, y1, 0, tone(hex, .72)); const r = i => (Math.sin((i + seed) * 91.7) * 43758.5 % 1 + 1) % 1; let k = 0;
  for (let y = y1, row = 0; y > y0 + .1; y -= h, row++) for (let s = row % 2 ? -.4 : 0; s < e.len;) { const w = .6 + r(k++) * .6, a = Math.max(0, s) + .025, c = Math.min(e.len, s + w) - .025; if (c > a + .05) e.quad(row < 3 ? b : d, a, c, Math.max(y0, y - h + .025), y - .025, o, tone(hex, .9 + r(k) * .24)); s += w; }
}

/** Trail gate of two round logs, a cross log, a small shingle cap and a hanging name board. */
export function logGate(L, f, { w = 3.4, h = 3.1, name, size = .3, foot = -1 }) {
  place(L, f, ({ b, d }) => {
    for (const s of [-1, 1]) { tube(b, [[s * w / 2, foot, 0], [s * w / 2, h, 0]], .15, C.log, { sides: 8 }); addPolyFrustum(b, { cx: s * w / 2, cz: 0, y0: foot, y1: .28, r0: .36, r1: .3, sides: 8, hex: C.stone }); addStrut(b, [s * w / 2, h - .75, 0], [s * (w / 2 - .7), h - .05, 0], .07, C.log); for (const y of [h - .16, .5]) tube(d, [[s * w / 2, y, 0], [s * w / 2, y + .07, 0]], .165, C.woodDark, { sides: 8 }); }
    tube(b, [[-w / 2 - .5, h + .08, 0], [w / 2 + .5, h + .08, 0]], .15, tone(C.log, 1.06), { sides: 8 });
    for (const s of [-1, 1]) for (const [y, hex, n] of [[.0, 0x5b5148, 1], [-.07, C.woodDark, -1]]) b.pushQuad(0, [-w / 2 - .7, h + .62 + y, 0], [w / 2 + .7, h + .62 + y, 0], [w / 2 + .7, h + .28 + y, s * .62], [-w / 2 - .7, h + .28 + y, s * .62], hex, [0, n, s * n * .5]);
    for (const x of [-w / 2 - .7, w / 2 + .7]) b.pushTri(0, [x, h + .24, .6], [x, h + .62, 0], [x, h + .24, -.6], C.woodDark, [Math.sign(x), 0, 0]);
    const bw = Math.min(w - .7, [...name].length * size * 1.18 + .5), y = h - .78 - size * .4;
    addBox(b, -bw / 2, bw / 2, y, y + size + .3, -.05, .05, C.brown, 0, { bottom: true }); for (const s of [-1, 1]) { text(b, name, { y: y + .15, z: s * .056, size, dir: s }); addStrut(b, [s * bw * .4, y + size + .3, 0], [s * bw * .4, h, 0], .018, C.dark); }
  });
}
/** Finger post with brown arms. */
export function fingerPost(L, f, { h = 2.5, arms = [[1, 2.1], [-1, 1.75]], foot = -.6 } = {}) {
  place(L, f, ({ b, d }) => { tube(b, [[0, foot, 0], [0, h, 0]], .07, C.log, { sides: 6 }); for (const [s, y] of arms) { addBox(b, 0, s * 1.05, y, y + .24, .07, .11, C.brown, 0, { bottom: true }); b.pushTri(0, [s * 1.05, y, .11], [s * 1.05, y + .24, .11], [s * 1.22, y + .12, .11], C.brown, [0, 0, 1]); d.pushQuad(0, [s * .15, y + .08, .115], [s * .95, y + .08, .115], [s * .95, y + .15, .115], [s * .15, y + .15, .115], C.cream, [0, 0, 1]); } });
}
export function lamp({ b }, x, z, h = 4.2, s = 1) { addStrut(b, [x, -.5, z], [x, h, z], .06, C.dark); addStrut(b, [x, h - .05, z], [x, h + .05, z + s * .9], .04, C.dark); addBox(b, x - .12, x + .12, h + .03, h + .1, z + (s > 0 ? .5 : -1.1), z + (s > 0 ? 1.1 : -.5), C.dark); rect(b, x - .09, x + .09, z + (s > 0 ? .55 : -1.05), z + (s > 0 ? 1.05 : -.55), h + .02, C.lit, -1, GLOW); }
export function pump({ b, d }, x, z) { addBox(b, x - .12, x + .12, -.2, 1.15, z - .12, z + .12, C.blue); b.pushQuad(0, [x - .08, .8, z + .125], [x + .08, .8, z + .125], [x + .08, 1, z + .125], [x - .08, 1, z + .125], C.cream, [0, 0, 1]); addStrut(d, [x + .12, .95, z], [x + .32, .2, z], .015, 0x26282a); }
/** Dry winter tufts of silver grass. */
export function tufts({ b, d }, list) { list.forEach(([x, z, s = 1, y = 0], i) => { for (let k = 0; k < 7; k++) { const a = k * 2.4 + i, r = .18 * s, l = (1.1 + (k * 37 + i * 13) % 10 * .06) * s, p = [x + Math.cos(a) * r, y - .1, z + Math.sin(a) * r], q = [x + Math.cos(a) * r * 2.6, y + l, z + Math.sin(a) * r * 2.6]; (k % 2 ? d : b).pushTri(0, [p[0] - .05, p[1], p[2]], [p[0] + .05, p[1], p[2]], q, tone(0xa8966a, .9 + k * .03), [Math.cos(a), .5, Math.sin(a)]); tube(k % 2 ? d : b, [q, [q[0] + Math.cos(a) * .05, q[1] + .24 * s, q[2] + Math.sin(a) * .05]], .035 * s, 0xc2b594, { sides: 3 }); } }); }
