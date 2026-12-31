// The mall uses the surveyed block as its exclusion. Only the glass
// corners facing the promenade are rounded back inside that envelope.
import { CatmullRomCurve3, Vector3 } from 'three';
import { PNG } from 'pngjs';
import { createLeveled, edge, slab, addBox, tube, GLOW } from '../leveled-kit.mjs';

const DECK = 18, STEEL = 0xbac5be, SHADOW = 0x344753, GLASS = 0x427181;
const warm = 0, amber = 1, cool = 2, teal = 4, blue = 5, lilac = 6, coral = 7;

// Shop glass, pool caustics and coloured trims share a pair of 256 x 128
// maps. The lit interior stops at the sill, frames, columns and counters.
const palette = [[238, 202, 154], [229, 159, 101], [168, 205, 226], [35, 138, 131],
  [39, 143, 160], [42, 84, 196], [83, 66, 168], [193, 93, 84]];
function lights(doc) {
  const day = new PNG({ width: 256, height: 128 }), night = new PNG({ width: 256, height: 128 });
  const paint = (x, y, color, emission) => {
    const j = (y * 256 + x) * 4;
    day.data.set([...color, 255], j);
    night.data.set([...emission.map(v => Math.min(255, v)), 255], j);
  };
  for (let y = 0; y < 16; y++) for (let x = 0; x < 256; x++)
    paint(x, y, [255, 255, 255], palette[x >> 5]);

  for (let shop = 0; shop < 6; shop++) {
    const colour = palette[shop % 3];
    for (let x = 0; x < 42; x++) for (let v = 0; v < 64; v++) {
      const u = x / 42, y = v / 64;
      const beam = v === 14 || v === 15 || v > 59 || v < 2 || x === 20;
      const pillar = Math.abs(x - (shop * 11 % 27 + 5)) < 2;
      const shelf = v > 35 && v < 52 && (x + shop * 3) % 24 < 18;
      const spot = Math.hypot((u * 3 + shop % 2 / 3) % 1 - .5, (y - .19) * 3);
      const light = shop < 3 ? .88 : shop === 3 ? .39 : .025;
      const room = (y < .22 ? .58 : y < .54 ? .4 : .24) + Math.max(0, 1 - spot * 3.6);
      const value = beam ? .01 : pillar ? .11 : shelf ? (v === 36 ? .57 : .08) : room;
      const sheen = Math.max(0, .39 - Math.abs(u - .42 + .53 * y)) * 52;
      const a = 29 * value + sheen + 12 * Math.sin((u + shop) * 2.7);
      paint(42 * shop + x, v + 16, [44 + a, 79 + a, 93 + a], colour.map(k => k * light * value));
    }
  }

  for (let v = 0; v < 48; v++) for (let x = 0; x < 256; x++) {
    const foam = Math.sin(.57 * x + Math.cos(v * .58)) + Math.cos(.88 * v + .29 * x);
    const caustic = 6 * foam + 21 * (v / 48);
    const lamp = Math.exp(-(((x % 24 - 12) / 6.8) ** 2 + ((v - 39) / 16) ** 2));
    paint(x, 80 + v, [81 + caustic, 171 + caustic, 176 + caustic],
      [12 + lamp * 143, 75 + caustic + lamp * 100, 92 + 5 * foam + lamp * 19]);
  }
  const tex = img => doc.createTexture().setMimeType('image/png').setImage(PNG.sync.write(img, { colorType: 2 }));
  doc.getRoot().listMaterials().find(m => m.getName().endsWith('_glow'))
    .setBaseColorTexture(tex(day)).setEmissiveTexture(tex(night));
}

function panel(k, points, tint, lamp) {
  if (lamp == null) return k.pushQuad(0, ...points, tint);
  if (!k.pushQuad(GLOW, ...points, tint)) throw Error('Empty lit panel');
  const uv = k.buckets[GLOW].uv ??= [];
  const u = Array.isArray(lamp) ? 0 : (lamp + .5) * 32;
  const [x, y, w, h] = Array.isArray(lamp) ? lamp : [u, 8, u, 8];
  uv.push(x / 256, h / 128, x / 256, y / 128, w / 256, y / 128, w / 256, h / 128);
}

