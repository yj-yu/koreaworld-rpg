// Crabs, fiddler crabs and mudskippers on the tidal flats round the player. They feed beside their burrows, and vanish into them when somebody comes near. Who stands
// still for a while sees them come out again. mud-life-plan.js has the rules, mud-life-shapes.js the shapes.
// Two instanced meshes, two draws, only on foot on a flat: MOST animals within SEEN metres and the mouths of the burrows a little further.
import { CELL, SKIPPER, WAYS, animal, around, awake, burrow, hop, live, possible, wetMargin } from './mud-life-plan.js';
import { HEAD, HOLE, MOVE, animals } from './mud-life-shapes.js';
import { groundOf } from './flat-ground.js';
import { today } from './farmland.js';
import { gameDay } from '../lib/game-day.js';

const { hypot, sin, cos, round, min } = Math;
export const SEEN = 13;
export const HOLES_SEEN = 19;
export const MOST = 90;
export const HOLES = 420;
// Even the densest mud cannot contain the cells rejected here. Skip
// sorting and sampling them without changing which burrows are nearest.
const candidate = (i, j) => possible(i, j, 1, 0);

export function createMudLife(env, scene, sea, at) {
  const { THREE } = env;
  let date, day, map;
  // The nearest wet and dry heights bound the interval where the same
  // burrows stay visible. Track activity boundaries per species as well.
  let wetTop = -Infinity, dryBottom = Infinity;
  const active = new Float64Array(WAYS.length);
  const hidden = new Float64Array(WAYS.length);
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
    map = sea.stats.maps;
    wetTop = -Infinity;
    dryBottom = Infinity;
    const { share, range } = sea.stats.tide;
    const holes = [];
    for (const [i, j, d] of around(px, pz, HOLES_SEEN, candidate)) {
      const [x, z] = [(i + .5) * CELL, (j + .5) * CELL];
      const flat = sea.flat(x, z);
      if (!flat || flat[3] < .5 || !possible(i, j, flat[1], flat[0])) continue;
      const ground = groundOf(flat, x, z);
      const hole = burrow(i, j, ground, flat[0]);
      if (!hole) continue;
      if ((ground.up - share) * range < .02) {
        wetTop = Math.max(wetTop, ground.up);
        continue;
      }
      if (!at(x, z, flat, ground)) continue;
      dryBottom = min(dryBottom, ground.up);
      holes.push([hole, d]);
      if (holes.length >= HOLES) break;
    }
    active.fill(-Infinity);
    hidden.fill(Infinity);
    const keep = new Set();
    for (const [hole, d] of holes) {
      if (keep.size >= MOST || d > SEEN) break;
      if (hole.luck > awake(hole.kind, day, night)) {
        hidden[hole.kind] = min(hidden[hole.kind], hole.luck);
        continue;
      }
      active[hole.kind] = Math.max(active[hole.kind], hole.luck);
      const key = hole.i + ',' + hole.j;
      keep.add(key);
      // those further off are out already, those close by have hidden
      const resident = alive.get(key);
      if (resident?.hole.kind === hole.kind) resident.hole = hole;
      else {
        const dry = (hole.up - share) * range;
        const safe = dry > wetMargin(hole) + .035;
        const b = animal(hole, safe && d > WAYS[hole.kind].flee * 1.6);
        b.sheltered = !safe;
        alive.set(key, b);
      }
    }
    for (const key of alive.keys()) if (!keep.has(key)) alive.delete(key);
    stats.holes = holes.length;
    stats.animals = alive.size;
    if (!holes.length) {
      hide();
      return;
    }
    if (!alive.size) {
      bodies?.removeFromParent();
      stats.out = 0;
    }
    if (!bodies) build();
    const y = env.H(px, pz);
    const look = mouths.geometry.attributes.aMh;
    holes.forEach(([hole, d], k) => {
      const w = (hole.kind === SKIPPER ? .2 : .13) * hole.size;
      const c = cos(hole.turn) * w;
      const s = sin(hole.turn) * w;
      const m = mouths.instanceMatrix.array, o = k * 16;
      m[o] = m[o + 10] = c;
      m[o + 2] = -s; m[o + 8] = s;
      m[o + 12] = hole.x - round(px); m[o + 13] = .008; m[o + 14] = hole.z - round(pz);
      look.setXY(k, hole.luck, min(1, (HOLES_SEEN - d) / 5));
    });
    mouths.count = holes.length;
    mouths.instanceMatrix.needsUpdate = look.needsUpdate = true;
    for (const m of [bodies, mouths]) {
      m.position.set(round(px), y, round(pz));
      m.updateMatrixWorld();
    }
    if (!mouths.parent) scene.add(mouths);
  }

  function changed() {
    const key = gameDay();
    if (key !== date) {
      date = key;
      day = today(Date.parse(key));
      return true;
    }
    if (map !== sea.stats.maps) return true;
    const { share, range } = sea.stats.tide;
    if ((wetTop - share) * range >= .02 || (dryBottom - share) * range < .02) return true;
    for (let k = 0; k < WAYS.length; k++) {
      const limit = awake(k, day, night);
      if (limit < active[k] || limit >= hidden[k]) return true;
    }
    return false;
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
    const { share, range } = sea.stats.tide;
    const m = bodies.instanceMatrix.array;
    let n = 0;
    for (const b of alive.values()) {
      live(b, dt, pos.x, pos.z, fast, Math.random, (b.hole.up - share) * range);
      if (b.up <= 0) continue;
      const { kind, size, luck } = b.hole;
      const s = WAYS[kind].size * size;
      const c = cos(b.yaw) * s, e = sin(b.yaw) * s;
      const y = kind === SKIPPER && b.state === 'flee' ? hop(b.jump) * .07 : 0;
      // Pitch the head down around the belly. Fill the instance in place
      // and reset the pitch when another animal takes this slot.
      const pitch = .15 * b.dip;
      const a = pitch ? cos(pitch) : 1, t = pitch ? sin(pitch) : 0;
      const o = n * 16;
      m[o] = c; m[o + 1] = 0; m[o + 2] = -e;
      m[o + 4] = e * t; m[o + 5] = s * a; m[o + 6] = c * t;
      m[o + 8] = e * a; m[o + 9] = -s * t; m[o + 10] = c * a;
      m[o + 12] = b.x - bodies.position.x;
      m[o + 13] = y;
      m[o + 14] = b.z - bodies.position.z;
      life.setXYZW(n, kind, b.step / s, luck > .5 ? b.wave : -1, b.up);
      n++;
    }
    bodies.count = stats.out = n;
    bodies.instanceMatrix.needsUpdate = life.needsUpdate = true;
    if (n && !bodies.parent) scene.add(bodies);
    if (!n) bodies.removeFromParent();
    raf = requestAnimationFrame(frame);
  }
  function hide() {
    if (raf) { cancelAnimationFrame(raf); raf = 0; }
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
      if (dead) return;
      if (light) U.uMlFill.value.copy(light);
      night = glow || 0;
      if (!on) {
        if (stats.holes) hide();
        lx = 1e9;
        return;
      }
      if (changed() || hypot(px - lx, pz - lz) > 2.5) settle(px, pz);
      if (alive.size && !raf) {
        last = performance.now();
        raf = requestAnimationFrame(frame);
      }
    },
    dispose() {
      dead = true;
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
