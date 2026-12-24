// Tea fields (Boseong Daehan garden and Botjae, Seogwang on Jeju). Data public/props/tea-fields-data.js (scripts/bake-tea-fields.mjs:
// OSM ODbL field shapes and paths, measured direction of the rows). Two meshes, both only near a site:
//   tea-fields: a sheet on the terrain over every loaded field (CELL m grid cut to the field outline) with the rows drawn by the shader and
//     strips of bare earth along the paths. Seen from far away the stripes fade to their average colour. The sheet is lifted with the
//     distance so that the coarser depth steps there do not cut through it
//   tea-hedges: real clipped hedges (8 triangles a piece) on the same rows within HEDGE_R m, which sink into the ground at the edge
// Rows: straight in the measured direction, or along the contour lines (rowField: the function whose slope is 1 m per m across the contours
//   of the smoothed terrain). Widths, heights and colours are estimated. No collider: people walk between and through the hedges.
// Out-of-bundle module: public/props/small-parks.js creates it near a site (TEA_ON) and disposes it farther out (TEA_OFF)
import { TEA } from './tea-fields-data.js';
import { clipBox, ears, NOISE } from './field-kit.js';
export { TEA };
export const CELL = 11, HEDGE_R = 48, HEDGE_MAX = 2400, HEDGE_H = 0.8;

// Row function on a grid: least squares for a gradient of length 1 along the terrain slope. h: heights, nx * nz grid of step c
export function rowField(h, nx, nz, c) {
  let s = Float64Array.from(h);
  const at = (A, i, j) => A[Math.min(nz - 1, Math.max(0, j)) * nx + Math.min(nx - 1, Math.max(0, i))];
  for (let pass = 0; pass < 3; pass++) { const t = new Float64Array(s.length); for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) t[j * nx + i] = (at(s, i, j) * 2 + at(s, i - 1, j) + at(s, i + 1, j) + at(s, i, j - 1) + at(s, i, j + 1)) / 6; s = t; }
  // Unit slope on the edges between grid points
  const gx = new Float64Array(s.length), gz = new Float64Array(s.length);
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
    const k = j * nx + i, ax = at(s, i + 1, j) - s[k], az = (at(s, i, j + 1) - at(s, i, j - 1) + at(s, i + 1, j + 1) - at(s, i + 1, j - 1)) / 4;
    const bz = at(s, i, j + 1) - s[k], bx = (at(s, i + 1, j) - at(s, i - 1, j) + at(s, i + 1, j + 1) - at(s, i - 1, j + 1)) / 4;
    gx[k] = c * ax / (Math.hypot(ax, az) + 0.02 * c); gz[k] = c * bz / (Math.hypot(bx, bz) + 0.02 * c);
  }
  const f = new Float64Array(s.length);
  let slope = 0; for (let k = 0; k < s.length; k++) slope += Math.hypot(gx[k], gz[k]);
  for (let k = 0; k < s.length; k++) f[k] = s[k] * 6;
  for (let it = 0; it < (slope ? 260 : 0); it++) for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
    const k = j * nx + i; let v = 0, n = 0;
    if (i) { v += f[k - 1] + gx[k - 1]; n++; } if (i < nx - 1) { v += f[k + 1] - gx[k]; n++; }
    if (j) { v += f[k - nx] + gz[k - nx]; n++; } if (j < nz - 1) { v += f[k + nx] - gz[k]; n++; }
    f[k] += 1.6 * (v / n - f[k]);
  }
  return f;
}

