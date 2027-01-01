// School zones (어린이보호구역) beyond the red road surface the road shader already paints:
//   1. yellow pedestrian guard fences along the kerb of the pavements in front of the school, with gaps at every crossing
//   2. a sign post on the right hand pavement where a street enters the zone: a 30 speed limit disc, the yellow child warning triangle
//      and the white 어린이 보호구역 plate (Korean road sign text stays Korean, like real signs)
//      on yellow, the ground colour of zone notice signs (10YR 7/14 in the Interior Ministry's guideline, reported in
//      segye.com/newsView/20230222519617)
//   3. the road marking at the same entry, once per inbound lane: the 30 in black on white in a red ring, 2.0 x 2.8 m, and 어린이 / 보호구역
//      in two lines, 2.3 m wide (sizes and colours from the same report of the 2022 rule; which of the two comes first is an estimate).
//      It lies in the plane of the road, on bare road only: never in a junction, across a crossing, a stop bar, a speed hump or another marking.
//      Signs keep 3 m from a crossing, so none stands in the tactile paving.
//   The road shader and these props share estimates from OSM school grounds and designated approach points.
//   A designated point gives no fence line, parcel or exact limits of the protected road.
//   Fences: classes 2 to 4, only along the school frontage (kerb point within 9 m of the school ground itself), pavements at least
//   1.2 m wide, gaps of 4 m either side of any painted crossing or stop bar at shop doors (6 m around each real shop point) and a 2 m opening every 16 m, runs of 3 panels or more. Signs and markings: the
//   points where classes 2 to 4 cross the zone edge. The real designated zone edges, fence runs and sign spots are not public
//   data, so all positions are estimates.
//   Drawing: fences one instanced mesh, signs one, markings one (+3 draw calls only near a school). Fence panels and sign posts are
//   solid (rotated boxes in the collider extra list). Out of the main bundle (public/props-ext, loaded by sign-extras.js).
import { uploadTransforms } from '../npc/instance-uploads.js';
import { watchZones, zoneIds } from '../lib/school-zones.js';
import { restCanvas } from '../lib/canvas-rest.js';
import { roadModel, roadLevels } from '../app-ext/road-models.js';
import { groundFill, groundSnow, GROUND_NIGHT } from './road-covers.js';
const R = 450, PAD = 18, MAXF = 900, MAXS = 60, MAXD = 60;
const PLATED = 1.004; // height scale that marks a fence panel with a name plate (4 mm)
export const inZone = (z, x, y, shrink = 0) => { const dx = x - z[0], dy = y - z[1]; return Math.abs(dx * z[2] + dy * z[3]) < z[4] - shrink && Math.abs(-dx * z[3] + dy * z[2]) < z[5] - shrink; };
const segD = (x, z, ax, az, bx, bz) => { const dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(ax + dx * t - x, az + dz * t - z); };

// samples every 2 m along a way polyline: [x, z, ux, uz]
export function samples(P, step = 2) {
  const out = [];
  let carry = 0;
  for (let i = 0; i + 1 < P.length; i++) {
    const [ax, az] = P[i], [bx, bz] = P[i + 1], L = Math.hypot(bx - ax, bz - az);
    if (L < .01) continue;
    const ux = (bx - ax) / L, uz = (bz - az) / L;
    for (let s = carry; s < L; s += step) out.push([ax + ux * s, az + uz * s, ux, uz]);
    carry = (carry - L) % step; if (carry < 0) carry += step;
  }
  return out;
}

