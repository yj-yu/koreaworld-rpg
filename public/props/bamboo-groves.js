// Bamboo grove of Juknokwon, Damyang. Data public/props/bamboo-groves-data.js (scripts/bake-bamboo-groves.mjs: OSM ODbL outline and walks).
// Two meshes, only near the grove:
//   bamboo-canopy: the leaf roof (CELL m grid cut to the outline, topOf m over the ground, with holes for the light near the camera), the
//     stems and leaves of the outer edge (a wall round the outline, stripes in the shader) and the bare earth of the walks
//   bamboo-culms: every stem within CULM_R m of the player, on a hashed STEP m grid, as a strip that turns to the camera and is lit like a
//     round stem, with a tuft of leaves near the top. Farther stems thin out into the shade
// Left out: buildings (CLR m), streets with their pavements, the walks, the ground of the site's own model. Heights, density and colours are estimated. No collider.
// Out-of-bundle module: public/props/small-parks.js creates it near the grove (BAMBOO_ON) and disposes it farther out (BAMBOO_OFF)
import { GROVES } from './bamboo-groves-data.js';
import { clipBox, ears, NOISE } from './field-kit.js';
export { GROVES };
export const CELL = 6, STEP = 1.3, CULM_R = 44, CULM_MAX = 4600, CLR = 1.5;

const hash = (a, b) => { let h = (a * 374761393 + b * 668265263) | 0; h = (h ^ (h >>> 13)) * 1274126177 | 0; return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const smooth = (x, z) => { const i = Math.floor(x), j = Math.floor(z), u = x - i, v = z - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v); return (hash(i, j) * (1 - a) + hash(i + 1, j) * a) * (1 - b) + (hash(i, j + 1) * (1 - a) + hash(i + 1, j + 1) * a) * b; };
// Height of the leaf roof over the ground at site coordinates
export const topOf = (x, z) => 9.5 + 3.6 * smooth(x / 24, z / 24) + 4 * smooth(x / 10 + 40, z / 10);

