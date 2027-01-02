// Iron covers in the road surface that every Seoul street view shows: storm drain grates (빗물받이) in the gutter along the kerb and
//   round manhole covers (맨홀) on the carriageway, plus square utility vault covers. Before this the asphalt was spotless.
//   Where: grates at both road edges of class 1 to 5 ways about every 25 m (the usual design spacing is 20 to 30 m), the long side along
//   the kerb; manholes about every 45 m along each way at a random lane position, a square cover at one in four of those spots.
//   Every spot must be drawn road on all corners (collider kindAt 1), off crossing and stop bar paint, and nearly level.
//   Positions and spacing are estimates (the city's sewer and utility maps are not public in a usable form).
//   Drawing: one instanced flat mesh (+1 draw call within 220 m, 140 m on the low tier); the pattern (bars, rings, studs, cast words, rust) is drawn
//   in the shader from the cover kind in the instance y scale. Out of the main bundle (public/props-ext, loaded by sign-extras.js).
// Tactile paving (점자블록, 2026-12-19) rides in the same mesh: kind 3 = warning dots (점형블록) across each painted crossing's landing,
//   0.3 m behind the kerb and 0.6 m deep, about as wide as the zebra; kind 4 = a 0.3 m guide strip (선형블록) leading from it into the
//   pavement (up to 2.4 m, while paved and clear). Crossings come from the drawn zebras (npc/crosswalk.js paintedCrossings). Layout follows
//   the Korean barrier-free rule of thumb; each site's real blocks are not surveyed (estimate).
// Lamps in the ground (바닥신호등, 2026-12-26) ride in it too: kinds 5 red, 6 green, 7 dark. A 0.1 m wide line of 0.3 m LED units in the
//   kerb edge in front of the warning blocks, as wide as they are, that shows what the walk light shows and blinks with it. Unit size:
//   ii.re.kr issue brief 12 of 2024-12-27; the police guideline of 2019 asks for them on roads of four lanes and more. Seoul has them at
//   4,466 crossings (khan.co.kr/article/202612171037001). Which ones is not public: LAMP_SHARE of the signal junctions here, more on
//   wide roads (estimates), the crossings of a junction alike. 872 faults were open in October 2026, four in five of them a dark lamp: LAMP_DARK (estimate).
// Yellow carpets (옐로카펫, 2026-12-26), kind 8: the waiting place at a crossing near a school painted yellow, wide at the kerb and narrower behind,
//   so that drivers see a child from far (mediahub.seoul.go.kr/archives/978318). Seoul laid some 100 a year from 2016 and 90 in 2025
//   (archives/2013448). The real ones go up a wall behind, where there is a blank one; here only the floor is drawn (simplification). Which
//   crossings have one is not public: CARPET_SHARE of those in the school zones (public/lib/school-zones.js: Seoul and, once the player is there, the rest of the country). Share and size are estimates.
const R = 220, RLOW = 140, MAX = 4500, BMAX = 1200, GRATE = 25, HOLE = 45;
const forceLow = new URLSearchParams(globalThis.location?.search).get('lowspec') === '1';
export const hash = (a, b) => { let h = (Math.imul(a | 0, 374761393) + Math.imul(b | 0, 668265263)) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
// cover kinds: [length along the road, width across, name]
export const KIND = [[.9, .9, 'manhole'], [.9, .42, 'grate'], [.75, .75, 'vault'], [.6, 1, 'warning'], [1, .3, 'guide']]; // kind 7: bollard (own mesh). Repairs and cracks belong to the road shader, which snow and rain cover
import { paintedCrossings } from '../npc/crosswalk.js';
import { restCanvas } from '../lib/canvas-rest.js';
import { attachLevels } from '../app-ext/prop-levels.js';
import { createLanePosts } from './lane-posts.js';
import { wearProp } from '../app-ext/prop-wear.js';
import { nextTurn } from '../lib/build-turn.js';
import { watchZones, zonesNear } from '../lib/school-zones.js';
const inZone = (z, x, y) => { const dx = x - z[0], dy = y - z[1]; return Math.abs(dx * z[2] + dy * z[3]) < z[4] && Math.abs(-dx * z[3] + dy * z[2]) < z[5]; };

// What the street light adds to a flat thing on the road after dark, the same as road.4.1.glsl gives the asphalt and its paint: a flat lift
//   (streamer.setGroundFill) and a part that grows with how light the surface is. Without the second part white paint stayed as dark as the road.
//   Speed humps, school zone markings and leaves use it too. GROUND_NIGHT(colour) is the GLSL for a surface of that colour.
const NONE = { isColor: true, r: 0, g: 0, b: 0 };
export const groundFill = { get value() { return globalThis.__game?.streamer?.mats?.road?.emissive ?? NONE; } };
export const groundSnow = { get value() { const w = globalThis.__game?.weather; return Math.min(1, Math.max(0, w?.lying ?? Math.max(w?.snow || 0, w?.snowCover || 0))); } }; // what lies on the road, not what falls: covers were white on a road still bare
export const GROUND_NIGHT = c => `uFill * (1. + vec3(3., 2.9, 2.2) * ${c})`;

// tactile pads of one painted crossing end: [x, z, yaw, kind, along, across] or null
//   paved(x, z) -> pavement height or null (pavement, not road or paint, no building, no solid furniture)
// bollards across a crossing landing (Seoul guideline: 0.3 m behind the kerb, about 1.5 m apart, 0.8 to 1 m tall), at an estimated
//   55 % of landings: [x, z, yaw] for one warning pad [x, z, y, yaw, kind 3, along, across], placed on the road side of the pad
export const BOLLARD_SHARE = .55;
export function bollardLine(pad, seed) {
  if (hash(seed, 91) >= BOLLARD_SHARE) return [];
  const [x, z, , yaw, , along, across] = pad, ux = Math.cos(yaw), uz = -Math.sin(yaw), out = [];
  // pad local x runs from the kerb into the pavement: the line sits a little toward the kerb from the pad's front edge
  const cx = x - ux * (along / 2 + .05), cz = z - uz * (along / 2 + .05), n = Math.max(2, Math.ceil(across / 1.5 - 1e-9) + 1), sp = across / (n - 1);
  for (let i = 0; i < n; i++) { const s = -across / 2 + i * sp; out.push([cx + uz * s, cz - ux * s, yaw]); }
  return out;
}

// one bollard, 0.2 m of it below ground for sloping landings. far: six sides and a flat top, for the few pixels it has past some 30 m
export function bollardShape(THREE, far) {
  const P = [], N = [], C = [], n = far ? 6 : 14, steel = [.5, .51, .52];
  const part = (g, rgb, y) => { g.translate(0, y, 0); const q = g.toNonIndexed(); const pa = q.attributes.position.array, na = q.attributes.normal.array; for (let i = 0; i < pa.length; i++) { P.push(pa[i]); N.push(na[i]); } for (let i = 0; i < pa.length / 3; i++) C.push(...rgb); g.dispose(); q.dispose(); };
  part(new THREE.CylinderGeometry(.068, .0755, 1, n, 1, true), steel, .3);
  if (far) part(new THREE.CylinderGeometry(.03, .068, .055, n, 1, false), steel, .8275);
  else part(new THREE.SphereGeometry(.068, n, 5, 0, Math.PI * 2, 0, Math.PI / 2), steel, .8);
  part(new THREE.CylinderGeometry(.071, .071, .07, n, 1, !!far), [.8, .56, .04], .68);
  if (!far) part(new THREE.CylinderGeometry(.09, .09, .12, n), [.25, .25, .26], -.04);
  const g = new THREE.BufferGeometry();
  for (const [k, a] of [['position', P], ['normal', N], ['color', C]]) g.setAttribute(k, new THREE.Float32BufferAttribute(a, 3));
  return g;
}

export const LAMP_SHARE = .3, LAMP_SHARE_WIDE = .6, LAMP_DARK = .05, LAMP_ROAD = 11, LAMP_WIDE = 20; // metres of carriageway: four lanes, seven
// the lamp in front of one warning pad [x, z, y, yaw, kind 3, along, across]: [x, z, yaw, along, across]
export function groundLamp([x, z, , yaw, , along, across]) {
  const back = along / 2 + .18; // 0.12 m behind the kerb line; the bollards stand behind it
  return [x - Math.cos(yaw) * back, z + Math.sin(yaw) * back, yaw, .1, Math.floor(across / .3 + 1e-6) * .3];
}

export const CARPET_SHARE = .4;
// the carpet round one warning pad [x, z, y, yaw, kind 3, along, across]: [x, y, z, yaw, 8, along, across] or null. It begins 0.3 m behind the kerb
//   with the pad and ends before the guide strip of the pavement, 2.1 m behind the kerb
export function carpet([x, z, y, yaw, , along, across], paved) {
  const dx = Math.cos(yaw), dz = -Math.sin(yaw), at = (a, b) => [x + dx * (a - along / 2) + dz * b, z + dz * (a - along / 2) - dx * b];
  const W = Math.min(3.6, across + .8), L = 1.8;
  for (const w of [W, across]) if ([[.1, .5], [L, .35]].every(([a, f]) => [-1, 0, 1].every(b => { const h = paved(...at(a, b * f * w)); return h != null && Math.abs(h - y) < .06; }))) {
    const [cx, cz] = at(L / 2, 0);
    return [cx, y + .006, cz, yaw, 8, L, w];
  }
  return null;
}

export function tactileEnd(bar, dir, paved, clear = () => true) {
  const { x, z, ux, uz, w, depth } = bar, dx = ux * dir, dz = uz * dir, at = (t, s) => [x + dx * t - s * dz, z + dz * t + s * dx];
  let t0 = -1;
  for (let t = Math.max(.5, w - 1); t <= w + 3; t += .1) if (paved(...at(t, 0)) != null) { t0 = t; break; }
  if (t0 < 0) return null;
  const yaw = Math.atan2(-dz, dx);
  for (const pw of [Math.min(4.2, Math.max(1.2, (depth || 3.6) - .4)), 1.8, 1.2]) {
    const ys = [];
    for (const t of [t0 + .3, t0 + .9]) for (const s of [-pw / 2, 0, pw / 2]) { const y = paved(...at(t, s)); if (y == null) { ys.length = 0; break; } ys.push(y); }
    if (ys.length < 6 || Math.max(...ys) - Math.min(...ys) > .12) continue;
    const out = [[...at(t0 + .6, 0), Math.max(...ys), yaw, 3, .6, pw]];
    let L = 0;
    for (let t = t0 + .9 + .3; t <= t0 + .9 + 2.4 + 1e-6; t += .3) { const y = paved(...at(t, 0)); if (y == null || Math.abs(y - ys[0]) > .2 || !clear(...at(t, 0))) break; L = t - (t0 + .9); }
    if (L >= .9) { const y = paved(...at(t0 + .9 + L / 2, 0)); out.push([...at(t0 + .9 + L / 2, 0), Math.max(y, ys[0]), yaw, 4, L, .3]); }
    return out;
  }
  return null;
}

// Warning dots of one subway exit { x, z, yaw, mx, mz } (app-ext/subway.js mxSeoul, the stairs open to local -z): before the first step, and
//   behind the shelter where the guide strip of the pavement runs into its back wall. The rule asks for dots 0.3 m before stairs, as wide
//   as they are (장애인등편의법 시행규칙 별표 1); how the strip of each exit really goes round it is not surveyed (estimate).
//   edge(x, z) -> metres behind the paving edge (collider.walkEdge). Rows [x, y, z, yaw, 3, along, across], none where the paving is missing
export function exitTiles({ x, z, yaw, mx, mz }, edge, paved) {
  const s = Math.sin(yaw), c = Math.cos(yaw), k = Math.hypot(mx - x, mz - z) / 2.6 || 1, out = [], at = (a, b) => [x + c * a + s * b, z - s * a + c * b];
  const pad = (a, b, wide) => {
    const ys = [];
    for (const u of [-1, 0, 1]) for (const v of [-.3, .3]) { const y = paved(...at(a + u * wide / 2, b + v)); if (y == null) return false; ys.push(y); }
    if (Math.max(...ys) - Math.min(...ys) > .1) return false;
    const [px, pz] = at(a, b);
    out.push([px, Math.max(...ys) + .013, pz, yaw + Math.PI / 2, 3, .6, wide]);
    return true;
  };
  // where the paving ends beside a narrow pavement the row is shorter and moves off the middle
  front: for (const w of [2.4, 1.8, 1.2]) for (const a of [0, .3, -.3, .6, -.6, .9, -.9]) if (Math.abs(a) + w / 2 < 1.6 && pad(a * k, -3.02 * k - .6, w * k)) break front;
  let best = .12, mid = null;
  for (let a = -1.9 * k; a <= 1.9 * k; a += .1) { const d = Math.abs((edge(...at(a, 2.91 * k + .4)) ?? 1e9) - 2.35); if (d < best) { best = d; mid = a; } }
  if (mid != null && !pad(mid, 2.91 * k + .4, .9)) pad(mid, 2.91 * k + .4, .6);
  return out;
}

// is (x, z) under a speed hump (rows of speed-humps.js, yaw along the road)? Half a cover is added to its 3.6 m, and 0.6 m past the kerb ends.
//   A grate stuck out of the end of a hump in the alleys south of Gangnam station, so covers keep off them (estimate: none is moved up into the hump)
export const onHump = (rows, x, z) => rows.some(([hx, , hz, a, w]) => { const dx = x - hx, dz = z - hz, s = Math.sin(a), c = Math.cos(a); return Math.abs(dx * s + dz * c) < 1.8 + .5 && Math.abs(dx * c - dz * s) < w / 2 + .6; });

// candidate covers of one way: [x, z, yaw, kind] (yaw turns local x onto the road direction), before the surface checks
export function coverSpots(w, seed) {
  const out = [], P = w.pts;
  if (!P || P.length < 2 || w.bridge || w.ys || !(w.c >= 1 && w.c <= 5)) return out;
  const hw = (w.w || 4) / 2;
  let s0 = 0;
  for (let i = 0; i + 1 < P.length; i++) {
    const ax = P[i][0], az = P[i][1], dx = P[i + 1][0] - ax, dz = P[i + 1][1] - az, L = Math.hypot(dx, dz);
    if (L < 1e-3) continue;
    const ux = dx / L, uz = dz / L, nx = -uz, nz = ux, yaw = Math.atan2(-uz, ux);
    // grates on both edges at fixed spacing along the whole way (phase from the way seed), never within 6 m of a segment end
    const ph = hash(seed, 61) * GRATE;
    for (let s = Math.ceil((s0 - ph) / GRATE) * GRATE + ph; s < s0 + L; s += GRATE) {
      const t = s - s0;
      if (t < 6 || t > L - 6) continue;
      for (const sd of [-1, 1]) {
        if (hash(seed + Math.round(s), 62 + sd) < .12) continue; // some are missing or under parked cars
        const o = (hw - .34) * sd;
        out.push([ax + ux * t + nx * o, az + uz * t + nz * o, yaw, 1]);
      }
    }
    // wide arterials carry more utility lines under them (power, telecom, water, sewer, district heat): covers closer together as the
    //   road widens past 10 m (estimate: about every 21 m on a 21 m way)
    const HS = HOLE / Math.max(1, hw / 5), ph2 = hash(seed, 63) * HS;
    for (let s = Math.ceil((s0 - ph2) / HS) * HS + ph2; s < s0 + L; s += HS) {
      const t = s - s0 + (hash(seed + Math.round(s), 64) - .5) * 10;
      if (t < 5 || t > L - 5 || hw < 1.6) continue;
      const o = (hash(seed + Math.round(s), 65) * 2 - 1) * (hw - 1.1);
      out.push([ax + ux * t + nx * o, az + uz * t + nz * o, yaw, hash(seed + Math.round(s), 66) < .25 ? 2 : 0]);
    }
    s0 += L;
  }
  return out;
}

export function createRoadCovers({ THREE }, scene) {
  const G = () => globalThis.__game, per = new Map(), o3 = new THREE.Object3D();
  let mesh = null, bol = null, levels = null, posts = null, key = '', dead = 0, EX = null, zones = null;
  // Seoul first, the rest of the country once the player is there (lib/school-zones.js): chunks are computed again with the longer list
  const unwatch = watchZones(a => { zones = a; per.clear(); key = ''; });
  // subway exit points (public/data/subway-stations.json): a guide strip stops short of an exit structure (its walls are not solid colliders)
  fetch(new URL('data/subway-stations.json', document.baseURI)).then(r => r.json()).then(j => {
    const o = G()?.manifest?.origin || { lat: 37.5665, lon: 126.978, kx: 88237.38, kz: 110950 }, M = new Map();
    for (const st of j.stations || []) for (const e of st.exits || []) { const x = (e[1] - o.lon) * o.kx, z = -(e[0] - o.lat) * o.kz, k = Math.floor(x / 20) + ',' + Math.floor(z / 20); (M.get(k) || M.set(k, []).get(k)).push([x, z]); }
    EX = M; per.clear(); key = '';
  }, () => { EX = new Map(); });
  const nearExit = (x, z) => { for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (const [ex, ez] of EX?.get((Math.floor(x / 20) + a) + ',' + (Math.floor(z / 20) + b)) || []) if ((ex - x) ** 2 + (ez - z) ** 2 < 36) return true; return false; };
  // one chunk at a time, in about 4 ms slices (a fresh chunk with many roads and zebras took 60 to 120 ms in one task after a teleport,
  //   measured on a Mac with the Long Animation Frames API); the result is the same as computing it in one go
  let job = null, lastP = null;
  function pump() {
    const t0 = performance.now();
    while (job && performance.now() - t0 < 4) {
      const r = job.it.next();
      if (r.done) { const ok = !!r.value; if (ok) per.set(job.k, r.value); job = null; key = ''; if (ok && lastP && !dead) rebuild(lastP.x, lastP.z); }
    }
    if (job && !dead) nextTurn(pump);
  }
  // (a chunk whose collider cells were not warm yet ends without a result and is tried again on the next 1 s tick)
  function chunkCovers(tx, tz) {
    const k = tx + ',' + tz;
    if (per.has(k)) return per.get(k);
    const g = G(), st = g.streamer;
    if (!st.isChunkLoaded?.(tx, tz) || !EX || !zones) return null;
    if (!job) { job = { k, it: coversGen(tx, tz) }; nextTurn(pump); }
    return null;
  }
  // the rows of a loaded chunk for other street modules ([x, y, z, yaw, kind, ...]; null while not built): pojangmacha keep off tactile paving
  scene.userData.roadCoverRows = chunkCovers;
  const pavedBy = coll => (x, z) => { const y = coll.sidewalkAt(x, z); return y > -1e8 && coll.kindAt(x, z) !== 1 && !(coll.roofAt?.(x, z, 1e9) > -1e8) && !coll.hits?.({ x, z }, .12) ? y : null; };
  function* coversGen(tx, tz) {
    const g = G(), st = g.streamer, coll = st.collider;
    const out = [], humps = scene.userData.speedHumpRows ? scene.userData.speedHumpRows(tx, tz) : [];
    if (!humps) return null;
    let nS = 0;
    for (const w of st.roadsOfChunk(tx, tz) || []) {
      const p0 = w.pts?.[0];
      if (!p0) continue;
      yield;
      for (let [x, z, yaw, kind] of coverSpots(w, Math.round(p0[0] * 4) * 7919 + Math.round(p0[1] * 4))) {
        if (x < tx * 500 || x >= tx * 500 + 500 || z < tz * 500 || z >= tz * 500 + 500) continue;
        if (!(++nS & 15)) yield;
        if (coll.warmAt && coll.warmAt(x, z, .3) === false) return null;
        if (kind === 1) {
          // a grate lies along the drawn kerb, not the way's centreline (they part where the road bends or widens): find the kerb 1.2 m
          //   either side along the road, set the grate 0.26 m in from it and turn it with the kerb line
          const ux = Math.cos(yaw), uz = -Math.sin(yaw), nx = Math.sin(yaw), nz = Math.cos(yaw), K = [];
          for (const a of [-1.2, 1.2]) {
            const bx = x + ux * a, bz = z + uz * a;
            let best = null;
            for (let d = 0; d <= 1.6 && !best; d += .05) for (const sd of [1, -1]) {
              const px = bx + nx * d * sd, pz = bz + nz * d * sd;
              if (coll.kindAt(px, pz) !== 1) { best = [px, pz, sd]; break; }
            }
            if (!best) break;
            K.push(best);
          }
          if (K.length < 2 || K[0][2] !== K[1][2]) continue;
          const kx = K[1][0] - K[0][0], kz = K[1][1] - K[0][1], kl = Math.hypot(kx, kz);
          if (kl < 1.8 || kl > 3) continue;
          const sd = K[0][2], ix = -nx * sd, iz = -nz * sd, mx = (K[0][0] + K[1][0]) / 2 + ix * .26, mz = (K[0][1] + K[1][1]) / 2 + iz * .26;
          x = mx; z = mz; yaw = Math.atan2(-kz / kl, kx / kl);
        }
        if (onHump(humps, x, z)) continue;
        const [l, b] = KIND[kind], ca = Math.cos(yaw), sa = Math.sin(yaw), ys = [], pad = .25;
        let ok = true;
        // corners plus 0.25 m (2 cm across a grate, which lies against the kerb): road surface everywhere, no paint (zebra, stop bar), level within 8 cm
        for (const [u, v] of [[0, 0], [1, 1], [1, -1], [-1, 1], [-1, -1]]) {
          const lx = u * (l / 2 + pad), lz = v * (b / 2 + (kind === 1 ? .02 : pad)), px = x + lx * ca + lz * sa, pz = z - lx * sa + lz * ca;
          const y = coll.roadAt(px, pz);
          if (!(y > -1e8) || coll.kindAt(px, pz) !== 1 || coll.sidewalkAt(px, pz, 2) > -1e8) { ok = false; break; }
          ys.push(y);
        }
        if (!ok || Math.max(...ys) - Math.min(...ys) > .08) continue;
        // lie in the plane of the road: on a 5 % street a level cover sank into the asphalt at one end and hung over it at the other
        const [, a, b2, c, d] = ys, wx = 2 * (l + 2 * pad), wz = 2 * (b + 2 * (kind === 1 ? .02 : pad));
        out.push([x, ys[0] + .018, z, yaw, kind, l, b, (a + b2 - c - d) / wx, (a + c - b2 - d) / wz]);
      }
    }
    // tactile paving at both ends of every drawn zebra in this chunk
    const pk = coll.hasRoad?.(tx, tz);
    if (pk) {
      const paved = pavedBy(coll), near = zonesNear(zones, tx * 500 + 250, tz * 500 + 250, 650); // zones that can reach into this chunk (none is longer than 210 m from its centre)
      const bars = (yield* paintedCrossings(pk)) || [];
      // a street with a median has one zebra for each carriageway: together they are the road that counts
      const wide = p => p.w * 2 >= LAMP_ROAD || bars.some(q => q !== p && (p.w + q.w) * 2 >= LAMP_ROAD && Math.abs(p.ux * q.ux + p.uz * q.uz) > .95
        && Math.abs((q.x - p.x) * p.uz - (q.z - p.z) * p.ux) < 2 && Math.hypot(q.x - p.x, q.z - p.z) < p.w + q.w + 6);
      for (const bar of bars) for (const dir of (yield, [-1, 1])) for (const [x, z, y, yaw, kind, a, b] of tactileEnd(bar, dir, paved, (x, z) => !coll.hits?.({ x, z }, .45) && !nearExit(x, z)) || []) {
        if (x < tx * 500 || x >= tx * 500 + 500 || z < tz * 500 || z >= tz * 500 + 500) continue;
        out.push([x, y + .012, z, yaw, kind, a, b]);
        if (kind === 3 && hash(Math.round(bar.x), Math.round(bar.z) + 5) < CARPET_SHARE && near.some(q => inZone(q, bar.x, bar.z)) && !(g.busStops?.stops || []).some(q => (q.x - x) ** 2 + (q.z - z) ** 2 < 49)) { const c = carpet([x, z, y, yaw, kind, a, b], paved); if (c) out.push(c); }
        if (kind === 3 && wide(bar)) {
          const [lx, lz, , la, lb] = groundLamp([x, z, y, yaw, kind, a, b]), ly = paved(lx, lz);
          if (ly != null && Math.abs(ly - y) < .1) out.push([lx, Math.max(ly, y) + .014, lz, yaw, 5, la, lb, bar]);
        }
        if (kind === 3) for (const [bx, bz] of bollardLine([x, z, y, yaw, kind, a, b], Math.round(x * 4) * 7919 + Math.round(z * 4))) {
          const by = paved(bx, bz);
          if (by != null && Math.abs(by - y) < .15 && !coll.hits?.({ x: bx, z: bz }, .2)) out.push([bx, by, bz, yaw, 7]);
        }
      }
    }
    return out;
  }
  // Night ground fill: the road, terrain and plaza materials get a flat emissive lift after dark (environment.js groundFill through
  //   streamer.setGroundFill). Without the same lift a cover is a quarter as bright as the asphalt around it at night and reads as
  //   a black hole in the alley. The lift follows the cover's own shade (.17 is the asphalt, estimate).
  const uFill = { value: new THREE.Color(0) };
  // Snow lying on the covers, the same amount as on the road (groundSnow). It packs into the low parts of the iron,
  //   studs and frame stay dark, slots of a grate stay open. Where the ground has snow, the edge and the tactile tiles give way to it. By eye.
  const uSnow = { value: 0 }, uWord = { value: null };
  function make() {
    // bollards: steel post with a domed cap and a yellow reflective band, kerb dirt at the foot (+1 draw call where there are any)
    {
      const bg = bollardShape(THREE);
      const bm = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .45, metalness: .1 }); // brushed steel by eye: with more metalness and no reflections it was near black by day
      bm.onBeforeCompile = s => {
        s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying float vBY;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvBY = position.y;');
        s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vBY;').replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nfloat bd = 1. - smoothstep(.04, .26, vBY);\ndiffuseColor.rgb = mix(diffuseColor.rgb, vec3(.1, .09, .08), bd * .7);\nroughnessFactor = max(roughnessFactor, bd * .9);');
      };
      bm.customProgramCacheKey = () => 'road-bollard-v1';
      wearProp(bm, { amount: .6, foot: false }); // also gives it the street light after dark
      bol = new THREE.InstancedMesh(bg, bm, BMAX); bol.name = 'crossing-bollards'; bol.count = 0; bol.frustumCulled = false; bol.castShadow = true; bol.receiveShadow = true;
      // drawn through a page: only those in view, and the plain shape from far
      levels = attachLevels({ THREE, scene, mesh: bol, far: () => bollardShape(THREE, true) });
      posts = createLanePosts({ THREE, scene, material: bm }); // same material: drawn with the bollards
    }
    // words cast into the covers: sewage, storm water, telecom, power, water valve (generic lettering, 320 x 40 px)
    {
      const cv = document.createElement('canvas'); cv.width = 320; cv.height = 40;
      const x = cv.getContext('2d');
      x.fillStyle = '#000'; x.fillRect(0, 0, 320, 40); x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = 'bold 30px "Noto Sans KR","Apple SD Gothic Neo",sans-serif';
      ['오수', '우수', '통신', '전기', '제수변'].forEach((w, i) => x.fillText(w, i * 64 + 32, 21, 58));
      uWord.value = restCanvas(new THREE.CanvasTexture(cv)); uWord.value.anisotropy = 4;
    }
    const geo = new THREE.PlaneGeometry(1, 1); geo.rotateX(-Math.PI / 2);
    const mat = new THREE.MeshLambertMaterial({ color: 0xffffff, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -6 });
    mat.onBeforeCompile = s => {
      s.uniforms.uFill = uFill; s.uniforms.uSnow = uSnow; s.uniforms.uWord = uWord;
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vQ;\nvarying float vK;\nvarying vec2 vS;\nvarying vec2 vI;')
        .replace('#include <uv_vertex>', '#include <uv_vertex>\nvI = instanceMatrix[3].xz;\nvQ = uv;\nvK = floor(length(instanceMatrix[1].xyz) - .5);\nvS = vec2(length(instanceMatrix[0].xyz), length(instanceMatrix[2].xyz));');
      // q: metres from the centre; iron base with a lighter worn top, darker gaps, a little rust toward the rim
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vQ;\nvarying float vK;\nvarying vec2 vS;\nvarying vec2 vI;\nuniform vec3 uFill;\nuniform float uSnow;\nuniform sampler2D uWord;\nfloat h2(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }\nfloat n2(vec2 p) { vec2 i = floor(p), f = fract(p); f *= f * (3. - 2. * f); return mix(mix(h2(i), h2(i + vec2(1., 0.)), f.x), mix(h2(i + vec2(0., 1.)), h2(i + 1.), f.x), f.y); }')
        .replace('#include <color_fragment>', `#include <color_fragment>
vec2 q = (vQ - .5) * vS;
float px = length(fwidth(q)), fine = 1. - smoothstep(.006, .03, px); // taken here: WebGPU wants derivatives outside branches
float t = h2(floor(vI * 3.1)), r = length(q), ang = atan(q.y, q.x);
bool valve = vK > 1.5 && vK < 2.5 && t > .55; // two in five of the square spots hold a small water valve cover instead
// cast word in the middle, 0 sewage, 1 storm water, 2 telecom, 3 power, 4 valve
float wi = valve ? 4. : vK > 1.5 ? (t < .3 ? 2. : 3.) : t < .4 ? 0. : t < .7 ? 1. : t < .88 ? 2. : 3.;
vec2 wh = valve ? vec2(.075, .047) : vec2(.088, .055), wq = q / wh;
float plaque = step(max(abs(wq.x), abs(wq.y)), 1.);
float word = plaque * texture2D(uWord, vec2((wi + clamp(wq.x * .5 + .5, .03, .97)) / 5., clamp(wq.y * .5 + .5, .03, .97))).r;
vec3 iron = vec3(.085, .08, .075), top = vec3(.25, .24, .225), gap = vec3(.02, .02, .02), rust = vec3(.2, .11, .06);
vec3 c = iron;
float n = .65 * n2(q * 34. + fract(vI) * 9.) + .35 * n2(q * 110.);
float lit = 0.; // light of a ground lamp
float low = .5; // how deep this point lies: snow stays in the low parts
float sm = max(px * .7, .0012), rimD = min(vS.x * .5 - abs(q.x), vS.y * .5 - abs(q.y));
if (vK < .5 || valve) {
  // 0.6 m cover in a cast frame. The road round it was cut out and filled again when the cover was raised to the new surface:
  //   a round core cut, a square cut, or nothing to see (shares are estimates)
  float R0 = valve ? .115 : .295, R1 = R0 + (valve ? .022 : .038);
  float way = valve ? 2. : floor(fract(t * 7.3) * 3.);
  rimD = way < .5 ? .435 - r : way < 1.5 ? .43 - max(abs(q.x), abs(q.y)) : R1 + .012 - r;
  if (rimD < .004 * n2(q * 60.)) discard;
  if (r > R1) {
    // fresh asphalt or grey mortar, tar along the saw cut, dirt in the joint against the frame
    c = (fract(t * 3.7) < .35 ? vec3(.19, .185, .175) : vec3(.07, .07, .072)) * (.8 + .4 * n);
    c = mix(c, vec3(.025), max(1. - smoothstep(.006, .014, rimD), 1. - smoothstep(.0, .012, r - R1)) * .8);
  } else {
    float rim = smoothstep(R0 + .004 - sm, R0 + .004 + sm, r);
    // raised pattern by utility (typical shapes, no owner's emblem): blocks in rings, square studs, lozenges
    float k = floor(r / .034), fr = fract(r / .034), na = max(6., floor(k * 6.5));
    vec2 g = abs(fract(q * 21.) - .5), d = abs(fract(vec2(q.x + q.y, q.x - q.y) * 13.) - .5);
    float e = sm * 21., pat = wi < .5 || valve ? smoothstep(.2 - e, .2 + e, fr) * smoothstep(.12, .12 + e * .5, .5 - abs(fract(ang / 6.28318 * na + k * .5) - .5))
      : wi < 1.5 ? 1. - smoothstep(.3 - e, .3 + e, max(g.x, g.y)) : 1. - smoothstep(.33 - e, .33 + e, max(d.x, d.y));
    pat = mix(.55, pat, 1. - smoothstep(.01, .03, px));
    float brim = smoothstep(R0 - .028 - sm, R0 - .028 + sm, r); // plain ring round the pattern
    pat = mix(max(pat, brim), word, plaque);
    // two slots for the lifting hook
    float hook = valve ? 0. : 1. - smoothstep(-sm, sm, max(abs(abs(q.x) - R0 + .045) - .017, abs(q.y) - .009));
    low = 1. - max(pat, rim);
    // tyres polish the raised parts and the frame; dirt stays in the low parts
    c = mix(iron, top * (.8 + .4 * n), max(pat * .9, rim * .75));
    c = mix(c, rust, .4 * smoothstep(.45, .8, n) * (1. - .5 * pat));
    c = mix(c, gap, max(hook, 1. - smoothstep(.003, .003 + sm, abs(r - R0 - .002))) * .95);
  }
} else if (vK < 1.5) {
  // gutter inlet: concrete body, steel angle, two leaves of flat bars across the gutter every 36 mm on two cross rods, water dark below
  float frame = 1. - smoothstep(.045 - sm, .045 + sm, rimD), body = 1. - smoothstep(.024 - sm, .024 + sm, rimD);
  float mid = 1. - smoothstep(.008 - sm, .008 + sm, abs(abs(q.x) - .012));
  float bar = 1. - smoothstep(.17 - sm * 27., .17 + sm * 27., abs(fract(q.x * 27.) - .5));
  float rod = 1. - smoothstep(.005 - sm, .005 + sm, abs(abs(q.y) - .06));
  bar = mix(.36, bar, 1. - smoothstep(.008, .02, px));
  float steel = max(max(bar, rod * .7), max(frame, mid));
  low = frame > .5 ? .6 : bar * .45;
  c = mix(gap, mix(top * 1.1, rust, .35 * smoothstep(.45, .8, n)), steel);
  c = mix(c, vec3(.2, .195, .185) * (.75 + .5 * n), body);
} else if (vK > 7.5) {
  // yellow carpet: straight sides from the full width at the kerb to seven tenths behind, coated paving with its joints showing through, worn where people stand
  if (abs(q.y) > vS.y * mix(.5, .35, vQ.x)) discard;
  vec2 g = abs(fract(q / vec2(.2, .1)) - .5);
  float joint = max(smoothstep(.47, .49, g.x), smoothstep(.45, .48, g.y)) * (1. - smoothstep(.004, .02, px));
  c = vec3(.76, .47, .035) * (.82 + .26 * n) * (1. - .45 * joint);
  c = mix(c, vec3(.2, .195, .185), .75 * smoothstep(.62, .8, n2(q * 3. + fract(vI) * 9.) * .7 + n * .3) + .12);
} else if (vK > 4.5) {
  // ground lamp: steel frame, 0.3 m units with a joint between, a milky lens over rows of LEDs 25 mm apart (seen one by one only from close up)
  vec2 u = vec2(q.x, mod(q.y + vS.y * .5, .3) - .15), l = abs(u) - vec2(.036, .138), d = abs(fract(vec2(u.x, u.y) * 40.) - .5);
  float lens = 1. - smoothstep(-sm, sm, max(l.x, l.y));
  lit = lens * mix(mix(.35, 1.35, 1. - smoothstep(.12, .34, length(d))), .75, smoothstep(.004, .012, px));
  c = mix(vec3(.3, .3, .29) * (.8 + .3 * n), vec3(.07, .07, .068), lens);
  c = mix(c, vec3(.03), (1. - smoothstep(.001, .001 + sm, .15 - abs(u.y))) * .8);
} else if (vK > 2.5) {
  // tactile blocks: yellow 0.3 m tiles with dark joints; warning = 6 x 6 domes per tile, guide = 4 raised bars along the walking line
  vec3 ylw = vec3(.8, .52, .03), hi = vec3(.95, .72, .12);
  vec2 p = fract((q + vS * .5) / .3);
  float joint = step(.96, max(p.x, p.y)) + step(max(p.x, p.y), .02);
  float bump = vK < 3.5 ? 1. - smoothstep(.15, .3, length(fract(p * 6.) - .5)) : 1. - smoothstep(.12, .22, abs(fract(p.y * 4.) - .5));
  c = mix(ylw * .82, hi, bump);
  c = mix(c, ylw * .35, min(joint, 1.) * .8);
  c *= .92 + .1 * n;
} else {
  // square utility chamber: steel frame, two chequer plate leaves with a joint between and lifting slots, the word on a plain field
  float frame = 1. - smoothstep(.035 - sm, .035 + sm, rimD), seam = 1. - smoothstep(.003, .003 + sm, min(abs(rimD - .035), abs(q.y + .0) + plaque));
  vec2 u = q * 24., cell = floor(u), w = fract(u) - .5; // short raised bars, turned a quarter from one cell to the next
  if (mod(cell.x + cell.y, 2.) > .5) w = w.yx;
  w = vec2(w.x + w.y, w.x - w.y) * .7071;
  float e = sm * 24., chk = 1. - smoothstep(-e, e, max(abs(w.x) - .42, abs(w.y) - .11));
  chk = mix(.3, chk, 1. - smoothstep(.01, .025, px)) * (1. - plaque);
  float hook = 1. - smoothstep(-sm, sm, max(abs(abs(q.x) - .22) - .022, abs(abs(q.y) - .27) - .008));
  low = 1. - max(max(chk, word), frame);
  c = mix(iron * 1.5, top * (.8 + .4 * n), max(max(chk, word) * .9, frame * .8));
  c = mix(c, rust, .4 * smoothstep(.45, .8, n));
  c = mix(c, gap, max(seam, hook) * .9);
}
c *= .9 + .2 * n;
if (uSnow > .01) {
  vec2 sp = q + fract(vI * .37) * 19.;
  float lie = .5 * n2(sp * 4.) + .3 * n2(sp * 14.) + .2 * mix(.5, n2(sp * 70.), fine);
  if (vK > 2.5) {
    // tactile tiles and tar: only a few trodden spots stay clear
    if (lie < .3 + .42 * uSnow) discard;
  } else {
    // the rim of the cover sinks into the snow around it
    if (rimD < (.02 + .1 * uSnow) * smoothstep(.3, .62, lie)) discard;
    c = mix(c, vec3(.8, .835, .89) * (.66 + .3 * lie), smoothstep(.62, .76, .8 * lie + .24 * uSnow * low + .08 * uSnow));
  }
}
diffuseColor.rgb = c;
// against the sun the LEDs run brighter (uFill is black by day); by eye
if (vK < 6.5) totalEmissiveRadiance += lit * mix(1.5, 1., smoothstep(0., .01, uFill.g)) * (vK < 5.5 ? vec3(1.5, .03, .02) : vec3(.02, 1.1, .36));
totalEmissiveRadiance += vK > 2.5 ? ${GROUND_NIGHT('c')} : uFill * (min(c / .17, vec3(1.)) + vec3(3., 2.9, 2.2) * c);`);
    };
    mat.customProgramCacheKey = () => 'road-covers-v9';
    mesh = new THREE.InstancedMesh(geo, mat, MAX); mesh.name = 'road-covers'; mesh.frustumCulled = false; mesh.receiveShadow = true;
    mesh.onBeforeRender = relight;
  }
  // Colour of the ground lamps: the kind in the y scale (5 red, 6 green, 7 dark). Looked at 12 times a second, sent when one changed.
  const lamps = [], LAMPS = 240;
  let looked = 0;
  function light() {
    const T = G()?.traffic, e = mesh.instanceMatrix.array;
    let changed = false;
    lamps.forEach((l, i) => {
      const s = l.dead || !T?.pedLamp ? 0 : T.pedLamp(l.bar.x, l.bar.z, l.bar.ux, l.bar.uz);
      if (s !== l.shown) { l.shown = s; e[i * 16 + 5] = s ? 5 + s : 8; changed = true; }
    });
    return changed;
  }
  function relight() {
    const now = performance.now();
    if (!lamps.length || now - looked < 80) return;
    looked = now;
    if (light()) { const a = mesh.instanceMatrix; a.clearUpdateRanges(); a.addUpdateRange(0, lamps.length * 16); a.needsUpdate = true; }
  }
  let exits = null, moves = 0;
  const exitsMoved = () => { const e = scene.userData.mxSeoul?.(); if (e !== exits) { exits = e; moves++; } return moves; };
  function rebuild(px, pz) {
    const g = G();
    if (!mesh) make();
    const RR = forceLow || g.mobile?.lowSpecActive ? RLOW : R;
    let n = 0, nb = 0, cold = false;
    const T = g.traffic, near = [], close = (T?.graph?.lights || []).filter(l => !(l.dup >= 0) && Math.abs(l[0] - px) < RR + 60 && Math.abs(l[1] - pz) < RR + 60);
    lamps.length = 0;
    for (let tx = Math.floor((px - RR) / 500); tx <= Math.floor((px + RR) / 500); tx++) for (let tz = Math.floor((pz - RR) / 500); tz <= Math.floor((pz + RR) / 500); tz++) {
      const U = chunkCovers(tx, tz);
      if (!U) { cold = true; continue; }
      near.push(U);
      // lamps come first in the list, so that a change of the light sends only their few rows
      if (T?.pedLamp) for (const [x, y, z, yaw, k, a, b, bar] of U) {
        if (k !== 5 || (x - px) ** 2 + (z - pz) ** 2 > RR * RR || n >= LAMPS) continue;
        // the light that traffic.pedLight will name, looked up in the whole list: that one holds only those round the player's last stop
        let L = null, best = Infinity;
        for (const q of close) { const d = (q[0] - bar.x) ** 2 + (q[1] - bar.z) ** 2; if (d < ((q[7] || 12) + 18) ** 2 && d < best) { best = d; L = q; } }
        if (!L || hash(Math.round(L[0]), Math.round(L[1])) >= (bar.w * 2 >= LAMP_WIDE ? LAMP_SHARE_WIDE : LAMP_SHARE)) continue;
        o3.position.set(x, y, z); o3.rotation.set(0, yaw, 0); o3.scale.set(a, 8, b); o3.updateMatrix();
        mesh.setMatrixAt(n++, o3.matrix);
        lamps.push({ bar, dead: hash(Math.round(x * 4), Math.round(z * 4)) < LAMP_DARK, shown: 0 });
      }
    }
    // the exits move to their places after the chunk is in, so their tiles are asked for each time
    const coll = g.streamer.collider, walk = pavedBy(coll);
    // an exit on a forecourt stands behind the pavement, on the paved ground round it
    const paved = (e, x, z) => walk(x, z) ?? (coll.kindAt(x, z) !== 1 && !(coll.roofAt?.(x, z, 1e9) > -1e8) && !coll.hits?.({ x, z }, .12) ? coll.surfaceAt?.(x, z, e.y, .4) ?? null : null);
    if (coll.walkEdge) for (const e of scene.userData.mxSeoul?.() || []) if ((e.x - px) ** 2 + (e.z - pz) ** 2 < RR * RR) near.push(exitTiles(e, (x, z) => coll.walkEdge(x, z), (x, z) => paved(e, x, z)));
    for (const U of near) {
      for (const [x, y, z, yaw, k, a, b, sx = 0, sz = 0] of U) {
        if ((x - px) ** 2 + (z - pz) ** 2 > RR * RR || n >= MAX) continue;
        if (k === 5) continue;
        if (k === 7) { if (nb < BMAX) { o3.position.set(x, y, z); o3.rotation.set(0, yaw, 0); o3.scale.set(1, 1, 1); o3.updateMatrix(); bol.setMatrixAt(nb++, o3.matrix); } continue; }
        o3.position.set(x, y, z); o3.rotation.set(0, yaw, 0); o3.scale.set(a, 1 + k, b); o3.updateMatrix(); o3.matrix.elements[1] = sx * a; o3.matrix.elements[9] = sz * b;
        mesh.setMatrixAt(n++, o3.matrix);
      }
    }
    light();
    mesh.count = n; mesh.instanceMatrix.clearUpdateRanges(); mesh.instanceMatrix.needsUpdate = true;
    if (n && !mesh.parent) scene.add(mesh); else if (!n && mesh.parent) mesh.removeFromParent();
    bol.count = nb; bol.instanceMatrix.needsUpdate = true;
    if (nb && !bol.parent) scene.add(bol); else if (!nb && bol.parent) bol.removeFromParent();
    scene.userData.roadCovers = { n };
    return !cold;
  }
  const tick = setInterval(() => {
    if (dead) return;
    const g = G(), P = g?.st?.pos, sr = g?.streamer;
    uSnow.value = groundSnow.value * (1 - (g?.weather?.snowAge || 0)); // what lies on the road; bare iron clears with the road
    if (sr?.mats?.road?.emissive) uFill.value.copy(sr.mats.road.emissive);
    if (!P || !sr?.roadsOfChunk || !sr.collider?.roadAt) return;
    for (const k of per.keys()) { const [a, b] = k.split(',').map(Number); if (!sr.isChunkLoaded?.(a, b)) per.delete(k); }
    const k = Math.round(P.x / 50) + ',' + Math.round(P.z / 50) + ',' + (sr.committedCount >> 3) + ',' + (g.traffic?.graph?.lights.length || 0) + ',' + exitsMoved();
    if (k === key || globalThis.__koopRush) return;
    key = k; lastP = { x: P.x, z: P.z };
    if (!rebuild(P.x, P.z)) key = '';
  }, 1000);
  return {
    get count() { return mesh ? mesh.count : 0; },
    dispose() { dead = 1; unwatch(); clearInterval(tick); if (scene.userData.roadCoverRows === chunkCovers) delete scene.userData.roadCoverRows; levels?.dispose(); posts?.dispose(); if (bol) { bol.removeFromParent(); bol.geometry.dispose(); bol.material.dispose(); } if (mesh) { mesh.removeFromParent(); uWord.value?.dispose(); mesh.geometry.dispose(); mesh.material.dispose(); mesh.dispose?.(); } },
  };
}
