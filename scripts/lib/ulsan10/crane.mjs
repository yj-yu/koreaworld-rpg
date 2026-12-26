// One shipyard gantry crane between two rail lines: box girder, a stiff leg, a hinged A-frame leg,
// sill beams on bogies, an upper trolley over the girder and a lower one with hook blocks under it.
import { ribbon, tube } from '../leveled-kit.mjs';

export const mix = (a, c, t) => [16, 8, 0].reduce((o, s) => o | Math.round((a >> s & 255) * (1 - t) + (c >> s & 255) * t) << s, 0);
const sub = (a, c) => a.map((x, k) => x - c[k]);
const dot = (a, c) => a.reduce((s, x, k) => s + x * c[k], 0);
const cross = (a, c) => [a[1] * c[2] - a[2] * c[1], a[2] * c[0] - a[0] * c[2], a[0] * c[1] - a[1] * c[0]];

/** Solid between two rings of the same length. `skip` leaves out side faces, caps: 1 bottom, 2 top. */
export function loft(b, lo, hi, hex, { caps = 0, skip = [], cap = hex } = {}) {
  const n = lo.length, all = [...lo, ...hi], mid = [0, 1, 2].map(k => all.reduce((s, p) => s + p[k], 0) / all.length);
  const face = (q, color) => {
    let m = cross(sub(q[1], q[0]), sub(q[2], q[0]));
    if (Math.hypot(...m) < 1e-6 && q[3]) m = cross(sub(q[2], q[0]), sub(q[3], q[0]));
    const l = Math.hypot(...m) || 1, side = dot(m, sub(q[0], mid)) < 0 ? -1 : 1;
    b.pushQuad(0, q[0], q[1], q[2], q[3] || q[2], color, m.map(v => v / l * side));
  };
  for (let i = 0; i < n; i++) if (!skip.includes(i)) face([lo[i], lo[(i + 1) % n], hi[(i + 1) % n], hi[i]], hex);
  for (const [bit, r] of [[1, lo], [2, hi]]) if (caps & bit) for (let i = 1; i + 1 < n; i += 2) face([r[0], r[i], r[i + 1], r[i + 2]].slice(0, r[i + 2] ? 4 : 3), cap);
}

/**
 * a: ground point under the stiff leg, h: under the hinged leg, [x, z] in metres.
 * top: girder top, depth, width: its section, twin: gap between two girders or 0,
 * overA, overH: girder beyond each leg line, footA, footH: leg spread along the rails,
 * mono: the stiff leg is one tapered plate on a long sill, trolley: metres from the stiff leg.
 */
