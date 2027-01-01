// What a garden has: a path, shrubs along its edge, beds of flowers, benches, trees, a pergola, by its type and size. All of it is ESTIMATED; the map has the
// outline, for 7 % of the gardens a type, for a few that vegetables grow there. Everything lies free inside the outline.
import { hash } from '../../../../public/nature/kit.js';
import { PITCH, SIZE } from '../../../../public/grounds/plots/format.js';
import { patches } from './patches.mjs';

const BIG = 5000; // square metres: of a larger garden only what lies beside its paths is laid out, its woods and lawns are those of the ground
const MOST = 160; // things in one garden

// share of the edge with shrubs; square metres for one flower bed, bench and tree; pergola: from this size on; path: through the middle; kitchen: share for vegetables
const FORMS = {
  plain: { edge: .5, bed: 260, bench: 500, tree: 110, pergola: 900, path: true },
  estate: { edge: .65, bed: 400, bench: 450, tree: 90, pergola: 700, path: true },
  residential: { edge: .45, bed: 160, bench: 900, tree: 120, pergola: Infinity, path: true, kitchen: .3 },
  community: { edge: .2, bed: 200, bench: 400, tree: 250, pergola: 500, path: true, kitchen: .5 },
  botanical: { edge: .3, bed: 90, bench: 500, tree: 120, pergola: 800, path: true },
  arboretum: { edge: .15, bed: 500, bench: 600, tree: 80, pergola: 2500, path: false },
  flowers: { edge: .2, bed: 35, bench: 400, tree: 400, pergola: 800, path: true },
  rose: { edge: .25, rose: 28, bed: Infinity, bench: 350, tree: 500, pergola: 400, path: true },
  kitchen: { edge: 0, bed: Infinity, bench: Infinity, tree: 600, pergola: Infinity, path: false, kitchen: 1 },
};
const TYPES = { residential: 'residential', private: 'residential', community: 'community', school: 'community', botanical: 'botanical', arboretum: 'arboretum', flowers: 'flowers', flowerbed: 'flowers', rosegarden: 'rose' };

export function formOf(tags, setting) {
  if (tags['garden:style'] === 'kitchen' || tags['garden:style'] === 'herb_garden' || /vegetable/.test((tags.crop || '') + (tags.produce || ''))) return 'kitchen';
  return TYPES[tags['garden:type']] || (setting === 'estate' ? 'estate' : 'plain');
}

/** Rectangles along the edge, their long side beside it */
function* alongEdge(local, inset, long) {
  for (let i = 0; i < local.length; i++) {
    const [a, b] = [local[i], local[(i + 1) % local.length]];
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const n = Math.max(1, Math.floor(l / (long + .8)));
    if (l < 2.2) continue;
    const size = Math.min(long, Math.floor((l - .6) * 10) / 10);
    const [x, y] = [(b[0] - a[0]) / l, (b[1] - a[1]) / l];
    for (let k = 0; k < n; k++) {
      const t = l * (k + .5) / n;
      for (const s of [-1, 1]) yield { key: i * 64 + k, u: a[0] + x * t - y * s * inset, v: a[1] + y * t + x * s * inset, yaw: Math.atan2(-y, x), long: size };
    }
  }
}

/** Places inside: a loose grid over the plot, or both sides of the paths of a big one. turn: the yaw at which a thing looks away from the path */
function placesFor(room, size, big, seed) {
  const out = [];
  if (!big) {
    const [n, m] = [Math.ceil(size.long / 3), Math.ceil(size.wide / 3)];
    for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) out.push([((i + .2 + .6 * hash(seed + i, j, 141)) / n - .5) * size.long, ((j + .2 + .6 * hash(seed + i, j, 142)) / m - .5) * size.wide, 0]);
  } else {
    for (const { a, b, half, rail } of room.near.lines) {
      if (rail) continue;
      const [p, q] = [room.local(a), room.local(b)];
      const l = Math.hypot(q[0] - p[0], q[1] - p[1]);
      if (l < 1) continue;
      const [x, y] = [(q[0] - p[0]) / l, (q[1] - p[1]) / l];
      for (let t = 2; t < l; t += 6) for (const s of [-1, 1]) out.push([p[0] + x * t - y * s * (half + 2.2), p[1] + y * t + x * s * (half + 2.2), Math.atan2(-y, x) + (s < 0 ? 0 : Math.PI)]);
    }
  }
  return out.map((p, i) => [hash(seed, i, 143), p]).sort((a, b) => a[0] - b[0]).map(e => e[1]);
}

