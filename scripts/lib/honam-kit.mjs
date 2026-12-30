// Build-time parts for the Jeolla and Jeju landmark generators: real tile
// rolls on a hipped-gable roof, bracket sets, lattice leaves, coursed stone,
// curtain walls and handrails. Everything stays in the two draws (panel and
// glow) of the heritage park kit. Dimensions come from each generator.
import { detailLast } from './detail-last.mjs';
import { dropHidden, simplifyGlb } from './drop-hidden.mjs';
import { markHeritageGlb } from './heritage-watermark.mjs';
import {
  addBox, addEntasisPillar, addPolyFrustum, addQuad, addStrut, addTri,
  createHeritageBuilder, exportHeritageGlb, hexToLinear, mulberry32,
} from './heritage-park-kit.mjs';

export { addBox, addEntasisPillar, addPolyFrustum, addQuad, addStrut, addTri, hexToLinear, mulberry32 };
export const GLOW = 2;
export const BOTH = [-1, 1];

export const HUE = Object.freeze({
  tile: 0x3d434b, roll: 0x565d66, ridge: 0x2d3238, lime: 0xd9d3c5, makse: 0x6d737a,
  granite: 0xa39c90, graniteDark: 0x8f887c, basalt: 0x4a4b4d, basaltLight: 0x67676a,
  red: 0x7c3527, redDark: 0x5a271e, wood: 0x6d4a33, woodDark: 0x46301f, woodPale: 0x9a7650,
  green: 0x3a7560, teal: 0x2b5e6b, gold: 0xd3a04b, white: 0xe8e1d0, paper: 0xeadfc3, plaster: 0xddd5c4,
  glass: 0x3b5564, glassPale: 0x6d8b99, steel: 0x8d9499, concrete: 0xb7b4ad, asphalt: 0x55565a,
});

export const startModel = (seed = 7, emissive = [.62, .46, .24]) =>
  createHeritageBuilder({ matteOpts: { rough: .82, metal: .02 }, emissive, seed });

// Vary a hex colour by a few percent so courses and tiles do not read flat.
export function shade(hex, gain) {
  return hexToLinear(hex).map(v => Math.min(1, Math.max(0, v * gain)));
}
export const jitter = (b, hex, amount = .1) => shade(hex, 1 + (b.rng() - .5) * 2 * amount);

// Write the GLB in place, with quantised positions, then restore its credit.
// skirt: { boxes: [[x0, x1, z0, z1]], depth, hex } closes the base below y = 0 where the ground falls away.
// quantum .001 holds parts within 32 m of the pivot, .002 within 65 m, .004 within 131 m.
export async function finishModel(b, id, { out = `${process.env.HERO_OUT || 'public/models/heroes'}/${id}.glb`, quantum = .001, skirt = null, fine = .6, slack = 0, indoors, closeOnMobile = 0 } = {}) {
  if (skirt) for (const [x0, x1, z0, z1] of skirt.boxes) for (let i = 0; i < 2; i++)
    addBox(b, x0, x1, -skirt.depth * (i + 1) / 2, -skirt.depth * i / 2 + .02 * (1 - i), z0, z1, shade(skirt.hex ?? HUE.graniteDark, .92 - i * .14), 0);
  const stats = await exportHeritageGlb(b, { prefix: id, outPath: out, quantum });
  let { after } = await dropHidden(out, { width: fine, indoors });
  if (slack) after = await simplifyGlb(out, slack); // metres a surface may move
  // Keep the two material ranges in step, even on a small lighting mesh.
  const { standard } = await detailLast(out, { width: fine, closeOnMobile, least: closeOnMobile ? 0 : undefined });
  const bytes = markHeritageGlb(id, out);
  console.log(id, stats.triangles, '->', after, 'tris', standard, 'far', stats.drawCalls, 'draws', bytes, 'bytes', 'y', stats.minY.toFixed(2), stats.maxY.toFixed(2));
  return { ...stats, triangles: after, bytes };
}

const mix = (a, b, t) => a + (b - a) * t;