// skip: the ground of the site's own model
const sheetShader = skip => sh => {
  sh.vertexShader = 'attribute vec2 aRow;\nvarying vec2 vRow;\nvarying vec2 vAt;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
  vRow = aRow; vAt = position.xz;
  transformed.y += clamp(length((modelViewMatrix * vec4(position, 1.)).xyz) * .004, .08, .8) * (1. + aRow.y);`);
  sh.fragmentShader = 'varying vec2 vRow;\nvarying vec2 vAt;\n' + NOISE + sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
  { float fw = fwidth(vRow.x), d = abs(fract(vRow.x) - .5) * 2., far = smoothstep(.3, .8, fw);
    if (distance(vAt, vec2(${skip[0].toFixed(1)}, ${skip[1].toFixed(1)})) < ${skip[2].toFixed(1)}) discard;
    float n = tn(vAt * .13);
    vec3 soil = vec3(.125, .095, .062) * (.7 + .3 * n + .3 * tn(vAt * 11.)), leaf = vec3(.052, .118, .03) * (.8 + .4 * n);
    float hedge = 1. - smoothstep(.66 - fw, .78 + fw, d);
    vec3 row = mix(soil * .55, leaf * (1.25 - .75 * d * d), hedge);
    diffuseColor.rgb = vRow.y > .5 ? soil * 1.7 : mix(row, leaf * .82, far); }`);
};
const hedgeShader = R => sh => {
  sh.vertexShader = 'varying vec3 vLeaf;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
  { float far = length((modelViewMatrix * instanceMatrix * vec4(0., 0., .5, 1.)).xyz);
    transformed.y *= 1. - .97 * smoothstep(${(R - 14).toFixed(1)}, ${(R - 1).toFixed(1)}, far);
    vLeaf = vec3(position.z * length(instanceMatrix[2].xyz) + fract(instanceMatrix[3].x * .37) * 40., position.y - abs(position.x), position.y); }`);
  sh.fragmentShader = 'varying vec3 vLeaf;\n' + NOISE + sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
  { float fw = max(fwidth(vLeaf.x), fwidth(vLeaf.y)), m = tn(vLeaf.xy * 3.);
    float n = mix(tn(vLeaf.xy * 26.) * .6 + tn(vLeaf.yx * 47. + 5.) * .4, .5, smoothstep(.015, .06, fw));
    float k = (.35 + 1.3 * smoothstep(.2, .8, n)) * (.8 + .4 * m);
    diffuseColor.rgb = mix(vec3(.022, .042, .014), mix(vec3(.056, .112, .032), vec3(.1, .178, .046), smoothstep(.75, 1., vLeaf.z)), smoothstep(.05, .7, vLeaf.z)) * k; }`);
};

