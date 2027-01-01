// The far flocks of winter: teal over their lake and lines of geese or cranes at dusk and dawn. One draw each, only while they are there, moved by the shader
// alone (bird-flock-shader.js). winter-birds-plan.js says who flies when.
// ESTIMATED: one drawn bird stands for up to seventy real ones, and it is never drawn smaller than two pixels, or the flock would vanish from afar.
import { HEAD, LINE, PLACE, flock } from './bird-flock-shader.js';

const { min, round, tan, PI, hypot } = Math;
export const MOST = 5000;
export const LINES = 10;

/** How many teal are drawn for so many thousands counted */
export const drawn = (thousands, share, low) => round(MOST * min(1, thousands / 100) * share * (low ? .5 : 1));

export function createBirdFlocks(env, scene) {
  const { THREE } = env;
  let shape = null;
  const parts = {}; // teal, lines

  function build(mode) {
    shape ||= flock(MOST);
    const g = new THREE.BufferGeometry();
    const n = mode ? LINES * LINE : MOST;
    g.setAttribute('position', new THREE.BufferAttribute(shape.position.subarray(0, n * 12), 3));
    g.setAttribute('aBird', new THREE.BufferAttribute(shape.bird.subarray(0, n * 16), 4, true));
    g.setAttribute('aSlot', new THREE.BufferAttribute(shape.slot.subarray(0, n * 4), 1));
    g.setIndex(new THREE.BufferAttribute(shape.index.subarray(0, n * 6), 1));
    const U = {
      uMode: { value: mode }, uTime: { value: 0 }, uFly: { value: 0 }, uPixel: { value: .001 }, uSpan: { value: mode ? 1.6 : .62 }, uLines: { value: LINES },
      uGo: { value: new THREE.Vector3() }, uFrom: { value: new Float32Array(4) }, uTo: { value: new Float32Array(4) },
    };
    const m = new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide });
    m.onBeforeCompile = s => {
      Object.assign(s.uniforms, U);
      s.vertexShader = HEAD + s.vertexShader.replace('#include <begin_vertex>', PLACE);
    };
    m.customProgramCacheKey = () => 'bird-flocks-1';
    const mesh = new THREE.Mesh(g, m);
    mesh.name = mode ? 'bird-lines' : 'teal-flock';
    mesh.frustumCulled = false;
    mesh.castShadow = mesh.receiveShadow = false;
    mesh.onBeforeRender = (renderer, _, camera) => {
      U.uTime.value = performance.now() / 1000 % 36000;
      const high = renderer.domElement?.height || 900;
      if (camera.isPerspectiveCamera) U.uPixel.value = 2.1 * 2 * tan(camera.fov * PI / 360) / high;
    };
    return { mesh, U };
  }
  function show(name, mode, count, set) {
    if (!count) {
      parts[name]?.mesh.removeFromParent();
      return;
    }
    const p = (parts[name] ||= build(mode));
    p.mesh.geometry.setDrawRange(0, count * 6);
    set(p.U, p.mesh.material);
    if (!p.mesh.parent) scene.add(p.mesh);
  }
  // birds against the sky are dark, and darker still at night
  const shade = (m, dim) => m.color.setRGB(.052 * dim, .046 * dim, .04 * dim);

  return {
    /** lake: { x, y, z, r }, away: point the flock leaves for, fly and gone from the plan, dim: 1 day to .2 night */
    teal(count, lake, away, plan, dim) {
      show('teal', 0, count, (U, m) => {
        const { fly, gone } = plan;
        const d = hypot(away.x - lake.x, away.z - lake.z) || 1;
        // about six kilometres on, over the fields and lower
        const far = 6000 * gone * gone;
        U.uGo.value.set((away.x - lake.x) / d * far, -30 * gone, (away.z - lake.z) / d * far);
        U.uFrom.value.set([lake.x, lake.y, lake.z, lake.r]);
        U.uFly.value = fly;
        shade(m, dim);
      });
    },
    /** Birds in lines of LINE from one place to the other */
    lines(count, from, to, span, dim) {
      show('lines', 1, count * LINE, (U, m) => {
        U.uFrom.value.set([from.x, from.y, from.z, 0]);
        U.uTo.value.set([to.x, to.y, to.z, 0]);
        U.uSpan.value = span;
        U.uLines.value = count;
        shade(m, dim);
      });
    },
    dispose() {
      for (const { mesh } of Object.values(parts)) {
        mesh.removeFromParent();
        mesh.geometry.dispose();
        mesh.material.dispose();
      }
    },
  };
}