// Hipped-gable (paljak) or gable (matbae) roof with separate cover-tile rolls.
// X, Z: half extents at the eaves. gx: half length of the ridge (matbae: gx = X).
// The profile is steeper at the ridge and flattens towards the eaves.
export function tiledRoof(b, {
  X, Z, eave, ridge, gx = X - Z * .62, zg = Z * .5, lift = .55, sag = .28, pitch = .42, seg = 5,
  cx = 0, cz = 0, turn = false, thick = .16, rollR = .085, tile = HUE.tile, roll = HUE.roll,
  gable = HUE.red, ridgeH = .5, ridgeW = .34, lime = true, rafters = null, ends = true,
}) {
  const matbae = gx >= X - .01;
  const at = (x, y, z) => turn ? [cx + z, y, cz - x] : [cx + x, y, cz + z];
  const drop = t => t * (1 + sag) - sag * t * t;
  const hipX = z => matbae || z <= zg ? gx : mix(gx, X, (z - zg) / (Z - zg));
  const hipZ = x => mix(zg, Z, (x - gx) / (X - gx));
  const high = (x, z) => {
    const ax = Math.abs(x), az = Math.abs(z);
    const side = !matbae && ax > hipX(az) + 1e-6;
    const run = side ? hipZ(ax) : az;
    const s = matbae ? run / Z : Math.max(0, (run - zg) / (Z - zg));
    const c = matbae ? ax / X : side ? az / hipZ(ax) : ax / Math.max(.01, hipX(az));
    return ridge - (ridge - eave) * drop(run / Z) + lift * s * s * Math.min(1, c) ** 3
      + (matbae ? lift * .5 * (ax / X) ** 3 * (1 - s) : lift * .35 * Math.min(1, ax / gx) ** 4 * (1 - Math.min(1, run / Z)));
  };
  const P = (x, z, up = 0) => at(x, high(x, z) + up, z);
  // One slope is a set of strips: [distance along eave, run from top to eave].
  const slope = (len, top, point, sign) => {
    const n = Math.max(2, Math.round(2 * len / pitch)), w = 2 * len / n;
    for (let i = 0; i < n; i++) {
      const u0 = -len + i * w, u1 = u0 + w, mid = (u0 + u1) / 2;
      const a0 = top(u0), a1 = top(u1), am = top(mid);
      for (let k = 0; k < seg; k++) {
        const f = k / seg, g = (k + 1) / seg;
        const q = [point(u0, a0, f), point(u0, a0, g), point(u1, a1, g), point(u1, a1, f)];
        if (sign < 0) q.reverse();
        addQuad(b, ...q, jitter(b, tile, .09));
      }
      if (am >= .985) continue;
      const hex = jitter(b, roll, .1), r = Math.min(rollR, w * .3);
      for (let k = 0; k < seg; k++) {
        const f = k / seg, g = (k + 1) / seg;
        const row = (h, d, up) => { const p = point(mid + d, am, h); return [p[0], p[1] + up, p[2]]; };
        const A = [row(f, -r, 0), row(f, -r * .5, r * .95), row(f, r * .5, r * .95), row(f, r, 0)];
        const B = [row(g, -r, 0), row(g, -r * .5, r * .95), row(g, r * .5, r * .95), row(g, r, 0)];
        for (let j = 0; j < 3; j++) {
          const q = [A[j], B[j], B[j + 1], A[j + 1]];
          if (sign < 0) q.reverse();
          addQuad(b, ...q, hex);
        }
        if (k === seg - 1 && ends) {
          const q = [B[0], B[1], B[2], B[3]];
          addQuad(b, ...(sign < 0 ? q : q.reverse()), HUE.makse);
        }
      }
    }
  };
  for (const s of BOTH) {
    slope(X, u => matbae || Math.abs(u) <= gx ? 0 : (zg + (Math.abs(u) - gx) / (X - gx) * (Z - zg)) / Z,
      (u, a, f) => P(u, s * Z * mix(a, 1, f)), s);
    if (!matbae) slope(Z, u => Math.max(0, (Math.abs(u) - zg) / (Z - zg)),
      (u, a, f) => P(s * mix(gx, X, mix(a, 1, f)), u), -s);
  }
  // Fascia and boarded soffit back to the wall line.
  const rim = (len, point) => {
    const n = 14;
    for (let i = 0; i < n; i++) {
      const u0 = mix(-len, len, i / n), u1 = mix(-len, len, (i + 1) / n);
      const p = point(u0, 0), q = point(u1, 0), r = point(u1, 1), t = point(u0, 1);
      const low = (v, d) => [v[0], v[1] - d, v[2]];
      addQuad(b, p, q, low(q, thick), low(p, thick), HUE.woodDark);
      addQuad(b, low(p, thick), low(q, thick), low(r, thick), low(t, thick), HUE.redDark);
    }
  };
  const inset = rafters?.inset ?? Math.min(Z * .3, 2.2);
  for (const s of BOTH) {
    rim(X, (u, k) => k ? P(Math.sign(u) * Math.min(Math.abs(u), X - inset), s * (Z - inset)) : P(u, s * Z));
    if (!matbae) rim(Z, (u, k) => k ? P(s * (X - inset), Math.sign(u) * Math.min(Math.abs(u), Z - inset)) : P(s * X, u));
  }
  if (rafters) {
    const { step = .5, r = .075, hex = HUE.green, tip = HUE.white, flying = true } = rafters;
    const row = (len, point) => {
      const n = Math.round(2 * len / step);
      for (let i = 0; i <= n; i++) {
        const u = mix(-len, len, i / n);
        const p = point(u, .1), q = point(u, inset);
        const low = (v, d) => [v[0], v[1] - d, v[2]];
        const m = [0, 1, 2].map(j => mix(p[j], q[j], flying ? .36 : 0));
        addStrut(b, low(m, thick + r), low(q, thick + r), r, hex);
        if (flying) addStrut(b, low(p, thick + r * .8), low(m, thick + r * .8), r * .72, HUE.redDark);
        const d = [0, 1, 2].map(j => p[j] - q[j]), l = Math.hypot(...d) || 1;
        const e = low(p.map((v, j) => v + d[j] / l * .012), thick + r * .8);
        const alongX = Math.abs(d[0]) < Math.abs(d[2]), k = r * .7;
        const c = (a, h) => alongX ? [e[0] + a, e[1] + h, e[2]] : [e[0], e[1] + h, e[2] + a];
        addQuad(b, c(-k, -k), c(k, -k), c(k, k), c(-k, k), tip);
      }
    };
    for (const s of BOTH) {
      row(X - .25, (u, d) => P(Math.sign(u) * Math.min(Math.abs(u), X - (matbae ? 0 : d * .8)), s * (Z - d)));
      if (!matbae) row(Z - .25, (u, d) => P(s * (X - d), Math.sign(u) * Math.min(Math.abs(u), Z - d * .8)));
    }
  }
  // Ridges: stacked tiles between lime joints, raised ends and hip tails.
  const course = (points, w, h) => {
    for (let i = 1; i < points.length; i++) {
      const p = points[i - 1], q = points[i];
      const dx = q[0] - p[0], dz = q[2] - p[2], l = Math.hypot(dx, dz) || 1, nx = -dz / l, nz = dx / l;
      const c = (v, k, y, width = w) => [v[0] + nx * k * width / 2, v[1] + y, v[2] + nz * k * width / 2];
      const layers = lime ? [[-.12, h * .28, HUE.lime], [h * .28, h * .8, HUE.ridge]] : [[-.12, h * .8, HUE.ridge]];
      for (const [y0, y1, hex] of layers) for (const k of BOTH) addQuad(b, c(p, k, y0), c(q, k, y0), c(q, k, y1), c(p, k, y1), hex);
      for (const k of BOTH) addQuad(b, c(p, k, h * .8, w * 1.12), c(q, k, h * .8, w * 1.12), [q[0], q[1] + h, q[2]], [p[0], p[1] + h, p[2]], HUE.roll);
      for (const [v, e] of [[p, i === 1], [q, i === points.length - 1]]) if (e)
        addQuad(b, c(v, -1, -.12), c(v, 1, -.12), c(v, 1, h * .9), c(v, -1, h * .9), HUE.lime);
    }
  };
  const line = (n, f) => Array.from({ length: n + 1 }, (_, i) => f(i / n));
  course(line(12, t => P(mix(-gx, gx, t), 0)), ridgeW, ridgeH);
  for (const s of BOTH) {
    const [x, y, z] = P(s * gx, 0, ridgeH * .5);
    addBox(b, x - (turn ? ridgeW * .62 : .2), x + (turn ? ridgeW * .62 : .2), y - .1, y + ridgeH * .95,
      z - (turn ? .2 : ridgeW * .62), z + (turn ? .2 : ridgeW * .62), HUE.ridge);
    for (const k of BOTH) {
      if (matbae) { course(line(6, t => P(s * (X - .12), k * Z * mix(.02, .97, t))), ridgeW * .72, ridgeH * .56); continue; }
      course(line(4, t => P(s * (gx - .05), k * mix(.05, zg, t))), ridgeW * .8, ridgeH * .7);
      course(line(6, t => P(s * mix(gx, X - .15, t), k * mix(zg, Z - .15, t))), ridgeW * .75, ridgeH * .62);
    }
    if (!matbae) {
      // Boarded gable panel, set back under its verge.
      const x0 = s * (gx - .3), n = 10;
      for (let i = 0; i < n; i++) {
        const z0 = mix(-zg, zg, i / n), z1 = mix(-zg, zg, (i + 1) / n), base = high(gx, zg) - .05;
        addQuad(b, at(x0, base, z0), at(x0, base, z1), at(x0, high(gx - .3, z1) - .02, z1), at(x0, high(gx - .3, z0) - .02, z0), jitter(b, gable, .12));
      }
    }
  }
  return { high };
}

