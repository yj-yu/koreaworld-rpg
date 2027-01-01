// Shop air conditioner outdoor units (상가 실외기) on the pavement against the shop front: a common sight on older Seoul shopping
//   streets, where a ground floor shop's split air conditioner has its outdoor unit on a low steel stand beside the door.
//   Who: the real shops of the chunk (streamer.shopsAt, the same places as the shop signs); about 45 % of food places and 30 % of
//   other shops (hash per shop). The share is an estimate; newer buildings hide units on roofs or in service yards, so commercial
//   streets keep the same share everywhere (not measured street by street).
//   Where: on the wall of the building that holds the shop point, on the face nearest to it that opens on a pavement, 1.6 to 2.4 m to
//   one side of the point (the door side is unknown), 0.22 m off the wall, only on a face with a road within 10 m and 1.8 m of free
//   ground in front; never on a road, in a building or in baked solid furniture, and at least 2.5 m from another unit.
//   Shop doors, goods on show, delivery bikes, flower pots and boards are laid out by other layers and arrive later, some only near the
//   player. So the last word falls when the unit comes near (fit): it slides along the wall to a free place, or is left out.
//   Before a painted shop front it stands at the pier between two windows without a door beside it (piers below), not before the
//   middle of the glass. Convenience stores have none on the pavement: theirs are on the roof or behind the building (estimate).
//   Drawing: 29 boxes per near unit (5 past about 90 m) in the shared street box pool (box-pool.js, no draw call of its own); units are solid (collider extra).
//   Out of the main bundle (public/props-ext, loaded by sign-extras.js).
//
// Backs and sides of shop buildings (createShopBacks): the kitchen of an eating place blows out through a galvanised duct. A fan box on two
//   brackets hangs just above head height, a square duct climbs the wall past the roof and turns outward, held by a steel angle at each floor,
//   with grease and dirt drawn down from its joints. At another wall end or window pier hang the outdoor units of the floors one
//   above the other, over the row of electricity meters of the tenants.
//   Who: buildings with a registered shop (streamer.shopsAt), low and mid rise. DUCT of those with an eating place, STACK of all.
//   Where: only walls that are not a shop front and do not look out on a main street (signs hang there), seen from a road, on the first .75 m of a wall without windows (sideKit in
//   alley-life.js keeps its windows further in) or on the pier between two window bays (bays read from facade-relief.js).
//   One that would cross a shop board or a projecting sign is left out (wall-signs.js).
//   Shares, sizes, colours and which wall are estimates (추정): no public data lists them. No gas cylinders: whether a street has a gas main is not known.
//   Drawing: the shared street box pool, +0 draw calls, at most BACKS boxes (12 triangles each), nearest first. Nothing here is solid.
import { hash, isBldg, pip, riser, segGridSteps, swapExtra, wallKit } from './alley-life.js';
import { boxPool } from './box-pool.js';
import { garages } from './garages.js';
import { FRAME, wallClass } from './facade-relief.js';
import { wallReader } from './house-gates.js';
import { shopFronts } from './shop-frames.js';
import { signsRev, wallSigns } from './wall-signs.js';
import { dropTurn, nextTurn } from '../lib/build-turn.js';
const R = 200, MAX = 700, PIECE = 16, COLD = 'cold'; // PIECE: shops looked at in the first piece, then 4 at a time
// Convenience stores by name.
export const isConv = name => /^(CU(?![A-Za-z])|GS25|GS 25|세븐일레븐|7-?ELEVEN|이마트24|emart24|미니스톱|씨스페이스|스토리웨이)|편의점/i.test(String(name || '').trim());
export const share = cat => (cat === 0 ? .45 : cat <= 5 ? .3 : 0);
// Piers of the painted shop fronts on the wall from (ax, az) along u: distances from its start, nearest to t first, at most 6 m
// away. null = no painted front there. The doors of an odd and an even window stand beside each other, so only every
// second pier has glass on both sides (door in shop.1.1.glsl).
export function piers(fronts, [ax, az, ux, uz, nx, nz, t, L]) {
  let out = null;
  for (const front of fronts) {
    // read by index: a chunk has over a thousand fronts and nearly all face another way or stand elsewhere
    if (front[4] * nx + front[5] * nz < .98) continue;
    const x = front[0], z = front[1], rx = front[2], rz = front[3], width = front[8], first = front[9], dir = front[10], bays = front[11];
    if (Math.abs((x - ax) * nx + (z - az) * nz) > .8) continue;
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
  const faces = [];
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n, ax = P[i * 2], az = P[i * 2 + 1], dx = P[j * 2] - ax, dz = P[j * 2 + 1] - az, L = Math.hypot(dx, dz);
    if (L < 3) continue;
    const ux = dx / L, uz = dz / L, nx = sg * uz, nz = -sg * ux, t = Math.max(0, Math.min(L, (x - ax) * ux + (z - az) * uz)), d = Math.hypot(ax + ux * t - x, az + uz * t - z);
    faces.push([d, ax, az, ux, uz, nx, nz, t, L]);
  }
  // Nearest first (equal ones in the order of the outline), so that the ground is read for no more faces than needed.
  for (const [, ax, az, ux, uz, nx, nz, t, L] of faces.sort((a, b) => a[0] - b[0])) {
    const px = ax + ux * t, pz = az + uz * t;
    if (!isPave(px + nx * .6, pz + nz * .6) || !isPave(px + nx * 1.8, pz + nz * 1.8)) continue;
    let road = false;
    for (let e = 2.5; e <= 10 && !road; e += .75) road = isRoad(px + nx * e, pz + nz * e);
    if (road) return [ax, az, ux, uz, nx, nz, t, L];
  }
  return null;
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

// Metres from the wall point (x, z), going out along (nx, nz), to the middle of the yellow guide strip that the pavement shader draws
//   2.35 m behind the kerb (road.1.1.glsl isTac, .3 m wide), or Infinity where there is no kerb within `most`
export function guideStrip(coll, x, z, nx, nz, most = 8) {
  let paved = false;
  for (let e = .3; e <= most; e += .1) {
    const k = coll.kindAt(x + nx * e, z + nz * e), w = k === 2 ? coll.walkEdge?.(x + nx * e, z + nz * e) : null;
    if (w != null && Math.abs(w - 2.35) < .06) return e; // on the paint: paved shopping streets have no kerb to count from
    if (k === 2) paved = true; else if (k === 1) return paved ? e - 2.35 : Infinity; else if (paved) return Infinity;
  }
  return Infinity;
}
// What the other layers put in front of the shops: [x, z, half width along the wall, half depth, yaw]. Doors keep a metre free.
//   shop-fronts.js items: t 0 with a negative depth = glass door, t 1 in phase 2 = goods on show, t 2 = tables, t 3 = delivery bike.
//   Things that are only there by day or by night count at all hours. far = how far out that layer is laid (0: not there yet).
//   Stair towers of villas (rooftops.js) keep their whole front and the doorstep free: a unit stood on the step (Haebangchon, 2026-12).
export function stairFronts(scene, P, r = 220) {
  const m = scene?.children?.find(o => o.name === 'villa-stair-entry' && o.instanceMatrix), A = m?.instanceMatrix.array, out = [];
  for (let i = 0; i < (m?.count || 0) * 16; i += 16) {
    const x = A[i + 12], z = A[i + 14], l = Math.hypot(A[i + 8], A[i + 10]) || 1; // the third column points out of the wall
    if (Math.abs(x - P.x) < r && Math.abs(z - P.z) < r) out.push([x + A[i + 8] / l * .9, z + A[i + 10] / l * .9, 1.8, .95, Math.atan2(A[i + 8], A[i + 10])]);
  }
  return out;
}
export function shopStuff(g, P) {
  const out = [...[...g.scene?.userData?.streetGoods?.by.values() || []].flat().filter(q => Math.abs(q[0] - P.x) < 220 && Math.abs(q[1] - P.z) < 220), ...stairFronts(g.scene, P)], fronts = g.boards?.life, spread = L => { let m = 0; for (const q of L) { const d = Math.hypot(q.x - P.x, q.z - P.z); if (d > m) m = d; } return m; };
  if (!g.boards) return { out, far: Infinity, laid: () => false, none: true }; // the first seconds of a game
  if (!fronts?.items) return { out, far: 0 }; // still loading
  for (const q of fronts.items) {
    const nx = Math.sin(q.yaw), nz = Math.cos(q.yaw);
    if (q.t === 0 && q.s?.[2] < 0) out.push([q.x + nx * .5, q.z + nz * .5, .55, .5, q.yaw]); // a metre to step out into
    else if (q.t === 1 && q.ph === 2) out.push([q.x + nx * .5, q.z + nz * .5, .72, .47, q.yaw]);
    else if (q.t === 2) out.push([q.x, q.z, .95, .95, q.yaw, 1]); // stands there after dark only
    else if (q.t === 3) out.push([q.x, q.z, .4, .95, q.yaw]);
  }
  for (const q of g.boards.items || []) out.push([q.x, q.z, .36, .36, 0]);
  for (const q of g.alleyPots?.items || []) out.push([q.x + Math.cos(q.yaw) * .15, q.z - Math.sin(q.yaw) * .15, q.tub ? 1.35 : 1.25, .35, q.yaw]);
  const far = spread(fronts.items);
  // the fronts of one block come with its chunk: nothing at all by the wall means they are still on the way, or the wall has none
  const laid = item => fronts.items.some(q => Math.abs(q.x - item[0]) < 8 && Math.abs(q.z - item[2]) < 8);
  return { out, laid, far: fronts.busy ? 0 : far < 40 ? 100 : far - 12 };
}
// Is a box (half sizes a along its local x, b along its local z) clear of all that? Two turned boxes, by the separating axes.
export function clearOf(list, x, z, yaw, a, b) {
  for (const [u, v, c, d, w] of list) {
    const dx = u - x, dz = v - z;
    if (dx * dx + dz * dz > (a + b + c + d) ** 2) continue;
    const C = Math.cos(yaw), S = Math.sin(yaw), E = Math.cos(w), F = Math.sin(w), co = Math.abs(C * E + S * F), si = Math.abs(C * F - S * E);
    if (Math.abs(dx * C - dz * S) < a + c * co + d * si && Math.abs(dx * S + dz * C) < b + c * si + d * co &&
        Math.abs(dx * E - dz * F) < c + a * co + b * si && Math.abs(dx * F + dz * E) < d + a * si + b * co) return false;
  }
  return true;
}

// Air conditioners and outdoor tables both need a real shop and its
// current near building. Keep each layer's placement and drawing separate.
// An item is [x, y, z, yaw, ..., collider]. With item.fit(stuff, shown) the layer decides once, near the player, whether and where
//   it stands, once the shop fronts beside it are laid out.
// place() returns the items, or null to be asked again. As a generator it is worked off in pieces: the first at once, the others in
//   the time that frames leave over (src/frame-work.js). It yields COLD where the street's surface is not built yet.
export function trackShopFurniture({ radius, max, place, draw, onTick, dispose }) {
  // A fitting is allowed to overlap this layer's last placements. Keep
  // them solid for everyone else, even while a placement job yields.
  // Jobs share this set so resumed work sees the current boxes.
  const tiles = new Map(), ignore = new Set();
  let key = '', dead = false, owner = null, colls = [], wait = 0, open = false, fronts = null, goods = 0;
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

  // Runs until the items are there (or null: ask again on the next tick, tile.steps then goes on where it stopped).
  function* pieces(k, tile) {
    for (;;) {
      const r = tile.steps.next();
      if (r.done) { tile.steps = null; return r.value; }
      if (r.value === COLD) return null;
      yield;
      if (dead || tiles.get(k) !== tile) return null; // the chunk has gone meanwhile
    }
  }
  function lay(g, k, tile) {
    if (!tile.steps) {
      const made = place(g, tile.own, tile.rows, ignore);
      if (!made?.next) return made;
      tile.steps = made;
    }
    const steps = pieces(k, tile), work = globalThis.__koopWork;
    let r = steps.next();
    while (!r.done && !work) r = steps.next();
    if (r.done) return r.value;
    tile.job = work.run(steps).then(items => {
      tile.job = null;
      if (dead || tiles.get(k) !== tile) return;
      tile.items = items;
      key = '';
      if (items) update();
    }, e => { tile.job = tile.steps = null; console.warn('[shop furniture]', e.message); });
    return null;
  }
  function remove() {
    if (colls.length) owner.removeExtra(colls);
    colls = [];
    ignore.clear();
    owner = null;
  }
  function update() {
    if (dead || globalThis.__koopRush) return;
    const g = globalThis.__game, P = g?.st?.pos, sr = g?.streamer;
    if (!P || !sr?.shopsAt || !sr.collider?.kindAt) return;
    if (owner && owner !== sr.collider) {
      // Tile jobs and fitting callbacks hold the collider they started on.
      tiles.clear(); remove(); key = '';
    }
    owner = sr.collider;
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
      if (tile?.rows) nearby.push([k, tile]);
    }
    const dark = +(sr.mats?.shop?.emissiveIntensity > .8);
    const k = [Math.round(P.x / 50), Math.round(P.z / 50), x0, x1, z0, z1, dark, garages.rev].join(',');
    const now = g.boards?.life?.items;
    // a dressed street came or went (street-clear.js): everything finds its place anew
    const v = g.scene?.userData?.streetGoods?.v || 0;
    if (v !== goods) { goods = v; key = ''; for (const t of tiles.values()) for (const q of t.items || []) q.done = q.out = false; }
    if (k === key && !(wait && ++wait > 3) && !(open && now !== fronts)) return;
    key = k;
    wait = 0; open = false; fronts = now;
    const visible = [], boxes = [];
    let stuff = null, start = 0, refit = false;
    for (const [k, tile] of nearby) {
      // Only uncached placement needs a time budget, and one chunk always gets its turn.
      // A pending shop request wakes this layer when it completes.
      if (tile.job) continue;
      if (!tile.items && start && performance.now() - start > 3) { key = ''; continue; }
      if (!tile.items) { start ||= performance.now(); refit = true; tile.items = lay(g, k, tile); }
      if (!tile.items) { if (!tile.job) key = ''; continue; }
      for (const item of tile.items) {
        if (visible.length >= max) break;
        const far2 = (item[0] - P.x) ** 2 + (item[2] - P.z) ** 2;
        if (far2 > radius * radius || item.out || garages.at(item[0], item[2])) continue; // none in the way into an open work bay or a hardware shop
        if (item.fit && !item.done) {
          stuff ||= shopStuff(g, P);
          if (far2 > stuff.far ** 2) { open = true; if (far2 < 1e4) wait = 1; if (item.seen) { visible.push(item); boxes.push(item[item.length - 1]); } continue; }
          // no shop front there yet: look again for a minute and whenever that layer is laid anew; meanwhile it shows where it is
          item.done = stuff.laid(item);
          if (!item.done) open = true;
          if (!item.done && !stuff.none && (item.tries = (item.tries || 0) + 1) < 15) wait = 1;
          refit = true;
          if (!item.fit(stuff.out, visible)) { item.out = item.done; continue; }
        }
        item.seen = true;
        if (item.dayOnly && dark) continue;
        visible.push(item);
        boxes.push(item[item.length - 1]);
      }
    }
    // A placement pass used to take all the boxes away up front.
    // If any shifted, reinstall them in the same order at the end.
    if (!refit) swapExtra(owner, colls, boxes);
    else if (boxes.length !== colls.length || boxes.some((b, i) => b !== colls[i])) {
      if (colls.length) owner.removeExtra(colls);
      if (boxes.length) owner.addExtra(boxes);
    }
    colls = boxes;
    ignore.clear();
    for (const b of boxes) ignore.add(b);
    draw(visible);
  }
  const timer = setInterval(update, 1000);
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
  function* place(g, own, rows, ignore) {
    const coll = g.streamer.collider;
    const out = [], BG = new Map();
    for (const q of own) if (isBldg(q)) for (let a = Math.floor(q.x0 / 20); a <= Math.floor(q.x1 / 20); a++) for (let b = Math.floor(q.z0 / 20); b <= Math.floor(q.z1 / 20); b++) (BG.get(a * 4099 + b) || BG.set(a * 4099 + b, []).get(a * 4099 + b)).push(q);
    // wide pavements and forecourts are often plain paved ground (kind 0), not kerbed pavement strips (kind 2)
    const isPave = (x, z) => coll.kindAt(x, z) !== 1 && !coll.hits?.({ x, z }, .05, undefined, ignore) && g.coverAt?.(x, z) !== 3, isRoad = (x, z) => coll.kindAt(x, z) === 1;
    const yAt = (x, z) => { const y = coll.sidewalkAt(x, z); return y > -1e8 ? y : g.heightAt(x, z); };
    const stores = rows.filter(s => isConv(s[4]));
    let fronts = null, looked = 0;
    for (const s of rows) {
      const [x, z, , cat, name] = s, seed = Math.round(x * 10) * 7919 + Math.round(z * 10);
      if (hash(seed, 71) >= share(cat) || isConv(name)) continue;
      if (++looked >= PIECE && looked % 4 === 0) yield;
      // Each question builds a little of the street's surface. Come back to this shop, do not start again.
      while (coll.warmAt && coll.warmAt(x, z, .4) === false) yield COLD;
      const b = (BG.get(Math.floor(x / 20) * 4099 + Math.floor(z / 20)) || []).find(o => x >= o.x0 && x <= o.x1 && z >= o.z0 && z <= o.z1 && pip(x, z, o.pts));
      if (!b) continue;
      const f = frontFace(b.pts, x, z, isPave, isRoad);
      if (!f) continue;
      const [ax, az, ux, uz, nx, nz, t0, L] = f, side = hash(seed, 72) < .5 ? -1 : 1, off = 1.6 + .8 * hash(seed, 73);
      let put = null;
      fronts ||= paintedFronts(g, own);
      const pier = piers(fronts, f);
      const spot = t => {
        if (t < .6 || t > L - .6) return null;
        const cx = ax + ux * t + nx * .2, cz = az + uz * t + nz * .2;
        if (stores.some(q => Math.hypot(q[0] - cx, q[1] - cz) < 4.5)) return null;
        // Half diagonal of the .96 x .40 m collider, centred on the stand.
        if (atPorch(b, cx + nx * .17, cz + nz * .17, .52)) return null;
        // the whole footprint on plain pavement (no crossing paint), with room to walk past
        const ok = [[-.5, .05], [.5, .05], [-.5, .4], [.5, .4], [0, 1.8]].every(([a, b2]) => { const px = cx + ux * a + nx * b2, pz = cz + uz * a + nz * b2; return isPave(px, pz); });
        return ok && Math.abs(guideStrip(coll, ax + ux * t, az + uz * t, nx, nz, 3.4) - .37) > .4 ? [cx, cz] : null;
      };
      let tp = 0;
      for (const t of pier || [t0 + side * off, t0 - side * off]) {
        const p = spot(t);
        if (p && !out.some(q => (q[0] - p[0]) ** 2 + (q[2] - p[1]) ** 2 < 6.25)) { put = p; tp = t; break; }
      }
      if (!put) continue;
      const yaw = Math.atan2(nx, nz), h = .48, d = .2;
      const body = ([cx, cz]) => {
        const y = yAt(cx, cz), pts = new Float32Array(8);
        [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([a, b2], i) => { pts[i * 2] = cx + ux * a * h + nx * (.17 + b2 * d); pts[i * 2 + 1] = cz + uz * a * h + nz * (.17 + b2 * d); });
        let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity;
        for (let i = 0; i < 8; i += 2) { x0 = Math.min(x0, pts[i]); x1 = Math.max(x1, pts[i]); z0 = Math.min(z0, pts[i + 1]); z1 = Math.max(z1, pts[i + 1]); }
        return [cx, y, cz, yaw, { pts, x0, z0, x1, z1, top: y + .75, shopAc: 1 }];
      };
      const item = body(put);
      item.fit = (stuff, shown) => {
        // before a painted front only its piers will do
        for (const t of pier ? [tp, ...pier.filter(t => t !== tp)] : [0, .6, -.6, 1.2, -1.2, 1.8, -1.8, 2.4, -2.4].map(dt => tp + dt)) {
          const p = t === tp ? put : spot(t);
          // solid things that came in after the first choice (a street planter, a cabinet): points of the footprint, off the wall itself
          if (!p || globalThis.__marketFloor?.(p[0], p[1], 0) || !clearOf(stuff, p[0] + nx * .17, p[1] + nz * .17, yaw, h, d) || shown.some(q => (q[0] - p[0]) ** 2 + (q[2] - p[1]) ** 2 < 6.25)) continue;
          if ([-.45, 0, .45].some(a => [.05, .35].some(b2 => coll.hits?.({ x: p[0] + ux * a + nx * b2, z: p[1] + uz * a + nz * b2 }, .12, undefined, ignore)))) continue;
          if (p[0] === item[0] && p[1] === item[2] && yAt(p[0], p[1]) === item[1]) return true;
          body(p).forEach((v, i) => { item[i] = v; });
          return true;
        }
        return false;
      };
      out.push(item);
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

const DUCT = .62, STACK = .5, BACKS = 165, BACK_R = 90, BACK_NEAR = 26, END_W = .74;
const ZINC = [.4, .42, .43], ANGLE = [.2, .2, .195], IRON = [.2, .205, .2], CASE = [.72, .71, .66], HOLE = [.012, .012, .013], METER = [.5, .5, .47], GLASS = [.05, .06, .065];

// Free upright strips on the walls of one building: [x, z, nx, nz, width, free depth in front, seen], best seen first.
//   faceAt, free: wallReader. road(x, z): class of the road there, 9 off the roads. blind: walls without a face really are plain walls
export function* backStrips(P, faceAt, free, road, blind = true) {
  const n = P.length >> 1, out = [];
  let s = 0, drawn = false;
  for (let i = 0; i < n; i++) { const j = (i + 1) % n; s += P[i * 2] * P[j * 2 + 1] - P[j * 2] * P[i * 2 + 1]; }
  const sg = s < 0 ? -1 : 1;
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n, x = P[i * 2], z = P[i * 2 + 1], dx = P[j * 2] - x, dz = P[j * 2 + 1] - z, L = Math.hypot(dx, dz);
    if (L < 1) continue;
    const ux = dx / L, uz = dz / L, nx = sg * uz, nz = -sg * ux, f = faceAt(x + dx / 2, z + dz / 2), at = [];
    if (f) {
      const [F, o] = f, lift = F[o + 10];
      if (lift >= 5000) return []; // a modelled facade
      drawn = true;
      if (lift > .8 || L < 3) continue; // a shop front
      const u0 = F[o + 6], du = F[o + 7] - u0, bay = L / Math.abs(du), back = (F[o + 2] - F[o]) * ux + (F[o + 3] - F[o + 1]) * uz < 0;
      const w = 2 * FRAME[wallClass(F[o + 17], F[o + 18], F[o + 19], 0, F[o + 20], F[o], F[o + 1], F[o + 4] - lift)[0]] * bay - .1, a = Math.min(u0, u0 + du);
      if (w < .42) continue;
      for (let u = Math.ceil(a + .5); u < a + Math.abs(du) - .5; u++) { const t = (u - u0) / du * L; at.push([back ? L - t : t, w]); }
    } else if (blind && L >= 2.6) at.push([.05 + END_W / 2, END_W], [L - .05 - END_W / 2, END_W]);
    // a wall on a main street or a neighbourhood through road carries the signs, whatever its ground floor is
    let front = false;
    for (let e = .8; e < 16 && !front; e += 1) { const px = x + dx / 2 + nx * e, pz = z + dz / 2 + nz * e; if (!free(px, pz)) break; front = road(px, pz) < 5; }
    if (front) continue;
    for (const [t, w] of at) {
      const cx = x + ux * t, cz = z + uz * t, ok = d => [-.5, 0, .5].every(e => free(cx + nx * d + ux * w * e, cz + nz * d + uz * w * e));
      let d = 0;
      for (const e of [.15, .45, .75, 1.1]) { if (!ok(e)) break; d = e; }
      if (d < .75) continue;
      // how much of the street sees it: rays to a road within 16 m
      let seen = 0;
      for (let k = 0; k < 9; k++) {
        const a = (k - 4) * .36, c = Math.cos(a), q = Math.sin(a), vx = nx * c + ux * q, vz = nz * c + uz * q;
        for (let e = .7; e < 16; e += 1.1) { const px = cx + nx * .3 + vx * e, pz = cz + nz * .3 + vz * e; if (!free(px, pz)) break; if (road(px, pz) < 7) { seen++; break; } }
      }
      if (seen) out.push([cx, cz, nx, nz, w, d, seen]);
      yield;
    }
  }
  return drawn ? out.sort((a, b) => b[6] - a[6]) : [];
}

// Boxes [x along, y, z out, sx, sy, sz, colour, near only] of a duct on a strip w wide and h m of wall. box-surface.js tells sheet metal by
//   its depth (.3437).
export function ductBoxes(w, h, seed) {
  const B = [], r = k => hash(seed, 120 + k), put = (x, y, z, sx, sy, sz, c, near = 0) => B.push([x, y, z, sx, sy, sz, c, near]);
  const W = Math.min(w - .06, .36 + .14 * r(0)), D = .3437, z = .06 + D / 2, y0 = 2.95, top = h + 1.2 + .5 * r(1), fan = Math.min(w + .04, W + .2);
  put(0, (y0 + top) / 2, z, W, top - y0, D, ZINC);
  put(0, 2.6, .3, fan, .74, .5, IRON);                          // fan box
  put(0, 1.98, .15, W * .85, .5, .3, ZINC.map(v => v * .6));    // out of the kitchen into the fan
  put(0, top + .16, .06 + .36, W + .02, .34, .72, ZINC);         // elbow, blows away from the wall
  put(0, top + .16, .785, W - .05, .27, .012, HOLE);
  const fl = Math.max(1, Math.round((h - 3) / 3.1));
  for (let f = 0; f < fl; f++) put(0, Math.min(h - .25, 4.3 + f * 3.1), .215, W + .1, .045, .4, ANGLE);
  put(0, 2.68, .6, fan * .5, .24, .1, ANGLE, 1);               // motor
  put(0, 3, z, W + .05, .05, D + .05, ZINC, 1);
  for (const e of [-1, 1]) put(e * (fan / 2 - .05), 2.205, .27, .045, .05, .54, ANGLE, 1);
  return B;
}

// Outdoor units one above the other from 2.7 m up and the meters below them.
export function stackBoxes(w, h, seed) {
  const B = [], r = k => hash(seed, 140 + k), put = (x, y, z, sx, sy, sz, c, near = 0) => B.push([x, y, z, sx, sy, sz, c, near]);
  const W = Math.min(.78, w - .02), n = Math.min(4, Math.max(1, Math.floor((h - 2.9) / .95)), 2 + Math.floor(r(0) * 2.6)), s = Math.min(.44, W * .57);
  for (let i = 0; i < n; i++) {
    const y = 2.98 + i * .95, c = AGE[Math.floor(r(1 + i) * AGE.length)];
    put(0, y, .27, W, .56, .29, CASE.map((v, k) => v * c[k]));
    put(W * .12, y, .421, s, s, .012, HOLE);
    for (const e of [-1, 1]) put(e * (W / 2 - .06), y - .3, .24, .04, .04, .48, ANGLE, 1);
  }
  put(-W / 2 + .02, 2.7 + n * .475, .06, .045, n * .95, .045, CASE); // taped pipes up the side
  const m = 2 + Math.floor(r(8) * 3), mw = Math.min(.15, (w - .06) / m - .02);
  if (r(9) < .7) {
    put(0, 1.72, .02, m * (mw + .02) + .05, .42, .04, IRON);
    for (let i = 0; i < m; i++) { const x = (i - (m - 1) / 2) * (mw + .02); put(x, 1.74, .09, mw, .24, .1, METER, 1); put(x, 1.79, .143, mw * .7, .075, .008, GLASS, 1); }
    put(0, 2.3, .03, .035, .78, .035, IRON, 1);
  }
  return B;
}

export function createShopBacks({ THREE }, scene, relief) {
  const G = () => globalThis.__game, tiles = new Map(), PM = new Float32Array(BACKS * 16), PC = new Float32Array(BACKS * 3);
  const M = new THREE.Matrix4(), T = new THREE.Matrix4(), stats = scene.userData.shopBacks = { all: [], boxes: 0, ms: 0 };
  let pool = null, dead = false, raf = 0, key = '';
  function* compute(tx, tz, F, own, rows) {
    const st = G().streamer, H = G().heightAt, out = [], { faceAt, free } = yield* wallReader(F, st.collider, tx, tz);
    yield;
    const cls = yield* segGridSteps((a, b) => st.roadsOfChunk(a, b), tx, tz), road = (x, z) => cls(x, z, 0), shops = new Map();
    for (const q of rows) { const k = Math.floor(q[0] / 20) * 4099 + Math.floor(q[1] / 20); (shops.get(k) || shops.set(k, []).get(k)).push(q); }
    yield;
    for (const b of own) {
      if (!isBldg(b) || b.k === 1 || b.k === 7 || b.gw || b.ridge || b.pil) continue;
      let shop = false, food = false;
      for (let x = Math.floor(b.x0 / 20); x <= Math.floor(b.x1 / 20); x++) for (let z = Math.floor(b.z0 / 20); z <= Math.floor(b.z1 / 20); z++)
        for (const q of shops.get(x * 4099 + z) || []) if (q[0] > b.x0 && q[0] < b.x1 && q[1] > b.z0 && q[1] < b.z1 && pip(q[0], q[1], b.pts)) { shop = true; food ||= q[3] === 0; }
      if (!shop) continue;
      const seed = Math.round((b.x0 + b.x1) * 2) * 7919 + Math.round((b.z0 + b.z1) * 2), duct = food && hash(seed, 101) < DUCT, stack = hash(seed, 102) < STACK;
      if (!duct && !stack) continue;
      const S = yield* backStrips(b.pts, faceAt, free, road, b.k === 2), used = [];
      if (!S.length) continue;
      // the pipes, meters and outdoor units that alley-life.js hangs on the same house, by the same rule
      const gy = H((b.x0 + b.x1) / 2, (b.z0 + b.z1) / 2), inOther = (x, z) => !free(x, z), pipes = riser(b.pts, gy, b.top, cls, inOther, seed, true) || [];
      const hung = [...pipes, ...wallKit(b.pts, b.top, gy, cls, inOther, seed, pipes.length ? [[pipes[0][0], pipes[0][2]]] : [], true) || []].filter(q => q[3] < 2);
      const hang = (make, need) => {
        const q = S.find(q => q[4] >= need && !hung.some(p => Math.hypot(p[0] - q[0], p[2] - q[1]) < q[4] / 2 + .35) && !used.some(p => Math.hypot(p[0] - q[0], p[1] - q[1]) < 1.3));
        if (!q) return;
        const [x, z, nx, nz, w, , seen] = q, y = H(x + nx * .3, z + nz * .3), h = b.top - y;
        if (!(h > 4.6 && h < 26)) return;
        const B = make(w, h, seed);
        used.push(q); out.push({ x, y, z, nx, nz, w, h, seen, duct: make === ductBoxes, B, tall: Math.max(...B.map(b => b[1] + b[4] / 2)) });
      };
      if (duct) hang(ductBoxes, .42);
      if (stack) hang(stackBoxes, .7);
    }
    return out;
  }
  function draw(px, pz) {
    const near = [], all = [], signs = wallSigns(G().streamer);
    for (const t of tiles.values()) for (const q of t.list || []) {
      if (globalThis.__marketFloor?.(q.x, q.z, 2.7)) continue; // a market has fronts of its own there (markets/floor.js)
      if (signs.hit(q.x, q.z, q.nx, q.nz, q.y + (q.duct ? 2.2 : 2.6), q.y + q.tall, q.w / 2 + .1)) continue; // behind a shop sign or in front of it
      all.push(q); const d = Math.hypot(q.x - px, q.z - pz); if (d < BACK_R) near.push([d, q]);
    }
    near.sort((a, b) => a[0] - b[0]);
    let n = 0;
    for (const [d, q] of near) {
      const B = d < BACK_NEAR ? q.B : q.B.filter(b => !b[7]);
      if (n + B.length > BACKS) break;
      T.makeRotationY(Math.atan2(q.nx, q.nz)).setPosition(q.x, q.y, q.z);
      for (const [x, y, z, sx, sy, sz, c] of B) { M.makeScale(sx, sy, sz).setPosition(x, y, z).premultiply(T).toArray(PM, n * 16); PC.set(c, n * 3); n++; }
    }
    stats.all = all; stats.boxes = n;
    if (n || pool) (pool ||= boxPool(THREE, scene)).set('shop-backs', PM, PC, n);
  }
  function pump() {
    raf = 0;
    const st = G()?.streamer, P = G()?.st?.pos;
    if (dead || !P || !st?.collider?.byChunk || !st.roadsOfChunk || !st.shopsAt || !G().heightAt) return;
    const t0 = performance.now(), X0 = Math.floor((P.x - BACK_R) / 500), X1 = Math.floor((P.x + BACK_R) / 500), Z0 = Math.floor((P.z - BACK_R) / 500), Z1 = Math.floor((P.z + BACK_R) / 500);
    let changed = false;
    for (const [k, t] of tiles) if (t.tx < X0 || t.tx > X1 || t.tz < Z0 || t.tz > Z1 || relief.faces(k) !== t.F || st.collider.byChunk.get(k) !== t.own) { tiles.delete(k); changed = true; }
    for (let tx = X0; tx <= X1; tx++) for (let tz = Z0; tz <= Z1; tz++) {
      const k = tx + ',' + tz, F = relief.faces(k), own = st.collider.byChunk.get(k);
      if (!F || !own || tiles.has(k)) continue;
      const t = { tx, tz, F, own, job: null, list: null };
      tiles.set(k, t);
      Promise.resolve(st.shopsAt(tx, tz)).then(rows => {
        if (tiles.get(k) !== t) return;
        if (rows) t.job = compute(tx, tz, F, own, rows); else tiles.delete(k); // not read yet: ask again
      }, () => {});
    }
    work: for (const t of tiles.values()) while (t.job) {
      const r = t.job.next();
      if (r.done) { t.job = null; t.list = r.value; changed = true; }
      if (performance.now() - t0 > 2) { if (t.job) raf = nextTurn(pump); break work; }
    }
    const next = Math.round(P.x / 8) + ',' + Math.round(P.z / 8) + ',' + signsRev(st) + ',' + scene.userData.marketFloorTurn;
    if (changed || next !== key) { key = next; draw(P.x, P.z); }
    stats.ms = Math.max(stats.ms, performance.now() - t0);
  }
  const timer = setInterval(() => { if (!raf && !dead) raf = nextTurn(pump); }, 500);
  return {
    dispose() {
      dead = true; clearInterval(timer); dropTurn(raf); tiles.clear();
      if (pool) { pool.clear('shop-backs'); pool.release(); pool = null; }
      delete scene.userData.shopBacks;
    },
  };
}
