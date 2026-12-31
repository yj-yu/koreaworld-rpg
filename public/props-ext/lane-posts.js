// Lane posts (시선유도봉): the orange flexible posts between the two yellow centre lines before a crossing, against turns and walks across
//   the middle of the road. Seoul checked about 13,000 of them on its main roads in 2012 (mediahub.seoul.go.kr/archives/170993).
//   Where: the surveyed centre lines of the precise road map (hd-roads.js, code 501) end at a stop line; a row starts there and runs
//   back up the road, half way between the lines of both directions. Which crossings have a row is not in the open data: the share,
//   the length of a row, the spacing and the size of a post are estimates.
//   The drawn road can lie up to a metre off the survey, so every post moves onto the middle of the yellow lines as they are drawn
//   (onLine); a row that finds none is left out.
//   They bend under the player's car and stand up again, so they are not solid. Drawing: the bollards of road-covers.js share their
//   material, so both come in one draw.
import { uploadTransforms } from '../npc/instance-uploads.js';
import { attachLevels, touch } from '../app-ext/prop-levels.js';
const R = 240, MAX = 400, { hypot, abs, min, max, round, floor } = Math;
const hash = (a, b) => { let h = (Math.imul(a | 0, 374761393) + Math.imul(b | 0, 668265263)) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
export const POST_SHARE = .2, POST_STEP = 2.5, POST_FROM = 3, POST_ROW = [7, 14];

// hd: { lanes: [[x, z, X, Z, code, type]], stops: [[x, z, X, Z]] } -> rows of posts [[[x, z, yaw], ...], ...], yaw along the road
export function postRows({ lanes, stops }, share = POST_SHARE) {
  const S = lanes.filter(l => l[4] === 501).map(([x, z, X, Z]) => { const L = hypot(X - x, Z - z); return { x, z, X, Z, L, u: (X - x) / L, v: (Z - z) / L }; }).filter(s => s.L > .05);
  const C = 16, cells = new Map(), key = (i, j) => i * 65536 + j;
  for (const s of S) for (let i = floor(min(s.x, s.X) / C); i <= floor(max(s.x, s.X) / C); i++) for (let j = floor(min(s.z, s.Z) / C); j <= floor(max(s.z, s.Z) / C); j++) { const k = key(i, j); (cells.get(k) || cells.set(k, []).get(k)).push(s); }
  const near = function* (x, z) { const i = floor(x / C), j = floor(z / C); for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) yield* cells.get(key(i + a, j + b)) || []; };
  const joined = (s, from) => { for (const q of from ? near(s.x, s.z) : near(s.X, s.Z)) if (q !== s && q.u * s.u + q.v * s.v > .9 && (from ? hypot(q.X - s.x, q.Z - s.z) : hypot(q.x - s.X, q.z - s.Z)) < .7) return q; return null; };
  // the line of the other direction: the point half way to it, or null where the two part (a kerbed median) or there is one line only
  const between = (x, z, u, v) => {
    let best = 1.5;
    for (const q of near(x, z)) {
      if (q.u * u + q.v * v > -.95) continue;
      const dx = x - q.x, dz = z - q.z, t = dx * q.u + dz * q.v, d = abs(dx * q.v - dz * q.u);
      if (t < -.3 || t > q.L + .3 || d < .15 || d >= abs(best)) continue;
      best = (q.x + q.u * t - x) * v - (q.z + q.v * t - z) * u >= 0 ? d : -d;
    }
    return best === 1.5 ? null : [x + v * best / 2, z - u * best / 2];
  };
  const rows = [], all = [];
  for (const s of S) {
    if (joined(s) || hash(round(s.X), round(s.Z)) >= share) continue;
    // two lanes or more stop here
    if (!stops.some(([x, z, X, Z]) => { const w = hypot(X - x, Z - z); if (w < 5.5 || abs((X - x) * s.u + (Z - z) * s.v) > .35 * w) return false; const t = max(0, min(1, ((s.X - x) * (X - x) + (s.Z - z) * (Z - z)) / (w * w))); return hypot(x + (X - x) * t - s.X, z + (Z - z) * t - s.Z) < 6; })) continue;
    const row = [], n = POST_ROW[0] + floor(hash(round(s.X), round(s.Z) + 9) * (POST_ROW[1] - POST_ROW[0] + 1));
    let q = s, back = 0, d = POST_FROM;
    for (let k = 0; row.length < n && k < n + 6; k++, d += POST_STEP) {
      while (q && d - back > q.L) { back += q.L; q = joined(q, true); }
      if (!q) break;
      const a = d - back, p = between(q.X - q.u * a, q.Z - q.v * a, q.u, q.v);
      if (p && !all.some(o => hypot(o[0] - p[0], o[1] - p[1]) < 1.6)) row.push([...p, Math.atan2(-q.u, -q.v)]); else if (row.length) break;
    }
    if (row.length >= 5) { rows.push(row); all.push(...row); }
  }
  return rows;
}