// Coursed stone block with uneven joints. Faces only where they can be seen.
export function stoneBase(b, x0, x1, y0, y1, z0, z1, { course = .36, block = .9, hex = HUE.granite, cap = .16, lip = .06 } = {}) {
  const top = y1 - cap, rows = Math.max(1, Math.round((top - y0) / course)), h = (top - y0) / rows;
  addBox(b, x0 + .03, x1 - .03, y0, top, z0 + .03, z1 - .03, shade(hex, .55));
  for (const [len, point] of [
    [x1 - x0, (u, y, d) => [x0 + u, y, z1 - d]], [x1 - x0, (u, y, d) => [x1 - u, y, z0 + d]],
    [z1 - z0, (u, y, d) => [x1 - d, y, z1 - u]], [z1 - z0, (u, y, d) => [x0 + d, y, z0 + u]],
  ]) for (let j = 0; j < rows; j++) {
    const n = Math.max(1, Math.round(len / block)), w = len / n, off = j % 2 ? w / 2 : 0;
    for (let i = 0; i < n + (off ? 1 : 0); i++) {
      const u0 = Math.max(0, i * w - off) + .012, u1 = Math.min(len, (i + 1) * w - off) - .012;
      if (u1 - u0 < .05) continue;
      const y = y0 + j * h + .012, t = y0 + (j + 1) * h - .012;
      addQuad(b, point(u0, y, 0), point(u1, y, 0), point(u1, t, 0), point(u0, t, 0), jitter(b, hex, .13));
    }
  }
  addBox(b, x0 - lip, x1 + lip, top, y1, z0 - lip, z1 + lip, shade(hex, 1.1));
}

