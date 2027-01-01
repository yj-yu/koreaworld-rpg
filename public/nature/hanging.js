// Solid fish, leaves and persimmons round the player in a drying yard, one draw. hanging-plan.js says what hangs where, hanging-shapes.js has the shape. farmland.js leaves
// the same circle out of its flat racks (scene.userData.farms.near). Loaded near a yard, let go on leaving (near.js).
import { today } from './farmland.js';
import { dried } from './drying-sheds.js';
import { MOST, REACH, around, racksNear } from './hanging-plan.js';
import { HEAD, PAINT_HEAD, PLACE, tube } from './hanging-shapes.js';

/** The places are in the attributes of the shader, so every matrix stays the unit matrix */
export function still(mesh, count) {
  for (let n = 0; n < count; n++) for (const k of [0, 5, 10, 15]) mesh.instanceMatrix.array[n * 16 + k] = 1;
  mesh.count = 0;
}

const STEP = .7; // metres to walk before the circle follows

export function createHanging(env, scene) {
  const { THREE } = env;
  const farms = scene.userData.farms;
  let day = farms.day ?? today();
  const stats = { things: 0, r: 0 };
  const U = { uHgTime: { value: 0 }, uHgDry: { value: dried(day) }, uHgFill: { value: new THREE.Color(0) } };
  let last = [1e9, 1e9, 0];

  const shape = tube();
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(shape.P, 3));
  g.setIndex(shape.I);
  const [at, is] = ['aHgAt', 'aHgIs'].map(name => {
    const a = new THREE.InstancedBufferAttribute(new Float32Array(MOST * 4), 4);
    a.usage = THREE.DynamicDrawUsage;
    g.setAttribute(name, a);
    return a;
  });
  const m = new THREE.MeshLambertMaterial({ side: THREE.DoubleSide, flatShading: true });
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, U);
    s.vertexShader = HEAD + s.vertexShader.replace('#include <begin_vertex>', PLACE);
    s.fragmentShader = PAINT_HEAD + s.fragmentShader
      .replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb = hgPaint();')
      // a card has no lit side of its own: leaves take the light from above, fruit is round
      .replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nif (vHgUv.z > 1.5 && vHgUv.z < 3.5) normal = normalize((viewMatrix * vec4(0., 1., 0., 0.)).xyz * .7 + (vHgUv.z > 2.5 ? hgBall : vec3(vHgUv.x * .4, 0., .6)));')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * uHgFill;');
  };
  m.customProgramCacheKey = () => 'hanging-1';
  const mesh = new THREE.InstancedMesh(g, m, MOST);
  still(mesh, MOST);
  mesh.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 2, 0), Math.max(...REACH) + 4);
  mesh.name = 'hanging';
  mesh.castShadow = mesh.receiveShadow = false;
  mesh.onBeforeRender = () => { U.uHgTime.value = performance.now() / 1000 % 3600; };

  function fill(px, pz) {
    const { list, r } = around(racksNear(farms.blocks, px, pz, Math.max(...REACH)), px, pz, day);
    const [ox, oz] = [Math.round(px), Math.round(pz)];
    list.forEach(([kind, x, y, z, yaw, long, a, b], n) => {
      at.array.set([x - ox, y, z - oz, kind], n * 4);
      is.array.set([long, yaw, a, b], n * 4);
    });
    mesh.count = list.length;
    at.needsUpdate = is.needsUpdate = true;
    if (list.length) mesh.boundingSphere.center.set(px - ox, list[0][2] + 1, pz - oz);
    mesh.position.set(ox, 0, oz);
    mesh.updateMatrixWorld();
    farms.near.set(px, pz, list.length ? r : 0);
    Object.assign(stats, { things: list.length, r });
    if (list.length && !mesh.parent) scene.add(mesh);
    if (!list.length) mesh.removeFromParent();
  }

  return {
    stats,
    tick(px, pz, light) {
      if (farms.day != null && day !== farms.day) {
        day = farms.day;
        U.uHgDry.value = dried(day);
        last = [1e9, 1e9, 0];
      }
      if (light) U.uHgFill.value.copy(light);
      // blocks may still be on their way, so look again now and then where nothing hangs yet
      if (Math.hypot(px - last[0], pz - last[1]) < STEP && (stats.things || last[2]++ % 4)) return;
      last = [px, pz, 1];
      fill(px, pz);
    },
    dispose() {
      farms.near.set(0, 0, 0);
      mesh.removeFromParent();
      g.dispose();
      m.dispose();
      mesh.dispose();
    },
  };
}
