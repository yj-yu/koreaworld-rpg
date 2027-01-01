// Cranes and geese on the harvested paddies round the player: families and flocks that walk a few steps and peck, look up, and take off together when somebody
// comes too near. One instanced mesh, one draw, MOST birds. winter-birds-plan.js has the rules, field-bird-shape.js the bodies.
import { AWAY_S, GOOSE, cellsRound, flight, graze, groupAt, wary } from './winter-birds-plan.js';
import { HEAD, PLACE, palette, shapes } from './field-bird-shape.js';

const { hypot, atan2, sin, cos, round } = Math;
export const MOST = 80;
export const SEEN = 230;
const PADDY = 11; // farmland of the land cover map
const BACK_MS = 24e4; // a startled group stays away for four minutes

export function createFieldBirds(env, scene, stats = { birds: 0, groups: 0, flying: 0 }) {
  const { THREE } = env;
  const groups = new Map(); // "i,j" -> group with y, and since: when it was startled
  // A departed flock no longer needs a model or a frame callback. Remember
  // only the earliest time that its cell may be occupied again.
  const returns = new Map();
  const ground = new Map(); // "i,j" -> height where a group can stand
  const fill = { value: new THREE.Color(0) };
  let mesh = null;
  let raf = 0;
  let dead = false;
  let lx = 1e9;
  let lz = 1e9;
  let looked = 0;
  let now = null; // { site, centre, day, share }

  function build() {
    const S = shapes();
    const g = new THREE.BufferGeometry();
    const put = (name, list) => g.setAttribute(name, new THREE.Float32BufferAttribute(list, 3));
    put('position', S.crane.stand);
    put('aCraneFeed', S.crane.feed);
    put('aCraneFly', S.crane.fly);
    put('aGoose', S.goose.stand);
    put('aGooseFeed', S.goose.feed);
    put('aGooseFly', S.goose.fly);
    g.setAttribute('aZone', new THREE.Float32BufferAttribute(S.zone.flatMap((z, k) => [z, S.beat[k]]), 2));
    g.setAttribute('aLife', new THREE.InstancedBufferAttribute(new Float32Array(MOST * 4), 4));
    // flat shading takes the light from the drawn faces, so no normals have to be kept for six poses
    const m = new THREE.MeshLambertMaterial({ side: THREE.DoubleSide, flatShading: true });
    m.onBeforeCompile = s => {
      s.uniforms.uFbPal = { value: palette() };
      s.uniforms.uFbFill = fill;
      s.vertexShader = HEAD + s.vertexShader.replace('#include <begin_vertex>', PLACE);
      s.fragmentShader = 'varying vec3 vFbCol; uniform vec3 uFbFill;\n' + s.fragmentShader
        .replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb = vFbCol;')
        .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * uFbFill;');
    };
    m.customProgramCacheKey = () => 'field-birds-1';
    mesh = new THREE.InstancedMesh(g, m, MOST);
    mesh.name = 'field-birds';
    mesh.frustumCulled = false;
    mesh.castShadow = mesh.receiveShadow = false;
  }

  /** Whether a group can stand there: on a paddy, clear of roads, water and buildings */
  function stands(g) {
    const key = g.i + ',' + g.j;
    if (ground.has(key)) return ground.get(key);
    // a no is not kept: the ground may only not have arrived yet
    if (!g.birds.every(b => env.cover(b.x, b.z) === PADDY) || !env.free(g.x, g.z, g.kind === GOOSE ? 9 : 5)) return null;
    const y = env.H(g.x, g.z);
    if (!Number.isFinite(y)) return null;
    if (ground.size > 900) ground.clear();
    ground.set(key, y);
    return y;
  }

  function settle(px, pz) {
    lx = px;
    lz = pz;
    looked = performance.now();
    for (const [key, back] of returns) if (looked >= back) returns.delete(key);
    const keep = new Set();
    let n = 0;
    for (const [i, j] of cellsRound(px, pz, SEEN)) {
      const key = i + ',' + j;
      if (returns.has(key)) continue;
      let g = groups.get(key);
      if (!g) {
        const plan = groupAt(i, j, now.site, now.centre, now.day, now.share);
        if (!plan || n + plan.birds.length > MOST) continue;
        // nobody lands at the feet of a walker
        if (hypot(plan.x - px, plan.z - pz) < wary(plan.kind) * 1.25) continue;
        const y = stands(plan);
        if (y === null) continue;
        g = { ...plan, y, since: null, from: null };
        groups.set(key, g);
      }
      keep.add(key);
      n += g.birds.length;
    }
    for (const [key, g] of groups) if (!keep.has(key) && g.since === null) groups.delete(key);
    stats.groups = groups.size;
  }

  function frame(ms) {
    raf = 0;
    if (dead || !now) return;
    const { pos, mode } = globalThis.__game.st;
    if (!mesh) build();
    const [ox, oz] = [round(pos.x), round(pos.z)];
    const at = mesh.instanceMatrix.array;
    const life = mesh.geometry.attributes.aLife;
    const t = ms / 1000;
    let n = 0;
    let flying = 0;
    for (const [key, g] of groups) {
      const d = hypot(g.x - pos.x, g.z - pos.z);
      // from a car one gets nearer than on foot
      if (g.since === null && d < wary(g.kind) * (mode === 'walk' ? 1 : .6)) {
        g.since = ms;
        g.from = atan2(g.x - pos.x, g.z - pos.z);
      }
      const out = g.since !== null ? (ms - g.since) / 1000 : 0;
      if (out >= AWAY_S) {
        groups.delete(key);
        if (ms < g.since + BACK_MS) returns.set(key, g.since + BACK_MS);
        continue;
      }
      for (const b of g.birds) {
        if (n >= MOST) break;
        const w = graze(b.seed, t);
        const f = g.since !== null ? flight(b.seed, out) : null;
        const yaw = f?.open ? g.from + (b.seed - .5) * .5 : w.yaw;
        const s = (b.young ? .88 : 1) * (g.kind === 0 ? 1 : g.kind === GOOSE ? 1 : 1.25) * (f ? 1 - f.gone : 1);
        const x = b.x + w.dx + (f ? sin(yaw) * f.along : 0);
        const z = b.z + w.dz + (f ? cos(yaw) * f.along : 0);
        // Instance matrices start as identity. The remaining zeroes and
        // homogeneous component never change between poses.
        const c = cos(yaw) * s, e = sin(yaw) * s, k = n * 16;
        at[k] = at[k + 10] = c;
        at[k + 2] = -e; at[k + 5] = s; at[k + 8] = e;
        at[k + 12] = x - ox; at[k + 13] = g.y + (f?.up || 0); at[k + 14] = z - oz;
        life.setXYZW(n, g.kind, f ? w.feed * (1 - f.open) : w.feed, f?.open || 0,
          f ? t * (g.kind === GOOSE ? 4.2 : 2.6) + b.seed : w.steps * 1.6);
        n++;
        if (f) flying++;
      }
    }
    stats.groups = groups.size;
    stats.birds = n;
    stats.flying = flying;
    mesh.count = n;
    mesh.position.set(ox, 0, oz);
    mesh.updateMatrixWorld();
    mesh.instanceMatrix.needsUpdate = life.needsUpdate = true;
    if (n && !mesh.parent) scene.add(mesh);
    if (!n) mesh.removeFromParent();
    if (groups.size) raf = requestAnimationFrame(frame);
  }
  function hide() {
    if (raf) { cancelAnimationFrame(raf); raf = 0; }
    now = null;
    groups.clear();
    returns.clear();
    ground.clear();
    mesh?.removeFromParent();
    lx = 1e9;
    stats.birds = stats.groups = stats.flying = 0;
  }

  return {
    stats,
    groups,
    /** place: { site, centre, day, share } while birds feed there, or null */
    tick(px, pz, place, light) {
      if (light) fill.value.copy(light);
      if (!place) {
        if (now) hide();
        return;
      }
      if (now?.site !== place.site || now.day !== place.day) hide();
      now = place;
      if (hypot(px - lx, pz - lz) > 14 || performance.now() - looked > 5000) settle(px, pz);
      if (groups.size && !raf) raf = requestAnimationFrame(frame);
    },
    dispose() {
      dead = true;
      hide();
      mesh?.geometry.dispose();
      mesh?.material.dispose();
      mesh?.dispose();
    },
  };
}
