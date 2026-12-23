// Shop air conditioner outdoor units (상가 실외기) on the pavement against the shop front: a common sight on older Seoul shopping
//   streets, where a ground floor shop's split air conditioner has its outdoor unit on a low steel stand beside the door.
//   Who: the real shops of the chunk (streamer.shopsAt, the same places as the shop signs); about 45 % of food places and 30 % of
//   other shops (hash per shop). The share is an estimate; newer buildings hide units on roofs or in service yards, so commercial
//   streets keep the same share everywhere (not measured street by street).
//   Where: on the wall of the building that holds the shop point, on the face nearest to it that opens on a pavement, 1.6 to 2.4 m to
//   one side of the point (the door side is unknown), 0.22 m off the wall, only on a face with a road within 10 m and 1.8 m of free
//   ground in front; never on a road, in a building or in baked solid furniture, and at least 2.5 m from another unit.
//   Before a painted shop front it stands at the pier between two windows without a door beside it (piers below), not before the
//   middle of the glass. Convenience stores have none on the pavement: theirs are on the roof or behind the building (estimate).
//   Drawing: 29 boxes per near unit (5 past about 90 m) in the shared street box pool (box-pool.js, no draw call of its own); units are solid (collider extra).
//   Out of the main bundle (public/props-ext, loaded by sign-extras.js).
import { hash, isBldg, pip } from './alley-life.js';
import { boxPool } from './box-pool.js';
import { shopFronts } from './shop-frames.js';
const R = 200, MAX = 700;
// Convenience stores by name.
export const isConv = name => /^(CU(?![A-Za-z])|GS25|GS 25|세븐일레븐|7-?ELEVEN|이마트24|emart24|미니스톱|씨스페이스|스토리웨이)|편의점/i.test(String(name || '').trim());
export const share = cat => (cat === 0 ? .45 : cat <= 5 ? .3 : 0);
// Piers of the painted shop fronts on the wall from (ax, az) along u: distances from its start, nearest to t first, at most 6 m
// away. null = no painted front there. The doors of an odd and an even window stand beside each other, so only every
// second pier has glass on both sides (door in shop.1.1.glsl).
export function piers(fronts, [ax, az, ux, uz, nx, nz, t, L]) {
  let out = null;
  for (const [x, z, rx, rz, fx, fz, , , width, first, dir, bays] of fronts) {
    if (fx * nx + fz * nz < .98 || Math.abs((x - ax) * nx + (z - az) * nz) > .8) continue;
    const s = (x - ax) * ux + (z - az) * uz, way = rx * ux + rz * uz;
    if (Math.max(s, s + way * width * bays) < t - .5 || Math.min(s, s + way * width * bays) > t + .5) continue;
    out ||= [];
    for (let i = 1; i < bays; i++) {
      const at = s + way * width * i;
      if (!(first + i * dir & 1) && Math.abs(at - t) < 6 && at > .6 && at < L - .6) out.push(at);
    }
  }
  return out?.sort((a, b) => Math.abs(a - t) - Math.abs(b - t)) || null;
}
// The shop pin can lie behind a fitted tower entrance. Reserve its
// approach even before the tall model and canopy finish loading.
export function atPorch({ porch }, x, z, radius) {
  return porch && Math.hypot(x - porch[0], z - porch[1]) < porch[2] + radius;
}
// the wall face of building P nearest to (x, z) that fronts a street: free ground at 0.6 and 1.8 m out and a road surface within 10 m
//   (so not a back yard gap between buildings): [ax, az, ux, uz, nx, nz, t, L] or null
export function frontFace(P, x, z, isPave, isRoad) {
  const n = P.length >> 1;
  let s = 0; for (let i = 0; i < n; i++) { const j = (i + 1) % n; s += P[i * 2] * P[j * 2 + 1] - P[j * 2] * P[i * 2 + 1]; }
  const sg = s < 0 ? -1 : 1;
  let best = null, bd = Infinity;
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n, ax = P[i * 2], az = P[i * 2 + 1], dx = P[j * 2] - ax, dz = P[j * 2 + 1] - az, L = Math.hypot(dx, dz);
    if (L < 3) continue;
    const ux = dx / L, uz = dz / L, nx = sg * uz, nz = -sg * ux, t = Math.max(0, Math.min(L, (x - ax) * ux + (z - az) * uz)), d = Math.hypot(ax + ux * t - x, az + uz * t - z);
    if (d >= bd) continue;
    const px = ax + ux * t, pz = az + uz * t;
    if (!isPave(px + nx * .6, pz + nz * .6) || !isPave(px + nx * 1.8, pz + nz * 1.8)) continue;
    let road = false;
    for (let e = 2.5; e <= 10 && !road; e += .75) road = isRoad(px + nx * e, pz + nz * e);
    if (!road) continue;
    bd = d; best = [ax, az, ux, uz, nx, nz, t, L];
  }
  return best;
}
// the unit as boxes in local space (x along the wall, +z out of it, origin 0.2 m off the wall on the ground):
//   [w, h, d, x, y (bottom), z, linear rgb, tinted]; 0.86 x 0.62 x 0.3 on two steel feet, a round fan,
//   a taped pipe pair from the valve cover into the foot of the wall, a drain hose to
//   the pavement. The first FAR boxes alone stand for the unit past about 90 m (redrawn every 50 m walked, so never up close).
//   tinted: takes the body colour of the unit.
const lin = c => c.map(v => v ** 2.2);
export const FAR = 2;
export const UNIT = (() => {
  const steel = lin([.36, .35, .34]), body = lin([.86, .86, .84]), dark = lin([.13, .14, .15]), tape = lin([.8, .79, .75]), hose = lin([.55, .56, .55]), L = [];
  L.push([.86, .62, .3, 0, .12, .17, body, 1]);
  L.push([.5, .5, .012, .14, .18, .325, dark]); // the round fan and its wire guard are drawn on it (box-surface.js)
  for (const a of [-.3, .3]) L.push([.05, .12, .36, a, 0, .17, steel]);
  L.push([.006, .58, .004, -.2, .14, .3205, dark], [.14, .07, .004, -.32, .58, .3205, lin([.6, .62, .64])]);
  L.push([.87, .02, .31, 0, .735, .17, lin([.78, .77, .73]), 1]);
  L.push([.05, .24, .14, -.45, .2, .1, lin([.76, .76, .73]), 1]);
  L.push([.055, .16, .055, -.45, .14, .1, tape], [.055, .055, .3, -.45, .13, -.05, tape], [.13, .13, .012, -.45, .095, -.194, lin([.7, .68, .64])]);
  L.push([.024, .2, .024, -.47, .02, .06, hose], [.024, .024, .3, -.47, .004, .2, hose]);
  return L;
})();
// body colours in linear light, times the box colour: new, usual, usual, yellowed, yellowed, dusty grey, grimy (estimates)
const AGE = [[1.14, 1.15, 1.18], [1, 1, 1], [.93, .93, .91], [1.02, .93, .73], [.9, .8, .6], [.68, .69, .69], [.58, .54, .47]];