// the nearest point of the drawn centre lines (crosswalk.js middleLines) within a metre or so, or null
export function onLine(x, z, lists, reach = 1.3) {
  let best = reach * reach, at = null;
  for (const l of lists) for (let i = 0; i < l.length; i += 4) {
    const dx = l[i + 2] - l[i], dz = l[i + 3] - l[i + 1], t = max(0, min(1, ((x - l[i]) * dx + (z - l[i + 1]) * dz) / (dx * dx + dz * dz))), X = l[i] + dx * t, Z = l[i + 1] + dz * t, d = (X - x) ** 2 + (Z - z) ** 2;
    if (d < best) { best = d; at = [X, Z]; }
  }
  return at;
}

// one post, 0.75 m tall, 80 mm across, on a rubber foot, with three reflective bands. Same attributes as bollardShape.
export function postShape(THREE, far) {
  const P = [], N = [], C = [], n = far ? 6 : 12, O = [.86, .19, .03], W = [.86, .86, .84], K = [.03, .03, .032];
  const part = (r0, r1, h, y, rgb, open = true) => { const g = new THREE.CylinderGeometry(r1, r0, h, n, 1, open); g.translate(0, y + h / 2, 0); const q = g.toNonIndexed(); P.push(...q.attributes.position.array); N.push(...q.attributes.normal.array); for (let i = 0; i < q.attributes.position.count; i++) C.push(...rgb); g.dispose(); q.dispose(); };
  if (far) { part(.045, .038, .75, 0, O, false); part(.044, .043, .3, .38, W); }
  else {
    part(.1, .085, .035, -.01, K, false); part(.05, .042, .05, .025, O); part(.04, .04, .66, .07, O); part(.04, .03, .02, .73, O, false);
    for (const y of [.38, .5, .62]) part(.0415, .0415, .075, y, W);
  }
  const g = new THREE.BufferGeometry();
  for (const [k, a] of [['position', P], ['normal', N], ['color', C]]) g.setAttribute(k, new THREE.Float32BufferAttribute(a, 3));
  return g;
}

