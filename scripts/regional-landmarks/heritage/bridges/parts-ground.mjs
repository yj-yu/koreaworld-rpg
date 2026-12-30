// Ground of the bridges. The elevation data is too coarse for a stream of 5 to 20 m, so every place brings its own nodes of the
// game's 10 m grid: a channel under the arches and level banks at both ends. Water cells of the map stay as the game cuts them.
import { latLonToXZ } from '../../../lib/heritage-park-kit.mjs';
import { finishSite, groundAt, survey, toLocal, toWorld } from '../../../lib/modern-kit.mjs';
import { extendSite, lerp, range } from '../works/parts-site.mjs';

const { abs, ceil, floor, hypot, max, min, round } = Math, G = 10;
export const ease = (v, a, b) => { const t = max(0, min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };

// Nodes that carry a mapped road or path, by more than a sixth: they keep their height, or the road would sag into the hollow.
function roadNodes(lat, lon, reach) {
  const S = survey(lat, lon, 0, reach + 20), held = new Set();
  for (const { a, b, hw } of S.roads) {
    const dx = b[0] - a[0], dz = b[1] - a[1], l = hypot(dx, dz) || 1, n = ceil(l / 2);
    for (let i = 0; i <= n; i++) for (const o of [-hw, 0, hw]) {
      const u = (S.X + a[0] + dx * i / n - dz / l * o) / G, v = (S.Z + a[1] + dz * i / n + dx / l * o) / G, p = floor(u), q = floor(v), s = u - p, t = v - q;
      for (const [c, d, part] of s + t <= 1 ? [[p, q, 1 - s - t], [p + 1, q, s], [p, q + 1, t]] : [[p + 1, q + 1, s + t - 1], [p, q + 1, 1 - s], [p + 1, q, 1 - t]]) if (part > 1 / 6) held.add(c + ',' + d);
    }
  }
  return held;
}

// base: elevation of local y 0. shape(x, z, raw) gives the height of a node over base, or null to leave it alone. ref: a spot on a
// bank; the node next to it carries the model, so it must never be water. at(x, z) is the ground as the game will draw it.
export function valley({ lat, lon, ry, base, reach, ref, shape }) {
  const [X, Z] = latLonToXZ(lat, lon), i0 = floor((X - reach) / G) - 1, j0 = floor((Z - reach) / G) - 1, n = ceil(2 * reach / G) + 4;
  const world = range(n * n, q => [(i0 + q % n) * G, (j0 + floor(q / n)) * G]), raw = groundAt(world, false).map(h => h - base), H = [...raw], nodes = [], held = roadNodes(lat, lon, reach);
  world.forEach(([a, b], q) => {
    const [x, z] = toLocal(a - X, b - Z, ry), h = hypot(x, z) < reach && !held.has(a / G + ',' + b / G) ? shape(x, z, raw[q]) : null;
    if (h == null) return;
    const rise = round(h * 10); H[q] = rise / 10;
    nodes.push({ x, z, h: rise / 10, row: [a, b, rise] });
  });
  const far = p => hypot(p.x - ref[0], p.z - ref[1]), first = nodes.reduce((a, b) => (far(b) < far(a) ? b : a));
  nodes.sort((a, b) => (b === first) - (a === first));
  const at = (x, z) => {
    const [a, c] = toWorld(x, z, ry), u = (X + a) / G - i0, v = (Z + c) / G - j0, i = floor(u), j = floor(v), s = u - i, t = v - j, h = (p, r) => H[(j + r) * n + i + p];
    return s + t <= 1 ? h(0, 0) + (h(1, 0) - h(0, 0)) * s + (h(0, 1) - h(0, 0)) * t : h(1, 1) + (h(0, 1) - h(1, 1)) * (1 - s) + (h(1, 0) - h(1, 1)) * (1 - t);
  };
  return { at, base, reference: { x: first.x, z: first.z, y: first.h }, pads: [{ level: base, nodes: nodes.map(p => p.row) }] };
}

// Cross-section of a channel along local z: bed out to a, bank level from b on; hollow: closes towards |z| = length.
export const channel = ({ bed, bank, a, b, length = Infinity, cx = 0 }) => (x, z, raw) => {
  const t = ease(abs(x - cx), a, b), open = length === Infinity ? 0 : ease(abs(z), length * .6, length);
  return lerp(lerp(bed, bank(x, z, raw), t), raw, open);
};

// Floors along a curved deck: straight pieces between x0 and x1, w wide.
export const floors = (deck, x0, x1, w, step = 1.5) => {
  const n = max(1, round((x1 - x0) / step)), at = i => lerp(x0, x1, i / n);
  return range(n, i => { const a = at(i), c = at(i + 1); return { pts: [[a, -w / 2], [c, -w / 2], [c, w / 2], [a, w / 2]], slope: [deck(a), a, 0, (deck(c) - deck(a)) / (c - a), 0] }; });
};

// Surface of the ways up: from the end of the deck at x = +-X down to the ground over a length l.
export const landing = (deck, g, X, l) => x => { const t = ease(abs(x), X, X + l), e = max(-X, min(X, x)); return max(g.at(x, 0) + .05, lerp(deck(e), g.at(x, 0) + .05, t)); };

// Collision of a deck on supports: edge stones as low kerbs that leave the space below free, and solid piers whose top stays under the
// deck. A block counts as a wall only when its top is over 0.15 m, so piers of a low deck reach up to just that.
export function bridgeWalls({ deck, x0, x1, w, piers, kerb = .2, t = .3, pieces = 6, low = .5 }) {
  const walls = piers.map(([a, c, top]) => [a, c, -w / 2, w / 2, top ?? max(.16, min(deck(a), deck(c)) - .45)]);
  for (const s of [-1, 1]) for (let i = 0; i < pieces; i++) {
    const a = lerp(x0, x1, i / pieces), c = lerp(x0, x1, (i + 1) / pieces), z = s * (w / 2 - t / 2), h = max(deck(a), deck(c)) + kerb;
    walls.push({ pts: [[a, z - t / 2], [c, z - t / 2], [c, z + t / 2], [a, z + t / 2]], h, low: +(min(deck(a), deck(c)) - low).toFixed(2) });
  }
  return walls;
}

/** finishSite with the ground of valley() and the floors of the deck. */
export async function finishBridge(k, g, { plat, ...site }) {
  const entry = await finishSite(k.b, { town: false, near: 1400, ...site });
  entry.demY = g.base; entry.pads = g.pads;
  extendSite(entry, { plat, reference: g.reference });
}
