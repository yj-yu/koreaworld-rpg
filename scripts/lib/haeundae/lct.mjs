// Haeundae LCT Landmark Tower. The beach-facing curtain wall sweeps
// between the wing tips, above the footprint in KR 386,534 (OSM, ODbL).
import { createLeveled, edge, slab, tube, addBox, GLASS, GLOW } from '../leveled-kit.mjs';
import { curtainWall } from './lct-glass.mjs';

export const LCT_PLAN = [[-23.9, -34.7], [-6.3, -42.3], [3.3, -31.5], [7.7, -14.8], [34.5, -23.4], [44.9, -7.3], [16.6, 10.9], [8.3, 39.8], [-5.6, 40.8], [-7.2, 32.7], [-16.8, 33.5], [-26.3, 24.8], [-13.5, -5.8], [-15.6, -20.9]];
const INK = 0x223749, DEEP = 0x314b5d, SILVER = 0xb4c5cd, FRAME = 0x788e9c;
const TOP = 411.6, BASE = 10.8, DECK = 399, FLOORS = 98, STEP = (DECK - BASE) / FLOORS;
const floor = n => BASE + STEP * (n - 3);
const REFUGE = [[20, 22], [48, 50], [76, 77], [95, 98]];

// A quadratic through the centre return. The two outer ends and the
// midpoint come from the plan, the radii between them are estimates.
function sweep(from, mid, to, count) {
  const a = LCT_PLAN[from], c = LCT_PLAN[to];
  return Array.from({ length: count + 1 }, (_, i) => {
    const t = i / count;
    return a.map((v, k) => v * (1 - t) + c[k] * t + (mid[k] - (v + c[k]) / 2) * 4 * t * (1 - t));
  });
}

const rect = (p, x, u, y, h, r = 0) => [p(x, y, r), p(x, h, r), p(u, h, r), p(u, y, r)];
// Smooth only the continuous glazing. The fins, rails and reveals keep
// hard normals. Offset edges meet at the shared radial line of each bay.
function arcEdge(points, i) {
  const normal = j => {
    const { dx, dz } = edge(points[Math.max(0, j - 1)], points[Math.min(points.length - 1, j + 1)]);
    return [dz, 0, -dx];
  };
  const a = normal(i), b = normal(i + 1), { len, p: flat } = edge(points[i], points[i + 1]);
  const p = (s, y, r = 0) => flat(s, y).map((v, k) => v + r * (a[k] + (b[k] - a[k]) * s / len));
  const smooth = (k, m) => {
    const { norm } = k.buckets[m];
    norm.splice(norm.length - 12, 12, ...a, ...a, ...b, ...b);
  };
  return { p, len, smooth };
}