// aKind: 0 roof, 1 edge (aAt = metres along, share of the height), 2 walk
const canopyShader = sh => {
  sh.vertexShader = 'attribute vec3 aAt;\nvarying vec3 vAt;\nvarying float vFar;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
  vAt = aAt; vFar = length((modelViewMatrix * vec4(position, 1.)).xyz);
  if (aAt.z > 1.5) transformed.y += clamp(vFar * .004, .05, .8);`);
  sh.fragmentShader = 'varying vec3 vAt;\nvarying float vFar;\n' + NOISE + sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
  { vec2 p = vAt.xy; float near = 1. - smoothstep(35., 110., vFar);
    if (vAt.z > .5 && vAt.z < 1.5 && th(floor(p * vec2(26., 170.))) < 1. - smoothstep(24., 42., vFar)) discard;
    if (vAt.z > 1.5) { float n = tn(p * 6.) * .5 + tn(p * 1.3) * .5; diffuseColor.rgb = vec3(.20, .155, .10) * (.7 + .6 * n); }
    else if (vAt.z > .5) {
      float leafy = smoothstep(.38, .8, p.y + .25 * (tn(vec2(p.x * .9, p.y * 7.)) - .5));
      float lane = p.x / .34, id = floor(lane), at = abs(fract(lane) - .5 - .28 * (th(vec2(id, 3.)) - .5)), stem = mix(1. - smoothstep(.12, .2, at), .4, smoothstep(.3, .8, fwidth(lane)));
      float leaf = tn(vec2(p.x * 3.1, p.y * 26.)) * .6 + tn(vec2(p.x * 7.3 + 9., p.y * 60.)) * .4;
      vec3 deep = vec3(.018, .03, .012), culm = mix(vec3(.10, .15, .045), vec3(.19, .20, .075), th(vec2(id, 8.)));
      diffuseColor.rgb = mix(mix(deep, culm, stem * (1. - .4 * near)), mix(vec3(.022, .046, .014), vec3(.095, .148, .04), leaf), leafy); }
    else {
      float a = tn(p * .55), b = tn(p * 2.3 + 7.), c = tn(p * 7. + 3.), leaf = a * .45 + b * .35 + c * .2;
      if (near > 0. && tn(p * 3.1 + 20.) * .55 + tn(p * 9.) * .45 < .3 * near) discard;
      vec3 up = mix(vec3(.022, .046, .014), vec3(.095, .148, .04), smoothstep(.22, .78, leaf));
      diffuseColor.rgb = gl_FrontFacing ? up : mix(vec3(.045, .085, .02), vec3(.24, .33, .07), smoothstep(.35, .8, b * .5 + c * .5)); } }`);
};
const culmShader = R => sh => {
  sh.vertexShader = 'attribute float aLeaf;\nvarying vec4 vCulm;\nvec3 cN;\n' + sh.vertexShader.replace('#include <beginnormal_vertex>', `
  vec3 cAt = (instanceMatrix * vec4(0., position.y, 0., 1.)).xyz, cTo = cameraPosition - modelMatrix[3].xyz - cAt;
  cTo.y = 0.; float cFar = length(cTo); cTo /= max(cFar, .01);
  vec3 cSide = vec3(cTo.z, 0., -cTo.x);
  vec3 objectNormal = vec3(0., 1., 0.); cN = normalize(cTo + cSide * position.x * (aLeaf > .5 ? .3 : 2.4) + vec3(0., aLeaf * .6, 0.));`).replace('#include <normal_vertex>', `#include <normal_vertex>
  vNormal = normalize((viewMatrix * vec4(cN, 0.)).xyz);`).replace('#include <project_vertex>', `
  float cW = length(instanceMatrix[0].xyz), cSeed = instanceMatrix[2].z;
  vec3 cPos = cAt + cSide * position.x * (aLeaf > .5 ? 2.3 + cSeed : cW * (1.25 - .75 * position.y)) * (1. - smoothstep(${(R - 9).toFixed(1)}, ${(R - 1).toFixed(1)}, cFar));
  vCulm = vec4(position.x, position.y, aLeaf, cSeed);
  vec4 mvPosition = viewMatrix * modelMatrix * vec4(cPos, 1.);
  gl_Position = projectionMatrix * mvPosition;`);
  sh.fragmentShader = 'varying vec4 vCulm;\n' + NOISE + sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
  { float s = vCulm.w * 57.;
    if (vCulm.z > .5) {
      vec2 p = vec2(vCulm.x * 2.6, vCulm.y * 13.); float d = tn(vec2(p.x * 2.2 + p.y * 1.4 + s, p.y * 5.)) * .6 + tn(vec2(p.x * 5. - p.y * 2. + s, p.y * 9.)) * .4;
      if (d < .5 + 1.1 * vCulm.x * vCulm.x + .5 * abs(vCulm.y - .8)) discard;
      diffuseColor.rgb = mix(vec3(.06, .105, .024), vec3(.21, .29, .07), smoothstep(.5, .8, d)); }
    else {
      float y = vCulm.y * 34. + s, node = abs(fract(y) - .5) * 2.;
      vec3 c = mix(vec3(.105, .175, .045), vec3(.25, .26, .09), fract(vCulm.w * 7.3));
      c *= .85 + .3 * tn(vec2(vCulm.x * 3. + s, y * .8));
      diffuseColor.rgb = mix(c, vec3(.30, .31, .22), smoothstep(.93, .97, node) * .4) * (.55 + .5 * vCulm.y); } }`);
};

export function make(L) {
  const { THREE, pip, isBldg } = L;
  const { min: Mmin, max: Mmax, hypot: Mhypot, floor: Mfloor, ceil: Mceil, round: Mround } = Math;
  const segD = (x, z, ax, az, bx, bz) => { const dx = bx - ax, dz = bz - az, t = Mmax(0, Mmin(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))); return Mhypot(x - ax - t * dx, z - az - t * dz); };
  const onWalk = (walks, x, z, m) => walks.some(([hw, Q]) => { for (let i = 0; i + 3 < Q.length; i += 2) if (segD(x, z, Q[i], Q[i + 1], Q[i + 2], Q[i + 3]) < hw + m) return true; return false; });
  // The roof comes down towards the outer edge
  const roofOf = (P, x, z) => { let d = 12; for (let i = 0, j = P.length - 2; i < P.length; j = i, i += 2) d = Mmin(d, segD(x, z, P[j], P[j + 1], P[i], P[i + 1])); return topOf(x, z) * (0.68 + 0.32 * Math.sqrt(d / 12)); };
  // Triangles [[x, y, z, u, v, kind] * 3] of the roof, the edge and the walks. free(x, z): no building there
  function buildCanopy([, , skip, P, walks], H, free) {
    const out = []; let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity;
    for (let i = 0; i < P.length; i += 2) { x0 = Mmin(x0, P[i]); x1 = Mmax(x1, P[i]); z0 = Mmin(z0, P[i + 1]); z1 = Mmax(z1, P[i + 1]); }
    const open = (x, z) => Mhypot(x - skip[0], z - skip[1]) < skip[2] || !free(x, z);
    for (let b = z0; b < z1; b += CELL) for (let a = x0; a < x1; a += CELL) {
      if ([[0.5, 0.5], [0.1, 0.1], [0.9, 0.1], [0.1, 0.9], [0.9, 0.9]].some(([u, v]) => open(a + CELL * u, b + CELL * v))) continue;
      const Q = clipBox(P, a, b, a + CELL, b + CELL), pts = [];
      for (let k = 0; k < Q.length; k += 2) if (!pts.length || Mhypot(Q[k] - pts.at(-1)[0], Q[k + 1] - pts.at(-1)[1]) > 0.01) pts.push([Q[k], Q[k + 1]]);
      if (pts.length < 3) continue;
      const V = pts.map(([x, z]) => [x, H(x, z) + roofOf(P, x, z), z, x, z, 0]);
      for (const [p, q, r] of ears(pts)) {
        const A = V[p], B = V[q], C = V[r], s = (B[2] - A[2]) * (C[0] - A[0]) - (B[0] - A[0]) * (C[2] - A[2]);
        if (Math.abs(s) > 0.05) out.push(s > 0 ? [A, B, C] : [A, C, B]);
      }
    }
    let along = 0;
    for (let i = 0; i < P.length; i += 2) {
      const ax = P[i], az = P[i + 1], dx = P[(i + 2) % P.length] - ax, dz = P[(i + 3) % P.length] - az, l = Mhypot(dx, dz), n = Mceil(l / 5);
      for (let k = 0; k < n; k++) {
        const E = [k / n, (k + 1) / n].map(t => [ax + dx * t, az + dz * t, along + l * t]), mx = (E[0][0] + E[1][0]) / 2, mz = (E[0][1] + E[1][1]) / 2;
        if (open(mx, mz) || onWalk(walks, mx, mz, 1.5)) continue;
        const [a, b, c, d] = E.flatMap(([x, z, u]) => { const g = H(x, z); return [[x, g - 0.3, z, u, 0, 1], [x, g + roofOf(P, x, z), z, u, 1, 1]]; });
        out.push([a, c, b], [b, c, d]);
      }
      along += l;
    }
    for (const [hw, Q] of walks) for (let i = 0; i + 3 < Q.length; i += 2) {
      const dx = Q[i + 2] - Q[i], dz = Q[i + 3] - Q[i + 1], l = Mhypot(dx, dz), n = Mceil(l / 4); if (l < 0.3) continue;
      for (let k = 0; k < n; k++) {
        const s = [k / n - 0.03, (k + 1) / n + 0.03].map(t => [Q[i] + dx * t, Q[i + 1] + dz * t]);
        if (!s.every(([x, z]) => pip(x, z, P))) continue;
        const [a, b, c, d] = [[s[0], 1], [s[0], -1], [s[1], 1], [s[1], -1]].map(([[x, z], e]) => { const X = x - dz / l * hw * e, Z = z + dx / l * hw * e; return [X, H(X, Z) + 0.04, Z, X, Z, 2]; });
        out.push([a, c, b], [b, c, d]);
      }
    }
    return out;
  }
  // Stems [x, z, height, lean x, lean z, width, seed] of one TILE m tile
  const TILE = 16;
  function culmsOf([, , skip, P, walks], i, j, free) {
    const out = [];
    for (let v = Mceil(j * TILE / STEP); v * STEP < (j + 1) * TILE; v++) for (let u = Mceil(i * TILE / STEP); u * STEP < (i + 1) * TILE; u++) {
      const s = hash(u, v), t = hash(v + 91, u - 17); if (s < 0.1) continue;
      const x = (u + (s - 0.5) * 0.95) * STEP, z = (v + (t - 0.5) * 0.95) * STEP;
      if (!pip(x, z, P) || Mhypot(x - skip[0], z - skip[1]) < skip[2] || onWalk(walks, x, z, 0.45) || !free(x, z)) continue;
      const k = hash(u + 7, v + 3), a = k * 6.283, lean = 0.3 + 1.1 * hash(v, u);
      out.push([x, z, roofOf(P, x, z) - 0.3 - 1.6 * k, Math.cos(a) * lean, Math.sin(a) * lean, 0.07 + 0.06 * t, 0.05 + 0.9 * hash(u * 3 + 1, v * 5)]);
    }
    return out;
  }
  const culmGeometry = () => {
    // Stem in two parts, then the tuft
    const pos = [], leaf = [], idx = [];
    for (const y of [0, 0.5, 1]) for (const x of [-0.5, 0.5]) { pos.push(x, y, 0); leaf.push(0); }
    for (const y of [0.55, 1.04]) for (const x of [-0.5, 0.5]) { pos.push(x, y, 0); leaf.push(1); }
    for (const k of [0, 2, 6]) idx.push(k, k + 1, k + 3, k, k + 3, k + 2);
    const g = new THREE.BufferGeometry(), n = new Float32Array(pos.length); for (let i = 1; i < n.length; i += 3) n[i] = 1;
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3)); g.setAttribute('normal', new THREE.BufferAttribute(n, 3));
    g.setAttribute('aLeaf', new THREE.BufferAttribute(new Float32Array(leaf), 1)); g.setIndex(idx);
    return g;
  };
  const siteNear = (p, reach) => p ? GROVES.find(([, [x, z]]) => Mhypot(p.x - x, p.z - z) < reach) || null : null;

  function create(o, site) {
    const { scene, streamer, coll } = o, [id, [cx, cz], , P] = site, H = (x, z) => o.heightAt(x + cx, z + cz);
    // Streets of the map near the grove by BUCKET m squares: [ax, az, bx, bz, clear distance]
    const BUCKET = 25, streets = new Map(), chunks = [...new Set(Array.from({ length: P.length / 2 }, (_, i) => `${Mfloor((P[2 * i] + cx) / 500)},${Mfloor((P[2 * i + 1] + cz) / 500)}`))];
    const streetsUp = () => {
      streets.clear();
      for (const k of chunks) for (const w of streamer.roadsOfChunk?.(...k.split(',').map(Number)) || []) {
        if (w.c > 5) continue;
        const d = w.w / 2 + (w.c <= 3 ? 3.4 : 2.2);
        for (let i = 0; i + 1 < w.pts.length; i++) {
          const [ax, az] = w.pts[i], [bx, bz] = w.pts[i + 1];
          for (let u = Mfloor((Mmin(ax, bx) - d) / BUCKET); u <= Mfloor((Mmax(ax, bx) + d) / BUCKET); u++) for (let v = Mfloor((Mmin(az, bz) - d) / BUCKET); v <= Mfloor((Mmax(az, bz) + d) / BUCKET); v++) {
            const q = u + ',' + v; if (!streets.has(q)) streets.set(q, []); streets.get(q).push([ax, az, bx, bz, d]);
          }
        }
      }
    };
    const free = (x, z) => {
      const X = x + cx, Z = z + cz;
      for (const [ax, az, bx, bz, d] of streets.get(`${Mfloor(X / BUCKET)},${Mfloor(Z / BUCKET)}`) || []) if (segD(X, Z, ax, az, bx, bz) < d) return false;
      for (const b of coll?.byChunk?.get(`${Mfloor(X / 500)},${Mfloor(Z / 500)}`) || []) {
        if (!isBldg(b) || !b.pts || X < b.x0 - CLR || X > b.x1 + CLR || Z < b.z0 - CLR || Z > b.z1 + CLR) continue;
        if (pip(X, Z, b.pts)) return false;
        for (let i = 0, j = b.pts.length - 2; i < b.pts.length; j = i, i += 2) if (segD(X, Z, b.pts[j], b.pts[j + 1], b.pts[i], b.pts[i + 1]) < CLR) return false;
      }
      return true;
    };
    const roofMat = new THREE.MeshLambertMaterial({ side: 2 }), culmMat = new THREE.MeshLambertMaterial();
    roofMat.onBeforeCompile = canopyShader; roofMat.customProgramCacheKey = () => 'bamboo-canopy';
    culmMat.onBeforeCompile = culmShader(CULM_R); culmMat.customProgramCacheKey = () => 'bamboo-culms';
    const roof = new THREE.InstancedMesh(new THREE.BufferGeometry(), roofMat, 1), culms = new THREE.InstancedMesh(culmGeometry(), culmMat, CULM_MAX);
    roof.name = 'bamboo-canopy'; culms.name = 'bamboo-culms'; culms.count = 0; roof.setMatrixAt(0, new THREE.Matrix4());
    for (const m of [roof, culms]) { m.position.set(cx, 0, cz); m.updateMatrixWorld(); m.visible = false; m.receiveShadow = true; scene.add(m); }
    const tiles = new Map(), M4 = new THREE.Matrix4(), X = new THREE.Vector3(), Y = new THREE.Vector3(), Z = new THREE.Vector3();
    // What the grove stands on: terrain at the outline, the buildings and streets of its chunks. A change builds it again
    const state = () => {
      let s = '';
      for (let i = 0; i < P.length; i += 8) { const x = P[i] + cx, z = P[i + 1] + cz; if (!streamer.hasTerrainAt(x, z)) return null; s += Mround(H(P[i], P[i + 1]) * 5) + ','; }
      for (const k of chunks) s += (coll?.byChunk?.get(k)?.length || 0) + ':' + (streamer.roadsOfChunk?.(...k.split(',').map(Number))?.length || 0) + ';';
      return s;
    };
    let was = null, check = Infinity, hx = Infinity, hz = Infinity;
    const roofUp = () => {
      const T = buildCanopy(site, H, free), n = T.length, pos = new Float32Array(n * 9), at = new Float32Array(n * 9); let k = 0;
      for (const t of T) for (const v of t) { pos.set(v.slice(0, 3), k); at.set(v.slice(3), k); k += 3; }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('aAt', new THREE.BufferAttribute(at, 3)); g.computeVertexNormals();
      roof.geometry.dispose(); roof.geometry = g; roof.visible = n > 0; if (n) roof.computeBoundingSphere();
    };
    const culmsUp = p => {
      hx = p.x; hz = p.z;
      const x = p.x - cx, z = p.z - cz, a = Mfloor((x - CULM_R) / TILE), b = Mfloor((x + CULM_R) / TILE), c = Mfloor((z - CULM_R) / TILE), d = Mfloor((z + CULM_R) / TILE); let n = 0;
      for (const k of tiles.keys()) { const [i, j] = k.split(','); if (i < a - 1 || i > b + 1 || j < c - 1 || j > d + 1) tiles.delete(k); }
      for (let j = c; j <= d; j++) for (let i = a; i <= b; i++) {
        const k = i + ',' + j; let t = tiles.get(k);
        if (!t) tiles.set(k, t = culmsOf(site, i, j, free).map(q => [q[0], H(q[0], q[1]), ...q.slice(1)]));
        for (const [px, y, pz, h, lx, lz, w, seed] of t) {
          if (n >= CULM_MAX || (px - x) ** 2 + (pz - z) ** 2 > CULM_R * CULM_R) continue;
          culms.setMatrixAt(n++, M4.makeBasis(X.set(w, 0, 0), Y.set(lx, h, lz), Z.set(0, 0, seed)).setPosition(px, y - 0.1, pz));
        }
      }
      culms.count = n; culms.visible = n > 0; culms.instanceMatrix.needsUpdate = true; if (n) culms.computeBoundingSphere();
    };
    return {
      id, roof, culms, get busy() { return was === null; },
      update(dt, p) {
        if (!p) return;
        check += dt;
        if (check > 1.5) {
          check = 0; const s = state();
          if (s !== was) { was = s; tiles.clear(); hx = Infinity; if (s) { streetsUp(); roofUp(); } else roof.visible = culms.visible = false; }
        }
        if (was && Mhypot(p.x - hx, p.z - hz) > 5) culmsUp(p);
      },
      dispose() { for (const m of [roof, culms]) { scene.remove(m); m.geometry.dispose(); m.material.dispose(); m.dispose(); } tiles.clear(); },
    };
  }
  return { siteNear, buildCanopy, culmsOf, TILE, create };
}
