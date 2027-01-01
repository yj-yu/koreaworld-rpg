// Street decoration landmarks (models/heroes/*-street.glb: canopies, stalls, lamp posts, planters dressed along famous streets)
//   were modelled from street outlines and some pieces land on the carriageway: a canopy post in the middle of a lane, a stall
//   across a side road. Cars drove through them (the models have no colliders). Real streets keep the carriageway clear.
// When such a model loads near the player, each separate piece (connected triangles) is checked once:
//   - its footprint centre lies on a carriageway (road class 0 to 4, inside the kerb by 0.2 m) and it starts lower than 4.5 m
//     above the ground (posts, stalls, low canopies; signs and arches high over the road stay): the piece is folded away
//   - a post that stays (taller than 2 m, under 0.7 m wide, standing on the ground) gets a small solid collider
//   The simple cafe tables among the pieces are replaced by proper ones, whole sets at a time (cafe-terraces.js),
//   and so are the planters and standing signs at the shop doors (street-planters.js).
//   What stands on the pavement at the shop doors of the model (planter boxes, stools, the new cafe sets) is listed in
//   scene.userData.streetGoods, so that air conditioners and shop tables (shop-ac.js) do not stand in it.
//   Pieces larger than 20 m across are left alone (a whole welded canopy is not cut in half).
// Out of the main bundle (public/props-ext, loaded by sign-extras.js); it polls the hero landmark group every 2 s.
import { drawSets, findSets, SERVES, settle, warmSets } from './cafe-terraces.js';
import { drawPlanters, dress, findPlanters } from './street-planters.js';
import { nextTurn } from '../lib/build-turn.js';
// A table centre has to be inside an actual ground-floor building. Ignore the extra
// colliders (lamps, landmarks...) as well as the separate list of prop obstacles.
const IGNORE_EXTRA = { has: () => true };
const NAME = /^lm-near-.*-street$/, MAXW = 20, LOW = 4.5;