export function crane({ b, d }, { a, h, top, depth = 9, width = 10, twin = 0, overA = 10, overH = 3, footA = 32, footH = 32,
  sillA = footA + 8, sillH = footH + 6, mono = false, color, leg = color, pale = null, house = color, trolley = 30, lower = trolley + 26, hook = 26, ground: [ground, ...low] = [0, 0, 0] }) {
  const span = Math.hypot(h[0] - a[0], h[1] - a[1]), ux = (h[0] - a[0]) / span, uz = (h[1] - a[1]) / span;
  const P = (s, y, t) => [a[0] + ux * s - uz * t, y + ground, a[1] + uz * s + ux * t];
  const box = (k, s0, s1, y0, y1, t0, t1, hex, caps = 3, skip = []) => loft(k, [P(s0, y0, t0), P(s1, y0, t0), P(s1, y0, t1), P(s0, y0, t1)], [P(s0, y1, t0), P(s1, y1, t0), P(s1, y1, t1), P(s0, y1, t1)], hex, { caps, skip });
  const under = top - depth, from = -overA, to = span + overH, dark = mix(color, 0x3a2c26, .45), steel = 0x7c7d7a, black = 0x34373a;
  // Girder: panels of slightly different age, a slimmer nose at each end.
  const beams = twin ? [[-width / 2, -twin / 2], [twin / 2, width / 2]] : [[-width / 2, width / 2]];
  const parts = 9, L = to - from;
  for (const [t0, t1] of beams) {
    const sec = (s, y) => { const e = Math.min(s - from, to - s) < 1 ? depth * .3 : 0; return y ? [P(s, top, t0), P(s, top, t1)] : [P(s, under + e, t1 - .4), P(s, under + e, t0 + .4)]; };
    const cuts = [from, from + 9, ...Array.from({ length: parts - 1 }, (_, i) => from + 9 + (L - 18) * (i + 1) / parts), to - 9, to];
    for (let i = 0; i + 1 < cuts.length; i++) {
      const r0 = [...sec(cuts[i], 1), ...sec(cuts[i], 0)], r1 = [...sec(cuts[i + 1], 1), ...sec(cuts[i + 1], 0)];
      const age = [.05, .12, .03, .1, .07][i % 5];
      loft(b, r0, r1, mix(color, 0x5a4a40, age), { caps: i ? i + 2 === cuts.length ? 2 : 0 : 1 });
      if (i) ribbon(d, [r0[0], r0[3]].map((p, k) => P(cuts[i], k ? under + .2 : top, t0 - .06 + k * .4)), .5, dark, { across: [ux, 0, uz] });
    }
    // Web stiffeners and the trolley rails.
    for (const t of [t0, t1]) {
      const o = Math.sign(t - (t0 + t1) / 2);
      for (const f of [.33, .66]) ribbon(d, [P(from + 9, top - depth * f, t - o * .4 * f + o * .06), P(to - 9, top - depth * f, t - o * .4 * f + o * .06)], .3, dark);
      ribbon(b, [P(from + 1, top + .12, t - o * .9), P(to - 1, top + .12, t - o * .9)], .35, black, { across: [-uz, 0, ux] });
    }
  }
  if (twin) for (const [s0, s1] of [[from, from + 8], [to - 7, to]]) box(b, s0, s1, top - depth * .55, top - .05, -twin / 2, twin / 2, color, 3);
  // Side walkways with a handrail.
  for (const o of [-1, 1]) {
    const t = o * width / 2, y = top - depth * .42;
    b.pushQuad(0, P(from + 9, y, t - o * .2), P(to - 9, y, t - o * .2), P(to - 9, y, t + o * 1.2), P(from + 9, y, t + o * 1.2), steel, [0, 1, 0]);
    ribbon(b, [P(from + 9, y + 1.1, t + o * 1.2), P(to - 9, y + 1.1, t + o * 1.2)], .12, pale || 0xd9c26a);
    ribbon(d, [P(from + 9, y + .55, t + o * 1.2), P(to - 9, y + .55, t + o * 1.2)], .07, pale || 0xd9c26a);
    for (let s = from + 9; s <= to - 9; s += 6) ribbon(d, [P(s, y, t + o * 1.2), P(s, y + 1.1, t + o * 1.2)], .08, steel, { across: [ux, 0, uz] });
  }
  // Sill beam along one rail with its bogies.
  const sill = (s, len, w, tall) => {
    const y0 = 3.2, half = len / 2, c = s < span / 2 ? leg : mix(leg, 0xffffff, .04), ring = (y, e) => [P(s - w / 2, y, -half + e), P(s + w / 2, y, -half + e), P(s + w / 2, y, half - e), P(s - w / 2, y, half - e)];
    loft(b, ring(y0, 0), ring(y0 + tall, len * .09), mix(c, 0x5a4a40, .16), { caps: 2 });
    // Concrete rail bed, deep enough for the uneven ground of the height map.
    const bed = low[s < span / 2 ? 0 : 1] - ground - 1.5;
    box(b, s - 4, s + 4, bed, .04, -half - 4, half + 4, 0x9b978d, 2);
    for (const o of [-1, 1]) ribbon(d, [P(s + o * .9, .09, -half - 4), P(s + o * .9, .09, half + 4)], .2, black, { across: [ux, 0, uz] });
    const n = len > 50 ? 4 : 2;
    for (const o of [-1, 1]) for (let i = 0; i < n; i++) {
      const t = o * (half - 3.4 - i * 7.6);
      box(b, s - w * .36, s + w * .36, .75, y0, t - 3.2, t + 3.2, mix(dark, black, .35), 0);
      for (const [e, q] of [[-1, -2], [-1, 0], [-1, 2], [1, -2], [1, 0], [1, 2]]) {
        const ss = s + e * (w * .36 + .08);
        d.pushQuad(0, P(ss, .05, t + q), P(ss, .75, t + q + .7), P(ss, 1.45, t + q), P(ss, .75, t + q - .7), black, [ux * e, 0, uz * e]);
      }
      box(d, s - .3, s + .3, 1.2, 2.6, t + o * 3.2, t + o * 3.9, 0xc9a43a, 3);
    }
    ribbon(d, [P(s - w / 2 - .05, y0 + .5, -half + 2), P(s - w / 2 - .05, y0 + .5, half - 2)], .5, 0xd8b83c);
    ribbon(d, [P(s + w / 2 + .05, y0 + .5, -half + 2), P(s + w / 2 + .05, y0 + .5, half - 2)], .5, 0xd8b83c);
    return y0 + tall;
  };
  const foot = pale || leg, seam = under * .36;
  // Stiff leg: two heavy boxes, or one plate that narrows to the sill.
  const wA = mono ? 7 : 5.5, yA = sill(0, sillA, wA, mono ? 5.5 : 4);
  const col = (y, t0, t1, w) => [P(-w / 2, y, t0), P(w / 2, y, t0), P(w / 2, y, t1), P(-w / 2, y, t1)];
  if (mono) {
    const at = y => { const k = (y - yA) / (under - yA), t = (5.2 * (1 - k) + (width / 2 - .3) * k); return col(y, -t, t, 5 + 5.5 * k); };
    for (const [y0, y1, c] of [[yA, yA + (under - yA) * .5, mix(leg, 0x5a4a40, .08)], [yA + (under - yA) * .5, under, leg]]) loft(b, at(y0), at(y1), c, { caps: 0 });
    for (const y of [.25, .5, .75].map(k => yA + (under - yA) * k)) { const r = at(y); for (const [i, j] of [[0, 1], [2, 3], [1, 2], [3, 0]]) ribbon(d, [r[i], r[j]].map(p => p.map((v, k) => v + (k === 1 ? 0 : (v - (r[0][k] + r[2][k]) / 2) * .012))), .35, dark); }
    // Brackets that spread the plate into the long sill.
    for (const o of [-1, 1]) loft(b, col(yA - .4, o * 5, o * (sillA * .34), 4.4), col(yA + 7, o * 4.4, o * 5.2, 4.4), mix(leg, 0x5a4a40, .1));
  } else for (const o of [-1, 1]) {
    const at = y => { const k = (y - yA) / (under - yA), c = o * (footA / 2 * (1 - k) + (width / 2 - 2.4) * k), w = 1.7 + .9 * k; return col(y, c - w, c + w, 4.6 + 4.6 * k); };
    const cuts = [yA, seam, under * .7, under];
    cuts.slice(1).forEach((y, i) => loft(b, at(cuts[i]), at(y), i ? pale || mix(leg, 0x5a4a40, i === 1 ? .1 : .03) : mix(leg, 0x5a4a40, .06)));
    for (const y of cuts.slice(1, 3)) { const r = at(y); for (const [i, j] of [[0, 1], [1, 2], [2, 3], [3, 0]]) ribbon(d, [r[i], r[j]].map(p => p.map((v, k) => v + (k === 1 ? 0 : (v - (r[0][k] + r[2][k]) / 2) * .02))), .4, dark); }
  }
  // Head frame joining the stiff leg to the girder.
  if (!mono) box(b, -5.4, 5.4, under - 3.2, under, -width / 2 - .3, width / 2 + .3, mix(leg, 0x5a4a40, .12), 1);
  // Hinged leg: two pipes from a pinned head to the sill, tied near the rail.
  const yH = sill(span, sillH, 3.6, 3), head = under - 3;
  box(b, span - 2.2, span + 2.2, head, under, -3.2, 3.2, mix(color, black, .3), 1);
  for (const o of [-1, 1]) {
    const c0 = o * footH / 2, c1 = o * 2.1;
    tube(b, [P(span, yH - .6, c0), P(span, head + .6, c1)], k => 1.15 + .35 * k, foot, { sides: 7 });
    for (const y of [.3, .62]) { const k = y, p = P(span, yH + (head - yH) * k, c0 + (c1 - c0) * k); tube(d, [[p[0], p[1] - .2, p[2]], [p[0], p[1] + .2, p[2]]], 1.75, dark, { sides: 8 }); }
  }
  // Stair and lift shaft on the stiff leg.
  const side = mono ? 0 : footA / 2;
  const lift = y => { const k = (y - yA) / (under - yA), t = mono ? 0 : side * (1 - k) + (width / 2 - 2.4) * k; return [-(mono ? 5 + 5.5 * k : 4.6 + 4.6 * k) / 2 - 1.1, t]; };
  { const [s0, t0] = lift(yA), [s1, t1] = lift(under); loft(b, [P(s0 - 1, yA, t0 - 1), P(s0 + 1, yA, t0 - 1), P(s0 + 1, yA, t0 + 1), P(s0 - 1, yA, t0 + 1)], [P(s1 - 1, under - 1, t1 - 1), P(s1 + 1, under - 1, t1 - 1), P(s1 + 1, under - 1, t1 + 1), P(s1 - 1, under - 1, t1 + 1)], steel, { caps: 2, skip: [1] });
    const n = Math.round((under - yA) / 7); for (let i = 1; i < n; i++) { const y = yA + (under - yA) * i / n, [s, t] = lift(y); box(d, s - 1.35, s + 1, y, y + .25, t - 1.35, t + 1.35, 0xc3c1b8, 2); } }
  // Operator cab under the girder.
  box(b, 13, 17, under - 3.4, under, width / 2 - 3, width / 2, 0xd6d4cc, 1);
  for (const o of [0, 1]) box(d, 12.94, 17.06, under - 2.4, under - 1, width / 2 - 3.05, width / 2 + .05, 0x31424e, 0, o ? [0, 2] : [1, 3]);
  // Upper trolley: a long housing across the girder on two carriages, its corners cut off.
  const tr = trolley, W = width / 2 + 9.5, y0 = top + 3.2, ring = (y, e) => [[-5, -W + 6], [-2.6, -W], [2.6, -W], [5, -W + 6], [5, W - 6], [2.6, W], [-2.6, W], [-5, W - 6]].map(([s, t]) => P(tr + s * e, y, t * (e < 1 ? .985 : 1)));
  loft(b, ring(y0, 1), ring(y0 + 4, 1), mix(house, 0x5a4a40, .06), { caps: 1 });
  loft(b, ring(y0 + 4, 1), ring(y0 + 4.9, .86), house, { caps: 2 });
  for (const o of [-1, 1]) box(b, tr - 5.6, tr + 5.6, top + .3, y0, o * (width / 2 - .9) - .8, o * (width / 2 - .9) + .8, dark, 0);
  for (const o of [-1, 1]) {
    ribbon(d, [P(tr - 5.05, y0 + 2.2, -W + 8), P(tr - 5.05, y0 + 2.2, W - 8)].map(p => p.map((v, k) => v + (o > 0 ? [ux, 0, uz][k] * 10.1 : 0))), 1.1, 0x4c5358);
    box(d, tr - 1, tr + 1, y0 + 4.9, y0 + 5.7, o * 5 - 1.4, o * 5 + 1.4, 0x8d8f8b, 2);
  }
  const block = (s, t, y, n) => {
    for (let i = 0; i < n; i++) ribbon(b, [P(s, top - depth * .5, t + (i - (n - 1) / 2) * 1.3), P(s, y + 2, t + (i - (n - 1) / 2) * 1.3)], .3, black, { across: [ux, 0, uz] });
    box(b, s - .9, s + .9, y, y + 2.4, t - 1.8, t + 1.8, 0xd3ac38, 3);
    box(d, s - .25, s + .25, y - 1.8, y, t - .5, t + .5, black, 1);
  };
  for (const o of [-1, 1]) block(tr, o * (width / 2 + 5.5), under - hook, 2);
  // Lower trolley under the girder.
  const lo = lower;
  box(b, lo - 6, lo + 6, under - 2.2, under + .1, -width / 2 - 1.4, width / 2 + 1.4, mix(house, 0x5a4a40, .18), 1);
  box(d, lo - 3, lo + 3, under - 3.8, under - 2.2, -2.6, 2.6, 0x8d8f8b, 1);
  block(lo, 0, under - hook * .72, 3);
  // Machine rooms and lamps on the girder ends.
  box(d, from + 2, from + 7, top, top + 2.8, -width / 2 + 1.4, width / 2 - 1.4, 0xb9b7ae, 2);
  box(d, to - 6, to - 3, top, top + 2.2, -1.4, 1.4, 0xb9b7ae, 2);
  for (const s of [from + .6, to - .6]) { ribbon(b, [P(s, top, 0), P(s, top + 4, 0)], .25, steel, { across: [ux, 0, uz] }); box(d, s - .3, s + .3, top + 4, top + 4.7, -.3, .3, 0xc0392b, 2); }
  const plan = (s, w, len) => [P(s - w / 2, 0, -len / 2), P(s + w / 2, 0, -len / 2), P(s + w / 2, 0, len / 2), P(s - w / 2, 0, len / 2)].map(([x, , z]) => [+x.toFixed(1), +z.toFixed(1)]);
  return { feet: [plan(0, wA, sillA), plan(span, 3.6, sillH)], sill: [yA, yH] };
}
