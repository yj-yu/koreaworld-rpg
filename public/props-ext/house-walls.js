// Low walls round houses, apartment blocks and schools (담장). src/civic-props.js places them as plain boxes 0.19 m thick and 2.1 m tall
//   (0.6 m of it in the ground), one box a piece of up to 4 m. Seen from the pavement each was a flat terracotta slab. This gives the same
//   boxes what a Seoul garden wall has: red brick with grey joints and a course of upright bricks on top, or blockwork on the pale ones,
//   a concrete coping (두겁) that throws rain off the face, brick piers at the ends and every few metres, and a shadow.
//   The same red brick in every alley was not Seoul either: each run now is weathered brick in one of four tones, cement render with
//   faded paint that flakes at the foot, or grey blockwork, some with two courses of pierced vent blocks (구멍 블록) under the coping, and
//   about a quarter carry a painted steel picket fence on the coping. Rain runs down from the coping and the foot is damp.
//   Sizes: standard brick 190 x 90 x 57 mm (so a wall of one brick is 0.19 m) and concrete block 390 x 190 x 190 mm
//   (https://ocw.snu.ac.kr/sites/default/files/NOTE/Lec10.pdf). Joint of 10 mm, coping, pier, vent block and fence sizes, colours and
//   the shares of each kind are estimates (추정). Where a wall stands is decided in civic-props.js, not here.
//   Drawing: one box a piece in the street box pool is both the surface (box-surface.js, told by its depth) and the shadow, and the plain
//   box of the civic layer folds away under it. +0 draw calls. 12 triangles a coping, 12 a surface, 24 a pier (none on render), 48 for the
//   rails and posts of a fenced piece, 12 a picket, pickets only within PICK metres and at most PICKS of them.
import { boxPool } from './box-pool.js';

export const isWall = it => it.s?.[1] === 2.1 && it.s[2] === .19;
const CAP = [.4, .39, .36], PIER = .31, STEP = 2.4, PICK = 40, PICKS = 90, GAP = .125;
const BRICK = [[.5, .24, .16], [.42, .175, .115], [.35, .15, .11], [.47, .27, .2]];
const RENDER = [[.32, .31, .285], [.46, .435, .38], [.48, .41, .31], [.38, .355, .31], [.41, .335, .285]], BLOCK = [[.38, .37, .345], [.46, .45, .42]];
const RAIL = [[.05, .11, .075], [.045, .047, .05], [.5, .49, .45], [.12, .05, .035], [.09, .13, .17]];
const hash = (a, b) => { const v = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453; return v - Math.floor(v); };

// pieces of one wall follow each other in the list
export function wallRuns(items) {
  const runs = [];
  for (const it of items || []) {
    if (!isWall(it)) continue;
    const q = runs.at(-1)?.at(-1);
    if (q && q.yaw === it.yaw && Math.hypot(q.x - it.x, q.z - it.z) < (q.s[0] + it.s[0]) / 2 + .1) runs.at(-1).push(it);
    else runs.push([it]);
  }
  return runs;
}

// kind 0 brick, 1 render, 2 block, 3 render with vent blocks, 4 block with vent blocks; col of the wall, fence: colour of the pickets or null
export function wallStyle(run) {
  const x = Math.round(run[0].x * 4), z = Math.round(run[0].z * 4), r = q => hash(x % 971 + q * 7.3, z % 983 + q * 3.1), pick = (a, v) => a[Math.min(a.length - 1, Math.floor(v * a.length))];
  const red = run[0].col[2] * 2 <= run[0].col[0], v = r(1);
  const kind = red ? v < .5 ? 0 : v < .68 ? 1 : v < .84 ? 3 : v < .93 ? 2 : 4 : v < .15 ? 1 : v < .4 ? 3 : v < .75 ? 2 : 4;
  return { kind, red, col: pick(kind === 0 ? BRICK : kind & 1 ? RENDER : BLOCK, r(2)), fence: r(3) < .27 ? pick(RAIL, r(4)) : null };
}