// fence posts along one side of a way: q(x, z) = 2 pavement, 1 road, 0 none; paint(x, z): crossing or stop bar paint on the road.
//   Returns runs of [x, z] points (consecutive points 2 m apart), front(x, z): the point is on the school frontage
export function fenceRuns(way, side, q, paint, front) {
  const S = samples(way.pts), w = way.w || 6, pts = S.map(([x, z, ux, uz]) => {
    const nx = -uz * side, nz = ux * side, at = d => [x + nx * d, z + nz * d];
    let k = -1;
    for (let d = Math.max(.5, w / 2 - 1.5); d < w / 2 + 4; d += .25) { const [px, pz] = at(d); if (q(px, pz) === 2) { k = d; break; } }
    if (k < 0) return null;
    let e = k;
    while (e < k + 6 && q(...at(e + .25)) === 2) e += .25;
    if (e - k < 1.2) return null;
    const p = at(k + .3);
    if (!front(p[0], p[1])) return null;
    return { p, gap: [1, 2.5, 4].some(d => { const [px, pz] = at(k - d); return paint(px, pz); }) };
  });
  // crossing gaps grow 4 m (2 samples) either way
  const bad = pts.map(p => !p);
  pts.forEach((p, i) => { if (p?.gap) for (let j = i - 2; j <= i + 2; j++) if (j >= 0 && j < bad.length) bad[j] = true; });
  const runs = [];
  let cur = [];
  for (let i = 0; i <= pts.length; i++) {
    const ok = i < pts.length && !bad[i] && (!cur.length || Math.hypot(pts[i].p[0] - cur[cur.length - 1][0], pts[i].p[1] - cur[cur.length - 1][1]) < 2.8);
    if (ok) { cur.push(pts[i].p); continue; }
    if (cur.length >= 4) runs.push(cur);
    cur = i < pts.length && !bad[i] ? [pts[i].p] : [];
  }
  return runs;
}

// where a way crosses the zone edge going in: [x, z, ux, uz] (direction of travel into the zone)
export function entries(way, zone) {
  const P = [], out = [];
  // 1 m steps, so a segment that runs right through the zone still shows both edges
  for (let i = 0; i + 1 < way.pts.length; i++) {
    const [ax, az] = way.pts[i], [bx, bz] = way.pts[i + 1], n = Math.max(1, Math.ceil(Math.hypot(bx - ax, bz - az)));
    for (let k = 0; k < n; k++) P.push([ax + (bx - ax) * k / n, az + (bz - az) * k / n]);
  }
  P.push(way.pts[way.pts.length - 1]);
  for (let i = 0; i + 1 < P.length; i++) {
    const a = inZone(zone, P[i][0], P[i][1]), b = inZone(zone, P[i + 1][0], P[i + 1][1]);
    if (a === b) continue;
    let lo = 0, hi = 1;
    for (let k = 0; k < 14; k++) { const m = (lo + hi) / 2; if (inZone(zone, P[i][0] + (P[i + 1][0] - P[i][0]) * m, P[i][1] + (P[i + 1][1] - P[i][1]) * m) === a) lo = m; else hi = m; }
    const x = P[i][0] + (P[i + 1][0] - P[i][0]) * lo, z = P[i][1] + (P[i + 1][1] - P[i][1]) * lo, L = Math.hypot(P[i + 1][0] - P[i][0], P[i + 1][1] - P[i][1]) || 1;
    const s = a ? -1 : 1;
    out.push([x, z, s * (P[i + 1][0] - P[i][0]) / L, s * (P[i + 1][1] - P[i][1]) / L]);
  }
  return out;
}

// the point d metres further along a way from a point on it, travelling (ux, uz): [x, z, ux, uz], null past the end of the way
export function ahead(P, x, z, ux, uz, d) {
  let i = 0, best = Infinity;
  for (let k = 0; k + 1 < P.length; k++) { const e = segD(x, z, P[k][0], P[k][1], P[k + 1][0], P[k + 1][1]); if (e < best) { best = e; i = k; } }
  const s = (P[i + 1][0] - P[i][0]) * ux + (P[i + 1][1] - P[i][1]) * uz > 0 ? 1 : -1;
  for (let k = s > 0 ? i + 1 : i; k >= 0 && k < P.length; k += s) {
    const dx = P[k][0] - x, dz = P[k][1] - z, L = Math.hypot(dx, dz);
    if (L >= d && L > 0) return [x + dx / L * d, z + dz / L * d, dx / L, dz / L];
    d -= L; [x, z] = P[k];
  }
  return null;
}
// a marking lying in the plane of the road: [x, y, z, yaw, width, rise per metre to the right, rise per metre ahead], null where it does not fit.
//   road(x, z) -> height of bare road or null
export const MARK = [2.3, 9.2];
export function layMark(x, z, ux, uz, w, road) {
  const L = w * MARK[1] / MARK[0], h = (a, b) => road(x - uz * a * w / 2 + ux * b * L / 2, z + ux * a * w / 2 + uz * b * L / 2), Y = [];
  for (const [a, b] of [[0, 0], [1, 1], [-1, 1], [1, -1], [-1, -1], [0, 1], [0, -1], [1, 0], [-1, 0], [0, .5], [0, -.5]]) { const y = h(a, b); if (y == null) return null; Y.push(y); }
  const sx = (Y[1] + Y[3] - Y[2] - Y[4]) / 2 / w, sz = (Y[1] + Y[2] - Y[3] - Y[4]) / 2 / L, y = (Y[1] + Y[2] + Y[3] + Y[4]) / 4;
  if (Y[0] - y > .06 || y - Y[0] > .06) return null; // over a crest or through a dip a flat marking would sink or float
  return [x, Math.max(y, Y[0]), z, Math.atan2(ux, uz), w, sx, sz];
}

