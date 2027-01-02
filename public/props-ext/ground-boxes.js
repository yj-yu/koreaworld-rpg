// Pad-mounted power boxes on pavements (지상기기: ground transformers and switch cabinets). Where Seoul's distribution lines run
//   underground, the transformer and switch that a pole would carry stand on the pavement instead: a grey-green steel cabinet about
//   1.7 x 1.0 x 1.3 m on a low concrete plinth, in the furniture strip by the kerb, with doors on the long sides, vent louvres on the
//   ends and a small yellow warning plate. Wide arterial pavements in Gangnam or Jung-gu pass one every 100 to 200 m.
//   Where: pavements of trunk to tertiary roads (class 0 to 3) and, at half the rate, neighbourhood streets (4), only where the
//   pavement leaves at least 1.5 m clear beside the box, away from junctions, street trees, streetlights and bus stops.
//   How many: the underground line share of the district (Seoul Metropolitan Government figures as of January 2017, published in
//   the press: Jung-gu 86.9 %, Gangnam 76.7 %, Jongno 75.5 %, Songpa 72.9 %, Seocho 70.0 % down to Gangbuk 30.8 %; Seoul 58.2 %,
//   used for districts without a published figure) scales the density. The real locations are not public data, so every position,
//   the spacing (about 100 m per side at full share) and the cabinet sizes are estimates. No operator logo or asset number.
//   Outside Seoul: the underground share of the province or metropolitan city (KEPCO figures as of the end of December 2021,
//   submitted to the National Assembly audit and published in the press on 2022-09-19, kado.net article 1145249: Daejeon 57.2 %,
//   Incheon 44.1 %, Sejong 43.6 %, Busan 43.1 %, Gwangju 36.5 %, Daegu 34.9 %, Gyeonggi 30.4 %, Ulsan 28 %, Jeju 20.5 %, Jeonbuk and
//   Gyeongnam 12.5 %, Chungnam 11.7 %, Chungbuk 11.3 %, Gangwon 10.2 %, Jeonnam 8.9 %, Gyeongbuk 7.4 %; national 20.5 %, used for
//   an unknown name). A province figure averages long rural overhead lines with the buried lines of the town centres, so the kind
//   of the administrative unit at the tile centre scales it (an estimate): full in a dong (urban), half in an eup (town), none in
//   a myeon (rural) or where no unit is known. This still understates the centres of provincial cities and does not tell a new
//   town from an old quarter. The unit comes from public/data/kr-dong-points.json (nearest sample point, about 94 % right, the
//   file that the place label already downloads outside Seoul), fetched here only when a tile with roads lies outside Seoul.
//   On a slope the plinth is level and reaches down to the pavement at its low end, like a cast foundation.
//   Drawing: one instanced mesh (+1 draw call within 300 m). Each box is solid (a rotated collider box in the streamer extra list).
//   Out of the main bundle (public/props-ext, loaded by sign-extras.js), it follows the player by itself.
import { restCanvas } from '../lib/canvas-rest.js';
import { roadModel, roadLevels } from '../app-ext/road-models.js';
import { kerbLine } from '../app-ext/kerb-line.js';
import { drawCabinetAtlas, patchCabinet } from './cabinet-wear.js';
const R = 300, MAX = 320, SLOT = 20, BASE = 100;
const RATE = { 중구: .869, 강남구: .767, 종로구: .755, 송파구: .729, 서초구: .7, 금천구: .48, 은평구: .467, 서대문구: .423, 관악구: .389, 구로구: .372, 도봉구: .371, 중랑구: .347, 동대문구: .329, 강북구: .308 };
const SEOUL = .582;
const SIDO = { 대전: .572, 인천: .441, 세종: .436, 부산: .431, 광주: .365, 대구: .349, 경기: .304, 울산: .28, 제주: .205, 전북: .125, 경남: .125, 충남: .117, 충북: .113, 강원: .102, 전남: .089, 경북: .074 };
const KOREA = .205;
export const BOX = { l: 1.7, d: .95, h: 1.3 };

