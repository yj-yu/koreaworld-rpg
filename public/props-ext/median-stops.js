// Median bus stops of Seoul (중앙버스전용차로 정류소): the surveyed platforms between the bus lane and the general lanes were bare slabs.
//   public/data/median-stops.json (scripts/build-median-stops.mjs) gives shelters and a fence line for each platform. The shelters are
//   handed to src/props/bus-stops.js through scene.userData.md (mdV raised), so they are drawn with the kerbside ones: same model, same
//   distance versions, no draw call of their own. This file draws the safety fence that keeps people off the general lanes, +1 draw.
//   Fence shape, height and colour are estimates (추정): 1.1 m, dark grey steel, posts every 2 m. The uprights are 16 mm: past NEAR they are thinner than a pixel, and one low panel stands for them.
//   The fence limits bus passengers' walks. It does not block the player (simplification).
import { wearProp } from '../app-ext/prop-wear.js';

const R = 300, NEAR = 55, STEP = 15, H = 1.1, STEEL = [.09, .1, .11], CAP = [.33, .35, .36];

/** fence boxes along one line [x, z, x, z, ...], y from ground(x, z), uprights where near(x, z): vertex arrays pushed into out */
export function fence(line, ground, near, out) {
  const { P, N, C, I } = out;
  // a bar from a to b, w wide and h high (a post when a and b are above each other)
  const bar = (a, b, w, h, col) => {
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], flat = Math.hypot(ux, uz);
    const post = flat < 1e-3, sx = post ? out.ux : ux / flat, sz = post ? out.uz : uz / flat, nx = -sz, nz = sx;
    const up = post ? [sx * h / 2, 0, sz * h / 2] : [0, h / 2, 0], side = [nx * w / 2, 0, nz * w / 2];
    const faces = [[side, up, 1], [up, side, 1], [side, up, -1], [up, side, -1]]; // outward direction, the other axis, sign
    for (const [o, v, k] of faces) {
      if (!post && o === up && k < 0) continue; // nobody sees the underside of a rail
      const n = P.length / 3, l = Math.hypot(o[0], o[1], o[2]) || 1;
      for (const [p, q] of [[a, -1], [b, -1], [b, 1], [a, 1]]) { P.push(p[0] + o[0] * k + v[0] * q, p[1] + o[1] * k + v[1] * q, p[2] + o[2] * k + v[2] * q); N.push(o[0] * k / l, o[1] * k / l, o[2] * k / l); C.push(...col); }
      // wind each face to look outward
      const e = (i, j, c) => P[(n + i) * 3 + c] - P[(n + j) * 3 + c], cx = e(1, 0, 1) * e(2, 0, 2) - e(1, 0, 2) * e(2, 0, 1), cy = e(1, 0, 2) * e(2, 0, 0) - e(1, 0, 0) * e(2, 0, 2), cz = e(1, 0, 0) * e(2, 0, 1) - e(1, 0, 1) * e(2, 0, 0);
      if (cx * o[0] * k + cy * o[1] * k + cz * o[2] * k > 0) I.push(n, n + 1, n + 2, n, n + 2, n + 3); else I.push(n, n + 2, n + 1, n, n + 3, n + 2);
    }
  };
  // an upright: three sides, tall and thin
  const rod = (v, y0, y1) => {
    for (let i = 0; i < 3; i++) {
      const n = P.length / 3, a = i * 2.0944, b = a + 2.0944, m = a + 1.0472, r = .0105;
      for (const [t, y] of [[a, y0], [b, y0], [b, y1], [a, y1]]) { P.push(v[0] + Math.cos(t) * r, v[1] + y, v[2] + Math.sin(t) * r); N.push(Math.cos(m), 0, Math.sin(m)); C.push(...STEEL); }
      I.push(n, n + 2, n + 1, n, n + 3, n + 2);
    }
  };
  let first = true;
  for (let i = 2; i < line.length; i += 2) {
    const ax = line[i - 2], az = line[i - 1], bx = line[i], bz = line[i + 1], l = Math.hypot(bx - ax, bz - az);
    if (l < .1) continue;
    out.ux = (bx - ax) / l; out.uz = (bz - az) / l;
    const n = Math.max(1, Math.round(l / 2)), at = t => [ax + (bx - ax) * t, ground(ax + (bx - ax) * t, az + (bz - az) * t), az + (bz - az) * t];
    let p = at(0);
    if (first) { bar(p, [p[0], p[1] + H, p[2]], .06, .06, STEEL); first = false; }
    for (let k = 1; k <= n; k++) {
      const q = at(k / n), lift = (v, y) => [v[0], v[1] + y, v[2]];
      bar(q, lift(q, H), .06, .06, STEEL);
      bar(lift(p, H), lift(q, H), .07, .05, CAP);
      const close = near(q[0], q[2]);
      if (close) bar(lift(p, .15), lift(q, .15), .035, .04, STEEL);
      if (close) for (let j = 1; j < 14; j++) { const t = j / 14; rod([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, p[2] + (q[2] - p[2]) * t], .17, H - .025); }
      else bar(lift(p, .5), lift(q, .5), .02, .4, STEEL);
      p = q;
    }
  }
  return out;
}

