// The solar parks of South Korea on their real outlines: rows of tables on Jeju, on the old salt ponds of Sinan and Jindo, in Haenam and on fields all over the country.
//   Outlines: public/data/solar/ with its list public/data/nature/solar-parks.json (scripts/bake-solar-parks.mjs), one 16 km tile at a time, fetched when a player comes near and dropped when he leaves.
//   One instanced mesh, one draw call, no texture, no shadow pass, at most MOST tables of 14 triangles. Tables grow with the distance: far ones stand for 4, 16 and 64 near ones, so the largest park (3.8 km) is drawn to its end.
//   Tables stay off roads, buildings, water and woods of the game; those close to a walker are solid.
//   A park whose outline lies mostly on water floats: its tables stand level just over the surface.
//   ESTIMATED: rows (due south, 8 m apart, tables 4 m deep, tilted 23 degrees), posts, colours, the height over the water.
const { hypot, floor, ceil, min, max, round, abs } = Math;
export const TILE = 16000, SEEN = 2600, MOST = 1400, PITCH = 8, LONG = 24, STEPS = [150, 280, 640]; // m: where tables become 2, 4 and 8 times as large
const SOLID = 60, HOME = 17000;

// Each 16 km tile owns its parks by centre, including parks crossing the
// seam. Store the actual overhang plus one so that zero means no tile.
// Reuse the caller's set between ticks. No extra file or prefetch radius.
export function solarWindow(tiles) {
  let west = Infinity, east = -Infinity, north = Infinity, south = -Infinity, reach = SEEN;
  for (let i = 0; i < tiles.length; i += 3) {
    west = min(west, tiles[i]); east = max(east, tiles[i]);
    north = min(north, tiles[i + 1]); south = max(south, tiles[i + 1]);
    reach = max(reach, SEEN + tiles[i + 2]);
  }
  if (!tiles.length) return (_, __, want) => want.clear();
  const width = east - west + 1;
  const grid = new Uint16Array(width * (south - north + 1));
  const offset = (x, z) => (z - north) * width + x - west;
  for (let i = 0; i < tiles.length; i += 3) {
    grid[offset(tiles[i], tiles[i + 1])] = tiles[i + 2] + 1;
  }
  return (px, pz, want) => {
    want.clear();
    const right = min(east, floor((px + reach) / TILE));
    const bottom = min(south, floor((pz + reach) / TILE));
    for (let x = max(west, floor((px - reach) / TILE)); x <= right; x++) {
      for (let z = max(north, floor((pz - reach) / TILE)); z <= bottom; z++) {
        const over = grid[offset(x, z)];
        if (!over) continue;
        const r = over - 1 + SEEN;
        if (px > x * TILE - r && px < (x + 1) * TILE + r &&
            pz > z * TILE - r && pz < (z + 1) * TILE + r) want.add(x + '_' + z);
      }
    }
  };
}

/** Parks of a tile: [[ring Int32Array x, z, ...], holes ...] */
export function read(buf) {
  const v = new DataView(buf), out = []; let o = 2;
  for (let i = v.getUint16(0, true); i > 0; i--) { const p = []; for (let r = v.getUint8(o++); r > 0; r--) { const n = v.getUint16(o, true), a = new Int32Array(n * 2); a[0] = v.getInt32(o + 2, true); a[1] = v.getInt32(o + 6, true); o += 10; for (let k = 2; k < n * 2; k++, o += 2) a[k] = a[k - 2] + v.getInt16(o, true); p.push(a); } out.push(p); }
  return out;
}
/** Stretches [from, to, ...] of the line z that lie inside a park, holes cut out */
export function across(rings, z) { const X = []; for (const r of rings) for (let i = 0, n = r.length, j = n - 2; i < n; j = i, i += 2) if ((r[i + 1] > z) !== (r[j + 1] > z)) X.push(r[i] + (z - r[i + 1]) / (r[j + 1] - r[i + 1]) * (r[j] - r[i])); return X.sort((a, b) => a - b); }
/** Size of the tables d metres away: 1, 2, 4 or 8 */
export const sizeAt = d => d < STEPS[0] ? 1 : d < STEPS[1] ? 2 : d < STEPS[2] ? 4 : 8;
/** Tables of a park round (px, pz): [x of the middle, z of the row, length, size, distance]. A block of 192 by 64 m holds tables of size 8, or four cells of 96 by 32 m
 *  with one smaller size each, so rows of two sizes never cross and little changes at a time while walking */
