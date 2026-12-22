// School zones (어린이보호구역) beyond the red road surface the road shader already paints:
//   1. yellow pedestrian guard fences along the kerb of the pavements in front of the school, with gaps at every crossing
//   2. a sign post on the right hand pavement where a street enters the zone: a 30 speed limit disc, the yellow child warning triangle
//      and the white 어린이 보호구역 plate (Korean road sign text stays Korean, like real signs)
//   3. the road marking at the same entry, on the inbound lane: a large 30 and the words 어린이보호구역 in white
//   Zone rectangles: public/data/school-zones.json (school ground from OSM plus 18 m, the same estimate the road shader uses).
//   Fences: classes 2 to 4, only along the school frontage (kerb point within 9 m of the school ground itself), pavements at least
//   1.2 m wide, gaps of 4 m either side of any painted crossing or stop bar at shop doors (6 m around each real shop point) and a 2 m opening every 16 m, runs of 3 panels or more. Signs and markings: the
//   points where classes 2 to 4 cross the zone edge. The real designated zone edges, fence runs and sign spots are not public
//   data, so all positions are estimates.
//   Drawing: fences one instanced mesh, signs one, markings one (+3 draw calls only near a school). Fence panels and sign posts are
//   solid (rotated boxes in the collider extra list). Out of the main bundle (public/props-ext, loaded by sign-extras.js).
import { restCanvas } from '../lib/canvas-rest.js';
import { roadModel, roadLevels } from '../app-ext/road-models.js';
const R = 450, PAD = 18, MAXF = 900, MAXS = 60, MAXD = 60;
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
  x.fillStyle = '#111';
  for (const [cx, s] of [[106, 1], [148, .82]]) {
    x.beginPath(); x.arc(cx, 254 + (1 - s) * 30, 10 * s, 0, 7); x.fill();
    x.fillRect(cx - 7 * s, 266 + (1 - s) * 30, 14 * s, 34 * s);
    x.fillRect(cx - 8 * s, 298 + (1 - s) * 22, 6 * s, 26 * s); x.fillRect(cx + 2 * s, 298 + (1 - s) * 22, 6 * s, 26 * s);
  }
  // white plate with the zone name
  x.fillStyle = '#fff'; x.fillRect(14, 366, 228, 130);
  x.lineWidth = 6; x.strokeStyle = '#111'; x.strokeRect(20, 372, 216, 118);
  x.fillStyle = '#111'; x.font = 'bold 44px sans-serif'; x.fillText('어린이', 128, 408); x.fillText('보호구역', 128, 458);
  return c;
}
function markCanvas() {
  const c = document.createElement('canvas'); c.width = 256; c.height = 1024;
  const x = c.getContext('2d');
  x.clearRect(0, 0, 256, 1024); x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle';
  // read by a driver from below: the first word nearest to the driver, letters stretched along the lane like real markings
  x.save(); x.scale(1, 2.2); x.font = 'bold 120px sans-serif'; x.fillText('30', 128, 395); x.restore();
  x.save(); x.scale(1, 1.6); x.font = 'bold 34px sans-serif'; x.fillText('어린이보호구역', 128, 190); x.restore();
  return c;
}

