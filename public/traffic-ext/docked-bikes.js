// Public bike stations: rack, posts and kiosk come from models/ddareungi-station.glb, the bikes are the bicycle
// the player rents (bicycle.js share): detailed right beside the player, plain up to a street's width, an outline further away.
// Loaded by app-ext/rooftops.js.
import { bikeGeometry, bikeReady, bikesShaped, detailed, zoomed } from './bicycle.js';

// Docks in use, [x, yaw]. The bikes stand at an angle, so a full 1.7 m bicycle keeps to the depth of the station.
const DOCKED = [[-1.35, .33], [-.45, .30], [1.35, .345]], WHEEL = .55, FRONT = -.17, CLOSE = 12, NEAR = 32, FAR = 260;

// Wait for this before dockBikes, so that the bicycles are not shaped in the middle of a frame.
export const bikesForDocks = () => bikesShaped('share', 'plain', 'far');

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
          const close = rich && d < CLOSE * k && (detail || bikeReady('share', 'detail'));
          if (!close && rich && d < CLOSE * k) lx = 1e9; // still being shaped: look again next frame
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