function arcade({ b, d }, points, side, skin) {
  const n = points.length - 1, start = side === 'east' ? 7 : side === 'north' ? 0 : 3;
  const cut = side === 'north' ? 3 : side === 'west' ? n - 3 : -1;
  for (let i = 0; i < n; i++) {
    const { p, len: w, smooth } = arcEdge(points, i);
    const short = side === 'north' ? i < cut : side === 'west' && i >= cut;
    const limit = short ? 79 : 101, top = floor(limit);
    const face = (k, y, h, r, color, slot = 0) => k.pushQuad(slot, ...rect(p, 0, w, y, h, r), color);
    const shelf = (k, y, a, z, tint) => k.pushQuad(0, p(0, y, a), p(w, y, a), p(w, y, z), p(0, y, z), tint);
    // The glass above the hotel carries the reflected sky through each
    // floor. Room lights stop at the mechanical and observation storeys.
    const balcony = side !== 'north';
    const lo = balcony ? 8 : 3;
    const left = start + i * 24 / n, right = start + (i + 1) * 24 / n;
    const glaze = (f, end, tint, r) => {
      skin.glass(b, rect(p, 0, w, floor(f), floor(end), r), tint, left, right, f - 3, end - 3);
      smooth(b, GLOW);
    };
    if (balcony) glaze(3, 8, 0xaccbd3, 0);
    glaze(lo, limit, 0xf6fcff, 0);
    if (balcony) {
      // Outboard hotel balconies, floors 8 through 19. A clear return
      // between the rail and the recessed windows, even from below.
      for (let f = 8; f < 20; f++) {
        const y = floor(f);
        face(b, y - .14, y + .29, 1.48, SILVER);
        shelf(b, y - .14, 0, 1.48, DEEP);
        shelf(d, y + .29, 0, 1.48, FRAME);
        face(b, y + .29, y + 1.26, 1.36, 0x476372, GLASS);
        smooth(b, GLASS);
        face(d, y + 1.25, y + 1.36, 1.45, SILVER);
        d.pushQuad(0, ...rect(p, 0, .12, y + .29, y + 1.36, 1.45), SILVER);
      }
      shelf(b, floor(20), 0, 1.52, FRAME);
    }

    // Keep perforations local to service bays. Long heavy stripes would
    // break the reflection right across the sea face.
    for (const [f, stop] of REFUGE) if (f < limit) {
      const y = floor(f);
      face(b, y, y + .42, .18, FRAME);
      if (i % 6 === 2 || i === n - 2) {
        b.pushQuad(0, ...rect(p, .28, w - .28, y + .52, y + 2.52, .19), INK);
        if (i % 3 === 1) skin.light(b, rect(p, .38, w - .38, y + .7, y + 1.54, .24), 0x69818a, 'cool');
      }
      if (i % 6 === 2 || i === n - 2) {
        for (let h = y + .46; h < floor(stop) - .1; h += .58)
          d.pushQuad(0, ...rect(p, .24, w - .24, h, h + .09, .27), 0x708d9f);
      }
    }
    // Slim paired escape windows visible on the beach elevation.
    if (side === 'west' && (i === 8 || i === 11)) {
      for (let f = 22; f < 95; f++) {
        if (REFUGE.some(([a, z]) => f >= a && f < z)) continue;
        const y = floor(f);
        const pane = rect(p, .83, w - .86, y + .9, y + 1.94, .175);
        if (i === 11 && f % 5) skin.light(b, pane, 0x657b87);
        else b.pushQuad(0, ...pane, 0x364f65);
        d.pushQuad(0, ...rect(p, .78, w - .8, y + .74, y + .91, .34), FRAME);
      }
    }
    if (!short) {
      // A deep sky lobby and three bands of observation windows below
      // the concave parapet. The parapet is lit, without commercial signs.
      for (let f = 98; f <= 100; f++) {
        const y = floor(f);
        face(b, y, y + .4, .25, SILVER);
        if (f === 98 || i % 4 === 1) skin.light(b, rect(p, .18, w - .18, y + .46, y + 1.04, .23), 0x5f8195, 'cool');
      }
    }
    const rim = t => short ? top + 2.4 : TOP - 5.6 * Math.sin(Math.PI * (i + t) / n);
    const a = (dy, r) => p(0, rim(0) + dy, r), z = (dy, r) => p(w, rim(1) + dy, r);
    b.pushQuad(GLASS, p(0, top), a(0, 0), z(0, 0), p(w, top), 0x557588);
    smooth(b, GLASS);
    b.pushQuad(0, a(-.36, .24), a(0, .24), z(0, .24), z(-.36, .24), SILVER);
    if (!short) {
      skin.light(b, [a(-5.3, .08), a(-.45, .08), z(-.45, .08), z(-5.3, .08)], 0x476678, 'crown');
      for (let j = 0; j < 4; j++) {
        const h = -.95 - j * 1.12;
        b.pushQuad(0, a(h - .57, .13), a(h, .13), z(h, .13), z(h - .57, .13), 0x4d7285);
      }
    }
    // Fold the aluminium coping over the top and the return. The bronze
    // fins are separate from the continuously shaded glazing.
    b.pushQuad(0, a(0, .24), z(0, .24), z(0, -.45), a(0, -.45), SILVER);
    b.pushQuad(0, a(0, -.45), z(0, -.45), z(-1, -.45), a(-1, -.45), DEEP);
    for (const x of [0, w / 2]) {
      d.pushQuad(0, ...rect(p, x, x + .11, BASE, top, .16), FRAME);
      d.pushQuad(0, p(x, BASE), p(x, top), p(x, top, .16), p(x, BASE, .16), DEEP);
    }
  }
}