// Steps descending from y1 at the wall line to y0. dir: 'z+', 'z-', 'x+', 'x-'.
export function steps(b, { u, w, edge, y0, y1, n, tread = .32, dir = 'z+', hex = HUE.granite, cheek = true, base = y0 - .4 }) {
  const s = dir[1] === '+' ? 1 : -1, z = dir[0] === 'z';
  const box = (a0, a1, lo, hi, d0, d1, c) => {
    const p = edge + s * d0, q = edge + s * d1, m = Math.min(p, q), M = Math.max(p, q);
    if (z) addBox(b, a0, a1, lo, hi, m, M, c); else addBox(b, m, M, lo, hi, a0, a1, c);
  };
  for (let i = 0; i < n; i++) box(u - w / 2, u + w / 2, base, y1 - (i + 1) * (y1 - y0) / (n + 1), i * tread, (i + 1) * tread, shade(hex, i % 2 ? 1.04 : .95));
  if (cheek) for (const k of BOTH) for (let i = 0; i < n; i++)
    box(u + k * (w / 2 + .14) - .14, u + k * (w / 2 + .14) + .14, base, y1 - i * (y1 - y0) / (n + 1) - .02, i * tread, (i + 1) * tread, shade(hex, 1.08));
}

// Round or square column on a stone, with a painted head.
export function column(b, x, z, y0, y1, r, { hex = HUE.red, foot = HUE.granite, sides = 10, head = null, footH = .22 } = {}) {
  addPolyFrustum(b, { cx: x, cz: z, y0: y0 - .02, y1: y0 + footH, r0: r * 1.75, r1: r * 1.35, sides: 8, hex: foot });
  addEntasisPillar(b, x, z, y0 + footH, y1, r, r * 1.05, r * .88, hex, sides);
  if (head) addPolyFrustum(b, { cx: x, cz: z, y0: y1 - .5, y1: y1 - .06, r0: r * .97, r1: r * .95, sides, hex: head });
}

