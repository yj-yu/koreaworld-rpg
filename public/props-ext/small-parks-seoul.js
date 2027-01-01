// Seoul small parks (어린이공원, 근린공원, 쉼터): what most of the 2,500 small parks in Seoul hold, which the chunks drew as bare ground.
//   Outlines: public/data/seoul-small-parks.json (Overture land use park, 300 to 30,000 m2, scripts/fetch-overture-small-parks.py).
//   What stands inside is not surveyed; types and sizes follow the regional small parks (public/props/small-parks.js), spots are estimates:
//   - a 7 x 4.5 m yard with a poured floor and kerb in parks of 1,000 m2 and more (75 %): exercise machines, or a small combination play structure or a
//     swing set (small-park-sets.js). Exercise machines only, where public/nature/play-parks.js or a baked model already gives the park its playground,
//     and in squares, historic places, hill tops and the like,
//   - wooden pergola (파고라, 4.4 m square, slatted roof, two benches under it) in parks of 600 m2 and more (70 %),
//   - benches 2.2 m in from the edge facing in, 2 + 1 per 1,500 m2 (at most 8), 8 m apart,
//   - trees along the edge every 7 m, 1.8 m in (zelkova 70 %, pine 30 %), a few inside on a 9 m grid, on the shared street tree pools.
//   A spot is used only if it is inside the outline, off roads, buildings and baked solid furniture, and nearly flat (0.3 m under a yard, 0.4 m under a pergola).
//   Drawing: the shared street box pool (box-pool.js, no draw call of its own), trees on the street tree pools (none either). Posts, machines, slides and benches are solid, floors lift the feet.
//   Out of the main bundle (public/props-ext, loaded by sign-extras.js).
import { hash, isBldg, pip } from './alley-life.js';
import { boxPool } from './box-pool.js';
import { bench } from './park-furniture.js';
import { kindOf, levelOf, maker, pergola, yard } from './small-park-sets.js';
import { hash as hash3 } from '../nature/kit.js';
import { dropTurn, nextTurn } from '../lib/build-turn.js';
// not neighbourhood parks: an open lawn with its own plaza model, or the front garden of a museum (no pergola or exercise yard on it)
export const OPEN_LAWN = new Set(['서울광장', '서울시립 남서울미술관']);
// Grounds of palaces and shrines, which the map also calls small parks: no exercise machines, pergolas or rows of trees. Middle of the outline (x, z).
// In order: pond of Changgyeonggung, forecourt of Changdeokgung, Unhyeongung, Munmyo, the altar Hwangudan, the shrine of Dongmyo, the plaza of Sungnyemun (sand and lawn: public/sites/namdaemun-alleys-plaza.js),
// the level plaza before the Shinsegae main store (public/sites/shinsegae-square.js), the square of Myeonmok station (public/sites/myeonmok-square.js).
const HERITAGE = [[1474, -1712], [1220, -1282], [804, -1079], [1505, -2100], [140, 166], [3555, -722], [-253, 763.5], [246.5, 566.5], [9626, -2456.5]];
// A plain loop: this runs for every park of the city whenever the list near the player is laid out again, and must leave nothing behind for the collector.
export const isSmallPark = p => {
  if (OPEN_LAWN.has(p.nm)) return false;
  const cx = (p.x0 + p.x1) / 2, cz = (p.z0 + p.z1) / 2;
  for (let i = 0; i < HERITAGE.length; i++) if (Math.hypot(cx - HERITAGE[i][0], cz - HERITAGE[i][1]) < 5) return false;
  return true;
};
const R = 380, MAXB = 9000;
export const area = P => { let a = 0; for (let i = 0, n = P.length / 2, j = n - 1; i < n; j = i++) a += P[j * 2] * P[i * 2 + 1] - P[i * 2] * P[j * 2 + 1]; return Math.abs(a) / 2; };
const segD = (x, z, ax, az, bx, bz) => { const dx = bx - ax, dz = bz - az, L = dx * dx + dz * dz || 1, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / L)); return Math.hypot(ax + dx * t - x, az + dz * t - z); };
export const edgeD = (x, z, P) => { let d = Infinity; for (let i = 0, n = P.length / 2, j = n - 1; i < n; j = i++) d = Math.min(d, segD(x, z, P[j * 2], P[j * 2 + 1], P[i * 2], P[i * 2 + 1])); return d; };
// the park's main axis: direction of its longest edge
export const axis = P => { let best = 0, a = 0; for (let i = 0, n = P.length / 2, j = n - 1; i < n; j = i++) { const dx = P[i * 2] - P[j * 2], dz = P[i * 2 + 1] - P[j * 2 + 1], L = dx * dx + dz * dz; if (L > best) { best = L; a = Math.atan2(dx, dz); } } return a; };
// what a park gets, by its outline only (the run time checks each spot): { yard, pergola, benches }
export function plan(P, seed) {
  const A = area(P);
  return { A, yard: A >= 1000 && hash(seed, 11) < .75, pergola: A >= 600 && hash(seed, 12) < .7, benches: Math.min(8, 2 + Math.floor(A / 1500)) };
}
// may the yard hold a play structure? Not where a playground is known (listed) or will be drawn (the rule of public/nature/play-parks.js, a little
// wider), and only in a plain park by its name
const PLAIN = /공원|쉼터|마당|동산/, OTHER = /어린이|여린이|놀이|역사|문화재|기념|추모|독립|궁|릉|묘|고분|유적|광장|정상|암벽|체험|학습|생태|교통|경찰|체육|운동|테니스|배드민턴|축구|야구|족구|옥상|한강|숲|습지|저수지|유수지|철도|GTX|탑/;
export const playable = (nm, cx, cz, listed) => !listed && hash3(Math.round(cx), Math.round(cz), 3) >= .34 && (!nm || PLAIN.test(nm) && !OTHER.test(nm));
// points along the outline every step metres, moved in by d along the inward normal: [x, z, yaw facing in]
export function edgeWalk(P, step, d) {
  const n = P.length / 2, out = [];
  let s2 = 0; for (let i = 0, j = n - 1; i < n; j = i++) s2 += P[j * 2] * P[i * 2 + 1] - P[i * 2] * P[j * 2 + 1];
  const sg = s2 > 0 ? 1 : -1;
  for (let i = 0, j = n - 1; i < n; j = i++) {
    const ax = P[j * 2], az = P[j * 2 + 1], dx = P[i * 2] - ax, dz = P[i * 2 + 1] - az, L = Math.hypot(dx, dz);
    if (L < step * .6) continue;
    const ux = dx / L, uz = dz / L, nx = -uz * sg, nz = ux * sg;
    for (let t = step / 2; t < L; t += step) out.push([ax + ux * t + nx * d, az + uz * t + nz * d, Math.atan2(nx, nz)]);
  }
  return out;
}

