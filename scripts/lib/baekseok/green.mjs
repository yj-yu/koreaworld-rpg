// Garden between the two shopfronts. The streamed terrain remains the
// walking surface, including in the interval before the building arrives.
// From (-16460,-8430), 10 m spacing, decimetres in X then Z order. The
// DEM and the vector profile agree at every vertex. No water diagonals.
import { paint } from '../leveled-glass.mjs';
import { GLASS, ringArea, mulberry32 } from '../leveled-kit.mjs';
import { position } from './sites.mjs';
import { brass, dark, iron } from './facade.mjs';

export const ground = [
  [137,139,140,141,141,142,142,142,142],
  [137,139,140,141,141,141,141,141,141],
  [136,137,139,139,139,139,139,139,139],
  [135,136,137,138,138,138,138,138,138],
  [133,135,136,136,136,136,136,136,136],
  [132,133,131,131,132,135,135,135,135],
  [130,131,130,130,131,133,133,133,133],
  [127,129,130,131,131,131,131,131,131],
  [124,128,130,131,131,131,131,131,131],
  [125,127,130,131,131,131,131,131,131],
];

// Clip each paving run against both triangles of its terrain cell.
// A single horizontal plane would be underground at one end of the street.
function clip(points, side) {
  const result = [];
  for (let i = 0; i < points.length; i++) {
    const a = points[i], b = points[(i + 1) % points.length], v = side(a), w = side(b);
    if (v >= 0) result.push(a);
    if (v * w < 0) result.push(a.map((s, k) => s + (b[k] - s) * v / (v - w)));
  }
  return result;
}

// One four-metre repeat along the arcade. Sunlight and reflected
// shop light share UVs on the two existing maps. No secondary pass.
function pavement(L, x, z) {
  const [a, c] = position(8, -26);
  const [endX, endZ] = position(38, -26);
  const ux = (endX - a) / 30, uz = (endZ - c) / 30;
  const light = (u, v) => {
    const dist = Math.min(u, 30 - u);
    const pool = Math.sin(v * Math.PI / 24) ** 2;
    return (.45 + .55 * pool) * Math.exp(-.22 * dist);
  };
  const random = mulberry32(3643);
  for (let row = 24; row < 80; row++) {
    const j = (row - 39 + 24) % 24;
    for (let i = 0; i < 256; i++) {
      const u = 30 * i / 255, red = i >= 182 && i < 214;
      const border = [13, 51, 178, 216, 243].some(p => i === p || i === p + 1);
      const grout = red ? j % 2 === 1 && (i + (j % 4) * 2) % 8 === 0 :
        i % 9 === 1 || j % 8 === 1;
      const base = border ? [93, 96, 93] : red ? [179, 105, 77] : [186, 176, 162];
      const noise = (i * 13 + j * 7) % 11 - 5;
      const shade = (u < 1.5 || u > 28.5 ? .79 : 1) * (grout ? .83 : 1);
      // The paving samples rows 39 to 64. Use an unused strip above it
      // for the mown grass, with a darker edge beside the kerb.
      if (row <= 36) {
        const blade = (random() - .5) * 18;
        const grass = i < 7 || i > 232 ? .77 : .98;
        paint(L.day, i, row, [111, 137, 69].map(n => (n + blade) * grass));
        paint(L.night, i, row, [0, 0, 0]);
        continue;
      }
      paint(L.day, i, row, base.map(p => (p + noise) * shade));
      const falloff = light(u, j) * (border ? .41 : 1) * shade;
      paint(L.night, i, row, [144, 110, 65].map(p => p * falloff));
    }
  }
  return ([u, , v], strip) => {
    const i = (x + u - a) * ux + (z + v - c) * uz;
    const distance = (z + v - c) * ux - (x + u - a) * uz;
    if (strip >= 13) {
      const t = strip - 13;
      const along = (distance - 5) / 3 - t;
      return [(4 + Math.min(10.88, Math.max(0, i - 7.92)) * 21) / 256,
        (26 + Math.min(1, Math.max(0, along)) * 8) / 128];
    }
    const j = distance - strip * 4;
    return [(.5 + Math.min(30, Math.max(0, i)) * 8.5) / 256,
      (39.5 + Math.min(4, Math.max(0, j)) * 6) / 128];
  };
}

