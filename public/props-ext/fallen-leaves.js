// Fallen leaves under street trees. In Seoul the broadleaf street trees drop from late October; by mid November the tree pits and the
//   gutter along the kerb hold drifts of ginkgo, plane, zelkova and cherry leaves, and district crews collect them through December, so
//   by Christmas only thin brown remnants are left in the gutters and pits until spring.
//   How much (litterAt): a few stray leaves all year, rising from 25 Oct to a peak 16 Nov to 2 Dec, cleared to about a fifth by 22 Dec,
//   dry remnants fading to almost none by March. The dates follow the leaf fall in src/season.js (bare from 1 Dec); amounts are estimates.
//   Where: around the boulevard trees the game places (streamer.boulevardTrees, k 0 ginkgo, 1 zelkova, 2 conifer with no litter, 3 plane, 4 cherry),
//   in the tree pit, in clumps in the gutter at the nearest kerb (collider.roadAt) and, a few, blown along the pavement.
//   ?leaves=1 shows the late November peak. Drawing: one instanced quad folded along the midrib, photographed leaves in
//   textures/fallen_leaves.webp (scripts/textures/build-fallen-leaves.mjs), +1 draw call within R m. Out of the main bundle, loaded by sign-extras.js.
import { groundFill } from './road-covers.js';
const R = 110, MAX = 26000, PEAK = 400;
export const hash = (a, b) => { let h = (Math.imul(a | 0, 374761393) + Math.imul(b | 0, 668265263)) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const doyOf = t => { const k = new Date(t + 9 * 36e5); return (k - Date.UTC(k.getUTCFullYear(), 0, 1)) / 864e5 + 1; };
// share of the peak litter on a day of the year (Seoul)
export function litterAt(t = Date.now()) {
  const d = doyOf(t);
  if (d >= 298 && d < 320) return .03 + .97 * (d - 298) / 22;
  if (d >= 320 && d < 336) return 1;
  if (d >= 336 && d < 356) return 1 - .8 * (d - 336) / 20;
  if (d >= 356) return .2 - .04 * (d - 356) / 10;
  if (d < 60) return .16 - .13 * d / 60;
  return .03;
}
// how browned the litter is (0 fresh colour, 1 all dry brown)
export const brownAt = (t = Date.now()) => { const d = doyOf(t); return d >= 298 && d < 356 ? Math.min(1, Math.max(0, (d - 318) / 30)) : 1; };
// species of a tree's litter: 0 ginkgo, 1 plane, 2 zelkova, 3 cherry, -1 none
export const speciesOf = k => [0, 2, -1, 1, 3][k] ?? 2;
// fresh and dry albedo per species (dark: the midday scene exposure is high), leaf width in m
export const LEAF = [
  { fresh: [.62, .5, .08], dry: [.36, .27, .1], w: [.05, .08] },
  { fresh: [.42, .3, .15], dry: [.27, .18, .1], w: [.13, .22] },
  { fresh: [.46, .24, .08], dry: [.24, .165, .1], w: [.04, .07] },
  { fresh: [.5, .17, .07], dry: [.3, .15, .08], w: [.07, .11] },
];

export function createFallenLeaves({ THREE }, scene) {
  const G = () => globalThis.__game, o3 = new THREE.Object3D();
  let mesh, tex, dead = false, day = -1, revision = 0;
  let lastTrees, lastX, lastZ, lastCount, settled = false;
  const peak = typeof location !== 'undefined' && new URLSearchParams(location.search).get('leaves');
  const per = new Map();
  const img = new Image(); img.src = new URL('../textures/fallen_leaves.webp', import.meta.url).href;
  const ensure = () => {
    if (mesh) return true;
    if (!img.complete || !img.naturalWidth) return false;
    tex = new THREE.CanvasTexture(img); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
    const geo = new THREE.PlaneGeometry(1, 1, 2, 1); geo.rotateX(-Math.PI / 2);
    const mat = new THREE.MeshStandardMaterial({ map: tex, alphaTest: .5, side: THREE.DoubleSide, roughness: .85, metalness: 0, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
    // The cell on the sheet rides in the instance's y scale (cell + 1). The two halves of the leaf rise from the midrib by .1 to .4 of its width.
    mat.onBeforeCompile = s => {
      // the street light the ground takes after dark: without it every leaf was a black speck at night
      s.uniforms.uFill = groundFill;
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 uFill;').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += uFill * (min(diffuseColor.rgb / .17, vec3(1.)) + vec3(3., 2.9, 2.2) * diffuseColor.rgb);');
      const put = (at, code) => { s.vertexShader = s.vertexShader.replace(`#include <${at}>`, `#include <${at}>\n#ifdef USE_INSTANCING\n${code}\n#endif`); };
      put('uv_vertex', '#ifdef USE_MAP\nvMapUv.x=(vMapUv.x+floor(length(instanceMatrix[1].xyz)+.5)-1.)/8.;\n#endif');
      put('beginnormal_vertex', 'float lfW=length(instanceMatrix[0].xyz),lfK=length(instanceMatrix[1].xyz),lfUp=.1+.3*fract(instanceMatrix[3].x*37.);\nobjectNormal=vec3(-sign(position.x)*lfUp*2.*lfW,lfK,0.);');
      put('begin_vertex', 'transformed.y+=abs(position.x)*2.*lfUp*lfW/lfK;');
    };
    mat.customProgramCacheKey = () => 'fallen-leaves-v3';
    mesh = new THREE.InstancedMesh(geo, mat, MAX); mesh.name = 'fallen-leaves'; mesh.count = 0; mesh.frustumCulled = false; mesh.receiveShadow = true;
    mesh.setColorAt(0, new THREE.Color(0, 0, 0));
    return true;
  };
  // leaves of one tree: Float32Array matrices and colours, or null while its collider cells are not ready
  function treeLeaves(t, coll, lit, brn) {
    const seed = Math.round(t.x * 10) * 7919 + Math.round(t.z * 10), r = (k => () => hash(seed, k++))(0);
    const sp = speciesOf(t.k), n = sp < 0 ? 0 : Math.round(PEAK * lit * (.6 + .8 * r()));
    if (!n) return { n: 0 };
    if (coll.warmAt && coll.warmAt(t.x, t.z, 4) === false) return null;
    // nearest kerb across the road direction (yaw follows the road)
    const ux = Math.cos(t.yaw || 0), uz = -Math.sin(t.yaw || 0), nx = -uz, nz = ux;
    let kerb = null;
    for (let d = .3; d <= 3.5 && !kerb; d += .1) for (const s of [1, -1]) {
      const x = t.x + nx * d * s, z = t.z + nz * d * s;
      if (coll.kindAt(x, z) === 1 && coll.sidewalkAt(x, z, 2) <= -1e8 && coll.roadAt(x, z) > -1e8) { kerb = [x, z, s]; break; }
    }
    const clumps = kerb ? Array.from({ length: 3 + Math.floor(r() * 3) }, () => (r() - .5) * 12) : [];
    const L = LEAF[sp], m = new Float32Array(n * 16), c = new Float32Array(n * 3);
    let k = 0;
    for (let i = 0; i < n; i++) {
      let x, z, y;
      if (kerb && r() < .55) {
        // gutter drift: around a clump centre along the kerb, close to the kerb face
        const a = clumps[Math.floor(r() * clumps.length)] + (r() + r() + r() - 1.5) * .9, b = .03 + r() * r() * .45;
        x = kerb[0] + ux * a + nx * kerb[2] * b; z = kerb[1] + uz * a + nz * kerb[2] * b;
        if (coll.kindAt(x, z) !== 1 || coll.sidewalkAt(x, z, 2) > -1e8) continue;
        y = coll.roadAt(x, z);
      } else {
        // tree pit and the pavement around it, thicker near the trunk, one in five blown further
        const a = r() * Math.PI * 2, d = r() < .2 ? 2.5 + r() * 4 : .3 + r() * r() * 2.2;
        x = t.x + Math.cos(a) * d; z = t.z + Math.sin(a) * d;
        if (coll.kindAt(x, z) === 1) continue;
        y = coll.sidewalkAt(x, z);
        // on the iron grate, not under it (src/props/boulevard-grates.js: 1.28 m square, 23 mm proud)
        if (Math.max(Math.abs((x - t.x) * ux + (z - t.z) * uz), Math.abs((x - t.x) * nx + (z - t.z) * nz)) < .64) y += .014;
      }
      if (!(y > -1e8) || Math.abs(y - t.y) > .5) continue;
      const w = L.w[0] + r() * (L.w[1] - L.w[0]), cell = sp * 2 + (r() < .5 ? 0 : 1);
      o3.position.set(x, y + .012, z); o3.rotation.set((r() - .5) * .5, r() * 6.283, (r() - .5) * .5, 'YXZ'); o3.scale.set(w, cell + 1, w); o3.updateMatrix();
      o3.matrix.toArray(m, k * 16);
      const b = Math.min(1, brn + (r() - .5) * .5), v = .8 + r() * .35;
      for (let j = 0; j < 3; j++) c[k * 3 + j] = (L.fresh[j] + (L.dry[j] - L.fresh[j]) * Math.max(0, b)) * v;
      k++;
    }
    if (!k) return { n: 0 };
    // A thin subarray retains the entire allocation. Bound backing
    // storage to twice the live matrices and colours even at a cliff.
    if (2 * k < n) return { m: m.slice(0, k * 16), c: c.slice(0, k * 3), n: k };
    return { m: m.subarray(0, k * 16), c: c.subarray(0, k * 3), n: k };
  }
  function upload(attr, n) {
    // Every replacement covers the drawn prefix, including any writes
    // still queued while snow hid this mesh.
    attr.clearUpdateRanges();
    attr.addUpdateRange(0, n * attr.itemSize);
    attr.needsUpdate = true;
  }
  function rebuild(px, pz, trees, coll, lit, brn) {
    if (!coll?.roadAt || !ensure()) return false;
    const t0 = performance.now();
    let done = true, n = 0, changed = false;
    const im = mesh.instanceMatrix.array, ic = mesh.instanceColor.array;
    revision++;
    for (const t of trees) {
      if ((t.x - px) ** 2 + (t.z - pz) ** 2 > R * R) continue;
      const tk = [t.x, t.z, t.y, t.k, t.yaw || 0].join(',');
      let L = per.get(tk);
      if (!L || (L.n && !L.m && n + L.n <= MAX)) {
        // Preserve the four millisecond slice when cold or revisiting.
        if (performance.now() - t0 > 4) { done = false; continue; }
        L = treeLeaves(t, coll, lit, brn);
        if (!L) { done = false; continue; }
        per.set(tk, L);
      }
      L.seen = revision;
      if (!L.n) continue;
      if (n + L.n > MAX) {
        // Remember overflow counts so the next slice can skip them
        // without retaining undrawn geometry or starving later trees.
        if (L.drawn !== revision) L.m = L.c = null;
        continue;
      }
      if (L.drawn !== revision - 1 || L.offset !== n) {
        im.set(L.m, n * 16);
        ic.set(L.c, n * 3);
        changed = true;
      }
      L.drawn = revision;
      L.offset = n;
      n += L.n;
    }
    // Retire departed trees independently. A long drive must never
    // trigger a wholesale purge of the trees still beside the player.
    for (const [id, entry] of per) if (entry.seen !== revision) per.delete(id);
    mesh.count = n;
    if (changed) {
      upload(mesh.instanceMatrix, n);
      upload(mesh.instanceColor, n);
    }
    if (n && !mesh.parent) scene.add(mesh);
    else if (!n && mesh.parent) mesh.removeFromParent();
    return done;
  }
  const tick = setInterval(() => {
    if (dead) return;
    const g = G(), P = g?.st?.pos, trees = g?.streamer?.boulevardTrees;
    if (!P || !trees?.length) {
      if (mesh?.parent) mesh.removeFromParent();
      if (mesh) mesh.count = 0;
      per.clear();
      lastTrees = null;
      settled = false;
      return;
    }
    // The streamer replaces its list when a regional tile settles.
    // A replacement can have exactly the old number of trees.
    const x = Math.round(P.x / 25), z = Math.round(P.z / 25);
    const now = peak ? Date.UTC(2026, 10, 20) : g.news?.now?.() ?? Date.now();
    const lit = litterAt(now), brn = brownAt(now);
    const season = Math.round(lit * 40) * 11 + Math.round(brn * 10);
    const snow = g.weather?.lying > .25;
    if (mesh) mesh.visible = !snow;
    if (settled && day === season && x === lastX && z === lastZ &&
        trees === lastTrees && trees.length === lastCount) return;
    if (day !== season) { per.clear(); day = season; }
    lastTrees = trees;
    lastCount = trees.length;
    lastX = x; lastZ = z;
    settled = rebuild(P.x, P.z, trees, g.streamer.collider, lit, brn);
    if (mesh) mesh.visible = !snow;
  }, 700);
  return {
    get count() { return mesh?.count || 0; },
    get cachedBytes() {
      let bytes = 0;
      for (const L of per.values()) if (L.m) bytes += L.m.buffer.byteLength + L.c.buffer.byteLength;
      return bytes;
    },
    dispose() {
      if (dead) return;
      dead = true;
      clearInterval(tick);
      if (mesh) {
        mesh.removeFromParent();
        mesh.dispose();
        mesh.geometry.dispose();
        mesh.material.dispose();
      }
      tex?.dispose();
      mesh = tex = lastTrees = null;
      per.clear();
    },
  };
}