/** items: [{ kind, u, v, yaw, ... }] in the frame of the plot */
export function layGarden(room, size, form, { local, area, seed }) {
  const F = FORMS[form];
  const out = [];
  const put = item => {
    room.take(item);
    out.push(item);
  };
  const look = k => Math.floor(hash(seed, k, 144) * 12);
  const big = area > BIG;
  const metres = big ? Math.min(area, 4 * BIG) : area;
  const places = placesFor(room, size, big, seed);

  if (F.kitchen && !big) {
    const beds = patches(room, { long: size.long * (F.kitchen < 1 ? F.kitchen : 1), wide: size.wide }, { pitch: PITCH.beds, target: 5, most: 7 });
    out.push(...beds.map(p => ({ kind: 'beds', yaw: 0, look: 0, ...p })));
  }
  // a path along the middle, in pieces, where the map has none
  if (F.path && !big && area > 120 && size.wide > 7 && !room.near.lines.some(l => l.kind > 6)) {
    const n = Math.ceil(size.long / 8);
    for (let i = 0; i < n; i++) {
      const long = Math.floor(size.long / n * 10) / 10;
      const p = { kind: 'path', u: ((i + .5) / n - .5) * size.long, v: 0, yaw: 0, long, wide: SIZE.path[1], look: look(1) };
      if (room.free(p, .1, 0, -.05)) put(p);
    }
  }
  const scatter = (kind, count, make, edge = .3, apart = .5) => {
    let left = Math.min(count, MOST - out.length);
    for (const [i, [u, v, turn]] of places.entries()) {
      if (left <= 0) return;
      const item = { kind, u, v, yaw: turn, ...make(i, turn) };
      if (!room.free(item, .3, edge, apart)) continue;
      put(item);
      left--;
    }
  };
  if (metres > F.pergola) scatter('pergola', 1, () => ({ long: SIZE.pergola[0], wide: SIZE.pergola[1], look: look(2) }));
  if (F.rose) scatter('rose', Math.ceil(metres / F.rose), i => ({ long: 3.6 + Math.floor(hash(seed, i, 145) * 20) / 10, wide: SIZE.rose[1], look: Math.floor(hash(seed, i, 146) * 3) }), .3, .9);
  scatter('flowers', Math.floor(metres / F.bed + hash(seed, 1, 147)), i => ({ long: 2.4 + Math.floor(hash(seed, i, 148) * 30) / 10, wide: 1.4 + Math.floor(hash(seed, i, 149) * 8) / 10, look: Math.floor(hash(seed, i, 150) * 12) }), .4, .8);
  scatter('bench', Math.min(8, Math.floor(metres / F.bench + hash(seed, 2, 147))), () => ({ long: SIZE.bench[0], wide: SIZE.bench[1], look: look(3) }), .4);
  scatter('tree', Math.min(40, Math.floor(metres / F.tree + hash(seed, 3, 147))), i => ({ yaw: 0, long: 1, wide: 1, look: Math.floor(hash(seed, i, 151) * 12), high: 3.5 + Math.floor(hash(seed, i, 152) * 30) / 10 }), .8, .5);
  if (!big) {
    for (const e of alongEdge(local, .85, 4.8)) {
      if (out.length >= MOST || hash(seed, e.key, 153) > F.edge) continue;
      const item = { kind: 'shrubs', u: e.u, v: e.v, yaw: e.yaw, long: e.long, wide: SIZE.shrubs[1], look: look(4) };
      if (room.free(item, .2)) put(item);
    }
  } else scatter('shrubs', Math.floor(metres / 250), i => ({ long: 4, wide: SIZE.shrubs[1], look: Math.floor(hash(seed, i, 154) * 12) }));
  return out;
}

/** The hut, water, compost and board at the edge of an allotment, before its beds are laid */
export function layGear(room, local, { area, seed }) {
  const wanted = [
    ...(area > 180 ? ['board'] : []), ...(area > 500 ? ['shed'] : []), ...(area > 2500 ? ['shed'] : []),
    ...Array(Math.min(8, Math.ceil(area / 450))).fill('butt'), ...(area > 350 ? ['compost'] : []),
  ];
  const out = [];
  const spots = [...alongEdge(local, 1.9, 6)].map(e => [hash(seed, e.key, 155), e]).sort((a, b) => a[0] - b[0]).map(e => e[1]);
  for (const kind of wanted) {
    const [long, wide] = SIZE[kind];
    const spot = spots.find(e => room.free({ ...e, long, wide }, .3, .1, kind === 'butt' ? 8 : .5));
    if (!spot) continue;
    const item = { kind, u: spot.u, v: spot.v, yaw: spot.yaw, long, wide, look: Math.floor(hash(seed, out.length, 156) * 12) };
    room.take(item);
    out.push(item);
  }
  return out;
}