export function createStreetClear({ THREE }, scene) {
  const G = () => globalThis.__game, active = new Map(), stats = scene.userData.streetClear = {};
  const goods = scene.userData.streetGoods = { v: 0, by: new Map() };
  let root = null, dead = 0;
  const v = new THREE.Vector3();
  // Pieces on the same stall often ask about the same few metres of
  // street. Share a candidate list within one job. The original 30 m
  // window and the final kerb distance still apply per piece.
  // cache: { cells, q }; q counts the road queries, so the caller can
  // end its slice after one. A shared list keeps each segment's extent.
  function onCar(st, cache, x, z) {
    const cx = Math.floor(x / 10) * 10 + 5, cz = Math.floor(z / 10) * 10 + 5;
    const key = cx + ',' + cz;
    let roads = cache.cells.get(key), box;
    if (!roads) {
      cache.q++;
      // The upper edge of this cell can touch a new 500 m tile. Avoid
      // pulling in a neighbouring tile the original query did not see.
      if ((cx + 35) % 500 === 0 || (cz + 35) % 500 === 0) roads = st.roadSegsAround(x, z, 30, 4);
      else {
        roads = st.roadSegsAround(cx, cz, 35, 4);
        box = new Float64Array(roads.length * 4);
        roads.forEach((s, i) => box.set([Math.min(s.ax, s.bx), Math.max(s.ax, s.bx), Math.min(s.az, s.bz), Math.max(s.az, s.bz)], i * 4));
        cache.cells.set(key, roads = { roads, box });
      }
    }
    if (roads.box) ({ roads, box } = roads);
    for (let i = 0; i < roads.length; i++) {
      const s = roads[i];
      if (box) { if (box[i * 4] > x + 30 || box[i * 4 + 1] < x - 30 || box[i * 4 + 2] > z + 30 || box[i * 4 + 3] < z - 30) continue; }
      else if (Math.min(s.ax, s.bx) > x + 30 || Math.max(s.ax, s.bx) < x - 30 ||
          Math.min(s.az, s.bz) > z + 30 || Math.max(s.az, s.bz) < z - 30) continue;
      const dx = s.bx - s.ax, dz = s.bz - s.az, L = dx * dx + dz * dz || 1, t = Math.max(0, Math.min(1, ((x - s.ax) * dx + (z - s.az) * dz) / L));
      if (Math.hypot(s.ax + dx * t - x, s.az + dz * t - z) < s.w / 2 - .2) return true;
    }
    return false;
  }
  // plaza_kit.light_pole has a 1.4 x .24 m cover and a separate glowing
  // strip. Quantisation can separate the parts by a few centimetres,
  // and a kerb can run right between the faces of the same lamp.
  function lampParts() {
    const cells = new Map(), lids = [];
    function collect(b, x, z, drop, r) {
      const w = b[3] - b[0], h = b[4] - b[1], d = b[5] - b[2];
      const pole = h > 4.3 && w < .3 && d < .3;
      if (!pole && !(h < .26 && d < .33 && (w > 1.2 && w < 1.5 || w < .04 && d > .1))) return;
      const k = Math.floor(x / 2) + ',' + Math.floor(z / 2);
      let a = cells.get(k);
      if (!a) cells.set(k, a = []);
      a.push({ b, x, z, pole, drop, r });
      if (h === 0 && Math.abs(w - 1.4) < .08 && Math.abs(d - .24) < .08) lids.push({ x, y: b[4], z });
    }
    function* match() {
      const faces = [];
      let n = 0;
      for (const { x, y, z } of lids) {
        if (++n % 64 === 0) yield;
        let shaft = false, standing = false;
        faces.length = 0;
        // The housing rises 16 cm from the shaft. Its lens hangs 8 cm
        // below the join. Only match faces within this envelope.
        for (let i = Math.floor((x - .78) / 2); i <= Math.floor((x + .78) / 2); i++)
          for (let j = Math.floor((z - .2) / 2); j <= Math.floor((z + .2) / 2); j++) {
            const list = cells.get(i + ',' + j);
            if (!list) continue;
            for (const p of list) {
              const b = p.b;
              if (p.pole) {
                if (Math.abs(p.x - x) >= .15 || Math.abs(p.z - z) >= .15 || Math.abs(b[4] + .16 - y) >= .08) continue;
                shaft = true;
                if (!p.drop.has(p.r)) standing = true;
              } else if (b[1] >= y - .32 && b[4] <= y + .05 && b[0] >= x - .78 && b[3] <= x + .78 &&
                         b[2] >= z - .2 && b[5] <= z + .2) faces.push(p);
            }
          }
        if (shaft) for (const { r, drop } of faces) {
          if (standing) drop.delete(r);
          else drop.add(r);
        }
      }
    }
    return { collect, match };
  }
  // Shops of one chunk: undefined while they load, null where there is no list (then no table set is judged by it)
  const shopLists = new Map();
  function shopsOf(st, tx, tz) {
    if (!st.shopsAt) return null;
    const k = tx + ',' + tz;
    if (!shopLists.has(k)) {
      if (shopLists.size > 63) shopLists.delete(shopLists.keys().next().value);
      shopLists.set(k, undefined);
      Promise.resolve(st.shopsAt(tx, tz)).then(a => shopLists.set(k, Array.isArray(a) ? a : null), () => shopLists.set(k, null));
    }
    return shopLists.get(k);
  }
  // returns false while the roads under the model are not loaded yet. A generator: a big street model has tens of thousands of
  //   vertices and hundreds of pieces, so the work runs in slices of a few ms (pump) instead of one long frame; same result
  function* cleanG(o, entry) {
    const g = G(), st = g?.streamer;
    if (!st?.roadSegsAround || !g.heightAt) return false;
    o.updateWorldMatrix(true, true);
    const meshes = [];
    o.traverse(m => m.isMesh && m.geometry?.index && meshes.push(m));
    const c = o.getWorldPosition(new THREE.Vector3());
    if (!st.roadSegsAround(c.x, c.z, 400, 7).length) return false;
    // every chunk under the model must be loaded, with the near-detail roads in the middle one, now and when the last slice ends:
    //   a model 500 m away can load while its chunks are near detail and run after they drop to mid detail (no road list), which
    //   left every piece standing (the checks are no longer one synchronous pass, so this can no longer be left to timing)
    // The boxes of its parts, which is a look at every vertex, a part at a time
    let boxed = 0;
    for (const m of meshes) if (!m.geometry.boundingBox) { if (boxed++) yield; m.geometry.computeBoundingBox(); }
    const bx = new THREE.Box3().setFromObject(o), mx = (bx.min.x + bx.max.x) / 2, mz = (bx.min.z + bx.max.z) / 2, under = () => {
      if (!st.isChunkLoaded) return true;
      if (st.roadsOfChunk && !st.roadsOfChunk(Math.floor(mx / 500), Math.floor(mz / 500)).length) return false;
      for (let tx = Math.floor(bx.min.x / 500); tx <= Math.floor(bx.max.x / 500); tx++) for (let tz = Math.floor(bx.min.z / 500); tz <= Math.floor(bx.max.z / 500); tz++) if (!st.isChunkLoaded(tx, tz)) return false;
      return true;
    };
    if (!under()) return false;
    // the shops under the model and a little beyond, for the cafe tables; one chunk without a list leaves the question open
    let shops = [], pending = false;
    for (let tx = Math.floor((bx.min.x - SERVES) / 500); tx <= Math.floor((bx.max.x + SERVES) / 500); tx++) for (let tz = Math.floor((bx.min.z - SERVES) / 500); tz <= Math.floor((bx.max.z + SERVES) / 500); tz++) {
      const a = shopsOf(st, tx, tz);
      if (a === undefined) pending = true; else if (!a) shops = null; else if (shops) shops = shops.concat(a);
    }
    if (pending) return false;
    let cut = 0, kept = 0;
    const boxes = [], seen = new Set(), roads = { cells: new Map(), q: 0 };
    const parts = [], terraces = [], planters = [], low = [], lamps = lampParts();
    for (const m of meshes) {
      const P = m.geometry.attributes.position, I = m.geometry.index, n = P.count, par = new Int32Array(n);
      // Large GLBs can have a single mesh spanning an entire market.
      // Let the pump check its time budget within a mesh as well.
      for (let i = 0; i < n; i++) {
        if (i && i % 8192 === 0) yield;
        par[i] = i;
      }
      const f = i => { while (par[i] !== i) { par[i] = par[par[i]]; i = par[i]; } return i; };
      for (let t = 0; t < I.count; t += 3) {
        if (t && t % (3 * 2048) === 0) yield;
        const a = f(I.getX(t)), b = f(I.getX(t + 1)), e = f(I.getX(t + 2));
        par[b] = a; par[e] = a;
      }
      yield;
      const bb = new Map();
      for (let i = 0; i < n; i++) {
        if (i && i % 2048 === 0) yield;
        const r = f(i);
        v.fromBufferAttribute(P, i).applyMatrix4(m.matrixWorld);
        let b = bb.get(r);
        if (!b) bb.set(r, b = [v.x, v.y, v.z, v.x, v.y, v.z, i]);
        else { b[0] = Math.min(b[0], v.x); b[1] = Math.min(b[1], v.y); b[2] = Math.min(b[2], v.z); b[3] = Math.max(b[3], v.x); b[4] = Math.max(b[4], v.y); b[5] = Math.max(b[5], v.z); }
      }
      yield;
      const drop = new Set();
      // a slice ends after 32 pieces, or sooner after a road query
      let np = 0;
      for (const [r, b] of bb) {
        if (np >= 32) { np = 0; yield; }
        np++;
        const q0 = roads.q, x = (b[0] + b[3]) / 2, z = (b[2] + b[5]) / 2, w = Math.max(b[3] - b[0], b[5] - b[2]), gy = g.heightAt(x, z);
        if (w > MAXW || !Number.isFinite(gy)) continue;
        lamps.collect(b, x, z, drop, r);
        const car = b[1] - gy < LOW && onCar(st, roads, x, z);
        if (roads.q !== q0) np = 32;
        if (car) { drop.add(r); continue; }
        if (w > .25 && w < 2.6 && b[4] - b[1] > .2 && b[4] - b[1] < 1.4 && b[1] - gy < .3) low.push([drop, r, [x, z, (b[3] - b[0]) / 2, (b[5] - b[2]) / 2, 0]]);
        // one collider per post (a post is often several pieces: shaft, collar, lamp arm)
        const key = Math.round(x * 3) + ',' + Math.round(z * 3);
        if (b[4] - b[1] > 2 && w < .7 && b[1] - gy < .5 && !seen.has(key)) {
          seen.add(key); kept++;
          const hx = Math.max(.12, (b[3] - b[0]) / 2), hz = Math.max(.12, (b[5] - b[2]) / 2);
          boxes.push({ pts: new Float32Array([x - hx, z - hz, x + hx, z - hz, x + hx, z + hz, x - hx, z + hz]), x0: x - hx, z0: z - hz, x1: x + hx, z1: z + hz, top: b[4], sclear: 1 });
        }
      }
      const paint = m.geometry.attributes.color;
      const inside = t => Math.abs(t.b[4] - g.heightAt(t.x, t.z) - .72) < .65 && st.collider?.hits?.(t, 0, null, IGNORE_EXTRA);
      const sets = yield* findSets(bb, paint && (i => [paint.getX(i), paint.getY(i), paint.getZ(i)]), inside);
      for (const s of sets) {
        yield;
        const at = s.buried || drop.has(s.post) ? null : settle(s, st.collider, g.heightAt, shops);
        if (at) terraces.push(at);
        for (const r of s.roots) drop.add(r);
      }
      const pots = paint ? yield* findPlanters(bb, i => [paint.getX(i), paint.getY(i), paint.getZ(i)]) : [];
      yield;
      planters.push(...dress(pots, q => drop.has(q), st.collider, g.heightAt, shops, boxes).filter(e => !terraces.some(s => Math.hypot(s.x - e.x, s.z - e.z) < .8 + e.r)));
      for (const s of pots) for (const r of s.roots) drop.add(r);
      parts.push({ P, n, f, bb, drop, whole: sets.length + pots.length, g3: m.geometry });
    }
    // Emissive faces can precede the shaft in a different mesh.
    yield* lamps.match();
    const edits = [];
    for (const { P, n, f, bb, drop, whole, g3 } of parts) {
      if (!drop.size) continue;
      const moves = [];
      for (let i = 0; i < n; i++) {
        if (i && i % 2048 === 0) yield;
        const r = f(i);
        if (drop.has(r)) moves.push(i, bb.get(r)[6]);
      }
      cut += drop.size;
      // Folded pieces still cost their triangles. With whole sets gone it pays to list only what is left.
      let index = null, left = 0;
      if (whole && g3.drawRange.start === 0 && g3.drawRange.count === Infinity && !g3.groups.length) {
        const I = g3.index; index = new I.array.constructor(I.count);
        for (let t = 0; t < I.count; t += 3) {
          if (t && t % (3 * 2048) === 0) yield;
          const a = I.getX(t); if (drop.has(f(a))) continue;
          index[left++] = a; index[left++] = I.getX(t + 1); index[left++] = I.getX(t + 2);
        }
      }
      edits.push({ P, moves, g3, index, left });
    }
    if (terraces.length) yield* warmSets(THREE, terraces);
    // Commit together. If road detail was evicted between slices, a
    // retry still sees the original model. Moving to an existing vertex
    // keeps the original bounding sphere valid.
    if (!under()) return false;
    for (const { P, moves, g3, index, left } of edits) {
      if (index) { g3.index.array.set(index); g3.index.needsUpdate = true; g3.setDrawRange(0, left); }
      // a plain attribute is copied straight in its array (the same
      // numbers); interleaved or normalized ones go through get/set as before
      const A = !P.isInterleavedBufferAttribute && !P.normalized && P.array, w = P.itemSize;
      if (A) for (let i = 0; i < moves.length; i += 2) {
        const o = moves[i] * w, k = moves[i + 1] * w;
        A[o] = A[k]; A[o + 1] = A[k + 1]; A[o + 2] = A[k + 2];
      } else for (let i = 0; i < moves.length; i += 2) {
        const k = moves[i + 1];
        P.setXYZ(moves[i], P.getX(k), P.getY(k), P.getZ(k));
      }
      if (P.isInterleavedBufferAttribute) P.data.needsUpdate = true;
      else P.needsUpdate = true;
    }
    if (boxes.length && entry.collider) {
      entry.collider.addExtra(boxes);
      entry.boxes = boxes;
    }
    goods.by.set(o, [...low.filter(([drop, r]) => !drop.has(r)).map(q => q[2]), ...terraces.map(s => [s.x, s.z, .45, .95, s.yaw]), ...planters.map(s => [s.x, s.z, s.r, s.r, 0])]); goods.v++;
    if (terraces.length) entry.terraces = drawSets(THREE, scene, terraces);
    if (planters.length) entry.planters = drawPlanters(THREE, scene, planters);
    stats[o.name] = { cut, posts: kept };
    if (terraces.length) stats[o.name].terraces = terraces.length;
    if (planters.length) stats[o.name].planters = planters.length;
    return true;
  }
  // clearNear empties a persistent group. A quick trip away and back can
  // replace every mesh without the poll ever seeing a detached group.
  function current(o, entry) {
    return root?.parent === scene && o.parent === root && entry.collider === G()?.streamer?.collider &&
      entry.parts.length === o.children.length && entry.parts.every((part, i) => o.children[i] === part);
  }
  function release(o, entry) {
    if (entry.boxes) entry.collider.removeExtra(entry.boxes);
    entry.terraces?.dispose(); entry.planters?.dispose();
    if (goods.by.delete(o)) goods.v++;
    active.delete(o);
    delete stats[o.name];
  }
  const iv = setInterval(() => {
    if (dead) return;
    if (root?.parent !== scene) root = scene.getObjectByName('seoul-hero-landmarks') || null;
    for (const [o, entry] of active) if (!current(o, entry)) release(o, entry);
    if (!root) return;
    for (const e of active.values()) e.planters?.room(G()?.boards?.items, G()?.boards?.life?.items);
    for (const o of root.children) {
      if (!NAME.test(o.name) || !o.children.length || active.has(o)) continue;
      const entry = { parts: o.children.slice(), collider: G()?.streamer?.collider };
      entry.job = cleanG(o, entry);
      active.set(o, entry);
      pump(o, entry);
    }
  }, 2000);
  // Each model runs in slices of 3 ms, in the queue all street decoration shares:
  // with a timer of its own up to 80 ms of them landed in one long frame. A callback scheduled before a reload
  // must never advance the replacement job or install old posts.
  function pump(o, entry) {
    if (dead || active.get(o) !== entry) return;
    if (!current(o, entry)) { release(o, entry); return; }
    const t = performance.now();
    let r;
    do r = entry.job.next(); while (!r.done && performance.now() - t < 3);
    if (!r.done) { nextTurn(() => pump(o, entry)); return; }
    entry.job = null;
    if (!r.value) release(o, entry);
  }
  return {
    dispose() {
      dead = 1; clearInterval(iv);
      for (const [o, entry] of active) release(o, entry);
    },
  };
}
