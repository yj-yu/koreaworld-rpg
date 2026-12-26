// Crabs, fiddler crabs and mudskippers on the tidal flats round the player. They feed beside their burrows, and vanish into them when somebody comes near. Who stands
// still for a while sees them come out again. mud-life-plan.js has the rules, mud-life-shapes.js the shapes.
// Two instanced meshes, two draws, only on foot on a flat: MOST animals within SEEN metres and the mouths of the burrows a little further.
import { CELL, SKIPPER, WAYS, animal, around, awake, burrow, hop, live } from './mud-life-plan.js';
import { HEAD, HOLE, MOVE, animals } from './mud-life-shapes.js';
import { groundOf } from './flat-ground.js';
import { today } from './farmland.js';

const { hypot, sin, cos, round, min } = Math;
export const SEEN = 13;
export const HOLES_SEEN = 19;
export const MOST = 90;
export const HOLES = 420;

export function createMudLife(env, scene, sea, at) {
  const { THREE } = env;
  const day = today();
  const stats = { animals: 0, holes: 0, out: 0 };
  const alive = new Map(); // "i,j" -> animal
  const U = { uMlFill: { value: new THREE.Color(0) } };
  let bodies = null;
  let mouths = null;
  let lx = 1e9;
  let lz = 1e9;
  let last = 0;
  let night = 0;
  let raf = 0;
  let dead = false;

  function build() {
    const S = animals();
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(S.P, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(S.C, 3));
    g.setAttribute('aPart', new THREE.Float32BufferAttribute(S.A, 3));
    g.computeVertexNormals();
    g.setAttribute('aLife', new THREE.InstancedBufferAttribute(new Float32Array(MOST * 4), 4));
    const skin = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .38 });
    skin.onBeforeCompile = s => {
      Object.assign(s.uniforms, U);
      s.vertexShader = HEAD + s.vertexShader.replace('#include <begin_vertex>', MOVE);
      s.fragmentShader = 'uniform vec3 uMlFill;\n' + s.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * uMlFill;');
    };
    skin.customProgramCacheKey = () => 'mud-life-1';
    bodies = new THREE.InstancedMesh(g, skin, MOST);
    bodies.name = 'mud-life';
    const q = new THREE.BufferGeometry();
    q.setAttribute('position', new THREE.Float32BufferAttribute([-1, 0, -1, 1, 0, -1, 1, 0, 1, -1, 0, 1], 3));
    q.setAttribute('normal', new THREE.Float32BufferAttribute([0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0], 3));
    q.setAttribute('aMh', new THREE.InstancedBufferAttribute(new Float32Array(HOLES * 2), 2));
    q.setIndex([0, 2, 1, 0, 3, 2]);
    const mud = new THREE.MeshLambertMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -5 });
    mud.onBeforeCompile = s => {
      s.vertexShader = 'attribute vec2 aMh; varying vec2 vMh; varying vec2 vMhK;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvMh = position.xz; vMhK = aMh;');
      s.fragmentShader = HOLE + s.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\nmhPaint(diffuseColor);');
    };
    mud.customProgramCacheKey = () => 'mud-holes-1';
    mouths = new THREE.InstancedMesh(q, mud, HOLES);
    mouths.name = 'mud-holes';
    for (const m of [bodies, mouths]) {
      m.frustumCulled = false;
      m.castShadow = m.receiveShadow = false;
      m.count = 0;
    }
  }

  /** Finds the burrows round a point and who is out */
  function settle(px, pz) {
    lx = px;
    lz = pz;
    const holes = [];
    for (const [i, j, d] of around(px, pz, HOLES_SEEN)) {
      const [x, z] = [(i + .5) * CELL, (j + .5) * CELL];
      const flat = sea.flat(x, z);
      const foot = flat && at(x, z);
      if (!foot || foot.dry < .02) continue;
      const hole = burrow(i, j, groundOf(flat, x, z), flat[0]);
      if (hole) holes.push([hole, d]);
      if (holes.length >= HOLES) break;
    }
    const keep = new Set();
    for (const [hole, d] of holes) {
      if (keep.size >= MOST || d > SEEN) break;
      if (hole.luck > awake(hole.kind, day, night)) continue;
      const key = hole.i + ',' + hole.j;
      keep.add(key);
      // those further off are out already, those close by have hidden
      if (!alive.has(key)) alive.set(key, animal(hole, d > WAYS[hole.kind].flee * 1.6));
    }
    for (const key of alive.keys()) if (!keep.has(key)) alive.delete(key);
    stats.holes = holes.length;
    stats.animals = alive.size;
    if (!holes.length) {
      hide();
      return;
    }
    if (!bodies) build();
    const y = env.H(px, pz);
    const look = mouths.geometry.attributes.aMh;
    holes.forEach(([hole, d], k) => {
      const w = (hole.kind === SKIPPER ? .2 : .13) * hole.size;
      const c = cos(hole.turn) * w;
      const s = sin(hole.turn) * w;
      mouths.instanceMatrix.array.set([c, 0, -s, 0, 0, 1, 0, 0, s, 0, c, 0, hole.x - round(px), .008, hole.z - round(pz), 1], k * 16);
      look.array.set([hole.luck, min(1, (HOLES_SEEN - d) / 5)], k * 2);
    });
    mouths.count = holes.length;
    mouths.instanceMatrix.needsUpdate = look.needsUpdate = true;
    for (const m of [bodies, mouths]) {
      m.position.set(round(px), y, round(pz));
      m.updateMatrixWorld();
    }
    if (!mouths.parent) scene.add(mouths);
  }

  function frame(now) {
    raf = 0;
    if (dead || !alive.size || !bodies) return;
    const dt = min(.1, (now - last) / 1000 || 0);
    last = now;
    const { pos } = globalThis.__game.st;
    const v = globalThis.__game.velVec;
    const fast = v ? hypot(v.x, v.z) : 0;
    const life = bodies.geometry.attributes.aLife;
    let n = 0;
    for (const b of alive.values()) {
      live(b, dt, pos.x, pos.z, fast, Math.random);
      if (b.up <= 0) continue;
      const { kind, size, luck } = b.hole;
      const s = WAYS[kind].size * size;
      const [c, e] = [cos(b.yaw) * s, sin(b.yaw) * s];
      const y = kind === SKIPPER && b.state === 'flee' ? hop(b.jump) * .07 : 0;
      bodies.instanceMatrix.array.set([c, 0, -e, 0, 0, s, 0, 0, e, 0, c, 0, b.x - bodies.position.x, y, b.z - bodies.position.z, 1], n * 16);
      life.array.set([kind, b.step / s, luck > .5 ? b.wave : -1, b.up], n * 4);
      n++;
    }
    bodies.count = stats.out = n;
    bodies.instanceMatrix.needsUpdate = life.needsUpdate = true;
    if (n && !bodies.parent) scene.add(bodies);
    if (!n) bodies.removeFromParent();
    raf = requestAnimationFrame(frame);
  }
  function hide() {
    bodies?.removeFromParent();
    mouths?.removeFromParent();
    alive.clear();
    stats.animals = stats.holes = stats.out = 0;
  }

  return {
    stats,
    alive,
    /** on: the player is on foot on a flat. light: fill of the hour, glow: 0 day to 1 night */
    tick(px, pz, on, light, glow) {
      if (light) U.uMlFill.value.copy(light);
      night = glow || 0;
      if (!on) {
        if (stats.holes) hide();
        lx = 1e9;
        return;
      }
      if (hypot(px - lx, pz - lz) > 2.5) settle(px, pz);
      if (alive.size && !raf) {
        last = performance.now();
        raf = requestAnimationFrame(frame);
      }
    },
    dispose() {
      dead = true;
      cancelAnimationFrame(raf);
      hide();
      for (const m of [bodies, mouths]) {
        if (!m) continue;
        m.geometry.dispose();
        m.material.dispose();
        m.dispose();
      }
    },
  };
}