export function createLanePosts({ THREE, scene, material }) {
  const mesh = new THREE.InstancedMesh(postShape(THREE), material, MAX), o3 = new THREE.Object3D(), tip = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0), turn = new THREE.Quaternion();
  mesh.name = 'lane-posts'; mesh.count = 0; mesh.frustumCulled = false; mesh.castShadow = mesh.receiveShadow = true;
  const levels = attachLevels({ THREE, scene, mesh, far: () => postShape(THREE, true) });
  let items = [], rows = null, at = null, key = '', dead = false, busy = false, raf = 0, last = 0;
  const G = () => globalThis.__game;
  const set = (i, p) => {
    o3.position.set(p.x, p.y, p.z); o3.rotation.set(0, p.yaw, 0);
    if (p.lean > 0) { tip.set(p.dz, 0, -p.dx).normalize(); o3.quaternion.premultiply(turn.setFromAxisAngle(tip, p.lean)); }
    o3.updateMatrix(); mesh.setMatrixAt(i, o3.matrix);
  };
  function lay(g, P) {
    const c = g.streamer.collider, H = g.heightAt, out = [], busStops = g.busStops?.stops || [];
    const drawn = [];
    for (let i = floor((P.x - R) / 500); i <= floor((P.x + R) / 500); i++) for (let j = floor((P.z - R) / 500); j <= floor((P.z + R) / 500); j++) { const l = c.hasRoad?.(i, j)?.mid; if (l?.length) drawn.push(l); }
    for (const row of rows.rows) {
      if (!row.some(([x, z]) => (x - P.x) ** 2 + (z - P.z) ** 2 < R * R)) continue;
      const stand = [];
      for (const [x0, z0, yaw] of row) {
        const p = onLine(x0, z0, drawn);
        if (!p) continue;
        const [x, z] = p, y = c.roadAt(x, z, H(x, z) + 1.5);
        if (!(y > -1e8) || busStops.some(s => (s.x - x) ** 2 + (s.z - z) ** 2 < 30)) continue;
        if (c.hits?.({ x, z }, 2.2)) continue; // clear of the piers of a viaduct and their footings
        // clear of every painted crossing of the road
        if (rows.crossings.some(([a, b, u, v, w, h]) => abs((x - a) * u + (z - b) * v) < w + 1 && abs((x - a) * v - (z - b) * u) < h + 1)) continue;
        stand.push({ x, y, z, yaw, lean: 0, dx: 0, dz: 0 });
      }
      if (stand.length >= 5 && out.length + stand.length <= MAX) out.push(...stand);
    }
    items = out; items.forEach((p, i) => set(i, p));
    mesh.count = items.length;
    if (mesh.count) uploadTransforms(mesh, mesh.count);
    if (items.length && !mesh.parent) scene.add(mesh); else if (!items.length && mesh.parent) mesh.removeFromParent();
    scene.userData.lanePosts = items;
  }
  // a car that drives over a post lays it down; it stands up again in about a second
  function bend(t) {
    raf = 0;
    if (dead) return;
    const st = G()?.st, car = st?.mode === 'drive' ? st.car : null, dt = min(.05, (t - last) / 1000 || 0);
    last = t;
    let more = false;
    for (let i = 0; i < items.length; i++) {
      const p = items[i], dx = car?.pos ? p.x - car.pos.x : 1e9, dz = car?.pos ? p.z - car.pos.z : 1e9, d2 = dx * dx + dz * dz;
      if (d2 < 3600) more = true;
      let hit = false;
      if (d2 < 12 && abs(p.y - car.pos.y) < 2) {
        const fx = -Math.sin(car.yaw), fz = -Math.cos(car.yaw);
        hit = abs(dx * fx + dz * fz) < 2.4 && abs(dx * fz - dz * fx) < 1;
        if (hit && !p.lean) { const s = car.speed < 0 ? -1 : 1; p.dx = fx * s; p.dz = fz * s; }
      }
      const lean = hit ? 1.45 : max(0, p.lean - dt * 2.2);
      if (lean !== p.lean) { p.lean = lean; set(i, p); touch(mesh.instanceMatrix, i); }
      if (lean) more = true;
    }
    if (more) raf = requestAnimationFrame(bend);
  }
  async function find(P) {
    busy = true;
    try {
      const { hdNear } = await import('../traffic-ext/hd-roads.js'), hd = await hdNear(P.x, P.z, R + 100);
      if (!dead) { rows = { rows: postRows(hd), crossings: hd.crossings }; at = { x: P.x, z: P.z }; key = ''; }
    } catch { at = { x: P.x, z: P.z }; } finally { busy = false; }
  }
  const tick = setInterval(() => {
    const g = G(), P = g?.st?.pos;
    if (dead || !P || globalThis.__koopRush || !g.streamer?.collider?.roadAt || !g.heightAt) return;
    if (!busy && (!at || hypot(P.x - at.x, P.z - at.z) > 90)) find({ x: P.x, z: P.z });
    const k = round(P.x / 50) + ',' + round(P.z / 50) + ',' + (g.streamer.committedCount >> 3);
    if (rows && k !== key) { key = k; lay(g, P); }
    if (!raf && items.length && g.st.mode === 'drive') raf = requestAnimationFrame(bend);
  }, 1000);
  return { mesh, dispose() { dead = true; clearInterval(tick); cancelAnimationFrame(raf); levels.dispose(); mesh.removeFromParent(); mesh.geometry.dispose(); mesh.dispose(); delete scene.userData.lanePosts; } };
}