// Test the same open polylines as the mesh. A side-of-road test alone misses
// curved platforms, and extending an end segment would close the crossing.
function medianCrossings(list) {
  const fences = list.map(({ f }) => {
    let left = Infinity, top = Infinity, right = -Infinity, bottom = -Infinity;
    for (let i = 0; i < f.length; i += 2) {
      left = Math.min(left, f[i]); right = Math.max(right, f[i]);
      top = Math.min(top, f[i+1]); bottom = Math.max(bottom, f[i+1]);
    }
    return { f, left, top, right, bottom };
  });
  return (x, z, u, v) => {
    const dx = u - x, dz = v - z;
    for (const { f, left, top, right, bottom } of fences) {
      if (x < left && u < left || x > right && u > right || z < top && v < top || z > bottom && v > bottom) continue;
      for (let i = 2; i < f.length; i += 2) {
        const ax = f[i-2], az = f[i-1], sx = f[i] - ax, sz = f[i+1] - az;
        const det = dx * sz - dz * sx;
        if (!det) continue;
        const t = ((ax - x) * sz - (az - z) * sx) / det;
        const s = ((ax - x) * dz - (az - z) * dx) / det;
        if (t >= 0 && t <= 1 && s >= 0 && s <= 1) return true;
      }
    }
    return false;
  };
}

/** closed: true once the owner is disposed; this then clears itself within a second (no entry in the owner's shared dispose line) */
export function createMedianStops({ THREE }, scene, closed = () => false) {
  let D = null, mesh = null, key = '', dead = false, mat = null, crossesMedian;
  fetch(new URL('data/median-stops.json', document.baseURI)).then(r => r.json()).then(list => {
    if (dead) return;
    D = list;
    scene.userData.md = D.flatMap(p => p.s.map(([x, z, tx, tz]) => ({ x, z, tx, tz, md: 1 })));
    crossesMedian = medianCrossings(D);
    scene.userData.crossesMedian = crossesMedian;
    scene.userData.mdV = (scene.userData.mdV | 0) + 1;
  }, () => {});
  const clear = () => { if (mesh) { mesh.removeFromParent(); mesh.geometry.dispose(); mesh = null; } };
  function update(px, pz) {
    if (!D || dead) return;
    const g = globalThis.__game, st = g?.streamer, coll = st?.collider;
    if (!coll?.surfaceAt) return;
    const gap = p => { let d = Infinity; for (let i = 0; i < p.f.length; i += 2) d = Math.min(d, Math.hypot(p.f[i] - px, p.f[i + 1] - pz)); return d; };
    // the slab comes with its chunk
    const ready = p => { for (let i = 0; i < p.f.length; i += 2) if (!st.isChunkLoaded?.(Math.floor(p.f[i] / 500), Math.floor(p.f[i + 1] / 500))) return false; return true; };
    const here = [];
    let close = false;
    D.forEach((p, i) => { if (Math.abs(p.f[0] - px) > R + 160 || Math.abs(p.f[1] - pz) > R + 160) return; const d = gap(p); if (d < R && ready(p)) { here.push(i); close ||= d < NEAR + 80; } });
    const k = here.join(';') + (here.length ? '|' + st.committedCount + (close ? `|${Math.round(px / STEP)},${Math.round(pz / STEP)}` : '') : '');
    if (k === key) return;
    key = k; clear();
    if (!here.length) return;
    const out = { P: [], N: [], C: [], I: [] }, ox = Math.round(px), oz = Math.round(pz);
    const near = (x, z) => Math.hypot(x - px, z - pz) < NEAR;
    for (const i of here) fence(D[i].f, (x, z) => coll.surfaceAt(x, z, g.heightAt(x, z) + .5), near, out);
    for (let i = 0; i < out.P.length; i += 3) { out.P[i] -= ox; out.P[i + 2] -= oz; }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(out.P, 3));
    geo.setAttribute('normal', new THREE.Float32BufferAttribute(out.N, 3));
    geo.setAttribute('color', new THREE.Float32BufferAttribute(out.C, 3));
    geo.setIndex(out.I); geo.computeBoundingSphere();
    mat ||= wearProp(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .5, metalness: .4 }), { foot: false, amount: .7 });
    mesh = new THREE.Mesh(geo, mat);
    mesh.name = 'median-stop-fence'; mesh.position.set(ox, 0, oz); mesh.receiveShadow = true;
    scene.add(mesh);
  }
  function dispose() {
    if (dead) return;
    dead = true; clearInterval(iv); clear(); mat?.dispose();
    if (D && scene.userData.crossesMedian === crossesMedian) {
      scene.userData.md = []; scene.userData.crossesMedian = undefined; scene.userData.mdV++;
    }
  }
  const iv = setInterval(() => { if (closed()) return dispose(); const p = globalThis.__game?.st?.pos; if (p) update(p.x, p.z); }, 1000);
  iv.unref?.();
  return { update, get mesh() { return mesh; }, dispose };
}
