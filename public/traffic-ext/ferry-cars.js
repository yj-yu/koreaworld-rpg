// Cars on the regional car ferries and in the queues at their quays (out of the bundle; ./ferries.js places them).
// They are the street cars: the vertex buffers and materials of the traffic manager's own batches ('traffic-<kind>-lo' under
// 'seoul-ai-traffic', baked into models/traffic-pack.fmb) are drawn again with this file's instance matrices, so a change to the street
// models shows here too and nothing extra is downloaded. No car is drawn until the traffic pack is in.
// Levels as in src/traffic/index.js syncHi: detailed to 25 m, standard to 60 m, far beyond (at a 60 degree view, further when zoomed in);
// standard close up when the sun casts no shadows (low quality). A pack without the '~std' or '~far' shapes draws the one it has.
// Draw calls: one per kind and level in view, none away from the routes.
import { iba } from './vehicle-geometry.js';
import { fineOn } from './boat-geometry.js';

export const CAP = 120;
// kinds on board, by share (ESTIMATED: private cars and the 1 t trucks islanders use), all shorter than the 5.6 m deck rows
export const KINDS = ['sedan', 'truck', 'suv_mid', 'kcar_box', 'sedan_l', 'suv', 'truck', 'sedan', 'suv_mid', 'hatch'];
// paints of the street cars (traffic-meta.json carPalette and the truck row of agentSpec)
const PAINT = [0xf4f6f8, 0x1b1d21, 0xc9ced3, 0xf4f6f8, 0x7c828a, 0x1b1d21, 0xf4f6f8, 0xc9ced3, 0x3a3f46, 0xf4f6f8, 0x1b1d21, 0xc9ced3, 0x23324f, 0xf4f6f8, 0x8b1e24, 0xb9ae98];
const TRUCK = [0xf4f6f8, 0xe9edf1, 0x2c5ea8, 0xf4f6f8, 0x9aa3ad];
export const kindOf = seed => KINDS[(seed * 7 + (seed >> 4)) % KINDS.length];
const PARKED = 24, TAU = 2 * Math.PI, LEVELS = ['', '-std', '-far'];

// Every model reserves room for the whole ferry. Only the first count
// rows are live, and end() rewrites all of them even after a missed draw.
function upload(attr, count) {
  attr.clearUpdateRanges();
  attr.addUpdateRange(0, count * attr.itemSize);
  attr.needsUpdate = true;
}

