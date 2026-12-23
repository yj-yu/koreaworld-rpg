// Low walls round houses, apartment blocks and schools (담장). src/civic-props.js places them as plain boxes 0.19 m thick and 2.1 m tall
//   (0.6 m of it in the ground), one box a piece of up to 4 m. Seen from the pavement each was a flat terracotta slab. This gives the same
//   boxes what a Seoul garden wall has: red brick with grey joints and a course of upright bricks on top, or blockwork on the pale ones,
//   a concrete coping (두겁) that throws rain off the face, brick piers at the ends and every few metres, and a shadow.
//   Sizes: standard brick 190 x 90 x 57 mm (so a wall of one brick is 0.19 m) and concrete block 390 x 190 x 190 mm
//   (https://ocw.snu.ac.kr/sites/default/files/NOTE/Lec10.pdf). Joint of 10 mm, coping and pier sizes, pier spacing and the shares of
//   brick and block are estimates (추정). Where a wall stands is decided in civic-props.js, not here.
//   Drawing: the bricks are drawn by the material the walls already use, copings and piers go into the street box pool: +0 draw calls,
//   12 triangles a coping, 12 a shadow box inside the wall (the wall mesh itself casts none) and 24 a pier.
import { boxPool } from './box-pool.js';
import { MASONRY } from './box-surface.js';

export const isWall = it => it.s?.[1] === 2.1 && it.s[2] === .19;
const CAP = [.4, .39, .36], PIER = .31, STEP = 2.4;

// boxes [x, y middle, z, yaw, sx, sy, sz, colour] that finish the walls among these civic items; pieces of one run follow each other
export function wallTrim(items) {
  const out = [];
  let run = [];
  const flush = () => {
    const ends = [];
    run.forEach((w, i) => {
      const c = Math.cos(w.yaw), s = Math.sin(w.yaw), h = w.s[0] / 2, top = w.y + 2.1;
      out.push([w.x, top + .025, w.z, w.yaw, w.s[0], .05, .27, CAP], [w.x, w.y + 1.03, w.z, w.yaw, w.s[0] - .02, 2.02, .14, w.col]);
      // local x is (cos, -sin) in the ground plane
      for (const e of [-1, 1]) {
        const x = w.x + c * h * e, z = w.z - s * h * e, near = ends.find(q => Math.hypot(q.x - x, q.z - z) < .25);
        if (near) { near.y = Math.min(near.y, w.y); near.top = Math.max(near.top, top); near.end = 0; }
        else ends.push({ x, z, y: w.y, top, end: 1, w });
      }
    });
    let last = null;
    for (const p of ends) {
      if (!p.end && last && Math.hypot(p.x - last.x, p.z - last.z) < STEP) continue;
      last = p;
      const top = p.top + .1;
      out.push([p.x, (p.y + top) / 2, p.z, p.w.yaw, PIER, top - p.y, PIER, p.w.col], [p.x, top + .03, p.z, p.w.yaw, .39, .06, .39, CAP]);
    }
    run = [];
  };
  for (const it of items || []) {
    if (!isWall(it)) continue;
    const q = run.at(-1);
    if (q && !(q.yaw === it.yaw && Math.hypot(q.x - it.x, q.z - it.z) < (q.s[0] + it.s[0]) / 2 + .1)) flush();
    run.push(it);
  }
  flush();
  return out;
}

// the brickwork on the shared civic material: only instances with the size of a wall take it
export function wallMaterial(m) {
  m.onBeforeCompile = sh => {
    sh.vertexShader = 'varying vec3 vHwP;\nvarying vec3 vHwN;\nvarying float vHwOn;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
vHwP = position; vHwN = normal; vHwOn = 0.;
#ifdef USE_INSTANCING
{ vec3 sz = vec3(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz), length(instanceMatrix[2].xyz));
  vHwP *= sz; vHwOn = step(abs(sz.y - 2.1), .01) * step(abs(sz.z - .19), .004); }
#endif`);
    sh.fragmentShader = 'varying vec3 vHwP;\nvarying vec3 vHwN;\nvarying float vHwOn;\n' + MASONRY + sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
{ vec2 hw = vec2(abs(vHwN.x) > .5 ? vHwP.z : vHwP.x, vHwP.y);
  vec3 hc = masonry(diffuseColor.rgb, hw, 1.91);
  // splashed and damp just above the ground (0.6 m up the box)
  hc *= mix(.68, 1., smoothstep(.58, 1., vHwP.y));
  if (vHwOn > .5) diffuseColor.rgb = hc; }`);
  };
  m.customProgramCacheKey = () => 'house-walls-1';
  return m;
}

export function createHouseWalls({ THREE }, scene) {
  let last = null, pool = null, stand = null, mesh = null, old = null, at = 0;
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0), V = new THREE.Vector3(), S = new THREE.Vector3();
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
      const walls = items === last ? null : wallTrim(items);
      if (walls) last = items;
      if (pool || walls?.length) dress(g, L.mesh);
      if (!walls || !pool && !walls.length) return;
      pool ||= boxPool(THREE, scene);
      const m = new Float32Array(walls.length * 16), c = new Float32Array(walls.length * 3);
      walls.forEach(([x, y, z, yaw, sx, sy, sz, rgb], i) => { M.compose(V.set(x, y, z), Q.setFromAxisAngle(UP, yaw), S.set(sx, sy, sz)).toArray(m, i * 16); c.set(rgb, i * 3); });
      pool.set('house-walls', m, c, walls.length);
    },
    dispose() {
      if (pool) { pool.clear('house-walls'); pool.release(); pool = null; }
      if (mesh && mesh.material === stand?.material) mesh.material = old;
      stand?.material.dispose(); stand = null; last = null;
    },
  };
}
