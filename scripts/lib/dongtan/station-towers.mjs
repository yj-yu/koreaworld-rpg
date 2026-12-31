import { walls, slab, edge, ringArea } from '../leveled-kit.mjs';
import { panel, stone, ash, shadow, metal } from './glass.mjs';

const peach = 0xd5b29a, indigo = 0x304d5b, ivory = 0xf5f0e5;

// A slotted wall on the two officetels turns a corner above the
// service floor. It is visible even in the skyline from the west.
function inlay(L, e, bottom, top, floors, flip) {
  const t = e.len, a = flip ? .72 : .04, s = a * t, end = s + t * .24;
  const y = top - 7 * (top - bottom) / floors;
  e.quad(L.b, s, end, bottom, y, .47, indigo);
  for (let k = 0; k < 4; k++) {
    const x = s + (end - s) * (k + .23) / 4;
    L.pane(L.d, panel(e, x, x + (end - s) * .13, bottom, y, .53), k, k + 1, 0, floors - 7, 0x7094a4);
  }
  e.quad(L.b, flip ? 0 : s, flip ? end : t, y, y + 3.44, .52, indigo);
  e.quad(L.b, s, s + .49, bottom, y + 3.44, .55, metal);
  e.quad(L.b, end - .28, end, bottom, y + 3.44, .55, ash);
}

function plant(L, e, cap, base, tallest, width) {
  const { b, d } = L, l = e.len, depth = Math.min(9.6, width);
  const x = l * .25, y = l * .72;
  e.bar(b, x, y, base, cap, -depth, -3.8, tallest ? metal : stone);
  e.quad(b, x, y, base, cap, -depth, ash);
  for (let i = 0; i < 8; i++) {
    const s = x + .3 + (y - x - .6) * i / 8;
    e.quad(d, s, s + (y - x - .6) / 11, base + .23, cap - .4, -3.7, shadow);
  }
  L.light(d, panel(e, y - .49, y - .06, cap - .47, cap, -3.65), 'red');
}