function signCanvas() {
  const c = document.createElement('canvas'); c.width = 256; c.height = 512;
  const x = c.getContext('2d');
  x.fillStyle = '#8a8c8a'; x.fillRect(0, 0, 256, 512);
  // 30 speed limit disc
  x.fillStyle = '#fff'; x.beginPath(); x.arc(128, 82, 74, 0, 7); x.fill();
  x.lineWidth = 16; x.strokeStyle = '#d0201a'; x.beginPath(); x.arc(128, 82, 66, 0, 7); x.stroke();
  x.fillStyle = '#111'; x.font = 'bold 72px sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('30', 128, 86);
  // yellow warning triangle with two walking children
  x.fillStyle = '#d0201a'; x.beginPath(); x.moveTo(128, 168); x.lineTo(232, 342); x.lineTo(24, 342); x.closePath(); x.fill();
  x.fillStyle = '#f5c400'; x.beginPath(); x.moveTo(128, 192); x.lineTo(212, 330); x.lineTo(44, 330); x.closePath(); x.fill();
  // the two walking children, hand in hand (drawn by eye after the official sign)
  x.fillStyle = x.strokeStyle = '#111'; x.lineCap = x.lineJoin = 'round';
  const limb = (w, ...p) => { x.lineWidth = w; x.beginPath(); p.forEach(([a, b], i) => i ? x.lineTo(a, b) : x.moveTo(a, b)); x.stroke(); };
  for (const [cx, s] of [[110, 1], [149, .84]]) {
    const at = (a, b) => [cx + a * s, 324 + b * s];
    x.beginPath(); x.arc(...at(1, -78), 9.5 * s, 0, 7); x.fill();
    limb(15 * s, at(0, -56), at(-1, -38));
    limb(8 * s, at(1, -34), at(9, -19), at(12, -2)); limb(8 * s, at(-2, -34), at(-6, -18), at(-15, -4));
    limb(6 * s, at(4, -60), at(14, -47), at(20, -40)); limb(6 * s, at(-4, -60), at(-13, -46), at(-16, -36));
  }
  // yellow plate with the zone name
  x.fillStyle = '#eda400'; x.fillRect(14, 366, 228, 130);
  x.lineWidth = 6; x.strokeStyle = '#111'; x.strokeRect(20, 372, 216, 118);
  x.fillStyle = '#111'; x.font = 'bold 44px sans-serif'; x.fillText('어린이', 128, 408); x.fillText('보호구역', 128, 458);
  return c;
}
function markCanvas() {
  const c = document.createElement('canvas'); c.width = 256; c.height = 1024;
  const x = c.getContext('2d');
  // read by a driver from below. 111 px a metre; every word is stretched along the lane to fill its box, like real road lettering
  x.textAlign = 'center'; x.textBaseline = 'middle';
  const fit = (t, cy, w, h) => { x.save(); x.font = 'bold 100px "Noto Sans KR","Apple SD Gothic Neo",sans-serif'; const m = x.measureText(t), a = m.actualBoundingBoxAscent || 40, d = m.actualBoundingBoxDescent || 40; x.translate(128, cy); x.scale(w / (m.width || 200), h / (a + d)); x.fillText(t, 0, (a - d) / 2); x.restore(); };
  x.fillStyle = '#fff'; fit('어린이', 130, 226, 222); fit('보호구역', 410, 246, 222);
  x.fillStyle = '#c3221c'; x.beginPath(); x.ellipse(128, 862, 111, 156, 0, 0, 7); x.fill();
  x.fillStyle = '#fff'; x.beginPath(); x.ellipse(128, 862, 88, 133, 0, 0, 7); x.fill();
  x.fillStyle = '#16161a'; fit('30', 862, 122, 150);
  return c;
}