export function createSmallParksSeoul({ THREE }, scene, signal) {
  const G = () => globalThis.__game, per = new Map();
  const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), QP = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0), RX = new THREE.Vector3(1, 0, 0), V = new THREE.Vector3(), S = new THREE.Vector3(), C = new THREE.Color();
  let PK = [], mesh = null, key = '', tkey = '', dead = 0, colls = [], freeT = [];
  const BM = new Float32Array(MAXB * 16), BC = new Float32Array(MAXB * 3);
  const takenBy = scene.userData.smallParkTaken = new Map();
  const stats = scene.userData.smallParks = { parks: 0, yards: 0, pergolas: 0, benches: 0, trees: 0, last: [], maxMs: 0 };
  const json = r => r.json(), known = 'nature/play-parks.json';
  // without the list of known playgrounds every yard keeps to exercise machines
  Promise.all([fetch(new URL('data/seoul-small-parks.json', document.baseURI), { signal }).then(json), fetch(new URL('data/' + known, document.baseURI), { signal }).then(json).then(q => new Set([...q.skip, ...Object.keys(q.osm).map(Number)]), () => null)]).then(([j, grounds]) => {
    if (dead) return;
    PK = (j.p || []).map(([nm, a, P], i) => { let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity; for (let k = 0; k < P.length; k += 2) { x0 = Math.min(x0, P[k]); x1 = Math.max(x1, P[k]); z0 = Math.min(z0, P[k + 1]); z1 = Math.max(z1, P[k + 1]); } return { i, nm, P, play: !!grounds && playable(nm, (x0 + x1) / 2, (z0 + z1) / 2, grounds.has(i)), x0, z0, x1, z1, cx: (x0 + x1) / 2, cz: (z0 + z1) / 2 }; });
    PK = PK.filter(p => p.nm !== '서울함공원'); // the battleship park has its own things: ../sights/seoulham-ships.js
    key = '';
  }, () => {});
  // one park's boxes, trees and posts once its chunks are in: { boxes: [[x, y, z, yaw, sx, sy, sz, col, pitch]], trees: [[x, y, z, kind, h, rot]], coll } or null
  // work per park runs as a generator, stepped 4 ms per frame (a big park takes 20 to 30 ms on a slow CPU)
  const jobs = new Map();
  let raf = 0;
  const pump = () => {
    raf = 0;
    const t0 = performance.now();
    for (const [i, gen] of jobs) {
      let r;
      do r = gen.next(); while (!r.done && performance.now() - t0 < 4);
      if (!r.done) break;
      jobs.delete(i);
      if (r.value) { per.set(i, r.value); stats.parks++; key = ''; }
    }
    stats.maxMs = Math.max(stats.maxMs, performance.now() - t0);
    if (jobs.size && !dead) raf = nextTurn(pump);
  };
  function items(pk) {
    if (per.has(pk.i)) return per.get(pk.i);
    if (!jobs.has(pk.i)) {
      const g = G(), st = g.streamer, coll = st.collider;
      for (let tx = Math.floor(pk.x0 / 500); tx <= Math.floor(pk.x1 / 500); tx++) for (let tz = Math.floor(pk.z0 / 500); tz <= Math.floor(pk.z1 / 500); tz++) if (!st.isChunkLoaded?.(tx, tz)) return null;
      if (coll.warmAt && coll.warmAt(pk.cx, pk.cz, 3) === false) return null;
      jobs.set(pk.i, work(pk));
      raf ||= nextTurn(pump);
    }
    return null;
  }
  function* work(pk) {
    const g = G(), st = g.streamer, coll = st.collider;
    const P = pk.P, seed = Math.round(pk.cx * 3) ^ Math.round(pk.cz * 7), pl = plan(P, seed);
    // the buildings near this park, once (the checks below run thousands of times)
    const BL = [];
    for (let tx = Math.floor((pk.x0 - 5) / 500); tx <= Math.floor((pk.x1 + 5) / 500); tx++) for (let tz = Math.floor((pk.z0 - 5) / 500); tz <= Math.floor((pk.z1 + 5) / 500); tz++) for (const o of coll.byChunk?.get(tx + ',' + tz) || []) if (isBldg(o) && o.x1 > pk.x0 - 5 && o.x0 < pk.x1 + 5 && o.z1 > pk.z0 - 5 && o.z0 < pk.z1 + 5) BL.push(o);
    const inB = (x, z) => BL.some(o => x >= o.x0 && x <= o.x1 && z >= o.z0 && z <= o.z1 && pip(x, z, o.pts));
    const taken = [];
    const ok = (x, z, edge = .8) => pip(x, z, P) && edgeD(x, z, P) >= edge && coll.kindAt(x, z) !== 1 && !inB(x, z) && g.coverAt?.(x, z) !== 3 && !coll.hits?.({ x, z }, .3) && !taken.some(([a, b, r]) => (a - x) ** 2 + (b - z) ** 2 < r * r);
    const H = (x, z) => g.heightAt(x, z);
    const boxes = [], trees = [], cl = [];
    const put = (px, pz, yaw, gy = 0) => maker(px, pz, yaw, gy, boxes, cl);
    // a bench of park-furniture.js in the frame of a piece, turned round for side -1
    const seat = (m, y, z, side, half) => { bench((lx, ly, lz, sz, col, p) => { m.lod = sz[0] < .06 ? .5 : 0 /* the thin iron frames */; m.box(side * lx, y + ly, z + side * lz, sz, col, side * (p || 0)); }, half); m.lod = 0; m.solid(0, z, half, .3, y + .8); };
    // a hx x hz half size footprint at (px, pz, yaw): [low, high] ground if every 3 x 3 sample is free
    const floor = (px, pz, yaw, hx, hz, tol) => { const { at } = put(px, pz, yaw); let lo = Infinity, hi = -Infinity; for (const i of [-1, 0, 1]) for (const j of [-1, 0, 1]) { const [x, z] = at(i * hx, j * hz); if (!ok(x, z, 1)) return null; const y = H(x, z); lo = Math.min(lo, y); hi = Math.max(hi, y); } return hi - lo > tol ? null : [lo, hi]; };
    // candidate centres: 2 m grid inside, nearest to the middle first
    const ax = axis(P), cands = [];
    for (let x = Math.ceil(pk.x0 / 2) * 2; x <= pk.x1; x += 2) for (let z = Math.ceil(pk.z0 / 2) * 2; z <= pk.z1; z += 2) if (pip(x, z, P)) cands.push([x, z, (x - pk.cx) ** 2 + (z - pk.cz) ** 2]);
    cands.sort((a, b) => a[2] - b[2]);
    function* findSpot(hx, hz, skip, tol) { for (let k = skip; k < cands.length; k++) { yield; for (const yaw of [ax, ax + Math.PI / 2]) { const f = floor(cands[k][0], cands[k][1], yaw, hx, hz, tol); if (f) return [cands[k][0], cands[k][1], yaw, f]; } } return null; }
    if (pl.yard) {
      const sp = yield* findSpot(3.5, 2.25, 0, .3);
      if (sp) {
        // the floor lies level just above the highest ground, its sides reach down to the lowest
        const [px, pz, yaw, [lo, hi]] = sp, gy = hi + .05, m = put(px, pz, yaw, gy), kind = kindOf(hash(seed, 13), !pk.play);
        m.ground(3.5, 2.25); yard(m, kind, gy - lo + .15, i => hash(seed, 40 + i));
        taken.push([px, pz, 6]); stats.yards++; stats.last = [['yard', px, pz, yaw, kind], ...stats.last].slice(0, 8);
      }
    }
    if (pl.pergola) {
      const sp = yield* findSpot(2.2, 2.2, 3, .4);
      if (sp) {
        const [px, pz, yaw, [lo, hi]] = sp, gy = hi + .05, m = put(px, pz, yaw, gy);
        m.ground(2.2, 2.2); pergola(m, gy - lo + .15, i => hash(seed, 60 + i));
        for (const sd of [-1, 1]) seat(m, 0, sd * 1.35, -sd, 1.3); // facing each other
        taken.push([px, pz, 5]); stats.pergolas++; stats.last = [['pergola', px, pz, yaw], ...stats.last].slice(0, 8);
      }
    }
    let nb = 0;
    for (const [x, z, yaw] of edgeWalk(P, 4, 2.2)) {
      if (nb >= pl.benches) break;
      yield;
      if (hash(Math.round(x * 5), Math.round(z * 5)) > .45) continue;
      const m = put(x, z, yaw, H(x, z)), { at } = m;
      if (![[-.8, 0], [.8, 0], [0, -.3], [0, .3]].every(([a, b]) => ok(...at(a, b), 1.2))) continue;
      seat(m, 0, 0, 1, .85);
      taken.push([x, z, 8]); nb++; stats.benches++;
    }
    // trees: edge row, then a sparse inner grid
    const bv = (st.boulevardTrees || []).filter(t => t.x > pk.x0 - 4 && t.x < pk.x1 + 4 && t.z > pk.z0 - 4 && t.z < pk.z1 + 4);
    const bare = (st.treeClear || []).filter(([x, z, r]) => x > pk.x0 - r && x < pk.x1 + r && z > pk.z0 - r && z < pk.z1 + r); // open ground before monuments (landmark-tree-clear.json)
    const treeOk = (x, z) => ok(x, z, 1.2) && !bare.some(([a, b, r]) => (a - x) ** 2 + (b - z) ** 2 < r * r) && ![[2.5, 0], [-2.5, 0], [0, 2.5], [0, -2.5], [1.8, 1.8], [-1.8, 1.8], [1.8, -1.8], [-1.8, -1.8]].some(([a, b]) => inB(x + a, z + b) || coll.kindAt(x + a * .6, z + b * .6) === 1) && !bv.some(t => (t.x - x) ** 2 + (t.z - z) ** 2 < 9);
    const tree = (x, z) => { const r = hash(Math.round(x * 7), Math.round(z * 7)), pine = r < .3; trees.push([x, H(x, z), z, pine ? 1 : 0, pine ? 6 + r * 6 : 6.5 + (r - .3) * 4, r * 20]); taken.push([x, z, 3]); stats.trees++; };
    for (const [x, z] of edgeWalk(P, 7, 1.8)) { yield; if (treeOk(x, z)) tree(x, z); }
    for (let x = Math.ceil(pk.x0 / 9) * 9; x <= pk.x1; x += 9) for (let z = Math.ceil(pk.z0 / 9) * 9; z <= pk.z1; z += 9) { yield; if (hash(x, z) < .35 && edgeD(x, z, P) > 5 && treeOk(x, z)) tree(x, z); }
    takenBy.set(pk.i, taken); // park-planting.js plants around these
    return { boxes, trees, coll: cl };
  }
  function plant(T) {
    for (const f of freeT) f(); freeT = [];
    const st = G().streamer;
    if (!st?.addTrees) return;
    for (const [kind, kk] of [['zelk', 0], ['pine', 1]]) {
      const L = T.filter(t => t[3] === kk);
      if (!L.length) continue;
      const m = new Float32Array(L.length * 16);
      let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity, z0 = Infinity, z1 = -Infinity;
      L.forEach((t, i) => {
        M4.compose(V.set(t[0], t[1], t[2]), Q.setFromAxisAngle(UP, t[5]), S.set(t[4], t[4], t[4])).toArray(m, i * 16);
        x0 = Math.min(x0, t[0]); x1 = Math.max(x1, t[0]); z0 = Math.min(z0, t[2]); z1 = Math.max(z1, t[2]); y0 = Math.min(y0, t[1]); y1 = Math.max(y1, t[1] + t[4]);
      });
      freeT.push(st.addTrees(kind, m, [(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, Math.hypot(x1 - x0, y1 - y0, z1 - z0) / 2 + 5]));
    }
  }
  function rebuild(px, pz) {
    const g = G(), ex = g.streamer.collider.extra;
    for (const c of colls) { const i = ex.indexOf(c); if (i >= 0) ex.splice(i, 1); }
    colls = [];
    mesh ||= boxPool(THREE, scene);
    let cold = false, n = 0;
    const T = [], ids = [], near = [];
    for (const pk of PK) {
      if (!isSmallPark(pk)) continue;
      const d2 = Math.max(pk.x0 - px, px - pk.x1, 0) ** 2 + Math.max(pk.z0 - pz, pz - pk.z1, 0) ** 2;
      if (d2 > R * R) continue;
      const it = items(pk);
      if (!it) { cold = true; continue; }
      ids.push(pk.i);
      if (it.boxes.length) near.push([d2, it.boxes]);
      T.push(...it.trees); colls.push(...it.coll);
    }
    near.sort((a, b) => a[0] - b[0]).forEach(([d2, boxes], rank) => {
      const level = levelOf(rank, Math.sqrt(d2));
      for (const b of boxes) {
        if (n >= MAXB) break;
        if (b[9] > level) continue;
        Q.setFromAxisAngle(UP, b[3]); if (b[8]) Q.multiply(QP.setFromAxisAngle(RX, b[8]));
        M4.compose(V.set(b[0], b[1], b[2]), Q, S.set(b[4], b[5], b[6])).toArray(BM, n * 16);
        BC.set(b[7], n * 3); n++;
      }
    });
    if (colls.length) ex.push(...colls);
    mesh.set('small-parks', BM, BC, n);
    const tk = ids.join(',');
    if (tk !== tkey) { tkey = tk; plant(T); }
    return !cold;
  }
  const tick = setInterval(() => {
    if (dead || !PK.length) return;
    const g = G(), P = g?.st?.pos, sr = g?.streamer;
    if (!P || !sr?.collider?.kindAt) return;
    for (const i of per.keys()) { const pk = PK[i]; if (!sr.isChunkLoaded?.(Math.floor(pk.cx / 500), Math.floor(pk.cz / 500))) per.delete(i); }
    const k = Math.round(P.x / 60) + ',' + Math.round(P.z / 60) + ',' + (sr.committedCount >> 3);
    if (k === key) return;
    key = k;
    if (!rebuild(P.x, P.z)) key = '';
  }, 1000);
  return {
    get count() { return mesh ? mesh.count : 0; }, // the shared box pool total
    dispose() {
      dead = 1; clearInterval(tick); dropTurn(raf); jobs.clear(); delete scene.userData.smallParkTaken; delete scene.userData.smallParks;
      const ex = G()?.streamer?.collider?.extra;
      if (ex) for (const c of colls) { const i = ex.indexOf(c); if (i >= 0) ex.splice(i, 1); }
      for (const f of freeT) f(); freeT = [];
      if (mesh) { mesh.clear('small-parks'); mesh.release(); }
    },
  };
}