export function* tables(rings, box, px, pz, reach = SEEN) {
  const CX = LONG * 4, CZ = PITCH * 4, lines = new Map(), far = (x, z) => sizeAt(hypot(x - px, z - pz));
  for (let j = floor(max(box[1], pz - reach) / CZ / 2); j * CZ * 2 < min(box[3], pz + reach); j++) {
    lines.clear();
    for (let i = floor(max(box[0], px - reach) / CX / 2); i * CX * 2 < min(box[2], px + reach); i++) {
      const whole = far((i + .5) * CX * 2, (j + .5) * CZ * 2) === 8;
      for (let q = whole ? 3 : 0; q < 4; q++) {
        const x0 = (i * 2 + (whole ? 0 : q & 1)) * CX, z0 = (j * 2 + (whole ? 0 : q >> 1)) * CZ, s = whole ? 8 : min(4, far(x0 + CX / 2, z0 + CZ / 2)), n = whole ? 1 : 4 / s;
        for (let k = 0; k < n; k++) {
          const z = z0 + (k + .5) * PITCH * s; let X = lines.get(z); if (!X) { lines.set(z, X = across(rings, z)); yield null; } // a breath after each cut through a long outline
          for (let c = 0; c < n; c++) { const a0 = x0 + c * LONG * s, b0 = a0 + LONG * s; for (let e = 0; e + 1 < X.length; e += 2) { const a = max(a0 + .25, X[e] + 1.5), b = min(b0 - .25, X[e + 1] - 1.5); if (b - a > 4) yield [(a + b) / 2, z, b - a, s, hypot((a + b) / 2 - px, z - pz)]; } }
        }
      }
    }
  }
}
/** Ground of the tables of a floating park, null for a park on land: at least half of the places inside the outline (a 7 by 7 grid) are water.
 *  The game draws the bed about 1.15 m under the surface (app-ext/korea-stream.js); the front edge of a table ends up some 0.6 m over it */
export function afloat({ rings, box }, cover, H) {
  let n = 0, wet = 0, y = -1e9;
  for (let j = 1; j < 8; j++) {
    const z = box[1] + (box[3] - box[1]) * j / 8, X = across(rings, z);
    let e = 0;
    for (let i = 1; i < 8; i++) {
      const x = box[0] + (box[2] - box[0]) * i / 8;
      // Crossings and sample columns are ordered. Count crossings strictly
      // to the right exactly as before, without a filtered array per sample.
      while (e < X.length && X[e] <= x) e++;
      if ((X.length - e) % 2) { n++; if (cover(x, z) === 3) { wet++; y = max(y, H(x, z)); } }
    }
  }
  return n && wet * 2 >= n && Number.isFinite(y) ? y + 1 : null;
}
/** A table 1 m long: x -.5 to .5, z and y in metres. aSun: 0 glass, 1 frame and back, 2 posts (cut out by the shader) */
export function shape() {
  const P = [], N = [], K = [], I = [], T = .06, lo = [.75, 1.85], hi = [2.45, -1.85], n = [0, .908, .419];
  const quad = (A, m, k) => { const o = P.length / 3; for (const p of A) { P.push(...p); N.push(...m); K.push(k); } I.push(o, o + 1, o + 2, o, o + 2, o + 3); };
  const L = [-.5, ...lo], R = [.5, ...lo], r = [.5, ...hi], l = [-.5, ...hi], d = p => [p[0], p[1] - T, p[2]];
  quad([L, R, r, l], n, 0); quad([d(l), d(r), d(R), d(L)], n.map(v => -v), 1); quad([d(L), d(R), R, L], [0, -.4, .9], 1); quad([d(r), d(l), l, r], [0, .4, -.9], 1); quad([d(R), d(r), r, R], [1, 0, 0], 1); quad([d(l), d(L), L, l], [-1, 0, 0], 1);
  quad([[-.5, -1.2, 0], [.5, -1.2, 0], [.5, 1.58, 0], [-.5, 1.58, 0]], [0, 0, 1], 2);
  return { P, N, K, I };
}
const near = (b, x, z, r) => x > b[0] - r && x < b[2] + r && z > b[1] - r && z < b[3] + r;
const PARKS = new Map(); // loaded tiles: key -> [{ rings, box }]
/** Whether (x, z) lies in a loaded park (the walls and groves of Jeju stay out of it) */
export function inPark(x, z) { for (const L of PARKS.values()) for (const p of L || []) if (near(p.box, x, z, 0)) { const X = across(p.rings, z); for (let i = 0; i + 1 < X.length; i += 2) if (x > X[i] && x < X[i + 1]) return true; } return false; }