function curve(plan) {
  const ring = [];
  for (const [i, a] of plan.entries()) {
    const radius = ({ 0: 12, 11: 4, 12: 19, 13: 22, 14: 21 })[i];
    if (!radius) { ring.push(a); continue; }
    const trim = n => {
      const b = plan[(i + n + plan.length) % plan.length];
      const t = Math.min(.46, radius / Math.hypot(b[0] - a[0], b[1] - a[1]));
      return b.map((v, j) => a[j] + (v - a[j]) * t);
    };
    const u = trim(-1), v = trim(1), count = Math.ceil(radius / 3.4);
    for (let j = 0; j <= count; j++) {
      const t = j / count;
      ring.push(a.map((x, k) => +(u[k] * (1 - t) ** 2 + 2 * x * t * (1 - t) + v[k] * t * t).toFixed(2)));
    }
  }
  return ring;
}

function promenade({ b, d }, ring) {
  // Offsets use the angle bisector so that the fascia and canopy turn
  // the corner without a gap. The back keeps its mapped angular profile.
  const sides = ring.map((p, i) => edge(p, ring[(i + 1) % ring.length]));
  const joint = i => {
    const a = sides[i], z = sides[(i + sides.length - 1) % sides.length];
    const k = Math.max(.7, 1 + a.dx * z.dx + a.dz * z.dz);
    return [(a.dz + z.dz) / k, -(a.dx + z.dx) / k];
  };
  let seq = 0;
  for (const [i, { len: width, p: flat, dx, dz }] of sides.entries()) {
    const a = joint(i), z = joint((i + 1) % ring.length);
    const p = (s, y, r) => {
      const [x, , v] = flat(s, y), t = s / width;
      return [x + r * (a[0] + t * (z[0] - a[0])), y, v + r * (a[1] + t * (z[1] - a[1]))];
    };
    const face = (k, x, u, y, h, r, c, lamp) => panel(k, [p(x, y, r), p(x, h, r), p(u, h, r), p(u, y, r)], c, lamp);
    const strip = (k, y, h, r, c, lamp) => face(k, 0, width, y, h, r, c, lamp);
    const over = (y, u, v, tint) => b.pushQuad(0, p(0, y, u), p(width, y, u), p(width, y, v), p(0, y, v), tint);
    const show = dx < -.42 || dz < -.72;
    const corner = show && ring[i][0] < -25 && ring[i][1] > 18;
    const bays = Math.max(1, Math.round(width / (show ? 4.4 : 6.7))), span = width / bays;
    strip(b, -12, DECK, 0, SHADOW);
    for (const y of [5.1, 11.5, 17.3]) {
      const r = show ? (y === 5.1 ? 2.84 : 1.21) : .29;
      over(y, 0, r, 0x59676a);
      strip(b, y, y + .69, r, y === 5.1 ? 0xd5d1bf : STEEL);
      over(y + .69, r, 0, 0xaab5b2);
      if (show) strip(b, y + .06, y + .18, r + .045, 0xcdc6b6, y === 5.1 ? warm : cool);
    }
    for (let j = 0; j < bays; j++, seq++) {
      const x = span * j, u = x + span, mid = x + span / 2;
      // On the promenade the pavement sits 1.8 to 4.3 m below the
      // anchor, depending on the availability of the beach tiles.
      // Tall continuous glass on the rising service sides. Doors and
      // projecting awnings only on the accessible seafront return.
      const [east, , south] = flat(mid, 0);
      const sill = -3.1 + Math.max(0, .025 * (east + 32), .039 * (68 - south));
      const bottom = east < -60 ? -4.83 : -3.72;
      for (let f = 0; f < 3; f++) {
        const y = [bottom, 5.84, 12.25][f], h = [5.1, 11.5, 17.3][f];
        const lit = (seq * 7 + f * 11) % 17 < (show ? [9, 6, 3][f] : 3);
        const pane = lit ? (seq % 3 === 0 ? cool : seq % 5 === 0 ? amber : warm) : 3 + (seq + f) % 3;
        face(b, x + .08, u - .08, y, h, .1, 0xffffff, [pane * 42 + 1, 17, pane * 42 + 41, 79]);
        if (show) face(d, x, u, h - 1.06, h - .91, .21, 0x738d92);
      }
      // A single mullion continues behind all three projecting eaves.
      if (show) face(d, x + span * .49, x + span * .51, bottom, 17.3, .23, SHADOW);
      face(b, x, x + .145, bottom, DECK, .25, STEEL);
      if (show && south > 16 && east < 30 && seq % 3 === 1 && span > 3.1) {
        face(b, mid - 1.35, mid + 1.35, bottom, sill + 3.4, .28, 0xadbfc3, [1, 25, 41, 77]);
        for (const s of [mid - 1.35, mid, mid + 1.35]) {
          face(d, s - .055, s + .055, bottom, sill + 3.4, .52, STEEL);
          d.pushQuad(0, p(s, bottom, .25), p(s, sill + 3.4, .25), p(s, sill + 3.4, .52), p(s, bottom, .52), SHADOW);
        }
        for (const s of [mid - .21, mid + .21]) face(d, s - .042, s + .042, bottom + 1.21, sill + 1.58, .49, 0xebd8b9);
        face(d, mid - 1.45, mid + 1.45, sill + 3.32, sill + 3.59, .52, STEEL);
        const eave = sill + 3.65;
        b.pushQuad(0, p(x, eave, .2), p(u, eave, .2), p(u, eave, 1.7), p(x, eave, 1.7), 0x887360);
        face(b, x, u, eave, eave + .22, 1.7, 0xb7a084);
        face(d, x + .38, u - .38, eave, eave + .08, 1.76, 0xe5dcc7, warm);
      }
      if (corner) {
        const color = [blue, blue, lilac, coral, lilac, blue, teal, teal][seq % 8];
        face(b, x, u, 12.2, 14.03, .69, [0x2b7aa0, 0x275299, 0x685596, 0xa85242][color - teal], color);
        face(d, x, u, 12.57, 12.89, .72, 0xaac8db, cool);
      }
    }
    // Parapet, fine posts and railing behind the screen.
    strip(b, DECK, DECK + .42, 0, 0x75888c);
    strip(b, DECK + 1.05, DECK + 1.16, 0, STEEL);
    for (let j = 0; j < bays; j++) face(d, j * span, j * span + .09, DECK, DECK + 1.16, 0, SHADOW);
  }
}