// A wall frame lets the same joinery run along any side.
// frame(u, y, d): u along the wall, d outwards. Use wallFrame for the four sides.
export const wallFrame = (side, dist, cx = 0, cz = 0) => ({
  front: (u, y, d = 0) => [cx + u, y, cz + dist + d], back: (u, y, d = 0) => [cx - u, y, cz - dist - d],
  right: (u, y, d = 0) => [cx + dist + d, y, cz - u], left: (u, y, d = 0) => [cx - dist - d, y, cz + u],
}[side]);

export function panel(b, f, u0, u1, y0, y1, d, hex, bucket = 0) {
  addQuad(b, f(u0, y0, d), f(u1, y0, d), f(u1, y1, d), f(u0, y1, d), hex, bucket);
}
// Box in a wall frame, without the back face.
export function bar(b, f, u0, u1, y0, y1, d0, d1, hex, bucket = 0) {
  panel(b, f, u0, u1, y0, y1, d1, hex, bucket);
  const dim = typeof hex === 'number' ? shade(hex, .86) : hex;
  addQuad(b, f(u0, y1, d1), f(u1, y1, d1), f(u1, y1, d0), f(u0, y1, d0), hex, bucket);
  addQuad(b, f(u0, y0, d0), f(u1, y0, d0), f(u1, y0, d1), f(u0, y0, d1), dim, bucket);
  addQuad(b, f(u0, y0, d0), f(u0, y0, d1), f(u0, y1, d1), f(u0, y1, d0), dim, bucket);
  addQuad(b, f(u1, y0, d1), f(u1, y0, d0), f(u1, y1, d0), f(u1, y1, d1), dim, bucket);
}

// Lattice leaves with paper behind them and solid panels below.
export function latticeDoors(b, f, u0, u1, y0, y1, { leaves = 2, solid = .28, vert = 5, horiz = 9, frame = HUE.wood, lat = HUE.woodDark, lit = true, d = 0 } = {}) {
  const w = (u1 - u0) / leaves, paper = y0 + (y1 - y0) * solid;
  for (let i = 0; i < leaves; i++) {
    const a = u0 + i * w + .02, c = a + w - .04;
    panel(b, f, a, c, y0, y1, d, shade(frame, .8));
    if (solid) panel(b, f, a + .08, c - .08, y0 + .08, paper - .08, d + .012, shade(frame, 1.12));
    panel(b, f, a + .07, c - .07, paper, y1 - .07, d + .016, HUE.paper, lit ? GLOW : 0);
    for (let k = 1; k < vert; k++) { const u = mix(a + .07, c - .07, k / vert); panel(b, f, u - .013, u + .013, paper, y1 - .07, d + .032, lat); }
    for (let k = 1; k < horiz; k++) { const y = mix(paper, y1 - .07, k / horiz); panel(b, f, a + .07, c - .07, y - .013, y + .013, d + .034, lat); }
    for (const u of [a, c - .07]) bar(b, f, u, u + .07, y0, y1, d, d + .055, frame);
    for (const y of [y0, paper - .06, y1 - .07]) bar(b, f, a, c, y, y + .07, d, d + .05, frame);
  }
}

