// Gyeongju Tower. The 82 m tower frames a negative image of the nine-storey
// pagoda. See the city and oblique photos in the asset manifest. The mapped
// square, pivot, open roof and clear route through the two feet are retained.
// Pane pitch, courses, lining, lights and mirrored side elevations are estimates.
import { edge, slab, tube, addBox, addStrut, GLASS, GLOW } from '../leveled-kit.mjs';
import { block, kit } from './parts.mjs';

// Half of the opening, from the plaza up. Follow each turned eave from its
// springer out to the thin lip and back to the neck of the next storey.
function silhouette(ground, tip) {
  const cut = [];
  let y = ground, w = 11.4;
  for (let i = 0; i < 9; i++) {
    const h = 7.7 - i * .36, next = w - .93, out = 3.3 - .13 * i;
    cut.push([y, w], [y + h * .43, w], [y + h * .57, w + .18 * out],
      [y + h * .63, w + .49 * out], [y + h * .67, w + out],
      [y + h * .73, w + out], [y + h * .79, w + .43 * out]);
    y += h;
    w = next;
  }
  cut.push([y, 1.05], [y + .7, .72], [y + 1.35, .96], [y + 2, .72],
    [tip - 2.1, .72], [tip - 1.6, .89], [tip - .8, .86], [tip - .25, .54], [tip, 0]);
  return cut;
}

// Split a pane or a vertical glazing joint at the exact intersections with
// the eave. Only the panes touching the cut need the extra vertices.
function clippedBay(profile, x0, x1, emit) {
  let start;
  for (let i = 1; i < profile.length; i++) {
    const [y, a] = profile[i - 1], [end, b] = profile[i];
    if (Math.max(a, b) <= x0) {
      start ??= y;
      continue;
    }
    if (start !== undefined) { emit(x0, x0, start, y); start = undefined; }
    if (Math.min(a, b) >= x1) continue;
    const cross = x => y + (end - y) * (x - a) / (b - a);
    const stops = [y, end];
    for (const x of [x0, x1]) if ((a - x) * (b - x) < 0) stops.push(cross(x));
    stops.sort((u, v) => u - v);
    const left = v => Math.min(x1, Math.max(x0, a + (b - a) * (v - y) / (end - y)));
    for (let j = 1; j < stops.length; j++) {
      const lo = stops[j - 1], hi = stops[j], u = left(lo), v = left(hi);
      if (Math.min(u, v) < x1 - .001) emit(u, v, lo, hi);
    }
  }
  if (start !== undefined) emit(x0, x0, start, profile.at(-1)[0]);
}