// The three wing ends have different widths. Only the southern tip has
// the deep notch with side returns on the mapped ground plan.
function tip({ b, d }, skin, from, to, limit, lobby) {
  const { len: w, p, quad, bar } = edge(LCT_PLAN[from], LCT_PLAN[to]);
  const deck = floor(limit), top = limit === 79 ? deck + 2.4 : TOP;
  const a = w * .31, z = w - a;
  const corners = (s, t, y, h, r) => rect(p, s, t, y, h, r);
  quad(b, 0, w, BASE, deck, -1.1, INK);
  for (const [i, j, k] of [[0, a, 1], [z, w, 10]]) {
    skin.glass(b, corners(i, j, BASE, deck, 0), 0xc7dce4, k, k + 3, 0, limit - 3);
    quad(b, i, j, deck, top, 0, 0x5e8194, GLASS);
    quad(b, i, j, deck, top, -.73, DEEP);
    b.pushQuad(0, p(i, top, 0), p(j, top, 0), p(j, top, -.73), p(i, top, -.73), SILVER);
    for (const s of [i, j]) {
      b.pushQuad(0, p(s, BASE, -1.1), p(s, deck, -1.1), p(s, top, 0), p(s, BASE, 0), DEEP);
      quad(b, s - .23, s + .23, BASE, top, .21, SILVER);
    }
    for (let n = 1; n < 4; n++) {
      const s = i + (j - i) * n / 4;
      quad(d, s, s + .09, BASE, top, .12, FRAME);
    }
    for (const [lo, hi] of REFUGE) if (lo < limit)
      quad(b, i + .28, j - .28, floor(lo), floor(hi), .15, INK);
  }
  quad(b, w / 2 - .15, w / 2 + .15, BASE, deck, -.5, FRAME);
  for (let f = 3; f < limit; f++) {
    const y = floor(f);
    quad(b, a, z, y, y + .48, .12, SILVER);
    if (lobby) {
      d.pushQuad(0, p(a, y), p(z, y), p(z, y, -1.1), p(a, y, -1.1), FRAME);
      quad(d, a, z, y + 1.21, y + 1.32, .15, SILVER);
    }
    if (f % 13 === 6 || f <= 19 && f % 3 === 1) skin.light(b, corners(a + .2, w / 2 - .2, y + 1.2, y + 3, -.94), 0x70808c);
  }
}

// Keep all entrances at the collision edge. The curves above bear on a
// transfer slab, so the southern recess remains open at street level.
function lobby({ b, d }, skin) {
  for (const [i, a] of LCT_PLAN.entries()) {
    const { p, len: w, quad, bar } = edge(a, LCT_PLAN[(i + 1) % LCT_PLAN.length]);
    const bays = Math.ceil(w / 2.6), span = w / bays;
    quad(b, 0, w, -6, BASE, 0, INK);
    for (let k = 0; k < bays; k++) {
      const s = k * span;
      const panel = rect(p, s + .13, s + span - .13, -.6, 9.3, .09);
      if (k % 4 === 1) skin.light(b, panel, 0x97a8a5);
      else b.pushQuad(GLASS, ...panel, 0x3f687c);
      quad(b, s, s + .14, -2, BASE, .28, SILVER);
      d.pushQuad(0, p(s, -2), p(s, BASE), p(s, BASE, .28), p(s, -2, .28), DEEP);
    }
    for (const h of [3.6, 6.04, 9.1]) quad(b, 0, w, h, h + .21, .31, SILVER);
    bar(b, 0, w, BASE - .56, BASE, 0, .42, FRAME);
    if (i !== 4 && i !== 7 && i !== 10) continue;
    const soffit = 4.9, mid = w / 2;
    bar(b, .4, w - .4, soffit, soffit + .48, 0, 3.72, SILVER);
    for (const s of [1, w - 1]) {
      bar(d, s - .18, s + .18, -1.5, soffit, 3.1, 3.6, FRAME);
      skin.light(d, rect(p, s - .13, s + .13, .9, 4.2, 3.68), 0xebddca);
    }
    for (const s of [mid - 2.72, mid]) {
      skin.light(b, rect(p, s, s + 2.72, -.64, 3.46, .36), 0x778e9a);
      for (const q of [0, 1.32, 2.66]) bar(d, s + q, s + q + .1, -.68, 3.55, .36, .57, SILVER);
      for (const q of [1.08, 1.56]) bar(d, s + q, s + q + .07, .85, 1.98, .57, .74, SILVER);
    }
    for (let j = 1.4; j < w - 1; j += .8)
      d.pushQuad(0, p(j, soffit - .09, .2), p(j + .18, soffit - .09, .2), p(j + .18, soffit - .09, 3.68), p(j, soffit - .09, 3.68), 0x8f795b);
  }
  slab(b, LCT_PLAN, BASE, FRAME);
}

