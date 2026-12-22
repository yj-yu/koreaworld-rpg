// Fallen leaves under street trees. In Seoul the broadleaf street trees drop from late October; by mid November the tree pits and the
//   gutter along the kerb hold drifts of ginkgo, plane, zelkova and cherry leaves, and district crews collect them through December, so
//   by Christmas only thin brown remnants are left in the gutters and pits until spring.
//   How much (litterAt): a few stray leaves all year, rising from 25 Oct to a peak 16 Nov to 2 Dec, cleared to about a fifth by 22 Dec,
//   dry remnants fading to almost none by March. The dates follow the leaf fall in src/season.js (bare from 1 Dec); amounts are estimates.
//   Where: around the boulevard trees the game places (streamer.boulevardTrees, k 0 ginkgo, 1 other broadleaf, 2 conifer with no litter),
//   in the tree pit and pavement around it and in clumps in the gutter at the nearest kerb (collider.roadAt). The other broadleaf
//   trees are split plane 45 %, zelkova 35 %, cherry 20 % (estimate; Seoul publishes species per tree but the game keeps a 50 m grid).
//   ?leaves=1 shows the late November peak. Drawing: one instanced flat quad with a 4-leaf canvas atlas (+1 draw call within R m). Out of the main bundle, loaded by sign-extras.js.
const R = 110, MAX = 26000, PEAK = 240;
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
export const speciesOf = (k, h) => k === 0 ? 0 : k === 2 ? -1 : h < .45 ? 1 : h < .8 ? 2 : 3;
// fresh and dry albedo per species (dark: the midday scene exposure is high), leaf width in m
export const LEAF = [
  { fresh: [.62, .5, .08], dry: [.36, .27, .1], w: [.05, .08] },
  { fresh: [.42, .3, .15], dry: [.27, .18, .1], w: [.13, .22] },
  { fresh: [.46, .24, .08], dry: [.28, .17, .08], w: [.04, .07] },
  { fresh: [.5, .17, .07], dry: [.3, .15, .08], w: [.07, .11] },
];

export function drawLeafAtlas(cv) {
  cv.width = 512; cv.height = 128; const g = cv.getContext('2d'); if (!g) return false;
  g.clearRect(0, 0, 512, 128);
  const vein = (x0, y0, x1, y1, w = 2) => { g.strokeStyle = 'rgba(70,60,45,.55)'; g.lineWidth = w; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); };
  // 0 ginkgo: a fan with a notch and a stalk
  g.save(); g.fillStyle = '#efe6cf'; g.beginPath(); g.moveTo(64, 104); g.lineTo(18, 34); g.quadraticCurveTo(40, 14, 60, 30); g.lineTo(64, 40); g.lineTo(68, 30); g.quadraticCurveTo(88, 14, 110, 34); g.closePath(); g.fill();
  for (let a = -.55; a <= .56; a += .11) vein(64, 104, 64 + Math.sin(a) * 66, 104 - Math.cos(a) * 66, 1);
  vein(64, 104, 64, 124, 3); g.restore();
  // 1 plane: five pointed lobes
  g.save(); g.translate(128, 0); g.fillStyle = '#e8dcc4'; g.beginPath();
  const P = [[64, 112], [36, 92], [8, 70], [30, 64], [14, 30], [44, 42], [64, 6], [84, 42], [114, 30], [98, 64], [120, 70], [92, 92]];
  g.moveTo(...P[0]); for (const p of P.slice(1)) g.lineTo(...p); g.closePath(); g.fill();
  for (const p of [P[2], P[4], P[6], P[8], P[10]]) vein(64, 100, p[0], p[1], 2);
  vein(64, 100, 64, 126, 3); g.restore();
  // 2 zelkova / 3 cherry share an oval with a toothed edge; 3 is curled and crumpled
  for (const k of [2, 3]) {
    g.save(); g.translate(k * 128, 0); g.fillStyle = k === 2 ? '#ece2cc' : '#e4d6bc'; g.beginPath();
    for (let i = 0; i <= 40; i++) { const a = i / 40 * Math.PI * 2, rr = (i & 1 ? 1 : .93) * (k === 3 ? 1 - .25 * Math.max(0, Math.sin(a * 2)) : 1); g.lineTo(64 + Math.sin(a) * 30 * rr, 64 - Math.cos(a) * 56 * rr); }
    g.closePath(); g.fill(); vein(64, 120, 64, 10, 2);
    for (let y = 30; y < 110; y += 13) { vein(64, y + 6, 40, y - 4, 1); vein(64, y + 6, 88, y - 4, 1); }
    if (k === 3) { g.fillStyle = 'rgba(60,45,30,.35)'; g.fillRect(40, 50, 48, 10); g.fillRect(46, 80, 30, 8); }
    g.restore();
  }
  return true;
}