function palm(b, d, x, z, y, height) {
  const h = y + height;
  tube(b, [[x, y, z], [x + .25, h, z]], .14, 0x765032, { sides: 5 });
  for (let j = 0; j < 9; j++) {
    const a = j * 2.4 + x, c = Math.cos(a), v = Math.sin(a);
    const tip = [x + .25 + c * 2.1, h - .45 + j * .11, z + v * 2.1];
    const leaf = t => [x + .25 + c + t * v, h + .24 + j * .085, z + v - t * c];
    d.pushQuad(0, [x + .25, h, z], leaf(.31), tip, leaf(-.31), j % 2 ? 0x486c45 : 0x597c45);
  }
}

// The outdoor course rejoins the indoor one under the western canopy.
// The operator gives a 240 m centreline, 3 m width and a 320 m2 splash
// pool. Fit the route to the gap between the wings and keep the paving
// flush with the walkable roof. This is scenery, without ride logic.
function court({ b, d }) {
  const points = [[-73, 7], [-68, 3], [-62, 8], [-54, 12], [-21, 12], [-12, 22],
    [-9, 37], [-1, 47], [15, 51], [20, 56], [14, 61], [-1, 61], [-26, 54],
    [-42, 55], [-64, 47], [-73, 34]];
  const course = new CatmullRomCurve3(points.map(([x, z]) => new Vector3(x, 0, z)), true);
  const n = 4 * points.length, path = course.getPoints(n);
  const scale = 240 / path.slice(1).reduce((sum, p, i) => sum + p.distanceTo(path[i]), 0);
  const bank = (i, w, y = .04) => {
    const { x, z } = path[i];
    const t = course.getTangent(i / n);
    return [-29 + (x + 29) * scale + w * t.z, DECK + y, 28 + (z - 28) * scale - w * t.x];
  };
  for (let i = 0; i < n; i++) {
    const u = i % 8 * 31 + 3;
    panel(b, [bank(i, -1.5), bank(i, 1.5), bank(i + 1, 1.5), bank(i + 1, -1.5)],
      0xceffe6, [u, 87, u + 31, 122]);
    for (const sign of [-1, 1]) {
      const rim = (j, w) => bank(j, w * sign, .09);
      panel(d, [rim(i, 1.48), rim(i, 1.97), rim(i + 1, 1.97), rim(i + 1, 1.48)],
        sign > 0 ? 0xebe3d0 : 0x958873, i % 5 ? null : warm);
    }
  }

  // Low footbridges, wood surrounds, poolside shade and planted islands.
  // All the crossings stay flush with the main deck collision surface.
  for (const [x, z, turn] of [[-51.8, 14, 0], [-31, 52, 0], [-10, 30, 1], [9, 58, 0]]) {
    const at = (s, u, y) => [x + (turn ? u : s), DECK + y, z + (turn ? s : u)];
    panel(b, [at(-1.76, -4, .13), at(-1.76, 4, .13), at(1.76, 4, .13), at(1.76, -4, .13)], 0x9f7751);
    for (const side of [-1, 1]) {
      const s = side * 1.78;
      panel(d, [at(s, -3.7, 1.04), at(s, -3.7, 1.13), at(s, 3.7, 1.13), at(s, 3.7, 1.04)], 0xf4c786, amber);
      for (const v of [-3.62, 0, 3.62])
        panel(d, [at(s, v, .13), at(s, v, 1.06), at(s, v + .09, 1.06), at(s, v + .09, .13)], 0x8c613b);
    }
  }
  for (const [x, z, h] of [[-56.8, 19.4, 4], [-63, 33, 4.4], [-57, 39, 4.1], [-34, 18, 3.8],
    [-21, 20, 4.3], [-15.6, 36.3, 4], [-17, 42, 3.7], [-40, 45.6, 3.86]]) {
    palm(b, d, x, z, DECK, h);
    const point = (i, r, y) => [x + r * Math.sin(i * Math.PI / 3), DECK + y, z + r * Math.cos(i * Math.PI / 3)];
    for (let j = 0; j < 6; j++) {
      d.pushTri(0, point(j, 2.44, .07), point(j + 1, 2.44, .07), point(j, 0, .6), j % 2 ? 0x526439 : 0x717e46);
    }
  }
  // The western edge includes an indoor section behind a glass screen.
  for (const [x, z, w, depth] of [[-68, 8, 8, 11], [-47, 4, 13, 6], [12, 41, 13, 5]]) {
    const y = DECK + 4.36;
    addBox(b, x - w, x + w, y, y + .34, z - depth, z + depth, 0xe0ded6);
    for (let j = -w; j < w; j += 4) {
      const u = x + j, v = Math.min(u + 4, x + w);
      const p = (s, h, offset = 0) => [s, DECK + h, z + depth - .3 + offset];
      if (x === -68 && Math.abs(j + 2) < 4) continue;
      const o = j % 3 ? 1 : 3;
      panel(d, [p(u, .14), p(u, 4.35), p(v, 4.35), p(v, .14)], 0xbad4d9,
        [o * 42 + 1, 18, o * 42 + 41, 78]);
      panel(b, [p(u, 0, .07), p(u, 4.36, .07), p(u + .15, 4.36, .07), p(u + .15, 0, .07)], STEEL);
      panel(d, [p(u, 3.58, .05), p(u, 3.69, .05), p(v, 3.69, .05), p(v, 3.58, .05)], 0xc9e1da, cool);
    }
    for (const side of [-1, 1]) {
      const p = (v, h) => [x + side * (w - .14), DECK + h, z + v];
      // A walkway through the west wing leaves the watercourse open.
      const start = x === -68 && side > 0 ? 7.2 : -depth;
      panel(b, [p(start, 0), p(start, 4.36), p(depth, 4.36), p(depth, 0)], 0x3f626e);
      panel(d, [p(start, 4.35), p(start, 4.46), p(depth, 4.46), p(depth, 4.35)], STEEL);
    }
  }

  // Shallow play basin and low orange flume beside the taller white one.
  const basin = (i, k, y) => [-29 + 11.1 * k * Math.sin(i * Math.PI / 10),
    DECK + y, 32 + 9.33 * k * Math.cos(i * Math.PI / 10)];
  for (let i = 0; i < 20; i++) {
    panel(b, [basin(i, 1, .06), basin(i, 1.06, .07), basin(i + 1, 1.06, .07), basin(i + 1, 1, .06)], 0xe3ccaa);
    const points = [basin(0, 0, .06), basin(i, 1, .06), basin(i + 1, 1, .06)];
    if (b.pushTri(GLOW, ...points, 0xfff9eb)) {
      for (const [x, , z] of points) b.buckets[GLOW].uv.push((126 + (x + 29) * 10) / 256, (104 + (z - 32) * 2.28) / 128);
    }
  }
  const drop = [[-43, 6, 31], [-44, 5.9, 24], [-47, 5.3, 21], [-53, 4.9, 22], [-56, 4.5, 27],
    [-55, 3.9, 32], [-52, 3.5, 36], [-48, 2.9, 38], [-42, 2.2, 38], [-36, 1.3, 35], [-32, .81, 34]];
  tube(b, drop.map(([x, y, z]) => [x, DECK + y, z]), .63, 0xed771c, { sides: 6 });
  for (const i of [1, 4, 7, 9]) {
    const [x, y, z] = drop[i];
    tube(b, [[x, DECK, z], [x, DECK + y, z]], .19, 0xcb6927, { sides: 4 });
  }
  // Shade over the launch platform, open landings and a stepped run.
  addBox(b, -45, -41, DECK + 4.94, DECK + 5.42, 29, 33, 0xe8dfce);
  for (const x of [-44.8, -41.2]) for (const z of [29.2, 32.8])
    tube(b, [[x, DECK, z], [x, DECK + 8, z]], .15, STEEL, { sides: 4 });
  addBox(b, -45.5, -40.5, DECK + 7.9, DECK + 8.11, 28.5, 33.5, 0xf4e8cc);
  for (const z of [29, 33]) {
    const p = (x, y) => [x, DECK + y, z];
    panel(d, [p(-45, 6.37), p(-45, 6.5), p(-41, 6.5), p(-41, 6.37)], 0xfbddb2, warm);
    for (const x of [-44, -43, -42])
      panel(d, [p(x, 5.42), p(x, 6.45), p(x + .08, 6.45), p(x + .08, 5.42)], STEEL);
  }
  for (const x of [-42.8, -41.3]) {
    d.pushQuad(0, [x, DECK, 29], [x, DECK + 5.42, 29], [x, DECK + .2, 21], [x, DECK, 21], 0xb09a7d);
    tube(d, [[x, DECK + 6.42, 29], [x, DECK + 1.1, 21]], .07, STEEL, { sides: 4 });
  }
  for (let j = 0; j < 24; j++) {
    const y = DECK + 5.42 * (1 - j / 24), z = 29 - j / 3;
    d.pushQuad(0, [-41.3, y, z], [-41.3, y, z - 1 / 3], [-42.8, y, z - 1 / 3], [-42.8, y, z], 0xe7dbc3);
  }
}

