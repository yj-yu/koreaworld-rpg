// Many thin boxes on walls in one instanced draw call. Used for shop window bars and tower mullions.
export function boxList() {
  const M = [], C = [];
  return {
    M, C, get count() { return C.length / 3; },
    // Middle of the box's back face (x, y, z), wall direction r, outward normal n, size along the wall, up and out.
    add(x, y, z, rx, rz, nx, nz, w, h, d, r, g, b) {
      const o = d / 2 + .004;
      if (rx * nz < rz * nx) { rx = -rx; rz = -rz; } // keep the box right-handed, so that its open side is the wall side
      M.push(rx * w, 0, rz * w, 0, 0, h, 0, 0, nx * d, 0, nz * d, 0, x + nx * o, y, z + nz * o, 1);
      C.push(r, g, b);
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
    hide() { if (mesh) mesh.visible = false; },
    dispose() { mesh?.removeFromParent(); mesh?.geometry.dispose(); mesh?.material.dispose(); mesh = null; },
  };
}
// Phones and low quality keep the painted parts. ?relief=0 switches all real wall parts off, ?relief=1 forces them on.
export const partsOff = (g, asked) => asked === '0' || !(asked >= 1) && (new URLSearchParams(globalThis.location?.search).get('lowspec') === '1' || !!g.mobile?.lowSpecActive || g.env?.quality === 'low');