// Air conditioners and outdoor tables both need a real shop and its
// current near building. Keep each layer's placement and drawing separate.
export function trackShopFurniture({ radius, max, place, draw, onTick, dispose }) {
  const tiles = new Map();
  let key = '', dead = false, owner = null, colls = [];
  // A shop list belongs to this near building list. Never reattach a
  // pending result after the chunk has been replaced or unloaded.
  function request(st, k, tx, tz, own) {
    const tile = { tx, tz, own };
    tiles.set(k, tile);
    const finish = rows => {
      if (tiles.get(k) !== tile) return;
      tile.rows = rows || [];
      key = '';
    };
    Promise.resolve(st.shopsAt(tx, tz)).then(finish, () => finish(null));
  }

  function remove() {
    if (colls.length) owner.removeExtra(colls);
    colls = [];
    owner = null;
  }
  const timer = setInterval(() => {
    if (dead || globalThis.__koopRush) return;
    const g = globalThis.__game, P = g?.st?.pos, sr = g?.streamer;
    if (!P || !sr?.shopsAt || !sr.collider?.kindAt) return;
    onTick?.(g);
    const x0 = Math.floor((P.x - radius) / 500), x1 = Math.floor((P.x + radius) / 500);
    const z0 = Math.floor((P.z - radius) / 500), z1 = Math.floor((P.z + radius) / 500);
    for (const [k, tile] of tiles) {
      if (sr.collider.byChunk?.get(k) !== tile.own || !sr.isChunkLoaded?.(tile.tx, tile.tz)) {
        tiles.delete(k);
        if (tile.items?.length) key = '';
      }
    }
    const nearby = [];
    for (let tx = x0; tx <= x1; tx++) for (let tz = z0; tz <= z1; tz++) {
      const k = tx + ',' + tz, own = sr.collider.byChunk?.get(k);
      if (own && !tiles.has(k) && sr.isChunkLoaded?.(tx, tz)) request(sr, k, tx, tz, own);
      const tile = tiles.get(k);
      if (tile?.rows) nearby.push(tile);
    }
    const k = [Math.round(P.x / 50), Math.round(P.z / 50), x0, x1, z0, z1].join(',');
    if (k === key) return;
    key = k;
    remove();
    owner = sr.collider;
    const visible = [], start = performance.now();
    for (const tile of nearby) {
      // Only uncached placement needs a time budget. A pending shop
      // request wakes this layer when it completes.
      if (!tile.items && performance.now() - start > 6) { key = ''; continue; }
      tile.items ||= place(g, tile.own, tile.rows);
      if (!tile.items) { key = ''; continue; }
      for (const item of tile.items) {
        if (visible.length >= max) break;
        if ((item[0] - P.x) ** 2 + (item[2] - P.z) ** 2 > radius * radius) continue;
        visible.push(item);
        colls.push(item[item.length - 1]);
      }
    }
    if (colls.length) owner.addExtra(colls);
    draw(visible);
  }, 1000);
  return {
    get count() { return colls.length; },
    dispose() {
      if (dead) return;
      dead = true; clearInterval(timer);
      tiles.clear();
      remove();
      dispose();
    },
  };
}

