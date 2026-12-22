import { DynamicDrawUsage, InstancedBufferAttribute, InstancedMesh, Matrix4 } from 'three';
import { planes, inSphere } from './shell-pool.js';

// The visible prefix is always written by the packer before drawing.
// Initialising 24,576 identity matrices on the first distant tile is wasted work.
export function treeInstances(geometry, material, capacity) {
  const im = new InstancedMesh(geometry, material, 0);
  im.instanceMatrix = new InstancedBufferAttribute(new Float32Array(capacity * 16), 16).setUsage(DynamicDrawUsage);
  im.frustumCulled = false;
  im.receiveShadow = true;
  return im;
}

// The mid worker sends a single stand per 500 m chunk. A sphere can
// reach far beyond a narrow band of trees on a slope. Test four tighter
// boxes together so a camera turn still repacks at most once per tile.
function standBounds(a) {
  const cells = [];
  for (let i = 0; i < a.length; i += 16) {
    const x = a[i + 12], y = a[i + 13], z = a[i + 14], h = a[i + 5];
    const k = (Math.floor(x / 250) & 1) + 2 * (Math.floor(z / 250) & 1);
    const b = cells[k] ||= [x, y, z, x, y, z];
    // Crown radius <= .28h, tip travel <= .0784h at maximum wind.
    const r = .4 * h;
    b[0] = Math.min(b[0], x - r); b[3] = Math.max(b[3], x + r);
    b[1] = Math.min(b[1], y - .15 * h); b[4] = Math.max(b[4], y + h + 2);
    b[2] = Math.min(b[2], z - r); b[5] = Math.max(b[5], z + r);
  }
  return cells.filter(Boolean);
}

function inStand(frustum, boxes) {
  next: for (const b of boxes) {
    for (const p of frustum) {
      const { x, y, z } = p.normal;
      if (x * b[x > 0 ? 3 : 0] + y * b[y > 0 ? 4 : 1] + z * b[z > 0 ? 5 : 2] + p.constant < 0) continue next;
    }
    return true;
  }
  return false;
}

// Both the simulation and the renderer publish trees. A staged upload
// between them can introduce new patches even when the camera didn't move.
export function treePacker(pools) {
  const world = new Matrix4(), projection = new Matrix4(), inverse = new Matrix4();
  return (cam, shadowsOn) => {
    const same = projection.equals(cam.projectionMatrix) && inverse.equals(cam.matrixWorldInverse);
    if (!same) { projection.copy(cam.projectionMatrix); inverse.copy(cam.matrixWorldInverse); }
    let frustum;
    for (const p of pools.values()) {
      const { x, z } = cam.position, far = p.im.treeSlot === 'farC', shadows = shadowsOn && !far;
      let ch = p.d || p.shadows !== shadows || (shadows && (Math.abs(x - p.x) > 16 || Math.abs(z - p.z) > 16)), o = 0;
      if (same && !ch && !p.scan) continue;
      p.scan = false;
      frustum ||= planes(cam, world);
      for (const h of p.hs) {
        if (h.vis) p.scan = true; // proxy visibility can change independently
        const b = h.b, v = h.vis?.visible !== false && (far
          ? inStand(frustum, h.boxes ||= standBounds(h.a))
          : inSphere(frustum, b[0], b[1], b[2], b[3]));
        if (v !== h.on) h.on = v, ch = 1;
      }
      if (!ch) continue;
      const M = p.im.instanceMatrix, A = M.array;
      for (const h of p.hs) if (h.on && o + h.a.length <= A.length) A.set(h.a, o), o += h.a.length;
      p.shadows = shadows; p.x = x; p.z = z;
      p.near = shadows ? packTreeShadows(A, o, x, z) : 0;
      p.im.castShadow = p.near > 0;
      // The render camera can change the packed slots after the simulation tick.
      if (p.im.treeFalls?.size) for (let i = 0; i < o; i += 16) {
        const pose = p.im.treeFalls.get(A[i+12] + ',' + A[i+14]);
        if (pose) pose.current.toArray(A,i);
      }
      p.d = 0; p.im.count = o >> 4; M.clearUpdateRanges();
      // A zero-length range would upload the entire backing array.
      if (o) { M.addUpdateRange(0, o); M.needsUpdate = true; }
    }
  };
}

// Keep one instance buffer for collision, color and shadow passes. Only the
// prefix within the shadow footprint needs to reach the depth renderer.
export function packTreeShadows(array, end, x, z) {
  let next = 0;
  for (let i = 0; i < end; i += 16) {
    const dx = array[i + 12] - x, dz = array[i + 14] - z;
    if (dx * dx + dz * dz > 96 * 96) continue;
    if (i !== next) for (let j = 0; j < 16; j++) {
      const tmp = array[next + j];
      array[next + j] = array[i + j];
      array[i + j] = tmp;
    }
    next += 16;
  }
  return next >> 4;
}
