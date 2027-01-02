// The buildings of the Han river parks in the running game: ./park-shapes.js, drawn in the one mesh of the piers (./river-pack.js), no draw call of
// their own. Loaded and updated by ./han-water.js. Places: public/data/hangang-park-houses.json (scripts/nature/park-houses.mjs).
// Houses close together (a square of CELL metres) make one part of the mesh, so that driving by does not fill it again at every canopy.
import { shape } from './park-shapes.js';
import { addKit } from './pier-houses.js';
import { NEAR } from './river-pack.js';
import { kit } from '../traffic-ext/boat-geometry.js';
import { solidsOf } from '../traffic-ext/moving-solids.js';
const { hypot, abs, max, floor } = Math;
export const CELL = 250, SEEN = 1500, WALLS = 130;

/** A row of park-houses.json as { G, N: far and near kit in world axes, solids in the axes of the solids: [-across, along] } */
export function house([x, z, ux, uz, a, b, kind, y, drop, v, f]) {
  const s = shape({ x, z, a, b, kind, drop, v, f }), put = k => { const G = kit(0); addKit(G, { c: [x, z], u: [ux, uz] }, k, 1, y); return G; };
  return { G: put(s.G), N: put(s.N), solids: s.S.map(({ P, y0, y1, rise, thin }) => ({ low: y0 - .1, top: y1, pts: P.map(([u, v]) => [-v, u]), ...(rise ? { rise } : {}), ...(thin ? { in: true, see: true } : {}) })) };
}
/** Rows by square: [{ x, z, r, rows }], middle and reach of each */
export function groups(rows) {
  const M = new Map(); for (const h of rows) { const k = floor(h[0] / CELL) + ',' + floor(h[1] / CELL); (M.get(k) || M.set(k, []).get(k)).push(h); }
  return [...M.values()].map(rows => { const x = rows.reduce((s, h) => s + h[0], 0) / rows.length, z = rows.reduce((s, h) => s + h[1], 0) / rows.length; return { x, z, r: max(...rows.map(h => hypot(h[0] - x, h[1] - z) + h[4])), rows }; });
}
function join(list) {
  const G = kit(0); for (const g of list) { const o = G.p.length / 3; for (const k of ['p', 'n', 'c', 's']) for (const v of g[k]) G[k].push(v); for (const i of g.i) G.i.push(o + i); } return G;
}
export function createParkHouses({ assetUrl, pack }) {
  let dead = false, L = [], last = null; const bodies = new Map();
  fetch(assetUrl('data/hangang-park-houses.json')).then(r => r.json()).then(d => {
    if (dead) return; L = d.houses || [];
    for (const { x, z, r, rows } of groups(L)) { pack.add({ x, z, reach: SEEN, cast: r, make: () => join(rows.map(h => house(h).G)) }); pack.add({ x, z, reach: NEAR + r, make: () => join(rows.map(h => house(h).N)) }); }
  }).catch(e => console.warn('[park-houses]', e));
  return {
    update(dt, P) {
      const reg = P && L.length && solidsOf(); if (!reg || last && hypot(P.x - last.x, P.z - last.z) < 20 && abs(P.y - last.y) < 50) return; last = { x: P.x, y: P.y, z: P.z };
      L.forEach((h, i) => { const d = hypot(h[0] - P.x, h[1] - P.z) - h[4], b = bodies.get(i); if (!b && d < WALLS) { const o = reg.add(house(h).solids); reg.move(o, h[0], h[7], h[1], h[2], h[3]); bodies.set(i, o); } else if (b && d > WALLS + 40) { reg.remove(b); bodies.delete(i); } });
    },
    dispose() { dead = true; const reg = solidsOf(); for (const b of bodies.values()) reg?.remove(b); bodies.clear(); L = []; },
  };
}
