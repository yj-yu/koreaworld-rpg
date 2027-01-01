// People at work in the drying yards round the player, one draw: yard-crew-plan.js says who stands where and when, yard-crew-shapes.js has the shapes and the shader moves
// them. The script looks twice a second and has no loop. Loaded near a yard, let go on leaving (near.js).
import { today } from './farmland.js';
import { still } from './hanging.js';
import { FIGURES, PUSHER, SEEN, choose, near, teamsOf } from './yard-crew-plan.js';
import { HEAD, PLACE, WALK, figures } from './yard-crew-shapes.js';

// winter coats, and pollack, saury, leaves, persimmons, linear light
const COATS = [[.03, .035, .05], [.30, .03, .03], [.03, .10, .24], [.30, .05, .16], [.34, .22, .04], [.10, .11, .09], [.12, .05, .20], [.05, .16, .12]];
const LOADS = [[.31, .27, .20], [.17, .17, .15], [.16, .17, .05], [.60, .17, .02]];

export function createYardCrew(env, scene) {
  const { THREE } = env;
  const farms = scene.userData.farms;
  let day = farms.day ?? today();
  const stats = { teams: 0, people: 0 };
  const U = { uYcTime: { value: 0 }, uYcFill: { value: new THREE.Color(0) } };
  const known = new Map(); // block of farmland.js -> its teams
  let shown = new Map();
  let drawn = '';
  let last = null;
  let mesh = null;
  const own = {};

  function build() {
    const shape = figures();
    const g = new THREE.BufferGeometry();
    for (const [name, list, size] of [['position', shape.P, 3], ['aYcCol', shape.C, 3], ['aYc', shape.K, 4]]) g.setAttribute(name, new THREE.Float32BufferAttribute(list, size));
    for (const [name, size] of [['aYcAt', 4], ['aYcIs', 4], ['aYcCoat', 3], ['aYcLoad', 3]]) {
      own[name] = new THREE.InstancedBufferAttribute(new Float32Array(FIGURES * size), size);
      g.setAttribute(name, own[name]);
    }
    const m = new THREE.MeshLambertMaterial({ side: THREE.DoubleSide, flatShading: true });
    m.onBeforeCompile = s => {
      Object.assign(s.uniforms, U);
      s.vertexShader = HEAD + WALK + s.vertexShader.replace('#include <begin_vertex>', PLACE);
      s.fragmentShader = 'varying vec3 vYcCol; uniform vec3 uYcFill;\n' + s.fragmentShader
        .replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb = vYcCol;')
        .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * uYcFill;');
    };
    m.customProgramCacheKey = () => 'yard-crew-1';
    mesh = new THREE.InstancedMesh(g, m, FIGURES);
    still(mesh, FIGURES);
    mesh.boundingSphere = new THREE.Sphere(new THREE.Vector3(), SEEN + 30);
    mesh.name = 'yard-crew';
    mesh.castShadow = mesh.receiveShadow = false;
    mesh.onBeforeRender = () => { U.uYcTime.value = performance.now() / 1000 % 3600; };
  }

  function draw(px, pz) {
    const list = [...shown.values()].flatMap(t => t.figures);
    stats.teams = shown.size;
    stats.people = list.filter(f => f.kind <= PUSHER).length;
    const sign = [...shown.keys()].join();
    if (sign === drawn) return;
    drawn = sign;
    if (!list.length) {
      mesh?.removeFromParent();
      return;
    }
    if (!mesh) build();
    const [ox, oz] = [Math.round(px), Math.round(pz)];
    list.forEach((f, n) => {
      own.aYcAt.array.set([f.x - ox, env.H(f.x, f.z), f.z - oz, f.kind], n * 4);
      own.aYcIs.array.set([f.yaw, f.seed, f.walk, f.rise], n * 4);
      own.aYcCoat.array.set(COATS[Math.floor(f.seed * 997) % COATS.length], n * 3);
      own.aYcLoad.array.set(LOADS[f.load], n * 3);
    });
    for (const a of Object.values(own)) a.needsUpdate = true;
    mesh.count = list.length;
    mesh.boundingSphere.center.y = env.H(px, pz);
    mesh.position.set(ox, 0, oz);
    mesh.updateMatrixWorld();
    if (!mesh.parent) scene.add(mesh);
  }

  return {
    stats,
    tick(px, pz, light) {
      if (farms.day != null && day !== farms.day) {
        day = farms.day;
        known.clear();
        shown.clear();
        last = drawn = null;
      }
      const game = globalThis.__game;
      if (light) U.uYcFill.value.copy(light);
      const teams = [];
      for (const block of farms.blocks.values()) {
        if ((block?.farm !== 'racks' && block?.farm !== 'sheds') || !near(block, px, pz)) continue;
        if (!known.has(block)) known.set(block, teamsOf(block));
        teams.push(...known.get(block));
      }
      if (known.size > 80) known.clear();
      const fresh = !last || !shown.size || Math.hypot(px - last[0], pz - last[1]) > 200;
      last = [px, pz];
      shown = choose(/storm|rain/.test(game.weather?.mode || '') ? [] : teams, shown, px, pz, day, game.hour ?? 12, fresh);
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
