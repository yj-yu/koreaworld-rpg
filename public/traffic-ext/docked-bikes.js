// Public bike stations: rack, posts and kiosk come from models/ddareungi-station.glb. Its three simple bikes give way to the bicycle
// the player rents (bicycle.js share): detailed right beside the player, plain up to a street's width, an outline further away.
// Loaded by app-ext/rooftops.js.
import { bikeGeometry, detailed, zoomed } from './bicycle.js';

// Docks in use, [x, yaw]. The bikes stand at an angle, so a full 1.7 m bicycle keeps to the depth of the station.
const DOCKED = [[-1.35, .33], [-.45, .30], [1.35, .345]], WHEEL = .55, FRONT = -.17, CLOSE = 12, NEAR = 32, FAR = 260;

// Vertices that belong to the simple bikes: separate parts in front of the rack, apart from the kiosk at the left end.
function oldBikes(pos, index) {
  const up = [], ids = new Map(), n = pos.count, find = i => { while (up[i] !== i) i = up[i] = up[up[i]]; return i; };
  for (let i = 0; i < n; i++) {
    const k = [pos.getX(i), pos.getY(i), pos.getZ(i)].map(v => Math.round(v * 2e4)).join();
    if (!ids.has(k)) ids.set(k, i);
    up[i] = ids.get(k);
  }
  for (let i = 0; i < index.length; i += 3) for (const j of [1, 2]) up[find(index[i + j])] = find(index[i]);
  const front = new Map();
  for (let i = 0; i < n; i++) { const r = find(i); if (pos.getZ(i) > -.36 && pos.getX(i) > -1.9) front.set(r, 1); }
  return i => front.has(find(i));
}

// The station without its simple bikes, in place.
export function emptyRack(THREE, g) {
  const old = g.index.array, bike = oldBikes(g.attributes.position, old), I = [];
  for (let i = 0; i < old.length; i += 3) if (!bike(old[i])) I.push(old[i], old[i + 1], old[i + 2]);
  g.setIndex(new THREE.BufferAttribute(new Uint16Array(I), 1));
  return g;
}

// Bikes for the stations of an instanced mesh. `material` is the opaque vertex-colour material of the street props.
export function dockBikes(THREE, scene, stations, material) {
  const cap = stations.instanceMatrix.count * DOCKED.length, mat = Object.assign(material.clone(), { onBeforeCompile: material.onBeforeCompile, side: THREE.DoubleSide });
  const layer = (level, size, tag) => {
    const m = new THREE.InstancedMesh(bikeGeometry(THREE, 'share', level), mat, size);
    m.name = 'docked-bikes-' + tag; m.frustumCulled = false; m.count = 0; m.visible = false;
    scene.add(m);
    return m;
  }, near = layer('plain', 24, 'near'), far = layer('far', cap, 'far'), all = [near, far]; // the detailed one is made when it is first needed
  let detail = null, was = false, reach = 1;
  const Y = new THREE.Vector3(0, 1, 0), ONE = new THREE.Vector3(1, 1, 1), S = new THREE.Matrix4(), M = new THREE.Matrix4();
  // The front wheel meets the post at z = FRONT, the tail swings towards +X.
  const slots = DOCKED.map(([x, yaw]) => new THREE.Matrix4().compose(new THREE.Vector3(x - Math.sin(Math.PI - yaw) * WHEEL, 0, FRONT - Math.cos(Math.PI - yaw) * WHEEL), new THREE.Quaternion().setFromAxisAngle(Y, Math.PI - yaw), ONE));
  let version = -1, count = -1, lx = 1e9, lz = 1e9;
  return {
    near, far,
    update(px, pz, shown) {
      if (!shown) { for (const m of all) m.visible = false; return; }
      const rich = detailed(scene), k = zoomed();
      if (rich !== was || Math.abs(k - reach) > .1 || version !== stations.instanceMatrix.version || count !== stations.count || Math.abs(px - lx) + Math.abs(pz - lz) > 3) {
        version = stations.instanceMatrix.version; count = stations.count; lx = px; lz = pz; was = rich; reach = k;
        for (const m of all) m.count = 0;
        for (let i = 0; i < count; i++) {
          stations.getMatrixAt(i, S);
          const e = S.elements, d = Math.hypot(e[12] - px, e[14] - pz);
          if (d > FAR || !e[5]) continue;
          const close = rich && d < CLOSE * k;
          if (close && !detail) all.push(detail = layer('detail', 6, 'detail'));
          const m = close && detail.count < 6 ? detail : d < NEAR * k && near.count + DOCKED.length <= near.instanceMatrix.count ? near : far;
          for (const slot of slots) m.setMatrixAt(m.count++, M.multiplyMatrices(S, slot));
        }
        for (const m of all) m.instanceMatrix.needsUpdate = true;
      }
      for (const m of all) m.visible = m.count > 0;
    },
    dispose() { for (const m of all) { scene.remove(m); m.geometry.dispose(); m.dispose(); } mat.dispose(); },
  };
}