// Club-D Oasis lists a 60 x 8.5 m infinity pool in the facility table
// and a 55 m slide. Use the measured run for the pool centreline. The
// curvature, slide route, shade count and local deck levels are estimates.
function terrace({ b, d }, coll) {
  const radius = 76, len = 60, top = DECK + .59;
  const arc = (s, r) => {
    const a = s / radius - .1;
    return [-2 + (radius + r) * Math.sin(a), 5 + (radius + r) * Math.cos(a)];
  };
  const p = (s, r, h) => { const [x, z] = arc(s, r); return [x, h, z]; };
  const band = (k, lo, hi, a, z, h, y, c, light) => panel(k, [p(lo, a, h), p(lo, z, y), p(hi, z, y), p(hi, a, h)], c, light);
  const line = (a, n = 16) => Array.from({ length: n + 1 }, (_, i) => arc((i / n - .5) * len, a).map(v => +v.toFixed(3)));
  for (const [a, z] of [[-13, -4.25], [-4.25, 4.7]]) {
    const rim = [...line(a), ...line(z).reverse()];
    coll.push({ pts: rim, h: top });
    for (const [i, u] of rim.entries()) {
      const e = edge(u, rim[(i + 1) % rim.length]);
      e.quad(b, 0, e.len, DECK, top, 0, 0xcdc1aa);
    }
  }
  for (let i = 0; i < 16; i++) {
    const s = (i / 16 - .5) * len, u = s + len / 16;
    band(b, s, u, -13, -4.25, top, top, i % 2 ? 0xb68961 : 0xb98b63);
    band(b, s, u, -4.25, 4.25, top, top, 0xffffff, [1 + i * 15.875, 81, 1 + (i + 1) * 15.875, 127]);
    band(b, s, u, 4.25, 4.7, top, top, 0xe4dac7);
    band(d, s, u, -4.25, -3.89, top + .03, top + .03, 0xede7cc, warm);
    if (i < 3 || i > 12) continue;
    // White chaise longues with the canvas sloping back toward the palms.
    band(d, s + .32, u - .32, -6.8, -5.2, top + .72, top + .23, 0xece7d9);
    band(d, s + .32, u - .32, -5.2, -3.8, top + .23, top + .29, 0xf6f3e8);
    for (const q of [s + .37, u - .37]) band(d, q, q + .17, -5.75, -5.75, top, top + .42, 0x8b745e);
    const s0 = s + .06;
    band(d, s0, s0 + .11, -6.7, -6.7, top, top + 3.34, 0xe3ddd1);
    d.pushTri(0, p(s0, -6.7, top + 3.34), p(u, -6.3, top + 1.52), p(s0, -3.75, top + 1.04), 0xf2e3c4);
  }
  const path = [];
  for (let i = 0; i <= 24; i++) {
    const t = i / 24;
    // A 55 m fall line clears the roofs of the five cabanas.
    const r = -10.45 - 5.7 * Math.sin(t * Math.PI) + 3.53 * (Math.cos(t * 4 * Math.PI) - 1);
    path.push(p(-28 + t * 54, r, top + 5.8 - 4.8 * t));
    if ([0, 4, 8, 12, 16, 21, 24].includes(i)) {
      const [x, y, z] = path.at(-1);
      tube(b, [[x, DECK, z], [x, y, z]], .18, STEEL, { sides: 4 });
    }
  }
  tube(b, path, .8, 0xeeeadd, { sides: 8 });
  for (let i = 0; i < 24; i += 3) {
    const a = path[i], v = path[i + 1];
    tube(d, [a, a.map((c, j) => c + (v[j] - c) * .1)], .833, 0xc89253, { sides: 8 });
  }
  // Landing trough, stair flight and the shaded bays behind the water.
  for (const [s, y] of [[-28, 5], [26, .2]]) {
    band(b, s - 2, s + 2, -12.4, -8.6, top + y, top + y, 0x69adac);
    for (const r of [-12.4, -8.6]) band(b, s - 2, s + 2, r, r, top, top + y + .48, STEEL);
    for (const end of [s - 2, s + 2]) b.pushQuad(0, p(end, -12.4, top), p(end, -8.6, top),
      p(end, -8.6, top + y + .48), p(end, -12.4, top + y + .48), 0xc5bdab);
  }
  for (let i = 0; i < 26; i++) {
    const h = top + (i + 1) * 5 / 26, end = -18 - i * 8 / 26;
    band(d, end - 8 / 26, end, -12.44, -10.61, h, h, 0xe2d7c8);
  }
  for (const r of [-12.44, -10.61]) {
    b.pushQuad(0, p(-26, r, top), p(-18, r, top), p(-18, r, top + .35), p(-26, r, top + 5.1), 0x9a8c81);
    tube(d, [p(-26, r, top + 6), p(-18, r, top + 1.1)], .07, STEEL, { sides: 4 });
  }
  for (const s of [-12, -4, 4, 12, 20]) {
    const roof = top + 2.48;
    band(b, s - 2.55, s + 2.55, -11, -7, roof, roof, 0xd5b998);
    band(d, s - 2.55, s + 2.55, -10.9, -10.9, top, roof, 0x916a4b);
    band(d, s - 2.55, s + 2.55, -7, -7, roof - .12, roof, 0xe8d2aa, amber);
    for (const q of [s - 2.42, s + 2.42]) band(b, q, q + .14, -7.15, -7.15, top, roof, 0xaf865a);
    const [x, z] = arc(s - 3.2, -8.16);
    palm(b, d, x, z, top, 3.56);
    band(d, s - 2.27, s + 2.27, -10.45, -8.2, top + .24, top + .24, 0xfae6c6);
    for (const q of [s - 2.39, s + 1.27])
      band(d, q, q + 1.12, -7.2, -7.2, top, roof, 0xeadfcb);
    panel(d, [p(s - 2.48, -7.27, top + .75), p(s - 2.48, -7.27, roof - .31),
      p(s - 2.31, -7.27, roof - .31), p(s - 2.31, -7.27, top + .75)], 0xffebc9, warm);
  }
}