// Bracket sets (gongpo) along one wall. levels: tiers, sets: count per wall.
export function brackets(b, f, U, y, height, { sets, levels = 3, reach = .28, colors = [HUE.green, HUE.red, HUE.teal], tip = HUE.gold, size = .2, back = HUE.redDark } = {}) {
  const h = height / levels;
  panel(b, f, -U, U, y, y + height, 0, back);
  for (let i = 0; i <= sets; i++) {
    const u = mix(-U, U, i / sets);
    for (let k = 0; k < levels; k++) {
      const lo = y + k * h, d = .1 + k * reach, w = size * (1.7 + k * .55);
      bar(b, f, u - size * .32, u + size * .32, lo, lo + h * .56, 0, d + reach * .95, colors[k % colors.length]);
      panel(b, f, u - size * .24, u + size * .24, lo + h * .08, lo + h * .48, d + reach * .95 + .008, tip);
      bar(b, f, u - w, u + w, lo + h * .56, lo + h * .94, Math.max(0, d - size * .4), d + size * .4, colors[(k + 1) % colors.length]);
    }
  }
}

// Painted beam: a coloured band with paired end motifs in every bay.
export function paintedBeam(b, f, U, y, h, { bays, d = .16, hex = HUE.green, motif = [HUE.red, HUE.gold, HUE.teal, HUE.white] } = {}) {
  bar(b, f, -U, U, y, y + h, -.02, d, hex);
  const w = 2 * U / bays;
  for (let i = 0; i < bays; i++) for (const s of BOTH) motif.forEach((c, k) => {
    const u = -U + (i + .5) * w + s * (w / 2 - .22 - k * Math.min(.14, w * .05));
    const k0 = Math.min(.05, w * .02);
    panel(b, f, u - k0, u + k0, y + h * .08, y + h * .92, d + .008, c);
  });
}

// Curtain wall: glass panes with slight tone differences, mullions, and a
// share of panes lit at night.
export function curtainWall(b, f, u0, u1, y0, y1, { cols, rows, glass = HUE.glass, frame = HUE.steel, lit = .35, d = 0, bar: t = .06, depth = .09, spandrel = 0 } = {}) {
  const w = (u1 - u0) / cols, h = (y1 - y0) / rows;
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
    const on = b.rng() < lit, y = y0 + j * h;
    if (spandrel) panel(b, f, u0 + i * w, u0 + (i + 1) * w, y, y + h * spandrel, d + .005, shade(frame, .7));
    panel(b, f, u0 + i * w, u0 + (i + 1) * w, y + h * spandrel, y + h, d, on ? shade(HUE.glassPale, .8 + b.rng() * .5) : jitter(b, glass, .22), on ? GLOW : 0);
  }
  for (let i = 0; i <= cols; i++) bar(b, f, u0 + i * w - t / 2, u0 + i * w + t / 2, y0, y1, d, d + depth, frame);
  for (let j = 0; j <= rows; j++) bar(b, f, u0, u1, y0 + j * h - t / 2, y0 + j * h + t / 2, d, d + depth * .8, frame);
}

export function handrail(b, points, { h = 1.1, step = 1.4, hex = HUE.steel, r = .025, rails = 3 } = {}) {
  for (let i = 1; i < points.length; i++) {
    const p = points[i - 1], q = points[i], l = Math.hypot(q[0] - p[0], q[2] - p[2]), n = Math.max(1, Math.round(l / step));
    for (let k = 1; k <= rails; k++) addStrut(b, [p[0], p[1] + h * k / rails, p[2]], [q[0], q[1] + h * k / rails, q[2]], k === rails ? r * 1.3 : r * .7, hex);
    for (let j = i > 1 ? 1 : 0; j <= n; j++) { const v = p.map((a, m) => mix(a, q[m], j / n)); addStrut(b, v, [v[0], v[1] + h, v[2]], r, hex); }
  }
}

// Paving slabs on a flat court, laid with narrow joints over a darker bed.
export function paving(b, x0, x1, z0, z1, y, { size = 1.2, hex = HUE.granite, joint = .015, bed = true } = {}) {
  if (bed) addQuad(b, [x0, y - .012, z1], [x1, y - .012, z1], [x1, y - .012, z0], [x0, y - .012, z0], shade(hex, .5));
  const nx = Math.max(1, Math.round((x1 - x0) / size)), nz = Math.max(1, Math.round((z1 - z0) / size)), w = (x1 - x0) / nx, d = (z1 - z0) / nz;
  for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
    const a = x0 + i * w + joint, c = z0 + j * d + joint, e = a + w - 2 * joint, g = c + d - 2 * joint;
    addQuad(b, [a, y, g], [e, y, g], [e, y, c], [a, y, c], jitter(b, hex, .08));
  }
}