export function lct() {
  const L = createLeveled({ matte: { rough: .42, metal: .25 }, glass: { rough: .24, metal: .33 } });
  const { b, d } = L, skin = curtainWall('hotel', FLOORS);
  const west = sweep(11, LCT_PLAN[12], 0, 16);
  const north = sweep(1, LCT_PLAN[3], 4, 12);
  const east = sweep(5, LCT_PLAN[6], 7, 14);
  lobby(L, skin);
  slab(b, [...north, ...east, ...west], BASE - .06, DEEP, { down: true });
  arcade(L, west, 'west', skin);
  arcade(L, north, 'north', skin);
  arcade(L, east, 'east', skin);
  tip(L, skin, 0, 1, 79, false);
  tip(L, skin, 4, 5, 101, false);
  tip(L, skin, 7, 11, 101, true);

  // The lower north shoulder breaks the west silhouette. Close both the
  // setback and the return behind it so there is no slot from above.
  const ledge = floor(79), A = west.at(-4), B = north[3];
  slab(b, [...west.slice(-4), ...north.slice(0, 4)], ledge, FRAME);
  const cut = edge(A, B);
  skin.glass(b, rect(cut.p, 0, cut.len, ledge, DECK), 0xcad9df, 1, 20, 76);
  const rim = s => TOP - 5.6 * ((1 - s / cut.len) * Math.sin(Math.PI * 3 / 16) + s / cut.len * Math.sin(Math.PI * 3 / 12));
  b.pushQuad(GLASS, cut.p(0, DECK), cut.p(0, rim(0)), cut.p(cut.len, rim(cut.len)), cut.p(cut.len, DECK), 0x516e83);
  b.pushQuad(0, cut.p(0, rim(0)), cut.p(0, rim(0), -.64), cut.p(cut.len, rim(cut.len), -.64), cut.p(cut.len, rim(cut.len)), SILVER);
  for (let k = 1; k < 17; k++) {
    const s = cut.len * k / 17;
    cut.quad(d, s - .08, s + .08, ledge, rim(s), .25, SILVER);
  }
  slab(b, [...north.slice(3), ...east, ...west.slice(0, -3)], DECK, 0x4a5962);
  addBox(b, -6, 7, DECK, DECK + 4.8, -7, 6, 0x63727a);
  for (let k = 0; k < 4; k++) {
    const x = -5 + k * 3;
    addBox(d, x, x + 2.3, DECK + 4.8, DECK + 5.8, -5, 4, FRAME);
    for (const z of [-3.4, -.4, 2.6]) addBox(d, x + .3, x + 2, DECK + 5.8, DECK + 5.95, z - .9, z + .9, INK);
  }
  tube(b, [[-1, DECK + 4.8, -6], [-1, DECK + 7.4, -6], [12, DECK + 9.2, -9]], .33, SILVER, { sides: 6 });
  // Low louvred equipment screens, walkways and davit rails group the
  // plant round the lift core instead of leaving one exposed box.
  for (const [a, z] of [[-14, 17], [7, 25], [24, -7], [0, -16]]) {
    const reach = Math.hypot(a, z), x = a / reach, v = z / reach;
    const bank = (s, t, h) => [s * x - t * v, DECK + h, s * v + t * x];
    for (const t of [-1.96, 1.96]) {
      b.pushQuad(0, bank(4, t, .16), bank(reach, t, .16), bank(reach, t, 1.66), bank(4, t, 1.66), FRAME);
      for (const h of [.5, .86, 1.24]) d.pushQuad(0, bank(4, t * 1.03, h), bank(reach, t * 1.03, h),
        bank(reach, t * 1.03, h + .13), bank(4, t * 1.03, h + .13), INK);
    }
    for (let s = 7.5; s < reach; s += 2.4) {
      const u = s + 1.96;
      b.pushQuad(0, bank(s, -1.98, 1.66), bank(u, -1.98, 1.66), bank(u, 1.98, 1.66), bank(s, 1.98, 1.66), SILVER);
      d.pushQuad(0, bank(s + .26, -1.44, 1.73), bank(u - .26, -1.44, 1.73), bank(u - .26, 1.44, 1.73), bank(s + .26, 1.44, 1.73), DEEP);
    }
  }
  // Obstruction markers sit inside the height envelope.
  for (const [x, z] of [LCT_PLAN[5], LCT_PLAN[11], LCT_PLAN[7]]) {
    const s = edge([x - .34, z], [x + .34, z]);
    skin.light(b, rect(s.p, 0, s.len, TOP - .95, TOP), 0xb65348, 'beacon');
  }
  return { L, coll: [{ pts: LCT_PLAN, h: TOP }], finish: skin.finish };
}