export function podium({ plan }) {
  const L = createLeveled({ flat: true, matte: { rough: .47, metal: .18 }, emissive: [1, 1, 1] });
  const { b, d } = L, ring = curve(plan), coll = [{ pts: ring, h: DECK }];
  slab(b, ring, DECK, 0xc3bbae);
  promenade(L, ring);
  // Stagger the upper volumes and sweep the corners back toward the
  // pool. One outline supplies both the roof to stand on and the glazing.
  for (const [x, z, w, depth, h, floors] of [[-53, -31, 16, 19, 43, 6], [-41, -8, 17, 15, 35, 4], [13, 31, 16, 13, 29, 3]]) {
    const corners = [];
    for (let i = 0; i < 4; i++) for (let j = 0; j <= 2; j++) {
      const a = Math.PI / 2 * (i + j / 2), r = i < 2 ? 9 : 5;
      corners.push([+(x + (i === 0 || i === 3 ? 1 : -1) * (w - r) + r * Math.cos(a)).toFixed(2),
        +(z + (i < 2 ? 1 : -1) * (depth - r) + r * Math.sin(a)).toFixed(2)]);
    }
    coll.push({ pts: corners, h });
    slab(b, corners, h, 0x6f8386);
    for (const [i, u] of corners.entries()) {
      const { p, len, quad } = edge(u, corners[(i + 1) % corners.length]);
      quad(b, 0, len, DECK, h, 0, GLASS);
      for (let f = 0; f < floors; f++) {
        const pitch = (h - DECK) / floors, y = DECK + f * pitch;
        quad(b, 0, len, y, y + .53, .23, STEEL);
        const slot = (i + f * 5 + floors) % 6;
        panel(d, [p(.08, y + .54, .13), p(.08, y + pitch, .13),
          p(len - .08, y + pitch, .13), p(len - .08, y + .54, .13)], 0xb6cfd7,
          [slot * 42 + 1, 18, slot * 42 + 41, 78]);
      }
      const n = Math.ceil(len / 2.6);
      for (let j = 0; j < n; j++) quad(d, j * len / n, j * len / n + .12, DECK, h, .25, SHADOW);
      quad(b, 0, len, h - .4, h + .16, 0, STEEL);
    }
    for (let j = -2; j <= 2; j++) {
      addBox(b, x + j * 3 - 1, x + j * 3 + 1, h, h + .56, z - 3, z + 3, 0x879394);
      for (let i = -2; i <= 2; i += 2) {
        const q = x + j * 3, v = z + i;
        d.pushQuad(0, [q - .8, h + .62, v - .71], [q - .8, h + .62, v + .71],
          [q + .8, h + .62, v + .71], [q + .8, h + .62, v - .71], SHADOW);
      }
    }
  }
  terrace(L, coll);
  court(L);
  return { L, coll, finish: lights };
}