// A later rebuild can replace a batch that was outside the camera.
export function placeZoneMesh(scene, mesh, count) {
  mesh.count = count;
  if (!count) {
    if (mesh.parent) mesh.removeFromParent();
    return;
  }
  uploadTransforms(mesh, count);
  mesh.computeBoundingSphere();
  mesh.frustumCulled = true;
  if (!mesh.parent) scene.add(mesh);
}

export function createSchoolZone({ THREE }, scene) {
  const G = () => globalThis.__game, per = new Map(), runs = new Map(), shopC = new Map(), m4 = new THREE.Matrix4(), o3 = new THREE.Object3D();
  let Z = [], fence = null, sign = null, levels = [], mark = null, key = '', dead = 0, colls = [], more = 0;
  // take this module's colliders out of the shared list in one pass (same order as splicing them one by one)
  const drop = (ex, cs) => { if (!cs.length) return; const S = new Set(cs); let j = 0; for (let i = 0; i < ex.length; i++) if (!S.has(ex[i])) ex[j++] = ex[i]; ex.length = j; };
  // Seoul first, the rest of the country once the player is there (lib/school-zones.js): the list only grows, so indices stay good
  const unwatch = watchZones(a => { Z = a; key = ''; });
  const box = (cx, cz, ux, uz, hl, hw, top) => {
    const pts = new Float32Array(8);
    [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([a, b], i) => { pts[i * 2] = cx + ux * a * hl - uz * b * hw; pts[i * 2 + 1] = cz + uz * a * hl + ux * b * hw; });
    let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity;
    for (let i = 0; i < 8; i += 2) { x0 = Math.min(x0, pts[i]); x1 = Math.max(x1, pts[i]); z0 = Math.min(z0, pts[i + 1]); z1 = Math.max(z1, pts[i + 1]); }
    return { pts, x0, z0, x1, z1, top, szone: 1 };
  };
  // one zone's fences, signs and markings, computed once its chunks are in
  function zoneItems(i) {
    if (per.has(i)) return per.get(i);
    const g = G(), st = g.streamer, coll = st.collider, z = Z.at(i), ext = Math.hypot(z[4], z[5]) + 10;
    const ways = new Set();
    for (let tx = Math.floor((z[0] - ext) / 500); tx <= Math.floor((z[0] + ext) / 500); tx++) for (let tz = Math.floor((z[1] - ext) / 500); tz <= Math.floor((z[1] + ext) / 500); tz++) {
      if (!st.isChunkLoaded?.(tx, tz)) return null;
      for (const w of st.roadsOfChunk(tx, tz) || []) if (!w.bridge && !w.ys && w.c >= 2 && w.c <= 4) ways.add(w);
    }
    if (coll.warmAt && coll.warmAt(z[0], z[1], 3) === false) return null;
    // shop doors keep an opening in the fence (real shop list of the chunks, fetched once)
    const shops = [];
    for (let tx = Math.floor((z[0] - ext) / 500); tx <= Math.floor((z[0] + ext) / 500); tx++) for (let tz = Math.floor((z[1] - ext) / 500); tz <= Math.floor((z[1] + ext) / 500); tz++) {
      const k = tx + ',' + tz, s = shopC.get(k);
      if (s === undefined) { if (shopC.size > 63) shopC.delete(shopC.keys().next().value); shopC.set(k, null); Promise.resolve(st.shopsAt?.(tx, tz)).then(a => shopC.set(k, a || []), () => shopC.set(k, [])); return null; }
      if (s === null) return null;
      shops.push(...s);
    }
    // speed humps of the same streets (speed-humps.js), so that no marking lies under one
    const humps = [], rows = scene.userData.speedHumpRows;
    if (rows) for (let tx = Math.floor((z[0] - ext) / 500); tx <= Math.floor((z[0] + ext) / 500); tx++) for (let tz = Math.floor((z[1] - ext) / 500); tz <= Math.floor((z[1] + ext) / 500); tz++) { const h = rows(tx, tz); if (!h) return null; humps.push(...h); }
    const q = (x, y) => coll.kindAt(x, y), paint = (x, y) => coll.kindAt(x, y) === 1 && coll.sidewalkAt(x, y, 2) > -1e8;
    const front = (x, y) => inZone(z, x, y, PAD - 9) && !coll.hits?.({ x, z: y }, .15) && !shops.some(p => (p[0] - x) ** 2 + (p[1] - y) ** 2 < 36);
    const F = [], S = [], D = [];
    // The fence lines of one street at a time: a whole zone took up to 34 ms in one frame on a slow computer. Past 4 ms the zone waits for
    // the next try (a moment later) and goes on from the streets it has; the result is the same.
    const t0 = performance.now(), had = runs.get(i) || new Map(); runs.set(i, had);
    for (const w of ways) {
      if (w.pts.some(p => inZone(z, p[0], p[1], -20)) || w.pts.some((p, k) => k && segD(z[0], z[1], w.pts[k - 1][0], w.pts[k - 1][1], p[0], p[1]) < ext)) {
        // A listed road is no evidence of a school frontage. Do not block the kerb.
        let lines = i >= Z.approachStart ? [] : had.get(w);
        if (!lines) { if (had.size && performance.now() - t0 > 4) return null; had.set(w, lines = [-1, 1].flatMap(side => fenceRuns(w, side, q, paint, front))); }
        for (const run of lines) for (let k = 0; k + 1 < run.length; k++) {
          // a 2 m opening every 16 m so people can step off at cars and doors
          if (k % 8 === 7) continue;
          const [ax, az] = run[k], [bx, bz] = run[k + 1], y0 = coll.sidewalkAt(ax, az), y1 = coll.sidewalkAt(bx, bz);
          if (!(y0 > -1e8 && y1 > -1e8) || Math.abs(y0 - y1) > .5) continue;
          F.push([(ax + bx) / 2, Math.min(y0, y1), (az + bz) / 2, bx - ax, bz - az, k % 8 === 1]); // one name plate in each stretch between two openings (estimate)
        }
        for (const [x, y, ux, uz] of entries(w, z)) {
          const rx = -uz, rz = ux, ww = w.w || 6;
          // sign: 1 m into the zone on the right hand pavement, further on where a crossing lands there
          sign: for (const t of [1, 4, 7, 10, 13]) {
            const p = ahead(w.pts, x, y, ux, uz, t);
            if (!p) break;
            const [ax, az, vx, vz] = p;
            let near = false;
            for (let a = -3; a <= 3 && !near; a += 1) for (let d = .4; d < ww / 2 && !near; d += .8) near = paint(ax + vx * a - vz * d, az + vz * a + vx * d);
            if (near) continue;
            for (const d of [ww / 2 + .7, ww / 2 + 1.2, ww / 2 + 1.8]) {
              const sx = ax - vz * d, sz = az + vx * d;
              if (q(sx, sz) !== 2 || coll.hits?.({ x: sx, z: sz }, .3)) continue;
              S.push([sx, coll.sidewalkAt(sx, sz), sz, Math.atan2(-vx, -vz)]);
              break sign;
            }
          }
          // marking: from 9 m in, in every inbound lane (the middle of the road if narrower than 7 m)
          const lanes = ww < 7 ? 1 : Math.max(1, Math.floor(ww / 2 / 3));
          for (let k = 0; k < lanes; k++) for (let t = 9; t < 46; t += 4) {
            const p = ahead(w.pts, x, y, ux, uz, t);
            if (!p) break;
            const [ax, az, vx, vz] = p, off = ww < 7 ? 0 : ww / 2 * (k + .5) / lanes, mx = ax - vz * off, mz = az + vx * off;
            if (!inZone(z, mx, mz)) break;
            // not in the middle of a junction: the road has an edge on both sides all along the marking
            if ([-4, 0, 4].some(b => [-1, 1].some(e => q(ax + vx * b - vz * e * (ww / 2 + 1.5), az + vz * b + vx * e * (ww / 2 + 1.5)) === 1))) continue;
            if (D.some(m => { const dx = m[0] - mx, dz = m[2] - mz, d2 = Math.hypot(dx, dz), c = Math.sin(m[3]) * vx + Math.cos(m[3]) * vz; return d2 < 11 && !(c > .97 && Math.abs(dx * vx + dz * vz) < 3 && d2 > 2.6); })) continue;
            if (humps.some(h => (h[0] - mx) ** 2 + (h[2] - mz) ** 2 < (6.6 + h[4] / 2) ** 2 && Math.abs((h[0] - mx) * vx + (h[2] - mz) * vz) < 6.6)) continue;
            const m = layMark(mx, mz, vx, vz, Math.min(MARK[0], ww < 7 ? ww * .5 : ww / 2 / lanes * .85), (a, b) => { const h = coll.roadAt(a, b); return h > -1e8 && q(a, b) === 1 && !paint(a, b) ? h : null; });
            if (m) { D.push(m); break; }
          }
        }
      }
    }
    const out = { F, S, D };
    per.set(i, out); runs.delete(i);
    return out;
  }
  function rebuild(px, pz) {
    const g = G(), coll = g.streamer.collider, ex = coll.extra;
    drop(ex, colls);
    colls = [];
    const t0 = performance.now();
    if (!fence) {
      const st = new THREE.CanvasTexture(signCanvas()); st.colorSpace = THREE.SRGBColorSpace; st.anisotropy = 4;
      const sm = new THREE.MeshLambertMaterial({ vertexColors: true, map: st });
      // body parts carry uv -1: show the plain vertex colour there
      // after dark the faces, reflective sheeting on real signs, keep some of the street light so that they can be read (amount by eye)
      const faces = s => {
        s.uniforms.uFill = groundFill;
        s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 uFill;').replace('#include <map_fragment>', '#ifdef USE_MAP\nif (vMapUv.x >= 0.) { diffuseColor *= texture2D(map, vMapUv); totalEmissiveRadiance += uFill * vec3(4., 3.4, 2.2) * diffuseColor.rgb; }\n#endif');
      };
      sm.onBeforeCompile = faces;
      // The fence shares that picture for its plates. A panel without one is not scaled up by PLATED: its plate folds into the top rail
      const fm = new THREE.MeshLambertMaterial({ vertexColors: true, map: st });
      fm.onBeforeCompile = s => {
        faces(s);
        s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
#if defined(USE_INSTANCING)
float plated = length(instanceMatrix[1].xyz);
#elif defined(USE_BATCHING)
float plated = length(batchingMatrix[1].xyz);
#else
float plated = 2.;
#endif
if ((uv.x > -.5 || uv.x < -1.5) && plated < ${1 + (PLATED - 1) / 2}) transformed = vec3(0., .945, 0.);`);
      };
      fm.customProgramCacheKey = () => 'school-fence-plates-v1';
      fence = new THREE.InstancedMesh(roadModel(THREE, 'fence'), fm, MAXF); fence.name = 'school-fences'; fence.frustumCulled = false;
      sign = new THREE.InstancedMesh(roadModel(THREE, 'school'), sm, MAXS); sign.name = 'school-signs'; sign.frustumCulled = false;
      levels = [roadLevels(THREE, scene, fence, 'fence'), roadLevels(THREE, scene, sign, 'school')];
      const mt = restCanvas(new THREE.CanvasTexture(markCanvas())); mt.colorSpace = THREE.SRGBColorSpace; mt.anisotropy = 8;
      const pg = new THREE.PlaneGeometry(1, 1); pg.rotateX(-Math.PI / 2);
      const mm = new THREE.MeshLambertMaterial({ map: mt, transparent: true, opacity: .92, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 });
      // thermoplastic paint: worn in patches, under the snow with the rest of the road, lit after dark like the road's own paint
      mm.onBeforeCompile = s => {
        s.uniforms.uFill = groundFill; s.uniforms.uSnow = groundSnow;
        s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vMk;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvMk = position.xz * vec2(2.3, 9.2) + fract(instanceMatrix[3].xz * .37) * 40.;');
        s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vMk;\nuniform vec3 uFill;\nuniform float uSnow;\nfloat mh(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }\nfloat mn(vec2 p) { vec2 i = floor(p), f = fract(p); f *= f * (3. - 2. * f); return mix(mix(mh(i), mh(i + vec2(1., 0.)), f.x), mix(mh(i + vec2(0., 1.)), mh(i + 1.), f.x), f.y); }')
          .replace('#include <map_fragment>', `#include <map_fragment>
if (vMapUv.y > .33) diffuseColor.rgb = vec3(1.); // the words are plain white: no dark rim from the empty texels
diffuseColor.rgb *= .78;
float wr = .5 * mn(vMk * 2.1) + .3 * mn(vMk * 9.) + .2 * mn(vMk * 43.);
diffuseColor.a *= (1. - .65 * smoothstep(.55, .78, wr)) * (1. - smoothstep(.2, .5, uSnow + .4 * (wr - .5)));
totalEmissiveRadiance += ${GROUND_NIGHT('diffuseColor.rgb')};`);
      };
      mm.customProgramCacheKey = () => 'school-markings-v2';
      mark = new THREE.InstancedMesh(pg, mm, MAXD);
      mark.name = 'school-markings'; mark.frustumCulled = false; mark.renderOrder = 1;
    }
    let nf = 0, ns = 0, nd = 0, cold = false;
    for (const i of zoneIds(Z, px, pz, R)) {
      const z = Z.at(i);
      if ((z[0] - px) ** 2 + (z[1] - pz) ** 2 > R * R) continue;
      // a new zone's fences take several ms: past 4 ms in this call the rest wait for the quick retry (a moment later, same result)
      if (!per.has(i) && performance.now() - t0 > 4) { cold = true; more = 1; continue; }
      const it = zoneItems(i);
      if (!it) { cold = true; continue; }
      for (const [x, y, zz, dx, dz, plate] of it.F) {
        if (nf >= MAXF) break;
        const L = Math.hypot(dx, dz), ux = dx / L, uz = dz / L;
        o3.position.set(x, y - .02, zz); o3.rotation.set(0, Math.atan2(-uz, ux), 0); o3.scale.set(L / 2, plate ? PLATED : 1, 1); o3.updateMatrix();
        fence.setMatrixAt(nf++, o3.matrix);
        colls.push(box(x, zz, ux, uz, L / 2, .06, y + 1.05));
      }
      for (const [x, y, zz, yaw] of it.S) {
        if (ns >= MAXS) break;
        o3.position.set(x, y - .03, zz); o3.rotation.set(0, yaw, 0); o3.scale.set(1, 1, 1); o3.updateMatrix();
        sign.setMatrixAt(ns++, o3.matrix);
        colls.push(box(x, zz, 1, 0, .06, .06, y + 3.1));
      }
      for (const [x, y, zz, yaw, w, sx, sz] of it.D) {
        if (nd >= MAXD) break;
        o3.position.set(x, y + .02, zz); o3.rotation.set(0, yaw + Math.PI, 0); o3.scale.set(w, 1, w * MARK[1] / MARK[0]); o3.updateMatrix(); o3.matrix.elements[1] = sx * w; o3.matrix.elements[9] = -sz * w * MARK[1] / MARK[0];
        mark.setMatrixAt(nd++, o3.matrix);
      }
    }
    if (colls.length) ex.push(...colls);
    placeZoneMesh(scene, fence, nf);
    placeZoneMesh(scene, sign, ns);
    placeZoneMesh(scene, mark, nd);
    return !cold;
  }
  const run = () => {
    if (dead || !Z.length) return;
    const g = G(), P = g?.st?.pos, st = g?.streamer;
    if (!P || !st?.roadsOfChunk || !st.collider?.kindAt) return;
    // a zone whose chunks were unloaded is computed again next time
    for (const i of per.keys()) { const z = Z.at(i); if (!st.isChunkLoaded?.(Math.floor(z[0] / 500), Math.floor(z[1] / 500))) per.delete(i); }
    for (const i of runs.keys()) { const z = Z.at(i); if (!st.isChunkLoaded?.(Math.floor(z[0] / 500), Math.floor(z[1] / 500))) runs.delete(i); }
    const k = Math.round(P.x / 60) + ',' + Math.round(P.z / 60) + ',' + (st.committedCount >> 3);
    if (k === key) return;
    key = k; more = 0;
    if (!rebuild(P.x, P.z)) key = '';
    if (more) setTimeout(run, 50);
  };
  const tick = setInterval(run, 1000);
  return {
    get count() { return [fence?.count || 0, sign?.count || 0, mark?.count || 0]; },
    dispose() {
      dead = 1; clearInterval(tick); unwatch();
      const ex = G()?.streamer?.collider?.extra;
      if (ex) drop(ex, colls);
      for (const l of levels) l.dispose();
      for (const m of [fence, sign, mark]) if (m) { m.removeFromParent(); m.geometry.dispose(); m.material.map?.dispose(); m.material.dispose(); }
    },
  };
}
