// Many thin boxes on walls in one instanced draw call. Used for shop window bars and tower mullions.
export function boxList() {
  // Float32Array that doubles when full (the instance buffers are float32 anyway), so no long number arrays are left behind
  let m = new Float32Array(16 * 256), c = new Float32Array(3 * 256), n = 0;
  return {
    get M() { return m.subarray(0, n * 16); }, get C() { return c.subarray(0, n * 3); }, get count() { return n; },
    // Middle of the box's back face (x, y, z), wall direction r, outward normal n, size along the wall, up and out.
    // lift: how much higher the end in direction r is than the other one (a sloping rail).
    add(x, y, z, rx, rz, nx, nz, w, h, d, r, g, b, lift = 0) {
      const o = d / 2 + .004;
      if (rx * nz < rz * nx) { rx = -rx; rz = -rz; lift = -lift; } // keep the box right-handed, so that its open side is the wall side
      if (n * 16 === m.length) { const a = new Float32Array(m.length * 2); a.set(m); m = a; const e = new Float32Array(c.length * 2); e.set(c); c = e; }
      const i = n * 16, j = n * 3;
      m[i] = rx * w; m[i + 1] = lift; m[i + 2] = rz * w; m[i + 3] = 0; m[i + 4] = 0; m[i + 5] = h; m[i + 6] = 0; m[i + 7] = 0;
      m[i + 8] = nx * d; m[i + 9] = 0; m[i + 10] = nz * d; m[i + 11] = 0; m[i + 12] = x + nx * o; m[i + 13] = y; m[i + 14] = z + nz * o; m[i + 15] = 1;
      c[j] = r; c[j + 1] = g; c[j + 2] = b; n++;
    },
  };
}
export function createBoxSet(THREE, scene, name, max, surface) {
  let mesh = null;
  return {
    show({ M, C, count }) {
      const n = Math.min(count, max);
      if (!mesh && n) {
        // The last side of the box lies against the wall and is never seen: 10 triangles a box, not 12.
        const box = new THREE.BoxGeometry(1, 1, 1);
        box.clearGroups(); box.setIndex([...box.index.array].slice(0, 30));
        mesh = new THREE.InstancedMesh(box, new THREE.MeshStandardMaterial(surface), max);
        mesh.name = name; mesh.frustumCulled = false; mesh.receiveShadow = true; mesh.raycast = () => {};
        mesh.setColorAt(0, new THREE.Color(1, 1, 1));
        scene.add(mesh);
      }
      if (!mesh) return;
      for (const [a, src, k] of [[mesh.instanceMatrix, M, 16], [mesh.instanceColor, C, 3]]) {
        a.array.set(src.length > max * k ? src.slice(0, max * k) : src);
        a.clearUpdateRanges(); a.addUpdateRange(0, n * k); a.needsUpdate = true;
      }
      mesh.count = n; mesh.visible = n > 0;
    },
    // An arriving front can cover a run while we are still assembling
    // the next frame. Retire those instances without losing the neighbours.
    cut(start, end) {
      if (!mesh?.visible || start < 0 || start >= end || start >= mesh.count) return;
      const n = mesh.count, next = Math.min(n, end);
      mesh.count -= next - start;
      if (next < n) for (const [a, k] of [[mesh.instanceMatrix, 16], [mesh.instanceColor, 3]]) {
        a.array.copyWithin(start * k, next * k, n * k);
        a.addUpdateRange(start * k, (n - next) * k); a.needsUpdate = true;
      }
    },
    hide() { if (mesh) mesh.visible = false; },
    dispose() { mesh?.removeFromParent(); mesh?.geometry.dispose(); mesh?.material.dispose(); mesh = null; },
  };
}
// Phones and low quality keep the painted parts. ?relief=0 switches all real wall parts off, ?relief=1 forces them on.
export const partsOff = (g, asked) => asked === '0' || !(asked >= 1) && (new URLSearchParams(globalThis.location?.search).get('lowspec') === '1' || !!g.mobile?.lowSpecActive || g.env?.quality === 'low');