export function createFallenLeaves({ THREE }, scene) {
  const G = () => globalThis.__game, o3 = new THREE.Object3D();
  let mesh = null, tex = null, key = '', dead = 0, day = '';
  const per = new Map();
  const ensure = () => {
    if (mesh) return true;
    const cv = document.createElement('canvas'); if (!drawLeafAtlas(cv)) return false;
    tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
    const geo = new THREE.PlaneGeometry(1, 1); geo.rotateX(-Math.PI / 2);
    const mat = new THREE.MeshStandardMaterial({ map: tex, alphaTest: .5, side: THREE.DoubleSide, roughness: .85, metalness: 0, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
    // the leaf kind rides in the instance's y scale (the quad is flat, so y scale moves nothing): kind + 1
    mat.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <uv_vertex>', '#include <uv_vertex>\n#if defined(USE_MAP) && defined(USE_INSTANCING)\nvMapUv.x=(vMapUv.x+floor(length(instanceMatrix[1].xyz)+.5)-1.)/4.;\n#endif'); };
    mat.customProgramCacheKey = () => 'fallen-leaves-v1';
    mesh = new THREE.InstancedMesh(geo, mat, MAX); mesh.name = 'fallen-leaves'; mesh.count = 0; mesh.frustumCulled = false; mesh.receiveShadow = true;
    mesh.setColorAt(0, new THREE.Color(0, 0, 0));
    return true;
  };
  // leaves of one tree: Float32Array matrices and colours, or null while its collider cells are not ready
  function treeLeaves(t, coll, lit, brn) {
    const seed = Math.round(t.x * 10) * 7919 + Math.round(t.z * 10), r = (k => () => hash(seed, k++))(0);
    const sp = speciesOf(t.k, r()), n = sp < 0 ? 0 : Math.round(PEAK * lit * (.6 + .8 * r()));
    if (!n) return { m: new Float32Array(0), c: new Float32Array(0), n: 0 };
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
        // tree pit and the pavement around it, thicker near the trunk
        const a = r() * Math.PI * 2, d = .3 + r() * r() * 2.2;
        x = t.x + Math.cos(a) * d; z = t.z + Math.sin(a) * d;
        if (coll.kindAt(x, z) === 1) continue;
        y = coll.sidewalkAt(x, z);
      }
      if (!(y > -1e8) || Math.abs(y - t.y) > .5) continue;
      const w = L.w[0] + r() * (L.w[1] - L.w[0]), kind = sp === 3 && r() < .5 ? 3 : sp === 3 ? 2 : sp;
      o3.position.set(x, y + .012, z); o3.rotation.set((r() - .5) * .5, r() * 6.283, (r() - .5) * .5, 'YXZ'); o3.scale.set(w, kind + 1, w); o3.updateMatrix();
      o3.matrix.toArray(m, k * 16);
      const b = Math.min(1, brn + (r() - .5) * .5), v = .8 + r() * .35;
      for (let j = 0; j < 3; j++) c[k * 3 + j] = (L.fresh[j] + (L.dry[j] - L.fresh[j]) * Math.max(0, b)) * v;
      k++;
    }
    return { m: m.subarray(0, k * 16), c: c.subarray(0, k * 3), n: k };
  }
  function rebuild(px, pz) {
    const g = G(), coll = g?.streamer?.collider, trees = g?.streamer?.boulevardTrees;
    if (!coll?.roadAt || !trees || !ensure()) return false;
    const q = typeof location < "u" ? new URLSearchParams(location.search).get("leaves") : null, now = q ? Date.UTC(2026, 10, 20) : g.news?.now?.() ?? Date.now(), lit = litterAt(now), brn = brownAt(now), dk = Math.round(lit * 40) + ':' + Math.round(brn * 10);
    if (dk !== day) { per.clear(); day = dk; }
    const t0 = performance.now();
    let done = true, n = 0;
    const im = mesh.instanceMatrix.array, ic = mesh.instanceColor.array;
    for (const t of trees) {
      if ((t.x - px) ** 2 + (t.z - pz) ** 2 > R * R) continue;
      const tk = Math.round(t.x * 10) + ',' + Math.round(t.z * 10);
      let L = per.get(tk);
      if (L === undefined) {
        // slice the tree searches (about 4 ms per tick)
        if (performance.now() - t0 > 4) { done = false; continue; }
        L = treeLeaves(t, coll, lit, brn);
        if (!L) { done = false; continue; }
        per.set(tk, L);
      }
      if (!L.n || n + L.n > MAX) continue;
      im.set(L.m, n * 16); ic.set(L.c, n * 3); n += L.n;
    }
    if (per.size > 1500) per.clear();
    mesh.count = n; mesh.instanceMatrix.needsUpdate = true; mesh.instanceColor.needsUpdate = true;
    if (n && !mesh.parent) scene.add(mesh); else if (!n && mesh.parent) mesh.removeFromParent();
    return done;
  }
  const tick = setInterval(() => {
    if (dead) return;
    const g = G(), P = g?.st?.pos;
    if (!P) return;
    const k = Math.round(P.x / 25) + ',' + Math.round(P.z / 25) + ',' + (g.streamer?.boulevardTrees?.length | 0);
    if (k === key) return;
    key = rebuild(P.x, P.z) ? k : '';
  }, 700);
  return {
    get count() { return mesh?.count || 0; },
    dispose() { dead = 1; clearInterval(tick); if (mesh) { mesh.removeFromParent(); mesh.geometry.dispose(); mesh.material.dispose(); } tex?.dispose(); per.clear(); },
  };
}
