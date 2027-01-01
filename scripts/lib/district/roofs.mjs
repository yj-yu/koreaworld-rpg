// Keep the floor and top edge of each roof with its standard mesh builder.
// The visual parapet and the landing strips share their mitred corners.
import { ShapeUtils, Vector2 } from 'three';
import { parapet as drawParapet, plant as drawPlant } from '../changwon/modern.mjs';

const records = new WeakMap();
const round = v => +v.toFixed(2);
function record(b) {
  if (!records.has(b)) records.set(b, { rims: [], surfaces: [] });
  return records.get(b);
}

export function parapet(b, ring, y, h, ...colors) {
  const inner = drawParapet(b, ring, y, h, ...colors);
  record(b).rims.push({ ring, inner, y, h });
}

export function plant(mesh, x, z, y, w, l, h, ...colors) {
  drawPlant(mesh, x, z, y, w, l, h, ...colors);
  const a = x - w / 2, b = x + w / 2, c = z - l / 2, d = z + l / 2;
  roofSurface(mesh.b, [[a, c], [b, c], [b, d], [a, d]], y, y + h);
}

// Model coordinates. A sloping panel starts with the two high corners.
export function roofSurface(builder, ring, low, top, options = {}) {
  record(builder).surfaces.push({ ring, low, top, ...options });
}

// Collision outlines are convex. Most tops are rectangles. Split only the
// indented beds and skylights, using the same triangulator as slab().
function pieces(pts) {
  let turn = 0;
  for (let i = 0; i < pts.length; i++) {
    const [x, z] = pts[i], [u, v] = pts[(i + 1) % pts.length], [a, b] = pts[(i + 2) % pts.length];
    const side = Math.sign((u - x) * (b - v) - (v - z) * (a - u));
    if (side * turn < 0) {
      const faces = ShapeUtils.triangulateShape(pts.map(p => new Vector2(...p)), []);
      return faces.map(face => face.map(j => pts[j]));
    }
    if (side) turn = side;
  }
  return [pts];
}

// mass() supplies the wall blocking the street and usually ends at the
// parapet. One roof may span several convex wings, or have a rounded
// outline over a square footprint. Match its height and the middle of
// each wing, never its nearest neighbour on a different floor.
export function roofCollisions({ b, coll }, near) {
  const { rims, surfaces } = record(b);
  const out = coll.map(c => {
    const center = axis => c.pts.reduce((sum, p) => sum + p[axis], 0) / c.pts.length;
    const x = center(0), z = center(1);
    const cap = rims.find(r => Math.abs(r.y + r.h - c.h) < .115 &&
      !(c.low >= round(r.y)) && near(r, x, z)[0] < .15);
    return cap ? { ...c, h: round(cap.y) } : c;
  });

  function add(ring, low, top, fall, decimals = 2) {
    const points = ring.map(p => p.map(v => +v.toFixed(decimals)));
    for (const pts of pieces(points)) {
      out.push({ pts, low: round(low), h: round(top), ...(fall && { fall }) });
    }
  }
  for (const { ring, inner, y, h } of rims) {
    if (h < .25) continue;
    for (let i = 0; i < ring.length; i++) {
      const j = (i + 1) % ring.length;
      add([ring[i], ring[j], inner[j], inner[i]], y, y + h);
    }
  }
  for (const { ring, low, top, fall, housing, decimals } of surfaces) {
    // prism() also draws planters, signs and trim on the street.
    if (housing && !rims.some(r => Math.abs(r.y - low) < .15 && ring.every(p => near(r, ...p)[0] < .65))) continue;
    add(ring, low, top, fall, decimals);
  }
  return out;
}