export function createFerryCars({ THREE, scene }) {
  let root = null, sets = null, n = 0;
  const list = [], M = new THREE.Matrix4(), Q = new THREE.Quaternion(), V = new THREE.Vector3(), S = new THREE.Vector3(1, 1, 1), Y = new THREE.Vector3(0, 1, 0), X = new THREE.Vector3(1, 0, 0), Q2 = new THREE.Quaternion();
  const paint = hexes => hexes.map(h => new THREE.Color().setHex(h)), P = paint(PAINT), PT = paint(TRUCK);
  const meshes = [];
  const dyn = (a, size) => { const b = iba(THREE, a, size); b.setUsage?.(THREE.DynamicDrawUsage); return b; };
  // the instance buffers are ours, the rest belongs to the street batch: its geometry and material are never disposed here
  const clear = () => {
    for (const m of meshes) {
      scene.remove(m);
      m.dispose();
      // Geometry disposal releases every attached buffer. Detach the street
      // model first, leaving just this batch's signal and pool attributes.
      const g = m.geometry;
      g.setIndex(null);
      for (const key in g.attributes) if (key !== 'aSig' && key !== 'aPool') g.deleteAttribute(key);
      g.dispose();
    }
    meshes.length = 0;
    sets = root = null;
  };
  const batch = (src, name) => {
    const g = new THREE.BufferGeometry();
    for (const [k, a] of Object.entries(src.geometry.attributes)) if (!a.isInstancedBufferAttribute) g.setAttribute(k, a);
    g.setIndex(src.geometry.index);
    g.setAttribute('aSig', dyn(new Float32Array(CAP), 1)); g.setAttribute('aPool', iba(THREE, new Int16Array(CAP * 4), 4));
    const m = new THREE.InstancedMesh(g, src.material, CAP);
    m.name = name; m.count = 0; m.visible = false; m.frustumCulled = false; m.receiveShadow = src.receiveShadow;
    m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.instanceColor = dyn(new Float32Array(CAP * 3).fill(1), 3);
    m.userData.wheel = src.material.wR || 0.33;
    scene.add(m); meshes.push(m); return m;
  };
  // the street batches, once the traffic manager has made them (again after it was made anew, or near-cars.js brought a close shape)
  const ready = () => {
    if (sets && root.parent === scene && Object.keys(sets).every(k => sets[k].src[0].name === `traffic-${k}-lo` && sets[k].src[0].parent === root)) return true;
    if (sets) clear();
    root = scene.children.find(o => o.name === 'seoul-ai-traffic');
    if (!root) return false;
    const found = {};
    for (const k of new Set(KINDS)) {
      const src = root.children.find(o => o.name === `traffic-${k}-lo`);
      if (src) found[k] = { src: [src, src.std, src.far], own: [null, null, null] };
    }
    if (!found.sedan) return false;
    sets = found; return true;
  };
  return {
    meshes,
    begin() { list.length = 0; },
    // roll: metres driven, which turns the wheels; null = standing with the engine off (lamps dark)
    // pitch: radians, + = nose up
    put(x, y, z, yaw, seed, roll = null, pitch = 0) { if (list.length < CAP && y != null) list.push([x, y, z, yaw, seed, roll, pitch]); },
    get count() { return list.length; },
    get drawn() { return n; },
    get placed() { return list; },
    end(eye) {
      n = 0;
      if (!list.length && !sets) return;
      if (!ready()) return;
      for (const m of meshes) m.count = 0;
      const cam = globalThis.__game?.camera, e = cam?.matrixWorld?.elements, ex = e ? e[12] : eye.x, ez = e ? e[14] : eye.z;
      const far = (cam ? cam.projectionMatrix.elements[5] * 34.6 : 60) ** 2, mid = fineOn(scene) ? far / 5.76 : 0;
      for (const [x, y, z, yaw, seed, roll, pitch] of list) {
        const k = sets[kindOf(seed)] ? kindOf(seed) : 'sedan', s = sets[k], d = (x - ex) ** 2 + (z - ez) ** 2;
        let l = d > far ? 2 : d >= mid ? 1 : 0;
        while (l && !s.src[l]) l--;
        const m = s.own[l] ||= batch(s.src[l], `regional-ferry-${k}${LEVELS[l]}`), i = m.count++;
        m.setMatrixAt(i, M.compose(V.set(x, y, z), pitch ? Q.setFromAxisAngle(Y, yaw).multiply(Q2.setFromAxisAngle(X, -pitch)) : Q.setFromAxisAngle(Y, yaw), S));
        const c = k === 'truck' ? PT[(seed >> 1) % PT.length] : P[(seed * 5 + (seed >> 3)) % P.length];
        m.instanceColor.setXYZ(i, c.r, c.g, c.b);
        // whole part: slot x 32 + signal bits; fraction: wheel turn in 64ths, half a step on = wheels straight (traffic-meta.json veh)
        const turn = roll == null ? 0 : Math.floor(((roll / (TAU * m.userData.wheel)) % 1) * 64);
        m.geometry.attributes.aSig.setX(i, i * 32 + (roll == null ? PARKED : 0) + (turn + 0.5) / 64);
        n++;
      }
      for (const m of meshes) {
        m.visible = m.count > 0;
        if (!m.visible) continue;
        upload(m.instanceMatrix, m.count);
        upload(m.instanceColor, m.count);
        upload(m.geometry.attributes.aSig, m.count);
      }
    },
    dispose() { clear(); n = list.length = 0; },
  };
}