// boxes [x, y middle, z, yaw, sx, sy, sz, colour] that make the walls among these civic items. fences: gets the stretches that carry one
export function wallTrim(items, styleOf = wallStyle, fences = []) {
  const out = [];
  for (const run of wallRuns(items)) {
    const ends = [], { kind, red, col, fence } = styleOf(run), gate = red && run.length > 1 ? run[run.length >> 1] : null;
    for (const w of run) {
      const c = Math.cos(w.yaw), s = Math.sin(w.yaw), h = w.s[0] / 2, top = w.y + 2.1;
      out.push([w.x, top + .025, w.z, w.yaw, w.s[0], .05, .27, CAP], [w.x, w.y + 1.05, w.z, w.yaw, w.s[0], 2.1, .2 + .002 * kind + .00002 * (Math.floor(60 * hash(w.x % 97, w.z % 89)) + 10.5), col]);
      // local x is (cos, -sin) in the ground plane
      for (const e of [-1, 1]) {
        const x = w.x + c * h * e, z = w.z - s * h * e, near = ends.find(q => Math.hypot(q.x - x, q.z - z) < .25);
        if (near) { near.y = Math.min(near.y, w.y); near.top = Math.max(near.top, top); near.end = 0; }
        else ends.push({ x, z, y: w.y, top, end: 1, w });
      }
      if (!fence) continue;
      // open over the gate that house-gates.js may put in this piece
      const open = w === gate && w.s[0] >= 2.1 ? Math.min(1.7, w.s[0] - .66) / 2 + .33 : 0;
      for (const [a, b] of open ? [[-h, -open], [open, h]] : [[-h, h]]) {
        const l = b - a - .04, m = (a + b) / 2, x = w.x + c * m, z = w.z - s * m;
        if (l < .4) continue;
        fences.push([x, top + .05, z, w.yaw, l, fence]);
        for (const y of [.12, .42]) out.push([x, top + .05 + y, z, w.yaw, l, .022, .022, fence]);
        for (const e of [-1, 1]) out.push([x + c * e * (l / 2 - .015), top + .29, z - s * e * (l / 2 - .015), w.yaw, .03, .5, .03, fence]);
      }
    }
    let last = null;
    if (!(kind & 1)) for (const p of ends) {
      if (!p.end && last && Math.hypot(p.x - last.x, p.z - last.z) < STEP) continue;
      last = p;
      const top = p.top + .1;
      out.push([p.x, (p.y + top) / 2, p.z, p.w.yaw, PIER, top - p.y, PIER, col], [p.x, top + .03, p.z, p.w.yaw, .39, .06, .39, CAP]);
    }
  }
  return out;
}

// upright bars of the fences, the nearest stretches first: [x, y middle, z, yaw, sx, sy, sz, colour]
export function pickets(fences, px, pz) {
  const out = [];
  for (const [, [x, y, z, yaw, l, col]] of fences.map(f => [Math.hypot(f[0] - px, f[2] - pz), f]).filter(f => f[0] < PICK).sort((a, b) => a[0] - b[0])) {
    const n = Math.max(2, Math.round(l / GAP)), c = Math.cos(yaw), s = Math.sin(yaw);
    if (out.length + n - 1 > PICKS) break;
    for (let i = 1; i < n; i++) {
      const t = (i / n - .5) * (l - .03);
      out.push([x + c * t, y + .27, z - s * t, yaw, .015, .48, .015, col]);
    }
  }
  return out;
}

// the plain wall boxes of the shared civic material fold away: the pool draws them
export function wallMaterial(m) {
  m.onBeforeCompile = sh => {
    sh.vertexShader = sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
#ifdef USE_INSTANCING
if (abs(length(instanceMatrix[1].xyz) - 2.1) < .01 && abs(length(instanceMatrix[2].xyz) - .19) < .004) transformed *= 0.;
#endif`);
  };
  m.customProgramCacheKey = () => 'house-walls-2';
  return m;
}

export function createHouseWalls({ THREE }, scene) {
  let last = null, pool = null, stand = null, mesh = null, old = null, at = 0, fences = [], cell = '', bars = 0;
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0), V = new THREE.Vector3(), S = new THREE.Vector3();
  const put = (key, list) => {
    const m = new Float32Array(list.length * 16), c = new Float32Array(list.length * 3);
    list.forEach(([x, y, z, yaw, sx, sy, sz, rgb], i) => { M.compose(V.set(x, y, z), Q.setFromAxisAngle(UP, yaw), S.set(sx, sy, sz)).toArray(m, i * 16); c.set(rgb, i * 3); });
    pool.set(key, m, c, list.length);
  };
  // build the new program beside the old one and change over when it is ready, so no frame waits for it
  function dress(g, m) {
    if (old || !m?.isInstancedMesh || !g.renderer?.compile) return;
    if (!stand) {
      stand = new THREE.InstancedMesh(m.geometry, wallMaterial(m.material.clone()), 1);
      stand.instanceColor = m.instanceColor; stand.receiveShadow = m.receiveShadow;
      g.renderer.compile(stand, g.camera, g.scene); at = performance.now();
    }
    const p = g.renderer.properties?.get(stand.material).currentProgram;
    if (p?.isReady && !p.isReady() && performance.now() - at < 6000) return;
    mesh = m; old = m.material; m.material = stand.material;
  }
  return {
    // once a second from alley-life.js: the civic layer makes a new list whenever it places its items again
    sync() {
      const g = globalThis.__game, L = g?.civicProps, items = L?.items;
      if (!items) return;
      if (items !== last) {
        const next = [], walls = wallTrim(items, wallStyle, next);
        last = items; fences = next; cell = '';
        if (pool || walls.length) { pool ||= boxPool(THREE, scene); put('house-walls', walls); }
      }
      if (!pool) return;
      dress(g, L.mesh);
      const P = g.st?.pos, now = P && Math.round(P.x / 6) + ',' + Math.round(P.z / 6);
      if (!P || now === cell) return;
      cell = now;
      const list = pickets(fences, P.x, P.z);
      if (list.length || bars) put('wall-pickets', list);
      bars = list.length;
    },
    dispose() {
      if (pool) { pool.clear('house-walls'); pool.clear('wall-pickets'); pool.release(); pool = null; }
      if (mesh && mesh.material === stand?.material) mesh.material = old;
      stand?.material.dispose(); stand = null; last = null;
    },
  };
}
