// Small tables outside the cafes along Seongbukcheon near Bomun station (보문동 성북천 카페거리): a round table with two chairs close to
//   the wall, one or two to a cafe. The pavement is narrow there, so no parasol and a strip to walk on stays free.
//   Who: the real shops of the chunk whose name is a cafe (cafe-terraces.js isCafe) and some of the brick houses opened up as one
//   (cafe-fronts.js), both only along the water. Where a set stands, how many and the share in winter are estimates (추정).
//   Shape and paint are those of the other cafe seats, so no draw call of their own where those or parked motorbikes are in view.
import { hash, isBldg, pip } from './alley-life.js';
import { bareAt } from '../lib/tree-season.js';
import { drawSets, isCafe } from './cafe-terraces.js';
import { STREAM, bared } from './cafe-fronts.js';
import { atPorch, clearOf, frontFace, guideStrip, trackShopFurniture } from './shop-ac.js';

export const OUT = .68, HALF = [.42, .92]; // middle of the table from the wall, half sizes across and along it
export const onStream = (x, z) => STREAM.some(([a, b, r]) => (x - a) ** 2 + (z - b) ** 2 < r * r);
/** Where the sets of one tile may stand: [x, y, z, yaw, collider] with fit(). coll, heightAt: the ground. Pure. */
export function seats(own, shops, coll, heightAt, winter, ignore) {
  const out = [], free = (x, z) => coll.kindAt(x, z) !== 1 && !coll.hits?.({ x, z }, .05, undefined, ignore), isRoad = (x, z) => coll.kindAt(x, z) === 1;
  const yAt = (x, z) => { const y = coll.sidewalkAt(x, z); return y > -1e8 ? y : heightAt(x, z); }, used = new Set();
  for (const [x, z, real] of shops) {
    if (!onStream(x, z)) continue;
    const seed = Math.round(x * 10) * 7919 + Math.round(z * 10); if (hash(seed, 91) >= (real ? .9 : .6) * (winter ? .5 : 1)) continue;
    const b = own.find(o => isBldg(o) && x >= o.x0 - .5 && x <= o.x1 + .5 && z >= o.z0 - .5 && z <= o.z1 + .5 && (pip(x, z, o.pts) || !real)); if (!b || used.has(b)) continue;
    const f = frontFace(b.pts, x, z, free, isRoad); if (!f) continue;
    const [ax, az, ux, uz, nx, nz, t0, L] = f, yaw = Math.atan2(ux, uz); used.add(b);
    const spot = t => {
      if (t < 1 || t > L - 1) return null; const p = (a, e) => [ax + ux * (t + a) + nx * e, az + uz * (t + a) + nz * e], [cx, cz] = p(0, OUT);
      if (Math.min(...[-.9, 0, .9].map(a => guideStrip(coll, ...p(a, 0), nx, nz))) < 1.3 || atPorch(b, cx, cz, .9)) return null;
      for (const a of [-.9, 0, .9]) for (const e of [.35, 1.1, 1.6, 2.1]) if (!free(...p(a, e))) return null;
      const y = yAt(cx, cz); return [-.9, .9].some(a => Math.abs(yAt(...p(a, OUT)) - y) > .12) ? null : [cx, y, cz];
    };
    const body = ([cx, y, cz]) => { const e = .38; return [cx, y, cz, yaw, { pts: new Float32Array([cx - e, cz - e, cx + e, cz - e, cx + e, cz + e, cx - e, cz + e]), x0: cx - e, z0: cz - e, x1: cx + e, z1: cz + e, top: y + .74 }]; };
    let n = 0; const most = real && hash(seed, 92) < .6 ? 2 : 1;
    for (const dt of [1.2, -1.2, 3.2, -3.2]) {
      if (n >= most) break; const p = spot(t0 + dt); if (!p) continue;
      const item = body(p);
      item.fit = (stuff, shown) => {
        for (const d of [0, .5, -.5, 1, -1]) {
          const q = d ? spot(t0 + dt + d) : p; if (!q || shown.some(o => (o[0] - q[0]) ** 2 + (o[2] - q[2]) ** 2 < 3.6) || !clearOf(stuff.filter(s => !s[5]), q[0], q[2], yaw, ...HALF) || coll.hits?.({ x: q[0], z: q[2] }, .4, undefined, ignore)) continue;
          if (q[0] !== item[0] || q[1] !== item[1] || q[2] !== item[2]) body(q).forEach((v, i) => { item[i] = v; }); return true;
        }
        return false;
      };
      out.push(item); n++;
    }
  }
  return out;
}
export function createStreamCafes({ THREE }, scene) {
  let drawn = null, key = ''; const asked = new WeakMap(); // the house fronts of a tile are found a little after its shops
  return trackShopFurniture({
    radius: 170, max: 60,
    place(g, own, rows, ignore) {
      const shops = rows.filter(s => isCafe(String(s[4] ?? ''))).map(s => [s[0], s[1], 1]);
      const n = asked.get(own) || 0; if (n < 60 && !bared.tiles.size && rows.some(s => onStream(s[0], s[1]))) { asked.set(own, n + 1); return null; }
      for (const s of bared.tiles.values()) for (let i = 0; i < s.length; i += 2) if (onStream(s[i], s[i + 1])) shops.push([s[i], s[i + 1], 0]);
      return seats(own, shops, g.streamer.collider, g.heightAt, bareAt(), ignore);
    },
    draw(list) {
      const k = list.map(v => `${v[0].toFixed(1)},${v[2].toFixed(1)}`).join(); if (k === key) return; key = k; drawn?.dispose();
      drawn = list.length ? drawSets(THREE, scene, list.map(([x, y, z, yaw]) => ({ x, y: y - .004, z, yaw, kind: 0 }))) : null;
    },
    dispose() { drawn?.dispose(); },
  });
}