export const hash = (a, b) => { let h = (Math.imul(a | 0, 374761393) + Math.imul(b | 0, 668265263)) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
export const rateOf = gu => gu ? RATE[gu] ?? SEOUL : 0;
// outside Seoul: area = { sido, dong } of public/app-ext/kr-dongs.js. Seoul itself is decided by its district rings only
export const regionRate = a => a?.dong && a.sido !== '서울' ? (SIDO[a.sido] ?? KOREA) * (/동$/.test(a.dong) ? 1 : /읍$/.test(a.dong) ? .5 : 0) : 0;

// district rings: the same file and encoding as src/districts.js (delta varints in 2e-5 degree units, x = lon, y = lat)
function decodeRing(enc) {
  const ring = [], prev = [0, 0];
  let v = 0, sh = 0, ax = 0;
  for (const ch of atob(enc)) {
    const c = ch.charCodeAt(0);
    v |= (c & 127) << sh;
    if (c & 128) { sh += 7; continue; }
    prev[ax] += (v >>> 1) ^ -(v & 1); ring.push(prev[ax]); ax ^= 1; v = 0; sh = 0;
  }
  return ring;
}
const inRing = (x, y, r) => {
  let k = false;
  for (let i = 0, j = r.length - 2; i < r.length; j = i, i += 2) { const ax = r[j], ay = r[j + 1], bx = r[i], by = r[i + 1]; if ((ay > y) !== (by > y) && x < ax + (bx - ax) * (y - ay) / (by - ay)) k = !k; }
  return k;
};
export function districtIndex(json) {
  const D = [];
  for (const [name, polys] of Object.entries(json || {})) for (const p of polys || []) {
    const [outer, ...holes] = (Array.isArray(p) ? p : []).map(decodeRing);
    if (!outer || outer.length < 6) continue;
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    for (let i = 0; i < outer.length; i += 2) { x0 = Math.min(x0, outer[i]); x1 = Math.max(x1, outer[i]); y0 = Math.min(y0, outer[i + 1]); y1 = Math.max(y1, outer[i + 1]); }
    D.push({ name, outer, holes, x0, y0, x1, y1 });
  }
  return (lat, lon) => {
    const x = (lon - 126.7) * 50000, y = (lat - 37.4) * 50000;
    for (const d of D) if (x >= d.x0 && x <= d.x1 && y >= d.y0 && y <= d.y1 && inRing(x, y, d.outer) && !d.holes.some(h => inRing(x, y, h))) return d.name;
    return null;
  };
}

// candidate spots along one road way: [x, z, ux, uz, side, slot seed] every SLOT metres, both sides, 15 m clear of the way ends
export function slots(way, rate, seed) {
  const P = way.pts, out = [];
  if (!P || P.length < 2 || !(rate > 0)) return out;
  const p = Math.min(1, SLOT / (BASE / rate) * (way.c >= 4 ? .5 : 1));
  let L = 0;
  for (let i = 0; i + 1 < P.length; i++) L += Math.hypot(P[i + 1][0] - P[i][0], P[i + 1][1] - P[i][1]);
  if (L < 40) return out;
  let s0 = 0, i = 0;
  for (let k = 0, s = 15 + SLOT / 2; s < L - 15; k++, s += SLOT) {
    while (i + 2 < P.length && s0 + Math.hypot(P[i + 1][0] - P[i][0], P[i + 1][1] - P[i][1]) < s) { s0 += Math.hypot(P[i + 1][0] - P[i][0], P[i + 1][1] - P[i][1]); i++; }
    const [ax, az] = P[i], [bx, bz] = P[i + 1], l = Math.hypot(bx - ax, bz - az) || 1, t = Math.min(1, Math.max(0, (s - s0) / l));
    for (const side of [-1, 1]) {
      const h = seed * 31 + k * 2 + (side > 0);
      if (hash(h, 11) >= p) continue;
      const j = (hash(h, 12) - .5) * SLOT * .7, tt = Math.min(1, Math.max(0, t + j / l));
      out.push([ax + (bx - ax) * tt, az + (bz - az) * tt, (bx - ax) / l, (bz - az) / l, side, h]);
    }
  }
  return out;
}

export function createGroundBoxes({ THREE }, scene) {
  const G = () => globalThis.__game, per = new Map(), o3 = new THREE.Object3D(), col = new THREE.Color();
  let guAt = null, mesh = null, levels = null, wear = null, key = '', dead = 0, colls = [], more = 0;
  fetch(new URL('data/seoul-district-boundaries.json', document.baseURI)).then(r => r.json()).then(j => { guAt = districtIndex(j); key = ''; }, () => {});
  // the dong, eup and myeon points of the rest of the country: asked for once, by the first tile outside the Seoul districts
  let krAt = null, krP = null;
  const kr = () => krP ||= Promise.all([import('../app-ext/kr-dongs.js'), fetch(new URL('data/kr-dong-points.json', document.baseURI)).then(r => r.json())])
    .then(([m, d]) => { const D = m.createDongs(d); krAt = (lat, lon) => D.at(lat, lon); }, () => { krAt = () => null; }).then(() => { key = ''; });
  const toLL = (x, z) => { const o = G()?.manifest?.origin; return o ? [o.lat - z / o.kz, o.lon + x / o.kx] : null; };
  // one chunk's box slots, computed once: per slot the fitting shifts [x, y, z, yaw, collider, tint], at least 30 m apart.
  //   Street trees, lamps and bus shelters are checked when drawing (their lists follow the player)
  //   None stands in the mouth of a painted crossing: one at Sinchon hid the walkers behind it and stood on the warning blocks
  let line = null, lineOf = null;
  function chunkBoxes(tx, tz) {
    const k = tx + ',' + tz;
    if (per.has(k)) return per.get(k);
    const g = G(), st = g?.streamer, coll = st?.collider, ways = st?.roadsOfChunk?.(tx, tz);
    if (!coll?.sidewalkAt || !ways?.length || !guAt) return null;
    const cx = tx * 500 + 250, cz = tz * 500 + 250, ll = toLL(cx, cz), gu = ll && guAt(ll[0], ll[1]), out = [];
    if (ll && !gu && !krAt) { kr(); return null; }
    const rate = gu ? rateOf(gu) : ll ? regionRate(krAt(ll[0], ll[1])) : 0;
    if (rate > 0) {
      if (lineOf !== coll) { lineOf = coll; line = coll.hasRoad ? kerbLine(coll) : null; }
      if (coll.warmAt && coll.warmAt(cx, cz, 2) === false) return null;
      for (const w of ways) {
        if (!(w.c <= 4) || w.ys || w.bridge) continue;
        const seed = Math.round(w.pts[0][0] * 4) * 7919 + Math.round(w.pts[0][1] * 4);
        for (const [x, z, ux, uz, side, h] of slots(w, rate, seed)) {
          if (x < tx * 500 || x >= tx * 500 + 500 || z < tz * 500 || z >= tz * 500 + 500) continue;
          // the box may slide up to 4 m along the kerb to find a gap between street trees: keep every fitting shift, pick when drawing
          if (out.some(q => (q[0][0] - x) ** 2 + (q[0][2] - z) ** 2 < 900)) continue;
          const alt = [];
          for (const sh of [0, 2, -2, 4, -4]) { const b = fit(coll, x + ux * sh, z + uz * sh, ux, uz, side, w.w || 6); if (b && !(line && [-BOX.l / 2, 0, BOX.l / 2].some(t => line.crossing(b[0] + ux * t, b[2] + uz * t)))) { b.push(hash(h, 13)); alt.push(b); } }
          if (alt.length) out.push(alt);
        }
      }
    }
    per.set(k, out);
    return out;
  }
  // find the kerb and the pavement width across from the road centre; place the box 0.45 m in from the kerb (kerb side of the tactile guide line), check its footprint
  function fit(coll, x, z, ux, uz, side, w) {
    const nx = -uz * side, nz = ux * side, at = d => [x + nx * d, z + nz * d];
    const pave = d => { const [px, pz] = at(d); return coll.kindAt?.(px, pz) === 2 && coll.sidewalkAt(px, pz) > -1e8 && !coll.push?.({ x: px, z: pz }, .05, -Infinity); };
    let k = -1;
    for (let d = Math.max(1, w / 2 - 1); d < w / 2 + 4; d += .25) if (pave(d)) { k = d; break; }
    if (k < 0) return null;
    let e = k;
    while (e < k + 8 && pave(e + .25)) e += .25;
    if (e - k < BOX.d + .45 + 1.5) return null;
    const c = k + .45 + BOX.d / 2, [bx, bz] = at(c), ys = [];
    for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1], [0, 0]]) {
      const px = bx + ux * a * (BOX.l / 2 + .1) + nx * b * (BOX.d / 2 + .1), pz = bz + uz * a * (BOX.l / 2 + .1) + nz * b * (BOX.d / 2 + .1);
      if (coll.kindAt?.(px, pz) !== 2) return null;
      const y = coll.sidewalkAt(px, pz);
      if (!(y > -1e8) || coll.hits?.({ x: px, z: pz }, .1)) return null;
      ys.push(y);
    }
    if (Math.max(...ys) - Math.min(...ys) > .3) return null;
    const yaw = Math.atan2(-uz, ux) + (side < 0 ? Math.PI : 0), hl = BOX.l / 2, hd = BOX.d / 2 + .08, y = Math.max(...ys); // level with the highest corner, so that the plinth shows all round
    const pts = new Float32Array(8);
    [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([a, b], i) => { pts[i * 2] = bx + ux * a * (hl + .08) + nx * b * hd; pts[i * 2 + 1] = bz + uz * a * (hl + .08) + nz * b * hd; });
    let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity;
    for (let i = 0; i < 8; i += 2) { x0 = Math.min(x0, pts[i]); x1 = Math.max(x1, pts[i]); z0 = Math.min(z0, pts[i + 1]); z1 = Math.max(z1, pts[i + 1]); }
    return [bx, y, bz, yaw, { pts, x0, z0, x1, z1, top: y + BOX.h + .05, gbox: 1 }];
  }
  // solid street furniture already standing there (baked hydrants, benches, bike racks, bins: collider prop obstacles), checked
  //   along the box at the moment of drawing because those rows follow the player too
  // take a set of this module's colliders out of the shared list in one pass (same order as splicing them one by one)
  const drop = (ex, cs) => { if (!cs.length) return; const S = new Set(cs); let j = 0; for (let i = 0; i < ex.length; i++) if (!S.has(ex[i])) ex[j++] = ex[i]; ex.length = j; };
  const blocked = (coll, b) => { if (coll.onCgcLane?.(b[0], b[2], 1.1)) return true; /* the pavement and cycle track beside the Cheonggyecheon stay clear */ const ux = Math.cos(b[3]), uz = -Math.sin(b[3]); for (const t of [-.6, 0, .6]) if (coll.hits?.({ x: b[0] + ux * t, z: b[2] + uz * t }, .65)) return true; return false; };
  function rebuild(px, pz) {
    const g = G(), avoid = [];
    for (const t of g?.streamer?.boulevardTrees || []) avoid.push([t.x, t.z, .9]);
    for (const l of g?.streetlights?.lamps || []) avoid.push([l.x, l.z, .5]);
    for (const s of g?.busStops?.stops || []) avoid.push([s.x, s.z, 5]);
    // take this module's own boxes out of the collider first: the clearance check below must not see them
    const coll = g.streamer.collider, ex = coll.extra;
    drop(ex, colls);
    colls = [];
    const list = [], t0 = performance.now();
    // street trees and lamps are placed a moment after the chunks: wait for them so a box never lands on one
    let cold = !(g?.streetlights?.version > 0);
    for (let tx = Math.floor((px - R) / 500); tx <= Math.floor((px + R) / 500); tx++) for (let tz = Math.floor((pz - R) / 500); tz <= Math.floor((pz + R) / 500); tz++) {
      if (!g.streamer.isChunkLoaded?.(tx, tz)) continue;
      // a new chunk's slots take a few ms each: past 4 ms in this call the rest wait for the quick retry (a moment later, same result)
      if (!per.has(tx + ',' + tz) && performance.now() - t0 > 4) { cold = true; more = 1; continue; }
      const a = chunkBoxes(tx, tz);
      if (!a) { cold = true; continue; }
      for (const alt of a) {
        if ((alt[0][0] - px) ** 2 + (alt[0][2] - pz) ** 2 > R * R) continue;
        const b = alt.find(b => !avoid.some(([ax, az, r]) => (ax - b[0]) ** 2 + (az - b[2]) ** 2 < (r + 1.1) ** 2) && !blocked(coll, b));
        if (b) list.push(b);
      }
    }
    if (!mesh) {
      const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .62, metalness: .15 }), cv = document.createElement('canvas');
      // the door leaves stand 1.1 cm proud of the body, the stickers go on them
      if (drawCabinetAtlas(cv)) { wear = restCanvas(new THREE.CanvasTexture(cv)); wear.colorSpace = THREE.SRGBColorSpace; wear.anisotropy = 4; patchCabinet(mat, wear, BOX.l, BOX.d + .022); }
      mesh = new THREE.InstancedMesh(roadModel(THREE, 'cabinet'), mat, MAX);
      mesh.name = 'ground-boxes'; mesh.castShadow = true; mesh.receiveShadow = true; mesh.frustumCulled = false;
      mesh.setColorAt(0, col); levels = roadLevels(THREE, scene, mesh, 'cabinet');
    }
    let n = 0;
    for (const [x, y, z, yaw, c, t] of list) {
      if (n >= MAX) break;
      o3.position.set(x, y - .02, z); o3.rotation.set(0, yaw, 0); o3.updateMatrix();
      mesh.setMatrixAt(n, o3.matrix);
      // KEPCO grey-green (most), pale grey (newer slim cabinets), a darker green that many districts painted over (estimates)
      mesh.setColorAt(n++, t < .62 ? col.setRGB(.5, .55, .5) : t < .87 ? col.setRGB(.55, .56, .55) : col.setRGB(.33, .42, .35));
      colls.push(c);
    }
    if (colls.length) ex.push(...colls);
    mesh.count = n; mesh.instanceMatrix.needsUpdate = true; if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    if (n && !mesh.parent) scene.add(mesh); else if (!n && mesh.parent) mesh.removeFromParent();
    return !cold;
  }
  const run = () => {
    if (dead || !guAt) return;
    const g = G(), P = g?.st?.pos;
    if (!P || !g.streamer?.roadsOfChunk) return;
    const k = Math.round(P.x / 80) + ',' + Math.round(P.z / 80) + ',' + (g.streamer.committedCount >> 3) + ',' + (g.streetlights?.version | 0);
    if (k === key) return;
    key = k; more = 0;
    if (!rebuild(P.x, P.z)) key = '';
    if (more) setTimeout(run, 50);
  };
  const tick = setInterval(run, 1000);
  return {
    get count() { return mesh?.count || 0; },
    dispose() {
      dead = 1; clearInterval(tick);
      const ex = G()?.streamer?.collider?.extra;
      if (ex) drop(ex, colls);
      levels?.dispose();
      if (mesh) { mesh.removeFromParent(); mesh.geometry.dispose(); mesh.material.dispose(); } wear?.dispose();
    },
  };
}