export function shaft(L, part, site, index) {
  const { b, d } = L, { top, floors } = part;
  const office = site.kind === 'station', rows = floors - (office ? 6 : 3);
  const path = ringArea(part.shape) > 0 ? part.shape : [...part.shape].reverse();
  // Start the wrap at a different corner of each building so paired
  // elevations never repeat the same lit apartments.
  const turn = [0, 3, 1, 5][index];
  const shape = [...path.slice(turn), ...path.slice(0, turn)];
  const deck = site.deck, last = top - (office ? 4.23 : 6.2), rise = (last - deck) / rows;
  const tint = office ? (index === 0 ? 0xf0dbbf : stone) : 0xe8e3db;
  let widest, total = 0, used = 0;
  walls(shape, e => {
    total += e.len;
    if (!widest || widest.len < e.len) widest = e;
  });
  slab(b, shape, last, metal);
  walls(shape, (e, i) => {
    const s = Math.round(64 * used / total);
    used += e.len;
    const r = Math.round(64 * used / total);
    const w = e.len, short = w < 16.7, end = w < 32;
    const back = !office && (w < 18 || Math.abs(e.dz) > .8);
    const bar = office ? .78 : .47;
    // At the edge of the courtyard the wings reach the ground inside
    // the shopping arcade. Do not leave them sitting on empty air.
    if (!office) {
      e.quad(b, 0, w, -6.4, deck, 0, ash);
      const n = Math.round(w / 6);
      for (let k = 0; k < n; k++) {
        const l = w * k / n + .26, t = w * (k + 1) / n - .26;
        e.quad(b, l - .26, l, -4.9, deck, .1, stone);
        L.foyer(b, panel(e, l, t, -.12, 4.6, .14), (i + k) % 8, 0x859aaa);
        e.quad(b, l, t, 5.21, deck - .7, .16, tint);
      }
    }
    L.pane(b, panel(e, 0, w, deck, last), s, r, 0, rows, back ? 0xb4bbc7 : 0xffffff);
    const n = Math.max(3, Math.round(w / (office ? 3.2 : 3.82)));
    e.quad(b, 0, w, last - .62, last + 1.21, .17, stone);
    for (const [u, v] of [[0, short ? 1.55 : .74], [w - .6, w]]) {
      e.bar(b, u, v, deck, last + 1.21, -.09, .38, ivory);
    }
    for (let k = 1; k < n; k++) {
      const x = k * w / n;
      const rib = !office && (k === 2 || k === n - 2);
      e.quad(rib ? b : d, x - bar * .5, x + bar * .5, deck, last, .2, rib ? ivory : tint);
      if (!short && k % 4 === 0) {
        e.quad(b, x + bar * .5, x + 1.28, deck, last, .23, back ? ash : peach);
        e.quad(d, x + 1.24, x + 1.35, deck, last, .28, metal);
      }
    }
    // The windows along the short outer ends face away from the
    // court. Keep a strip of uninterrupted ceramic cladding here.
    if (office) {
      if (end) e.quad(b, w * .68, w, deck, last + 1.44, .41, tint);
      if (e.dx < -.7 || e.dz < -.7) inlay(L, e, deck, last, rows, !!index);
    } else if (short) {
      e.quad(b, 0, w * .27, deck, last + 1.31, .46, ivory);
      e.quad(b, w * .26, w * .35, deck, last + 1.31, .5, indigo);
    }
    if (!office && w > 22) {
      const start = w * .12, finish = w * .84;
      e.quad(b, start, start + 1.21, deck, last, .34, peach);
      e.quad(b, finish, finish + .72, deck, last, .34, ivory);
      for (const y of [deck, deck + rise * 21, last - 2 * rise]) {
        e.quad(b, start, finish + .74, y, y + 1.05, .47, 0xd2c5ba);
        e.quad(d, start, finish, y + .98, y + 1.24, .52, shadow);
      }
    }
    if (w > 20) for (let j = 0; j <= rows; j++) {
      const y = deck + j * rise;
      e.quad(d, .6, w - .56, y, y + .43, .26, office ? tint : stone);
      if (j === 0 || j === rows || (!office && j === 21)) {
        e.quad(b, 0, w, y, y + .66, .44, j === 0 ? ash : ivory);
      }
    }
    if (i % 2 === 0) {
      for (let j = rows; j > 0; j -= 16) {
        const y = deck + rise * j;
        L.light(b, panel(e, .07, .54, y + .2, y + .63, .62), 'red');
      }
    }
  });
  plant(L, widest, top, last, index === 0, office ? 10 : 8);
  // A louvered cabinet and a safety parapet on the return wing.
  if (!office) {
    const inner = shape.findIndex((p, i) => {
      const a = shape.at(i - 1), c = shape[(i + 1) % shape.length];
      return (p[0] - a[0]) * (c[1] - p[1]) - (p[1] - a[1]) * (c[0] - p[0]) < 0;
    });
    const shortWing = [edge(shape.at(inner - 1), shape[inner]), edge(shape[inner], shape[(inner + 1) % shape.length])]
      .sort((a, b) => a.len - b.len)[0];
    plant(L, shortWing, last + 3.4, last, false, 8);
  }
  return shape;
}

// Represent both the long and the short leg in the distant silhouette.
export function volumes(site) {
  const shapes = [], types = [];
  const add = (a, z, w, d, bottom, top, ry, tint, type) => {
    shapes.push(['b', +a.toFixed(2), bottom, +z.toFixed(2), +w.toFixed(2), top - bottom, +d.toFixed(2), +ry.toFixed(5), tint]);
    types.push(type);
  };
  if (site.kind === 'station') add(1, 0, 160, 118, -6, site.deck, 0, stone, 10);
  else {
    add(0, -56, 163, 18, -5, site.deck, 0, stone, 2);
    for (const sign of [-1, 1]) add(sign * 72, 1, 20, 113, -5, site.deck, .01, metal, 2);
  }
  for (const part of site.towers) {
    const pts = part.shape;
    if (site.kind === 'station') {
      const [x, z] = [0, 1].map(k => pts.reduce((s, v) => s + v[k] / pts.length, 0));
      const extent = k => Math.max(...pts.map(p => p[k])) - Math.min(...pts.map(p => p[k]));
      add(x, z, extent(0), extent(1), site.deck, part.top, -.01, 0xc9c4b8, 2);
    } else {
      const ccw = ringArea(pts) > 0;
      const length = pts.map((p, i) => edge(p, pts[(i + 1) % pts.length], ccw ? 1 : -1));
      const e = length.reduce((a, b) => a.len > b.len ? a : b);
      const f = length.filter(t => Math.abs(e.dx * t.dx + e.dz * t.dz) < .12).sort((a, b) => b.len - a.len)[0];
      for (const t of [e, f]) {
        const [x, , z] = t.p(t.len / 2, 0, -7.16);
        add(x, z, t.len, 14.3, site.deck, part.top, -Math.atan2(t.dz, t.dx), 0xd8d6cf, 2);
      }
    }
  }
  return { shapes, types };
}