export function make(L) {
  const { THREE, pip } = L;
  const { min: Mmin, max: Mmax, hypot: Mhypot, floor: Mfloor, ceil: Mceil, PI } = Math;
  const sites = TEA.map(([id, row, [x, z]]) => ({ id, row, x, z }));
  const segD = (x, z, ax, az, bx, bz) => { const dx = bx - ax, dz = bz - az, t = Mmax(0, Mmin(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))); return Mhypot(x - ax - t * dx, z - az - t * dz); };
  // One field: triangles [x, y, z, row] * 3 in site coordinates. H(x, z): terrain in site coordinates
  function buildField([deg, P], row, H) {
    let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity;
    for (let i = 0; i < P.length; i += 2) { x0 = Mmin(x0, P[i]); x1 = Mmax(x1, P[i]); z0 = Mmin(z0, P[i + 1]); z1 = Mmax(z1, P[i + 1]); }
    const nx = Mceil((x1 - x0) / CELL) + 1, nz = Mceil((z1 - z0) / CELL) + 1;
    let rowAt;
    if (deg === null) {
      const h = new Float64Array(nx * nz);
      for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) h[j * nx + i] = H(x0 + i * CELL, z0 + j * CELL);
      const f = rowField(h, nx, nz, CELL);
      rowAt = (x, z) => {
        const u = (x - x0) / CELL, v = (z - z0) / CELL, i = Mmin(nx - 2, Mfloor(u)), j = Mmin(nz - 2, Mfloor(v)), a = u - i, b = v - j, k = j * nx + i;
        return ((f[k] * (1 - a) + f[k + 1] * a) * (1 - b) + (f[k + nx] * (1 - a) + f[k + nx + 1] * a) * b) / row;
      };
    } else { const a = deg * PI / 180, sx = -Math.sin(a) / row, sz = Math.cos(a) / row; rowAt = (x, z) => x * sx + z * sz; }
    const tris = [];
    for (let j = 0; j < nz - 1; j++) for (let i = 0; i < nx - 1; i++) {
      const a = x0 + i * CELL, b = z0 + j * CELL, Q = clipBox(P, a, b, a + CELL, b + CELL);
      if (!Q.length) continue;
      const pts = []; for (let k = 0; k < Q.length; k += 2) if (!pts.length || Mhypot(Q[k] - pts.at(-1)[0], Q[k + 1] - pts.at(-1)[1]) > 0.01) pts.push([Q[k], Q[k + 1]]);
      if (pts.length < 3) continue;
      const V = pts.map(([x, z]) => [x, H(x, z), z, rowAt(x, z)]);
      for (const [p, q, r] of ears(pts)) {
        const A = V[p], B = V[q], C = V[r], area = (B[2] - A[2]) * (C[0] - A[0]) - (B[0] - A[0]) * (C[2] - A[2]);
        if (Math.abs(area) < 0.05) continue;
        tris.push(area > 0 ? [A, B, C] : [A, C, B]);
      }
    }
    return tris;
  }
  // Strips of earth along the paths where they cross a field: triangles as above with a row of null
  function buildPaths(paths, fields, H) {
    const tris = [], soil = (x, z) => fields.some(([, P]) => pip(x, z, P));
    for (const [hw, Q] of paths) for (let i = 0; i + 3 < Q.length; i += 2) {
      const dx = Q[i + 2] - Q[i], dz = Q[i + 3] - Q[i + 1], l = Mhypot(dx, dz), n = Mceil(l / 5);
      if (l < 0.3) continue;
      const ex = -dz / l * hw, ez = dx / l * hw;
      for (let k = 0; k < n; k++) {
        const s = [k / n, (k + 1) / n].map(t => [Q[i] + dx * t, Q[i + 1] + dz * t]);
        if (!s.every(([x, z]) => soil(x, z)) || hw > 5) continue;
        const [a, b, c, d] = [[s[0], 1], [s[0], -1], [s[1], 1], [s[1], -1]].map(([[x, z], e]) => [x + ex * e, H(x + ex * e, z + ez * e) + 0.07, z + ez * e, null]);
        tris.push([a, c, b], [b, c, d]);
      }
    }
    return tris;
  }
  // Hedge pieces [ax, ay, az, bx, by, bz] on the rows of the triangles near (x, z), clear of the paths
  function hedgesNear(tris, paths, skip, x, z, R = HEDGE_R) {
    const out = [], near = paths.filter(([hw, Q]) => { for (let i = 0; i + 3 < Q.length; i += 2) if (segD(x, z, Q[i], Q[i + 1], Q[i + 2], Q[i + 3]) < R + hw + CELL) return true; return false; });
    const clear = (px, pz) => { for (const [hw, Q] of near) for (let i = 0; i + 3 < Q.length; i += 2) if (segD(px, pz, Q[i], Q[i + 1], Q[i + 2], Q[i + 3]) < hw + 0.45) return false; return true; };
    for (const T of tris) {
      const cx = (T[0][0] + T[1][0] + T[2][0]) / 3, cz = (T[0][2] + T[1][2] + T[2][2]) / 3;
      if (Mhypot(cx - x, cz - z) > R) continue;
      const lo = Mmin(T[0][3], T[1][3], T[2][3]), hi = Mmax(T[0][3], T[1][3], T[2][3]);
      for (let v = Mceil(lo - 0.5) + 0.5; v < hi; v++) {
        const p = [];
        for (let e = 0; e < 3; e++) { const a = T[e], b = T[(e + 1) % 3]; if (a[3] < v !== b[3] < v) { const t = (v - a[3]) / (b[3] - a[3]); p.push([0, 1, 2].map(k => a[k] + (b[k] - a[k]) * t)); } }
        if (p.length < 2 || Mhypot((p[0][0] + p[1][0]) / 2 - skip[0], (p[0][2] + p[1][2]) / 2 - skip[1]) < skip[2] + 1.5) continue;
        const [a, b] = p, l = Mhypot(b[0] - a[0], b[2] - a[2]); if (l < 0.25) continue;
        if (!near.length) { out.push([...a, ...b]); continue; }
        // Beside a path: keep the parts that are clear of it
        const n = Mceil(l / 1.2); let from = -1;
        for (let k = 0; k <= n; k++) {
          const t = (k + 0.5) / n, ok = k < n && clear(a[0] + (b[0] - a[0]) * t, a[2] + (b[2] - a[2]) * t);
          if (ok && from < 0) from = k;
          if (!ok && from >= 0) { const at = q => [0, 1, 2].map(m => a[m] + (b[m] - a[m]) * q / n); out.push([...at(from), ...at(k)]); from = -1; }
        }
      }
    }
    return out;
  }
  const hedgeGeometry = () => {
    const S = [[-0.5, -0.1], [-0.44, 0.72], [0, 1], [0.44, 0.72], [0.5, -0.1]], N = [[-1, 0.1], [-0.75, 0.66], [0, 1], [0.75, 0.66], [1, 0.1]], pos = [], nor = [], idx = [];
    for (const z of [0, 1]) S.forEach(([x, y], i) => { pos.push(x, y, z); nor.push(...N[i], 0); });
    for (let i = 0; i < 4; i++) idx.push(i, i + 5, i + 1, i + 1, i + 5, i + 6);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(nor), 3)); g.setIndex(idx);
    return g;
  };
  const siteNear = (p, reach) => p ? TEA.find(([, , [x, z], , F]) => Mhypot(p.x - x, p.z - z) < reach) || null : null;

  function create(o, site) {
    const { scene, streamer } = o, [, row, [cx, cz], skip, fields, paths] = site;
    const H = (x, z) => o.heightAt(x + cx, z + cz), loaded = P => { for (let i = 0; i < P.length; i += 2) if (!streamer.hasTerrainAt(P[i] + cx, P[i + 1] + cz)) return false; return true; };
    const sheetMat = new THREE.MeshLambertMaterial({ polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
    sheetMat.onBeforeCompile = sheetShader(skip); sheetMat.customProgramCacheKey = () => 'tea-fields-sheet-' + site[0];
    const hedgeMat = new THREE.MeshLambertMaterial();
    hedgeMat.onBeforeCompile = hedgeShader(HEDGE_R); hedgeMat.customProgramCacheKey = () => 'tea-fields-hedge';
    const sheet = new THREE.InstancedMesh(new THREE.BufferGeometry(), sheetMat, 1), hedges = new THREE.InstancedMesh(hedgeGeometry(), hedgeMat, HEDGE_MAX);
    sheet.name = 'tea-fields'; hedges.name = 'tea-hedges'; hedges.count = 0;
    sheet.setMatrixAt(0, new THREE.Matrix4());
    for (const m of [sheet, hedges]) { m.position.set(cx, 0, cz); m.updateMatrixWorld(); m.visible = false; m.receiveShadow = true; scene.add(m); }
    const built = new Map(), M4 = new THREE.Matrix4(), X = new THREE.Vector3(), Y = new THREE.Vector3(), Z = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
    let next = 0, dirty = false, check = 0, busy = true, hx = Infinity, hz = Infinity;
    const sheetUp = () => {
      const T = [...built.values()].flatMap(b => b.tris), strips = buildPaths(paths, fields.filter((_, i) => built.has(i)), H), n = T.length + strips.length;
      const pos = new Float32Array(n * 9), rows = new Float32Array(n * 6); let k = 0;
      for (const t of [...T, ...strips]) for (const v of t) { pos.set([v[0], v[1], v[2]], k * 3); rows[k * 2] = v[3] ?? 0; rows[k * 2 + 1] = v[3] === null ? 1 : 0; k++; }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('aRow', new THREE.BufferAttribute(rows, 2));
      g.computeVertexNormals();
      sheet.geometry.dispose(); sheet.geometry = g; sheet.visible = n > 0;
      if (n) sheet.computeBoundingSphere();
    };
    const hedgesUp = p => {
      hx = p.x; hz = p.z;
      const x = p.x - cx, z = p.z - cz, W = row * 0.7; let n = 0;
      for (const b of built.values()) {
        if (b.x0 > x + HEDGE_R || b.x1 < x - HEDGE_R || b.z0 > z + HEDGE_R || b.z1 < z - HEDGE_R) continue;
        for (const [ax, ay, az, bx, by, bz] of hedgesNear(b.tris, paths, skip, x, z)) {
          if (n >= HEDGE_MAX) break;
          Z.set(bx - ax, by - ay, bz - az); X.set(Z.z, 0, -Z.x).normalize().multiplyScalar(W); Y.copy(up).multiplyScalar(HEDGE_H);
          hedges.setMatrixAt(n++, M4.makeBasis(X, Y, Z).setPosition(ax, ay, az));
        }
      }
      hedges.count = n; hedges.visible = n > 0; hedges.instanceMatrix.needsUpdate = true;
      if (n) hedges.computeBoundingSphere();
    };
    return {
      id: site[0], sheet, hedges, built, get busy() { return busy; },
      update(dt, p) {
        if (!p) return;
        check += dt;
        // One field a frame. A finished round looks again after 1.5 s: new terrain, terrain that went away or changed
        if (!busy && check > 1.5) { busy = true; next = 0; }
        for (let seen = 0; busy && seen < 12; seen++) {
          if (next >= fields.length) { busy = false; check = 0; if (dirty) { dirty = false; sheetUp(); hx = Infinity; } break; }
          const i = next++, f = fields[i], b = built.get(i), here = loaded(f[1]);
          if (b) {
            const v = b.tris[0]?.[0];
            if (here && (!v || Math.abs(H(v[0], v[2]) - v[1]) < 0.1)) continue;
            built.delete(i); dirty = true;
          }
          if (!here) continue;
          const xs = f[1].filter((_, k) => !(k & 1)), zs = f[1].filter((_, k) => k & 1);
          built.set(i, { tris: buildField(f, row, H), x0: Mmin(...xs), x1: Mmax(...xs), z0: Mmin(...zs), z1: Mmax(...zs) }); dirty = true;
          break;
        }
        if (Mhypot(p.x - hx, p.z - hz) > 7) hedgesUp(p);
      },
      dispose() { for (const m of [sheet, hedges]) { scene.remove(m); m.geometry.dispose(); m.material.dispose(); m.dispose(); } built.clear(); },
    };
  }
  return { sites, siteNear, buildField, buildPaths, hedgesNear, create };
}