export function createShopAc({ THREE }, scene) {
  const o3 = new THREE.Object3D(), lm = new THREE.Matrix4(), V = new THREE.Vector3(), Q = new THREE.Quaternion(), S = new THREE.Vector3();
  const BM = new Float32Array(MAX * UNIT.length * 16), BC = new Float32Array(MAX * UNIT.length * 3);
  let mesh = null;
  function paintedFronts(g, own) {
    for (const e of g.streamer.relief?.tiles?.values() || []) {
      if (g.streamer.collider.byChunk.get(e.tx + ',' + e.tz) !== own) continue;
      const a = (e.waiting ? e.back : e)?.group?.userData.shopGeo?.attributes;
      if (a?.position?.array?.length && a.normal?.array?.length && a.uv?.array?.length) return shopFronts(a.position.array, a.normal.array, a.uv.array, 0, 0, Infinity);
    }
    return [];
  }
  function place(g, own, rows) {
    const coll = g.streamer.collider;
    const out = [], BG = new Map();
    for (const q of own) if (isBldg(q)) for (let a = Math.floor(q.x0 / 20); a <= Math.floor(q.x1 / 20); a++) for (let b = Math.floor(q.z0 / 20); b <= Math.floor(q.z1 / 20); b++) (BG.get(a * 4099 + b) || BG.set(a * 4099 + b, []).get(a * 4099 + b)).push(q);
    // wide pavements and forecourts are often plain paved ground (kind 0), not kerbed pavement strips (kind 2)
    const isPave = (x, z) => coll.kindAt(x, z) !== 1 && !coll.hits?.({ x, z }, .05) && g.coverAt?.(x, z) !== 3, isRoad = (x, z) => coll.kindAt(x, z) === 1;
    const yAt = (x, z) => { const y = coll.sidewalkAt(x, z); return y > -1e8 ? y : g.heightAt(x, z); };
    const stores = rows.filter(s => isConv(s[4]));
    let fronts = null;
    for (const s of rows) {
      const [x, z, , cat, name] = s, seed = Math.round(x * 10) * 7919 + Math.round(z * 10);
      if (hash(seed, 71) >= share(cat) || isConv(name)) continue;
      if (coll.warmAt && coll.warmAt(x, z, .4) === false) { return null; }
      const b = (BG.get(Math.floor(x / 20) * 4099 + Math.floor(z / 20)) || []).find(o => x >= o.x0 && x <= o.x1 && z >= o.z0 && z <= o.z1 && pip(x, z, o.pts));
      if (!b) continue;
      const f = frontFace(b.pts, x, z, isPave, isRoad);
      if (!f) continue;
      const [ax, az, ux, uz, nx, nz, t0, L] = f, side = hash(seed, 72) < .5 ? -1 : 1, off = 1.6 + .8 * hash(seed, 73);
      let put = null;
      fronts ||= paintedFronts(g, own);
      for (const t of piers(fronts, f) || [t0 + side * off, t0 - side * off]) {
        if (t < .6 || t > L - .6) continue;
        const cx = ax + ux * t + nx * .2, cz = az + uz * t + nz * .2;
        if (stores.some(q => Math.hypot(q[0] - cx, q[1] - cz) < 4.5)) continue;
        // Half diagonal of the .96 x .40 m collider, centred on the stand.
        if (atPorch(b, cx + nx * .17, cz + nz * .17, .52)) continue;
        // the whole footprint on plain pavement (no crossing paint), with room to walk past
        const ok = [[-.5, .05], [.5, .05], [-.5, .4], [.5, .4], [0, 1.8]].every(([a, b2]) => { const px = cx + ux * a + nx * b2, pz = cz + uz * a + nz * b2; return isPave(px, pz) && !(coll.kindAt(px, pz) === 1); });
        if (!ok || out.some(q => (q[0] - cx) ** 2 + (q[2] - cz) ** 2 < 6.25)) continue;
        put = [cx, cz]; break;
      }
      if (!put) continue;
      const [cx, cz] = put, y = yAt(cx, cz), yaw = Math.atan2(nx, nz), h = .48, d = .2;
      const pts = new Float32Array(8);
      [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([a, b2], i) => { pts[i * 2] = cx + ux * a * h + nx * (.17 + b2 * d); pts[i * 2 + 1] = cz + uz * a * h + nz * (.17 + b2 * d); });
      let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity;
      for (let i = 0; i < 8; i += 2) { x0 = Math.min(x0, pts[i]); x1 = Math.max(x1, pts[i]); z0 = Math.min(z0, pts[i + 1]); z1 = Math.max(z1, pts[i + 1]); }
      out.push([cx, y, cz, yaw, { pts, x0, z0, x1, z1, top: y + .75, shopAc: 1 }]);
    }
    return out;
  }
  function draw(visible) {
    mesh ||= boxPool(THREE, scene);
    const p = globalThis.__game?.st?.pos;
    let nb = 0;
    for (const [x, y, z, yaw] of visible) {
      o3.position.set(x, y - .01, z); o3.rotation.set(0, yaw, 0); o3.updateMatrix();
      const n = p && Math.hypot(x - p.x, z - p.z) > 90 ? FAR : UNIT.length, c = AGE[Math.floor(hash(Math.round(x * 10) * 7919 + Math.round(z * 10), 74) * AGE.length)];
      for (let i = 0; i < n; i++) {
        const [w, h, d, bx, by, bz, rgb, tinted] = UNIT[i];
        lm.compose(V.set(bx, by + h / 2, bz), Q, S.set(w, h, d)).premultiply(o3.matrix).toArray(BM, nb * 16);
        for (let k = 0; k < 3; k++) BC[nb * 3 + k] = tinted ? rgb[k] * c[k] : rgb[k];
        nb++;
      }
    }
    mesh.set('shop-ac', BM, BC, nb);
  }
  return trackShopFurniture({
    radius: R, max: MAX, place, draw,
    dispose() {
      if (mesh) { mesh.clear('shop-ac'); mesh.release(); }
    },
  });
}
