// Boats at work on the sea farms round the player: the oyster raft with its tender, the laver boat under the net, the abalone boat with its crane.
// work-boats-plan.js knows who works where and when, work-boats-shapes.js has the boats. One instanced mesh, one draw, MOST boats. The shader moves the men, the winch
// and the swell. The script only looks twice a second, when public/nature/index.js calls, and has no loop of its own. Loaded once a farm is near.
import { boatAt, corners, lamps } from './work-boats-plan.js';
import { HEAD, PLACE, boats } from './work-boats-shapes.js';
import { fieldHour } from './tidal-flats.js';

const { hypot, round, cos, sin } = Math;
export const MOST = 8;
export const SEEN = 1500;
const SEA = 3; // of the land cover
const POP = 420; // metres: nearer than this a boat neither comes nor goes before the eyes of the player

/** Boats to show, nearest first. wanted: from the plan, shown: Map of those that are there, by the name of the farm */
export function choose(wanted, shown, px, pz) {
  const out = new Map();
  const near = b => hypot(b.x - px, b.z - pz);
  for (const [key, b] of shown) if (near(b) < POP) out.set(key, wanted.get(key)?.turn === b.turn ? wanted.get(key) : b);
  const rest = [...wanted].filter(([key, b]) => !out.has(key) && near(b) < SEEN && near(b) >= (shown.size || out.size ? POP : 0));
  for (const [key, b] of rest.sort((a, b) => near(a[1]) - near(b[1]))) if (out.size < MOST) out.set(key, b);
  return out;
}

export function createWorkBoats(env, scene, farms) {
  const { THREE } = env;
  let previousDay;
  const stats = { boats: 0, kinds: '' };
  const U = { uWbTime: { value: 0 }, uWbNight: { value: 0 }, uWbFill: { value: new THREE.Color(0) } };
  let mesh = null;
  let shown = new Map();
  let lx = 1e9;
  let lz = 1e9;

  /** Afloat with all four corners. A farm may reach nearer to the shore than a boat can */
  const afloat = b => corners(b).every(([x, z]) => env.cover(x, z) === SEA);

  function build() {
    const { P, C, K } = boats();
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
    g.setAttribute('aWbCol', new THREE.Float32BufferAttribute(C, 3));
    g.setAttribute('aWb', new THREE.Float32BufferAttribute(K, 4));
    g.setAttribute('aWbLife', new THREE.InstancedBufferAttribute(new Float32Array(MOST * 2), 2));
    const m = new THREE.MeshLambertMaterial({ side: THREE.DoubleSide, flatShading: true });
    m.onBeforeCompile = s => {
      Object.assign(s.uniforms, U);
      s.vertexShader = HEAD + s.vertexShader.replace('#include <begin_vertex>', PLACE);
      s.fragmentShader = 'varying vec3 vWbCol; varying float vWbLamp; uniform vec3 uWbFill; uniform float uWbNight;\n' + s.fragmentShader
        .replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb = vWbCol;')
        // they start in the dark, under lamps that light the whole deck
        .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * (uWbFill + vec3(.62, .60, .52) * uWbNight) + vec3(1.6, 1.5, 1.3) * vWbLamp * uWbNight;');
    };
    m.customProgramCacheKey = () => 'work-boats-1';
    mesh = new THREE.InstancedMesh(g, m, MOST);
    mesh.name = 'work-boats';
    mesh.castShadow = mesh.receiveShadow = false;
    mesh.boundingSphere = new THREE.Sphere(new THREE.Vector3(), SEEN + 100);
    mesh.onBeforeRender = () => { U.uWbTime.value = performance.now() / 1000 % 3600; };
  }
  function draw(px, pz) {
    stats.boats = shown.size;
    stats.kinds = [...shown.values()].map(b => b.kind).join('');
    if (!shown.size) {
      mesh?.removeFromParent();
      return;
    }
    if (!mesh) build();
    const [ox, oz] = [round(px), round(pz)];
    const life = mesh.geometry.attributes.aWbLife;
    let n = 0;
    for (const b of shown.values()) {
      const [c, s] = [cos(b.yaw), sin(b.yaw)];
      mesh.instanceMatrix.array.set([c, 0, -s, 0, 0, 1, 0, 0, s, 0, c, 0, b.x - ox, 0, b.z - oz, 1], n * 16);
      life.array.set([b.kind, b.seed], n * 2);
      n++;
    }
    mesh.count = n;
    mesh.instanceMatrix.needsUpdate = life.needsUpdate = true;
    mesh.position.set(ox, farms.level, oz);
    mesh.updateMatrixWorld();
    if (!mesh.parent) scene.add(mesh);
  }

  return {
    stats,
    /** fill light of the hour, glow: 0 day to 1 night */
    tick(px, pz, light, glow) {
      const game = globalThis.__game;
      if (light) U.uWbFill.value.copy(light);
      U.uWbNight.value = lamps(glow || 0);
      const { dayNumber: day, season } = farms;
      // A nearby boat normally waits until out of sight before leaving.
      // Across a date change its old shift or fishing season can be over.
      if (previousDay !== day) {
        shown.clear();
        previousDay = day;
      }
      const wanted = new Map();
      // nobody goes out in a storm
      if (game.weather?.mode === 'storm') {
        shown.clear();
      } else {
        const hour = fieldHour(game) ?? 12;
        for (const [i, j, farm, pieces] of farms.farms()) {
          const b = boatAt(i, j, farm, pieces, season, day, hour);
          if (b && afloat(b)) wanted.set(i + ',' + j, b);
        }
      }
      // Keep the close-up grace period only on a farm still in the mesh.
      for (const [key, boat] of shown) {
        if (!farms.hasFarm(key) || (wanted.get(key)?.turn !== boat.turn && !afloat(boat))) shown.delete(key);
      }
      if (!wanted.size && !shown.size && !mesh?.parent) return;
      // after a jump everything may change at once
      if (hypot(px - lx, pz - lz) > 300) shown = new Map();
      lx = px;
      lz = pz;
      shown = choose(wanted, shown, px, pz);
      draw(px, pz);
    },
    dispose() {
      if (!mesh) return;
      mesh.removeFromParent();
      mesh.geometry.dispose();
      mesh.material.dispose();
      mesh.dispose();
      mesh = null;
    },
  };
}