export function build() {
  const L = kit({ glass: { rough: .19, metal: .34 }, emissive: [.42, .185, .052], seed: 21 }), { b, d } = L;
  const W = 17.6, D = 17.6, SX = 9.3, SZ = 10.5, H = 82, G = .3;
  const tip = 71.2, cut = silhouette(G, tip);
  const width = y => {
    if (y >= tip) return 0;
    const i = cut.findIndex(([v]) => v > y);
    const [y0, a] = cut[i - 1], [y1, c] = cut[i];
    return a + (c - a) * (y - y0) / (y1 - y0);
  };
  const section = (a, c) => [[a, width(a)], ...cut.filter(([v]) => v > a && v < c), [c, width(c)]];
  const rows = Array.from({ length: 20 }, (_, i) => G + i * (H - G) / 19);
  const tint = [
    [0x406275, 0x456875, 0x456979, 0x416470],
    [0x4a7285, 0x50798b, 0x4f7689, 0x4a7282],
    [0x56849a, 0x5d8a9f, 0x5a869d, 0x548195],
    [0x6692a4, 0x6a98aa, 0x6591a5, 0x6c98a9],
  ];
  const paneOf = (r, c) => tint[Math.min(3, Math.floor(r / 5))][(r * 7 + c * 3 + ((r * c) >> 1)) % 4];
  const bays = 12, pitch = W / bays;
  for (const f of [1, -1]) for (const s of [-1, 1]) {
    const z = f * D, normal = [0, 0, f];
    const strip = (k, mode, color, x, profile, left, offset) => {
      const pt = (u, y) => [s * u, y, z + f * offset];
      clippedBay(profile, left, x, (a, c, y0, y1) =>
        k.pushQuad(mode, pt(a, y0), pt(x, y0), pt(x, y1), pt(c, y1), color, normal));
    };
    // Shallow, dark curtain-wall joints. The two upper galleries read through
    // the glass as separate light bands with unlit spandrels and end bays.
    for (let r = 0; r < 19; r++) {
      const floor = rows[r], top = rows[r + 1], mid = (floor + top) / 2;
      const profile = section(floor, top);
      for (let i = 0; i < bays; i++) {
        const c = s > 0 ? i : bays * 2 - 1 - i;
        const gallery = (r === 16 || r === 17) && i < 9 && (c + r * 3) % 7 !== 0;
        strip(b, gallery ? GLOW : GLASS, gallery ? (c % 3 ? 0x7898a6 : 0x708f9e) : paneOf(r, c),
          (i + 1) * pitch, profile, i * pitch, 0);
      }
      for (const [y, size, color, offset] of [[mid, .022, 0x344c59, .035], [top - .06, .058, 0x405969, .045]]) {
        strip(b, 0, color, W, section(y - size, y + size), 0, offset);
      }
      if (r >= 16) strip(b, 0, 0x496475, W, section(floor, floor + .73), 0, .026);
      if (r === 15 || r === 18) {
        // A truss belt seen through the glass above and below the gallery.
        for (let i = 2; i < bays; i++) {
          const a = i * pitch, c = a + pitch;
          const y = i % 2 ? top - .3 : floor + .84, v = i % 2 ? floor + .84 : top - .3;
          d.pushQuad(0, [s * a, y, z + f * .018], [s * c, v, z + f * .018],
            [s * c, v + .25, z + f * .018], [s * a, y + .25, z + f * .018], 0x7993a0, normal);
        }
      }
    }
    const full = [...cut, [H, 0]];
    for (let i = 0; i < bays; i++) {
      const x = i * pitch, t = i % 3 ? .024 : .042;
      strip(b, 0, 0x2f4b5c, x + t, full, Math.max(0, x - t), .062);
      strip(d, 0, 0x9db3bc, x + t, full, x + t - .017, .076);
    }
    // Folded metal return and inset night reveal follow the same contour.
    // Expand outward into the glass, never across the sky opening.
    const edging = cut.map(([y, x], i) => {
      const [a, u] = cut[Math.max(i - 1, 0)], [c, v] = cut[Math.min(i + 1, cut.length - 1)];
      const ratio = (h, w) => h === 0 ? Infinity : Math.hypot(1, w / h);
      return Math.min(.52, .21 * ratio(y - a, x - u), .21 * ratio(c - y, v - x));
    });
    for (let i = 1; i < cut.length; i++) {
      const [y0, a] = cut[i - 1], [y1, c] = cut[i];
      const rim = (x, y, t, o) => [s * (x + t), y, z + f * o];
      const t = edging[i - 1], u = edging[i];
      b.pushQuad(0, rim(a, y0, 0, 0), rim(c, y1, 0, 0), rim(c, y1, 0, .12), rim(a, y0, 0, .12), 0x96a1a2);
      b.pushQuad(0, rim(a, y0, 0, .12), rim(a, y0, t, .12), rim(c, y1, u, .12), rim(c, y1, 0, .12), 0xc2cccd, normal);
      b.pushQuad(GLOW, rim(a, y0, .08 * t, .13), rim(a, y0, .9 * t, .13), rim(c, y1, .9 * u, .13), rim(c, y1, .08 * u, .13), 0xf4e1b3, normal);
    }
  }
  // The space between the two glazed faces is open sideways too. Carry
  // the eave profile on two internal blades instead of filling the whole
  // depth of the cut. Close the foot below the first transverse opening.
  const TOP = rows[15], V = SZ, foot = 11.6;
  const plinth = cut[1][0] + (cut[2][0] - cut[1][0]) * (foot - cut[1][1]) / (cut[2][1] - cut[1][1]);
  const fins = [[-D, -V], [-5.15, -4.05], [4.05, 5.15], [V, D]];
  for (const s of [-1, 1]) {
    for (const [z0, z1] of fins) {
      const outer = z1 - z0 > 2;
      const profile = outer ? [...section(G, TOP), ...section(TOP, H).slice(1)] : section(plinth, TOP);
      for (let i = 1; i < profile.length; i++) {
        const [y0, a] = profile[i - 1], [y1, c] = profile[i];
        const h = y1 - y0, dx = c - a, l = Math.hypot(h, dx);
        if (y1 <= tip) {
          const color = dx > .2 ? 0xd4d0c6 : dx < -.1 ? 0xa4adb1 : 0xbfc5c6;
          // Wash both slopes of each lip. Keep upright linings in shade.
          const wash = y0 < 57 && (dx < -.12 || dx > .55);
          b.pushQuad(wash ? GLOW : 0, [s * a, y0, z0], [s * a, y0, z1], [s * c, y1, z1], [s * c, y1, z0],
            color, [-s * h / l, dx / l, 0]);
          // Recessed joints over the return make the panel depth readable
          // from the pedestrian route looking up, even on the lit soffits.
          if (outer && y0 < 57) for (const part of [1/3, 2/3]) {
            const z = z0 + part * (z1 - z0);
            const pt = (x, y, off) => [s * (x - .016 * h / l), y + .016 * dx / l, z + off];
            d.pushQuad(0, pt(a, y0, -.016), pt(a, y0, .016), pt(c, y1, .016), pt(c, y1, -.016),
              0x939997, [-s * h / l, dx / l, 0]);
          }
        }
        // Inside faces of the fins and the two halves of the light well.
        for (const [z, sign] of [[z0, -1], [z1, 1]]) {
          if (Math.abs(z) === D) continue;
          const end = y0 >= TOP ? SX : W;
          b.pushQuad(0, [s * a, y0, z], [s * end, y0, z], [s * end, y1, z], [s * c, y1, z],
            outer ? 0xb6bdbe : 0xc4c9ca, [0, 0, sign]);
        }
      }
    }
    // End faces already belong to the two glazed wings.
    for (const [x, sign] of [[foot, -1], [W, 1]]) {
      b.pushQuad(0, [s * x, G, -V], [s * x, G, V], [s * x, plinth, V], [s * x, plinth, -V],
        0xbac1bf, [s * sign, 0, 0]);
    }
    slab(b, [[s * foot, -V], [s * W, -V], [s * W, V], [s * foot, V]], plinth, 0xbac1bf);
    for (const [lo, hi] of fins.slice(1, 3)) {
      b.pushQuad(0, [s * width(TOP), TOP, lo], [s * SX, TOP, lo],
        [s * SX, TOP, hi], [s * width(TOP), TOP, hi], 0xc5cbca, [0, 1, 0]);
    }
    b.pushQuad(0, [s * SX, TOP, -V], [s * SX, TOP, V], [s * SX, H, V], [s * SX, H, -V],
      0xaeb8b9, [-s, 0, 0]);
    b.pushQuad(0, [s * SX, TOP, -V], [s * W, TOP, -V], [s * W, TOP, V], [s * SX, TOP, V],
      0x969fa1, [0, -1, 0]);
    const e = edge([s * W, s * D], [s * W, -s * D], -1);
    // Pale uprights run to the roof. Tubular beams and horizontal X ties
    // are confined to three bridges, with clear sky in between.
    for (const [lo, hi] of [[-V, -5.15], [-4.05, 4.05], [5.15, V]]) {
      for (const y of [20.6, 39.4, 55.3]) {
        // In particular the lowest bridge meets the flare of an eave.
        // Seat the whole tube on the fin without clipping the skyline.
        const clearance = Math.max(...section(y - .5, y + .5).map(([, x]) => x));
        const a = s * (W - .8), c = s * Math.max(W - 5.6, clearance + .6);
        for (const x of [a, c]) tube(b, [[x, y, lo], [x, y, hi]], .46, 0xcbd0ce, { sides: 8 });
        for (const [x, u] of [[a, c], [c, a]]) addStrut(b, [x, y, lo], [u, y, hi], .26, 0xaab6b9);
      }
    }
    for (const u of [-D + .24, -V, -4.6, 4.6, V, D - .24]) {
      const t = Math.abs(u) > V ? .28 : .55;
      e.bar(b, D + u - t, D + u + t, G, H + .48, -.18, .28, 0xdce1df);
      e.quad(d, D + u - t, D + u - t + .09, G, H, .295, 0xa8b2b6);
    }
    const wing = D - V;
    for (let r = 0; r < 19; r++) {
      const y = rows[r], top = rows[r + 1];
      for (const [a, c] of r < 15 ? [[0, wing], [D + V, 2 * D]] : [[0, 2 * D]]) {
        if (r === 16 || r === 17) {
          e.quad(b, a, c, y, y + .73, 0, 0x496475);
          for (let j = 0; j < 25; j++) {
            const lit = (r + j) % 6 && j > 3 && j < 21;
            e.quad(b, 2 * D * j/25, 2 * D * (j+1)/25, y + .73, top, 0,
              lit ? 0x7692a0 : 0x608195, lit ? GLOW : GLASS);
          }
        } else e.quad(b, a, c, y, top, 0, paneOf(r + 2, r % 3), GLASS);
        e.quad(b, a, c, top - .14, top, .045, 0x90a1a7);
        e.quad(d, a, c, (y + top) / 2 - .04, (y + top) / 2 + .04, .05, 0x465e68);
      }
    }
    for (let i = 1; i < 25; i++) {
      const u = i * 2 * D / 25;
      e.quad(b, u - .046, u + .046, Math.abs(u - D) < V ? TOP : G, H, .07, 0x98adb4);
    }
    // The tower's glazed outer stair bays show a fine lattice behind the panes.
    for (const a of [0, D + V]) for (let i = 0; i < 15; i++) {
      const y = rows[i], top = rows[i + 1], u = a + .5, v = a + wing - .5;
      const [p, q] = i % 2 ? [u, v] : [v, u];
      d.pushQuad(0, e.p(p, y, .025), e.p(q, top - .28, .025), e.p(q, top - .14, .025),
        e.p(p, y + .14, .025), 0x728e9a, [s, 0, 0]);
    }
  }
  // White roof ring with parapets on both edges and a few small hatches.
  for (const [x0, x1, z0, z1] of [[-W, W, SZ, D], [-W, W, -D, -SZ], [-W, -SX, -SZ, SZ], [SX, W, -SZ, SZ]]) slab(b, [[x0, z0], [x1, z0], [x1, z1], [x0, z1]], H - .05, 0xd3d6cf);
  const ring = (a, c, t, h) => { for (const f of [-1, 1]) { addBox(b, -a, a, H - .5, H + h, Math.min(f * c, f * (c - t)), Math.max(f * c, f * (c - t)), 0xe6e7e2, 0, { bottom: true }); addBox(b, Math.min(f * a, f * (a - t)), Math.max(f * a, f * (a - t)), H - .5, H + h, -c + Math.abs(t), c - Math.abs(t), 0xe6e7e2, 0, { bottom: true }); } };
  ring(W + .25, D + .25, .55, .7); ring(SX + .4, SZ + .4, .4, .55);
  for (const [x, z] of [[-13, -14.6], [-13, 13.4], [12, -13.4], [12, 13.8], [12.4, -2]]) addBox(b, x - 1.1, x + 1.1, H - .05, H + .5, z - .45, z + .45, 0x7e8684);
  // Podium on the mapped square, with steps on the two open sides.
  addBox(b, -23.4, 23.4, -4, G, -23.4, 23.4, 0xb5b0a5);
  for (const f of [1, -1]) for (let i = 1; i < 8; i++) addBox(b, ...(f > 0 ? [23.4, 23.4 + i * .38] : [-23.4 - i * .38, -23.4]), -4, G - i * .16, -9, 9, i % 2 ? 0xaaa59a : 0xb7b2a7);
  for (let i = -4; i <= 4; i++) { addBox(d, i * 5 - .04, i * 5 + .04, G, G + .012, -23.4, -D, 0x918c82); addBox(d, i * 5 - .04, i * 5 + .04, G, G + .012, D, 23.4, 0x918c82); }
  for (const k of [-20, -15, 15, 20]) for (const [x0, x1, z0, z1] of [[-23.4, 23.4, k - .04, k + .04]]) addBox(d, x0, x1, G, G + .012, z0, z1, 0x918c82);
  // Estimated vestibules at the existing four portals. Keep the centre
  // clear and the paired leaves legible even without close-up details.
  for (const s of [-1, 1]) for (const f of [-1, 1]) {
    const e = edge([-2.2 + s * 14.6, f * D], [2.2 + s * 14.6, f * D], -f);
    e.bar(b, 0, 4.4, 3.33, 3.6, 0, 2.2, 0xc4cccd);
    e.quad(b, 0, 4.4, 3.34, 3.45, 2.21, 0x455762);
    e.quad(b, .14, 4.26, G, 3.33, .17, 0x243b48);
    for (let i = 0; i < 4; i++) {
      const x = .24 + i;
      e.quad(b, x, x + .92, G + .1, 2.68, .215, i === 0 || i === 3 ? 0x466573 : 0x617d84, GLASS);
      e.quad(b, x, x + .92, 2.78, 3.22, .215, 0xd5c3a0, GLOW);
      e.quad(d, x, x + .92, 1.33, 1.4, .232, 0xb0c1be);
      e.bar(d, x - .06, x, G, 3.31, .17, .26, 0x8f9b9e);
    }
    for (const x of [.18, 4.22]) {
      e.bar(b, x - .07, x + .07, G, 3.33, 1.83, 1.97, 0xa7b1b2);
      e.quad(d, x - .07, x + .07, G, G + .23, 1.99, 0x546169);
    }
    for (const x of [2.04, 2.36]) e.bar(d, x - .025, x + .025, .94, 1.86, .22, .32, 0xe2e4df);
    for (const z of [.58, 1.78]) {
      e.bar(d, .36, 4.04, 3.29, 3.33, z, z + .08, 0xffdda1, GLOW);
    }
  }
  for (const s of [-1, 1]) for (const z of [-14, 0, 14]) {
    block(d, s * 10.6, G, z, .22, .75, .22, 0x6e7272);
    addBox(d, s * 10.6 - .12, s * 10.6 + .12, G + .75, G + .85, z - .12, z + .12, 0xf4e2b8, GLOW);
    block(d, s * 10.6, G + .85, z, .26, .035, .26, 0x455762);
  }
  return L;
}
