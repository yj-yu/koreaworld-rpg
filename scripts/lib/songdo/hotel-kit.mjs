// Hotel model helpers. The tower and the lower wing can share one
// wrap of the window map while their different floor heights are kept.
import { slab, walls, addBox } from '../leveled-kit.mjs';
import { outward } from '../modern-kit.mjs';
import { street, face, STEEL, DARK, GRAY } from './entrances.mjs';

export const rect = (x, z, u, v) => [[x,z], [u,z], [u,v], [x,v]];

export function gallery(L, outline, base, doors, shade, warm = false) {
  const ring = outward(outline);
  walls(ring, (edge, i) => {
    street(L, edge, i, { base, door: doors.includes(i), warm, hotel: true, shade });
    edge.quad(L.b, 0, edge.len, base - .31, base, .48, shade);
  });
  slab(L.b, ring, base, GRAY);
}

// The grouped panels wrap once with deterministic breaks at corners.
export function bays(outline, visit, pitch = 3.46) {
  const ring = outward(outline);
  const perimeter = ring.reduce((sum,[x,z],i) => {
    const [u,v] = ring[(i+1)%ring.length];
    return sum + Math.hypot(u-x,v-z);
  }, 0);
  const width = Math.max(perimeter / (64 - ring.length / 2), pitch);
  let first = 0;
  walls(ring, (edge, i) => {
    const count = Math.max(1, Math.round(edge.len / width));
    visit(edge, i, first, count);
    first += count;
  });
  if (first > 64) throw Error('Hotel exceeds the width of the shared window image');
}

export function cornice({ b, d }, outline, y, h, tone, trim = .27) {
  const ring = outward(outline);
  walls(ring, ({ len, quad, bar }) => {
    bar(b, 0, len, y, h, -.03, trim, tone);
    quad(d, 0, len, h - .12, h - .045, trim + .05, DARK);
  });
  slab(b, ring, h - .08, STEEL);
}

// Penthouse louvres, service doors and a short run of roof grilles.
export function plant(L, outline, y, h, tone = STEEL) {
  const { b, d, light } = L;
  walls(outline, ({ p, len, quad, bar }, i) => {
    quad(b, 0, len, y - .17, h - .38, 0, GRAY);
    const cols = Math.ceil(len / 3.1);
    for (let j = 0; j < cols; j++) {
      const x = j * len / cols;
      quad(b, x, x + .21, y - .04, h - .29, .17, tone);
    }
    for (let s = y + .29; s < h - .61; s += .37) quad(d, 0, len, s, s + .16, .12, DARK);
    bar(b, 0, len, h - .57, h - .34, 0, .26, tone);
    if (i === 1 && len > 4 && h - y > 3) {
      quad(b, 1, 2.7, y, y + 2.51, .21, DARK);
      quad(d, 1.12, 2.58, y, y + 2.41, .24, tone);
    }
    light(b, face(p, .33, .94, h - .56, h, .39), 'red');
  });
  slab(b, outline, h - .37, GRAY);
  const [[x,z],,[a,c]] = outline;
  for (let u = x + .46; u < a - 1; u += 1.32) addBox(d, u, u + .8, h - .39, h - .17, z + 1, c - 1, DARK);
}