export function createSchoolZone({ THREE }, scene) {
  const G = () => globalThis.__game, per = new Map(), shopC = new Map(), m4 = new THREE.Matrix4(), o3 = new THREE.Object3D();
  let Z = [], fence = null, sign = null, levels = [], mark = null, key = '', dead = 0, colls = [], more = 0;
  // take this module's colliders out of the shared list in one pass (same order as splicing them one by one)
  const drop = (ex, cs) => { if (!cs.length) return; const S = new Set(cs); let j = 0; for (let i = 0; i < ex.length; i++) if (!S.has(ex[i])) ex[j++] = ex[i]; ex.length = j; };
  fetch(new URL('data/school-zones.json', document.baseURI)).then(r => r.json()).then(a => { Z = a; key = ''; }, () => {});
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
    const g = G(), st = g.streamer, coll = st.collider, z = Z[i], ext = Math.hypot(z[4], z[5]) + 10;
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
      if (s === undefined) { shopC.set(k, null); Promise.resolve(st.shopsAt?.(tx, tz)).then(a => shopC.set(k, a || []), () => shopC.set(k, [])); return null; }
      if (s === null) return null;
      shops.push(...s);
    }
    const q = (x, y) => coll.kindAt(x, y), paint = (x, y) => coll.kindAt(x, y) === 1 && coll.sidewalkAt(x, y, 2) > -1e8;
    const front = (x, y) => inZone(z, x, y, PAD - 9) && !coll.hits?.({ x, z: y }, .15) && !shops.some(p => (p[0] - x) ** 2 + (p[1] - y) ** 2 < 36);
    const F = [], S = [], D = [];
    for (const w of ways) {
      if (w.pts.some(p => inZone(z, p[0], p[1], -20)) || w.pts.some((p, k) => k && segD(z[0], z[1], w.pts[k - 1][0], w.pts[k - 1][1], p[0], p[1]) < ext)) {
        for (const side of [-1, 1]) for (const run of fenceRuns(w, side, q, paint, front)) for (let k = 0; k + 1 < run.length; k++) {
          // a 2 m opening every 16 m so people can step off at cars and doors
          if (k % 8 === 7) continue;
          const [ax, az] = run[k], [bx, bz] = run[k + 1], y0 = coll.sidewalkAt(ax, az), y1 = coll.sidewalkAt(bx, bz);
          if (!(y0 > -1e8 && y1 > -1e8) || Math.abs(y0 - y1) > .5) continue;
          F.push([(ax + bx) / 2, Math.min(y0, y1), (az + bz) / 2, bx - ax, bz - az]);
        }
        for (const [x, y, ux, uz] of entries(w, z)) {
          const rx = -uz, rz = ux, ww = w.w || 6;
          // sign: 1 m into the zone on the right hand pavement
          for (const d of [ww / 2 + .7, ww / 2 + 1.2, ww / 2 + 1.8]) {
            const sx = x + ux + rx * d, sz = y + uz + rz * d;
            if (q(sx, sz) !== 2 || coll.hits?.({ x: sx, z: sz }, .3)) continue;
            S.push([sx, coll.sidewalkAt(sx, sz), sz, Math.atan2(-ux, -uz)]);
            break;
          }
          // marking: 12 m in, centred on the inbound lane (the whole road if narrower than 7 m)
          const off = ww < 7 ? 0 : ww / 4, mx = x + ux * 12 + rx * off, mz = y + uz * 12 + rz * off, ry = coll.roadAt(mx, mz);
          if (ry > -1e8 && q(mx, mz) === 1 && !paint(mx, mz) && inZone(z, mx, mz)) D.push([mx, ry, mz, Math.atan2(ux, uz), Math.min(3, ww < 7 ? ww * .55 : ww / 2 * .8)]);
        }
      }
    }
    const out = { F, S, D };
    per.set(i, out);
    return out;
  }
  function rebuild(px, pz) {
    const g = G(), coll = g.streamer.collider, ex = coll.extra;
    drop(ex, colls);
    colls = [];
    const t0 = performance.now();
    if (!fence) {
      const fm = new THREE.MeshLambertMaterial({ vertexColors: true });
      fence = new THREE.InstancedMesh(roadModel(THREE, 'fence'), fm, MAXF); fence.name = 'school-fences'; fence.frustumCulled = false;
      const st = new THREE.CanvasTexture(signCanvas()); st.colorSpace = THREE.SRGBColorSpace; st.anisotropy = 4;
      const sm = new THREE.MeshLambertMaterial({ vertexColors: true, map: st });
      // body parts carry uv -1: show the plain vertex colour there
      sm.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <map_fragment>', '#ifdef USE_MAP\nif (vMapUv.x >= 0.) diffuseColor *= texture2D(map, vMapUv);\n#endif'); };
      sign = new THREE.InstancedMesh(roadModel(THREE, 'school'), sm, MAXS); sign.name = 'school-signs'; sign.frustumCulled = false;
      levels = [roadLevels(THREE, scene, fence, 'fence'), roadLevels(THREE, scene, sign, 'school')];
      const mt = restCanvas(new THREE.CanvasTexture(markCanvas())); mt.colorSpace = THREE.SRGBColorSpace; mt.anisotropy = 8;
      const pg = new THREE.PlaneGeometry(1, 1); pg.rotateX(-Math.PI / 2);
      mark = new THREE.InstancedMesh(pg, new THREE.MeshLambertMaterial({ map: mt, transparent: true, opacity: .88, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }), MAXD);
      mark.name = 'school-markings'; mark.frustumCulled = false; mark.renderOrder = 1;
    }
    let nf = 0, ns = 0, nd = 0, cold = false;
    for (let i = 0; i < Z.length; i++) {
      const z = Z[i];
      if ((z[0] - px) ** 2 + (z[1] - pz) ** 2 > R * R) continue;
      // a new zone's fences take several ms: past 4 ms in this call the rest wait for the quick retry (a moment later, same result)
      if (!per.has(i) && performance.now() - t0 > 4) { cold = true; more = 1; continue; }
      const it = zoneItems(i);
      if (!it) { cold = true; continue; }
      for (const [x, y, zz, dx, dz] of it.F) {
        if (nf >= MAXF) break;
        const L = Math.hypot(dx, dz), ux = dx / L, uz = dz / L;
        o3.position.set(x, y - .02, zz); o3.rotation.set(0, Math.atan2(-uz, ux), 0); o3.scale.set(L / 2, 1, 1); o3.updateMatrix();
        fence.setMatrixAt(nf++, o3.matrix);
        colls.push(box(x, zz, ux, uz, L / 2, .06, y + 1.05));
      }
      for (const [x, y, zz, yaw] of it.S) {
        if (ns >= MAXS) break;
        o3.position.set(x, y - .03, zz); o3.rotation.set(0, yaw, 0); o3.scale.set(1, 1, 1); o3.updateMatrix();
        sign.setMatrixAt(ns++, o3.matrix);
        colls.push(box(x, zz, 1, 0, .06, .06, y + 3.1));
      }
      for (const [x, y, zz, yaw, w] of it.D) {
        if (nd >= MAXD) break;
        o3.position.set(x, y + .02, zz); o3.rotation.set(0, yaw + Math.PI, 0); o3.scale.set(w, 1, w * 4); o3.updateMatrix();
        mark.setMatrixAt(nd++, o3.matrix);
      }
    }
    if (colls.length) ex.push(...colls);
    for (const [m, n] of [[fence, nf], [sign, ns], [mark, nd]]) {
      m.count = n; m.instanceMatrix.needsUpdate = true;
      // drawn only when some of it can be in view: the sphere around this rebuild's instances (same pixels, one draw call less when it is all behind the camera)
      if (n) { m.computeBoundingSphere(); m.frustumCulled = true; }
      if (n && !m.parent) scene.add(m); else if (!n && m.parent) m.removeFromParent();
    }
    return !cold;
  }
  const run = () => {
    if (dead || !Z.length) return;
    const g = G(), P = g?.st?.pos, st = g?.streamer;
    if (!P || !st?.roadsOfChunk || !st.collider?.kindAt) return;
    // a zone whose chunks were unloaded is computed again next time
    for (const i of per.keys()) { const z = Z[i]; if (!st.isChunkLoaded?.(Math.floor(z[0] / 500), Math.floor(z[1] / 500))) per.delete(i); }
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
      dead = 1; clearInterval(tick);
      const ex = G()?.streamer?.collider?.extra;
      if (ex) drop(ex, colls);
      for (const l of levels) l.dispose();
      for (const m of [fence, sign, mark]) if (m) { m.removeFromParent(); m.geometry.dispose(); m.material.map?.dispose(); m.material.dispose(); }
    },
  };
}