export function court(L, site) {
  const { b, d } = L, { x, z, dem, point } = site;
  const uv = pavement(L, x, z);
  function pave(builder, points, lift, colour, strip) {
    const shape = points.map(uv => {
      const [a, c] = position(...uv);
      return [(a + 16460) / 10, (c + 8430) / 10];
    });
    for (let j = 0; j < ground.length - 1; j++) for (let i = 0; i < ground[j].length - 1; i++) {
      const [a, c] = ground[j].slice(i, i + 2), [e, f] = ground[j + 1].slice(i, i + 2);
      const local = shape.map(([u, v]) => [u - i, v - j]);
      for (const other of [false, true]) {
        const face = other ? local.map(([u, v]) => [1 - u, 1 - v]) : local;
        const tri = clip(clip(clip(face, p => p[0]), p => p[1]), ([u, v]) => 1 - u - v);
        if (tri.length < 3 || Math.abs(ringArea(tri)) < .0001) continue;
        const pts = tri.map(([u, v]) => {
          const h = other ? f * (1 - u - v) + e * u + c * v : a * (1 - u - v) + c * u + e * v;
          return [(i + (other ? 1 - u : u)) * 10 - 16460 - x, h / 10 - dem + lift,
            (j + (other ? 1 - v : v)) * 10 - 8430 - z];
        });
        for (let k = 2; k < pts.length; k++) {
          const triangle = [pts[0], pts[k - 1], pts[k]];
          // The 128 m extent gives positions a 1/256 m packing grid.
          // Clipping at an exact cell corner can produce the same
          // packed vertex twice on the closing edge.
          const packed = triangle.map(p => p.map(v => Math.round(v * 256)).join());
          if (new Set(packed).size !== 3) continue;
          const bucket = strip == null ? 0 : GLASS;
          if (!builder.pushTri(bucket, ...triangle, colour, [0, 1, 0])) continue;
          if (bucket === GLASS) {
            const attrs = builder.buckets[GLASS];
            (attrs.uv ??= []).push(...triangle.flatMap(p => uv(p, strip)));
          }
        }
      }
    }
  }
  for (let strip = 0; strip < 13; strip++) {
    const v = -26 + strip * 4;
    pave(b, [[8, v], [38, v], [38, v + 4], [8, v + 4]], .012, 0xffffff, strip);
  }
  // The lawn has one straight and one bowed edge. Break the arc into
  // narrow trapezoids so the stone border follows the ground as well.
  const arc = i => 17.68 + Math.sqrt(Math.max(0, 1 - (i / 7 - 1) ** 2)) * 9.12;
  for (let i = 0; i < 14; i++) {
    const v = -21 + i * 3, u = arc(i), q = arc(i + 1);
    pave(b, [[15.46, v], [u + .42, v], [q + .42, v + 3], [15.46, v + 3]], .018, 0xe6c697);
    pave(b, [[15.92, v], [u, v], [q, v + 3], [15.92, v + 3]], .026, i % 2 ? 0xfbf8f4 : 0xffffff, 13 + i);
  }
  // Cables anchored directly to the masonry. The low point clears the
  // entire pedestrian path by over five metres. No always-on point lights.
  for (const v of [-18, -4, 12]) {
    const cable = (i, delta = 0, across = 0) => {
      const t = i / 12, [a, c] = point([8 + t * 30, v + across]);
      return [a, 8.88 - v * .016 - 8.4 * t * (1 - t) + delta, c];
    };
    for (let i = 0; i < 12; i++) {
      d.pushQuad(0, cable(i), cable(i, .052), cable(i + 1, .052), cable(i + 1), iron);
      d.pushQuad(0, cable(i, 0, -.031), cable(i, 0, .031), cable(i + 1, 0, .031), cable(i + 1, 0, -.031), dark);
      const t = i + .5;
      for (const [p, q] of [[.056, 0], [0, .14]]) {
        d.pushQuad(0, cable(t - p, -.24, -q), cable(t - p * .32, .023, -q * .32),
          cable(t + p * .32, .023, q * .32), cable(t + p, -.24, q), brass);
        L.light(d, [cable(t - p, -.42, -q), cable(t - p, -.225, -q),
          cable(t + p, -.225, q), cable(t + p, -.42, q)], 'white');
      }
    }
  }
}