export function createSolarParks(env, scene) {
  const { THREE } = env, U = { uSunFill: { value: new THREE.Color(0) } }, stats = { tables: 0, parks: 0, ms: 0 }, solids = new Map();
  let index = null, asked = false, dead = false, mesh = null, job = null, raf = 0, lx = 1e9, lz = 1e9, wait = 0, looks = 0;
  let expires = 0;
  function release() {
    if (!mesh) return;
    mesh.removeFromParent();
    mesh.geometry.dispose();
    mesh.material.dispose();
    mesh.dispose();
    mesh = null;
    expires = 0;
  }
  function retire(px, pz) {
    // Test the published layout, not the centre of an unfinished replacement.
    // A distant trip can leave the destination terrain unavailable for many ticks.
    if (mesh.count) {
      const { center, radius } = mesh.boundingSphere;
      const dx = px - mesh.position.x - center.x, dz = pz - mesh.position.z - center.z;
      if (dx * dx + dz * dz <= (SEEN + radius) ** 2) return;
      mesh.removeFromParent();
      mesh.count = stats.tables = stats.parks = 0;
      block([]);
      if (!job) lx = lz = 1e9;
    }
    // Keep one warm allocation through quick returns and tile seams.
    // A suspended fill can still hold this mesh's row attribute.
    const now = performance.now();
    expires ||= now + 30000;
    if (!job && now >= expires) release();
  }
  function build() {
    const s = shape(), g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(s.P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(s.N, 3)); g.setAttribute('aSun', new THREE.Float32BufferAttribute(s.K, 1)); g.setIndex(s.I);
    const a = new THREE.InstancedBufferAttribute(new Float32Array(MOST * 4), 4); a.usage = THREE.DynamicDrawUsage; g.setAttribute('aRow', a); // length, size, rise along the row, first metre of the pattern
    const m = new THREE.MeshLambertMaterial({ side: THREE.DoubleSide });
    m.onBeforeCompile = q => {
      Object.assign(q.uniforms, U);
      q.vertexShader = 'attribute float aSun; attribute vec4 aRow; varying vec3 vSun; varying float vSunSize;\n' + q.vertexShader.replace('#include <begin_vertex>', `vec3 transformed = position; {
  vSun = vec3((position.x + .5) * aRow.x + aRow.w, (position.z + 1.85) * 1.1 * aRow.y, aSun); vSunSize = aRow.y;
  transformed.x *= aRow.x; transformed.z *= aRow.y; if (position.y > 0.) transformed.y *= 1. + .22 * (aRow.y - 1.); transformed.y += position.x * aRow.z; }`);
      q.fragmentShader = 'uniform vec3 uSunFill; varying vec3 vSun; varying float vSunSize;\n' + q.fragmentShader
        .replace('#include <color_fragment>', `#include <color_fragment>
float glass = 0.; if (vSun.z > 1.5) { if (vSunSize > 1.5 || abs(fract(vSun.x / 4.) - .5) > .016) discard; diffuseColor.rgb = vec3(.36, .37, .38); }
else if (vSun.z > .5) diffuseColor.rgb = vec3(.42, .43, .44);
else { vec2 px = fwidth(vSun.xy), m = abs(fract(vSun.xy / vec2(1.13, 2.04)) - .5) * vec2(1.13, 2.04), c = abs(fract(vSun.xy / .182) - .5) * .182; // frames of the modules, then the cells
  float frame = max(smoothstep(.55 - px.x, .55, m.x), smoothstep(1.004 - px.y, 1.004, m.y)) * clamp(.05 / max(px.x, px.y), 0., 1.), cell = max(smoothstep(.086, .0905, c.x), smoothstep(.086, .0905, c.y)) * (1. - smoothstep(.02, .06, max(px.x, px.y)));
  glass = 1. - frame; diffuseColor.rgb = mix(mix(vec3(.010, .016, .042), vec3(.05, .06, .085), cell), vec3(.42, .43, .45), frame); }`)
        .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
totalEmissiveRadiance += diffuseColor.rgb * uSunFill;`)
        .replace('#include <opaque_fragment>', `#ifdef USE_FOG
if (glass > 0. && gl_FrontFacing) outgoingLight += fogColor * glass * (.045 + .7 * pow(1. - clamp(dot(normalize(vNormal), normalize(vViewPosition)), 0., 1.), 4.)); // the sky in the glass
#endif
#include <opaque_fragment>`);
    };
    m.customProgramCacheKey = () => 'solar-parks-1';
    mesh = new THREE.InstancedMesh(g, m, MOST); mesh.name = 'solar-parks'; mesh.castShadow = mesh.receiveShadow = false; mesh.count = 0; mesh.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1);
  }
  const want = new Set(), pending = new Map();
  async function fetchTile(k) {
    const request = new AbortController();
    pending.set(k, request);
    try {
      const response = await fetch(new URL(`data/solar/p_${k}.bin`, document.baseURI), { signal: request.signal });
      if (!response.ok) throw Error('solar ' + response.status);
      const bytes = await response.arrayBuffer();
      // A fast return to the same county can have a different request for k.
      if (pending.get(k) !== request) return;
      const parks = read(bytes).map(rings => {
        const r = rings[0];
        let left = Infinity, top = Infinity, right = -Infinity, bottom = -Infinity;
        for (let i = 0; i < r.length; i += 2) {
          left = min(left, r[i]); right = max(right, r[i]);
          top = min(top, r[i + 1]); bottom = max(bottom, r[i + 1]);
        }
        return { rings, box: [left, top, right, bottom] };
      });
      pending.delete(k);
      PARKS.set(k, parks);
      wait = looks = 0;
    } catch {
      if (pending.get(k) === request) pending.set(k, performance.now() + 20000);
    }
  }
  function forget(k, request) {
    pending.delete(k);
    if (typeof request !== 'number') request.abort();
  }
  // one table after the other, so that a frame never waits for a large park
  function* fill(px, pz) {
    const col = globalThis.__game.streamer.collider, at = { x: 0, z: 0 }, L = [], out = []; let parks = 0;
    for (const T of PARKS.values()) for (const p of T || []) if (near(p.box, px, pz, SEEN)) { parks++; const level = afloat(p, env.cover, env.H); for (const t of tables(p.rings, p.box, px, pz)) { if (t && t[4] < SEEN) L.push([...t, level]); if (!t || !(L.length % 24)) yield; } }
    L.sort((a, b) => a[4] - b[4]); yield;
    // The current tables must still stop walkers while this generator
    // yields. Exclude them only from this pass's placement probes.
    const previous = solids.size ? new Set(solids.values()) : null;
    const open = (x, z, s, level) => {
      const c = env.cover(x, z);
      if (level !== null) return c === 3;
      if (c === 3 || c === 1 || c === 7 || c === 9 || c === 10) return false;
      if (s > 2) return true;
      if (col.kindAt(x, z)) return false;
      at.x = x; at.z = z;
      return !col.hits(at, 2.4, undefined, previous);
    };
    for (const [x, z, l, s, d, level] of L) {
      if (out.length >= MOST) break;
      const m = max(1, round(l / (LONG / 3))), w = l / m; let from = -1; // the free stretches of the table
      for (let i = 0; i <= m; i++) { const ok = i < m && open(x - l / 2 + (i + .5) * w, z, s, level); if (ok && from < 0) from = i; if (!ok && from >= 0) { const a = x - l / 2 + from * w, b = x - l / 2 + i * w, ya = level ?? env.H(a, z), yb = level ?? env.H(b, z); if (level !== null || Number.isFinite(ya + yb) && abs(yb - ya) < (b - a) * .22 && abs(env.H((a + b) / 2, z) - (ya + yb) / 2) < .5 + s * .2) out.push([a, b, z, ya, yb, s, d]); from = -1; } }
      yield;
    }
    out.length = min(out.length, MOST); if (!out.length && !mesh) { stats.tables = 0; return; } if (!mesh) build();
    const M = new Float32Array(out.length * 16), Q = new Float32Array(out.length * 4), R = mesh.geometry.attributes.aRow, ox = round(px), oz = round(pz), lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9];
    for (let i = 0; i < out.length; i++) {
      if (i % 100 === 99) yield;
      const [a, b, z, ya, yb, s] = out[i];
      const o = i * 16, row = i * 4;
      const x = (a + b) / 2 - ox, y = (ya + yb) / 2, localZ = z - oz;
      M[o] = M[o + 5] = M[o + 10] = M[o + 15] = 1;
      M[o + 12] = x; M[o + 13] = y; M[o + 14] = localZ;
      Q[row] = b - a; Q[row + 1] = s;
      Q[row + 2] = yb - ya; Q[row + 3] = ((a % 113) + 113) % 113;
      lo[0] = min(lo[0], a - ox); hi[0] = max(hi[0], b - ox);
      lo[1] = min(lo[1], y - 9); hi[1] = max(hi[1], y + 9);
      lo[2] = min(lo[2], localZ - 9); hi[2] = max(hi[2], localZ + 9);
    }
    yield; mesh.instanceMatrix.array.set(M); R.array.set(Q); // at once: a half filled mesh is never shown
    for (const A of [mesh.instanceMatrix, R]) { A.clearUpdateRanges(); A.addUpdateRange(0, out.length * A.itemSize); A.needsUpdate = true; }
    mesh.count = stats.tables = out.length; stats.parks = parks; mesh.position.set(ox, 0, oz); mesh.updateMatrixWorld();
    if (out.length) expires = 0;
    if (out.length) { mesh.boundingSphere.center.set((lo[0] + hi[0]) / 2, (lo[1] + hi[1]) / 2, (lo[2] + hi[2]) / 2); mesh.boundingSphere.radius = hypot(hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]) / 2; if (!mesh.parent) scene.add(mesh); } else mesh.removeFromParent();
    block(out); // publish mesh and solids in the same frame
  }
  function block(L) { // the closest tables stop walkers and cars
    const C = globalThis.__game.streamer?.collider; if (!C?.extra) return; const want = new Map(); for (const t of L) if (t[5] === 1 && t[6] < SOLID) want.set(t.slice(0, 3).join(), t);
    const old = new Set();
    for (const [k, b] of solids) {
      const t = want.get(k);
      if (!t) { old.add(b); solids.delete(k); }
      else b.top = max(t[3], t[4]) + 2.2; // terrain may have arrived since the previous pass
    }
    if (old.size) C.removeExtra(old);
    for (const [k, [a, b, z, ya, yb]] of want) if (!solids.has(k)) { const q = { pts: new Float32Array([a, z - 1.7, b, z - 1.7, b, z + 1.7, a, z + 1.7]), x0: a, z0: z - 1.7, x1: b, z1: z + 1.7, top: max(ya, yb) + 2.2 }; solids.set(k, q); C.extra.push(q); }
  }
  const pump = () => { raf = 0; if (dead || !job) return; const t = performance.now(); let r; do r = job.next(); while (!r.done && performance.now() - t < 1); stats.ms = max(stats.ms, performance.now() - t); if (r.done) job = null; else raf = requestAnimationFrame(pump); };
  return {
    stats, get mesh() { return mesh; },
    tick(px, pz, ready, lamp) {
      if (dead) return;
      if (!index) { if (!asked && hypot(px, pz) > HOME) { asked = true; env.json('nature/solar-parks.json').then(d => { if (!dead) index = solarWindow(d.tiles); }, () => { asked = false; }); } return; }
      if (lamp) U.uSunFill.value.copy(lamp).multiplyScalar(.3);
      index(px, pz, want);
      for (const [k, request] of pending) {
        if (!want.has(k) || (typeof request === 'number' && performance.now() >= request)) forget(k, request);
      }
      for (const k of PARKS.keys()) if (!want.has(k)) PARKS.delete(k);
      for (const k of want) if (!PARKS.has(k) && !pending.has(k)) fetchTile(k);
      // Stop an old time-sliced fill before it can put solid tables back at
      // a distant previous stop. Keep short movements from starving the job.
      if (job && hypot(px - lx, pz - lz) > SEEN) job = null;
      if (mesh) retire(px, pz);
      const moved = hypot(px - lx, pz - lz) >= 40; if (moved) looks = 0; if (job || !moved && (looks > 3 || --wait > 0)) return;
      if (!mesh?.count && ![...PARKS.values()].some(L => L?.some(p => near(p.box, px, pz, SEEN)))) return;
      if (!ready({ x: px, z: pz, r: 60 })) return; lx = px; lz = pz; wait = 8 << looks++; job = fill(px, pz); raf ||= requestAnimationFrame(pump); // roads and ground further out arrive later: look again after 4, 8 and 16 s
    },
    dispose() { dead = true; job = index = null; for (const [k, request] of pending) forget(k, request); cancelAnimationFrame(raf); block([]); PARKS.clear(); release(); },
  };
}
