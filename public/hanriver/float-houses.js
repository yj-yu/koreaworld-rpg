// The floating buildings of the Han river in the running game: ./float-shapes.js, drawn in the one mesh of the piers (./river-pack.js), no draw call
// of their own but their shadow from near. Loaded and updated by ./han-water.js.
// Places: public/data/nature/river-floats.json (scripts/nature/river-floats.mjs). Pontoons, rails, piles and gangways: ../nature/river-floats.js.
import { shape } from './float-shapes.js';
import { addKit } from './pier-houses.js';
import { REACH } from './river-pack.js';
import { kit } from '../traffic-ext/boat-geometry.js';
import { solidsOf } from '../traffic-ext/moving-solids.js';
const { hypot, abs } = Math;
export const DECK_Y = 3.55 + .75, WALLS = 260, SIGHT = 420; // SIGHT: as far as src/horizon.js looks for walls that hide what lies behind them
/** The closed rooms of a house as entries of the world collider (extra, solid): the city behind them is not drawn, as behind any building.
    */
export function screens([x, z, ux, uz, , , r, style], S) {
  return S.filter(s => s.top - s.low > 2.8).map(s => wall(s.pts.map(([m, n]) => [x + n * ux * r + m * uz * r, z + n * uz * r - m * ux * r]), DECK_Y + s.low, DECK_Y + s.top));
}
/** The same for the building of a river bus pier (./pier-houses.js), p of hanWater.piers */
export function pierScreen({ x, z, ux, uz, side, top, house: h }) {
  return [wall([[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([s, t]) => { const u = s * h.a * side, v = (h.z + t * h.w) * side; return [x + ux * u - uz * v, z + uz * u + ux * v]; }), top, top + h.top)];
}
function wall(P, low, top) {
  const pts = new Float32Array(P.flat()), X = pts.filter((_, i) => !(i & 1)), Z = pts.filter((_, i) => i & 1);
  return { solid: true, pts, x0: Math.min(...X), x1: Math.max(...X), z0: Math.min(...Z), z1: Math.max(...Z), low, top };
}

/** A row of river-floats.json as { x, z, G: kit in world axes, solids } */
export function house([x, z, ux, uz, a, b, r, style, floors]) {
  const s = shape({ x, z, a, b, style, floors }), G = kit(0); addKit(G, { c: [x, z], u: [ux, uz] }, s.G, r, DECK_Y);
  return { x, z, G, solids: s.S.map(({ P, y0, y1 }) => ({ low: y0 - .1, top: y1, pts: P.map(([u, v]) => [-v, u]) })) };
}
export function createFloatHouses({ assetUrl, pack }) {
  let dead = false, L = [], last = null, met = 0;
  const bodies = new Map(), shut = new Map(), extra = () => globalThis.__game?.streamer?.collider?.extra;
  // The pack normally builds a house long before its walls are needed.
  // Arriving on the deck first must still give us solid walls immediately.
  // Hand that same model to the pack when its turn comes.
  const rooms = [], waiting = new Map();
  function build(i) {
    const o = house(L[i]);
    rooms[i] = o.solids;
    return o.G;
  }
  function walls(i) {
    if (!rooms[i]) waiting.set(i, build(i));
    return rooms[i];
  }
  function take(i) {
    const g = waiting.get(i);
    if (!g) return build(i);
    waiting.delete(i);
    return g;
  }
  const open = i => { const E = extra(), L = shut.get(i); if (E) for (const w of L) { const k = E.indexOf(w); if (k >= 0) E.splice(k, 1); } shut.delete(i); };
  const hide = (i, d, walls) => { if (!shut.has(i) && d < SIGHT && extra()) { const w = walls(); shut.set(i, w); extra().push(...w); } else if (shut.has(i) && d > SIGHT + 60) open(i); };
  fetch(assetUrl('data/nature/river-floats.json')).then(r => r.json()).then(d => {
    if (dead) return;
    L = d.houses || [];
    L.forEach(([x, z, , , cast], i) => pack.add({
      x, z, reach: REACH, cast,
      make: () => take(i),
      release() { rooms[i] = undefined; }
    }));
  }).catch(e => console.warn('[float-houses]', e));
  return {
    update(dt, P) {
      const reg = P && L.length && solidsOf(), piers = globalThis.__game?.hanWater?.piers || []; if (piers.length !== met) { met = piers.length; last = null; } if (!reg || last && hypot(P.x - last.x, P.z - last.z) < 25 && abs(P.y - last.y) < 50) return; last = { x: P.x, y: P.y, z: P.z };
      L.forEach(([x, z, ux, uz, a, , r], i) => {
        const d = hypot(x - P.x, z - P.z) - a, b = bodies.get(i);
        if (!b && d < WALLS) {
          const o = reg.add(walls(i));
          reg.move(o, x, DECK_Y, z, ux * r, uz * r);
          bodies.set(i, o);
        } else if (b && d > WALLS + 60) {
          reg.remove(b);
          bodies.delete(i);
        }
        hide(i, d, () => screens(L[i], walls(i)));
        if (d > SIGHT + 60 && waiting.size && waiting.delete(i)) rooms[i] = undefined;
      });
      piers.forEach((p, i) => { if (p.house) hide('pier' + i, hypot(p.x - P.x, p.z - P.z) - p.house.a, () => pierScreen(p)); });
    },
    dispose() {
      dead = true;
      for (const i of [...shut.keys()]) open(i);
      const reg = solidsOf();
      for (const b of bodies.values()) reg?.remove(b);
      bodies.clear();
      waiting.clear();
      rooms.length = 0; L = [];
    },
  };
}
