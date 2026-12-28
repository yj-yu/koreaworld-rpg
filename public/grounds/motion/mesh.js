// The one mesh of all that moves: its corners are written when other machines are drawn, or one is seen closer, and stand still in between. Two uniforms a frame.
import { HIGH, LONG, WIDE, writeTable } from './table.js';
import { motionMaterial, motionUniforms } from './shader.js';

export const MOST = 24000; // corners: 8,000 triangles
const FLOAT = 1015; // THREE.FloatType, which the game does not ship by name
const { hypot, max, min, round } = Math;

/** clock(): seconds of the world, the same for everybody */
export function createMesh(THREE, scene, clock) {
  let mesh = null;
  let table = null;
  let uniforms = null;
  let zero = 0;
  let shown = [];
  const origin = [0, 0];

  function build() {
    const g = new THREE.BufferGeometry();
    const add = (name, array, size, whole) => {
      const a = new THREE.BufferAttribute(array, size, whole);
      a.usage = THREE.DynamicDrawUsage;
      g.setAttribute(name, a);
    };
    add('position', new Float32Array(MOST * 3), 3, false);
    add('normal', new Int8Array(MOST * 4), 4, true);
    add('color', new Uint8Array(MOST * 4), 4, true);
    add('aGmPart', new Float32Array(MOST * 2), 2, false);
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1);
    table = new THREE.DataTexture(new Float32Array(WIDE * HIGH * 4), WIDE, HIGH, THREE.RGBAFormat, FLOAT);
    table.minFilter = table.magFilter = THREE.NearestFilter;
    uniforms = motionUniforms(table);
    mesh = new THREE.Mesh(g, motionMaterial(THREE, uniforms));
    mesh.name = 'grounds-motion';
    mesh.castShadow = false;
    mesh.receiveShadow = true;
    mesh.raycast = () => {};
    mesh.onBeforeRender = () => { uniforms.uGmNow.value = clock() - zero; };
  }

  function corners(list) {
    const { position, normal, color, aGmPart } = mesh.geometry.attributes;
    let n = 0;
    let row = 0;
    for (const { plan, near } of list) {
      for (const part of plan.parts) {
        for (const s of near ? [part.far, part.near] : [part.far]) {
          position.array.set(s.p, n * 3);
          normal.array.set(s.v, n * 4);
          color.array.set(s.c, n * 4);
          for (let i = 0; i < s.n; i++) {
            aGmPart.array[(n + i) * 2] = row;
            aGmPart.array[(n + i) * 2 + 1] = s.glow[i];
          }
          n += s.n;
        }
        row++;
      }
    }
    for (const a of [position, normal, color, aGmPart]) {
      a.clearUpdateRanges();
      a.addUpdateRange(0, n * a.itemSize);
      a.needsUpdate = true;
    }
    mesh.geometry.setDrawRange(0, n);
    return { corners: n, parts: row };
  }

  /** The table alone: other times, or a new second 0 */
  function numbers() {
    zero = clock();
    const used = writeTable(table.image.data, shown, zero, origin);
    table.needsUpdate = true;
    return used;
  }

  return {
    get mesh() { return mesh; },
    get uniforms() { return uniforms; },
    /** list: [{ plan, begin, until, near }], x, z: the player */
    show(list, x, z) {
      if (!mesh) build();
      shown = list;
      origin[0] = round(x);
      origin[1] = round(z);
      const [lo, hi] = [[1e9, 1e9, 1e9], [-1e9, -1e9, -1e9]];
      for (const { plan } of list) {
        [plan.x - origin[0], plan.y, plan.z - origin[1]].forEach((v, k) => {
          lo[k] = min(lo[k], v - plan.reach);
          hi[k] = max(hi[k], v + plan.reach);
        });
      }
      const s = mesh.geometry.boundingSphere;
      s.center.set(...lo.map((v, k) => (v + hi[k]) / 2));
      s.radius = hypot(...hi.map((v, k) => v - lo[k])) / 2;
      mesh.position.set(origin[0], 0, origin[1]);
      mesh.updateMatrixWorld();
      const made = corners(list);
      const texels = numbers();
      if (!mesh.parent) scene.add(mesh);
      return { ...made, texels };
    },
    /** The rounds of a machine begin or end at another time */
    times: numbers,
    get old() { return Math.abs(clock() - zero) > LONG; },
    hide() {
      mesh?.removeFromParent();
      shown = [];
    },
    dispose() {
      mesh?.removeFromParent();
      mesh?.geometry.dispose();
      mesh?.material.dispose();
      table?.dispose();
      mesh = table = uniforms = null;
      shown = [];
    },
  };
}
