// The panes of the glasshouses near the player: one transparent mesh for all of them, one draw call, only near a garden that has such a house. Clear when one looks
// straight through, brighter with the sky at a flat angle, as glass is.
import { panes } from '../plants/house.js';

const TINT = '#d5e6e2';
const [CLEAR, FLAT] = [.1, .62]; // how much of the pane shows, straight and at a flat angle (ESTIMATED)

/** Corners and normals of the panes of houses that stand at spots { x, y, z, point }, counted from the first of them */
export function geometryOf(spots) {
  const position = [];
  const normal = [];
  const [o] = spots;
  for (const s of spots) {
    for (const quad of panes()) {
      const [a, b, c, d] = quad.map(([u, y, v]) => { const [x, z] = s.point(u, v); return [x - o.x, s.y + y - o.y, z - o.z]; });
      const [p, q] = [b, d].map(e => e.map((n, i) => n - a[i]));
      const n = [p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]];
      const long = Math.hypot(...n);
      for (const corner of [a, b, c, a, c, d]) { position.push(...corner); normal.push(...n.map(k => k / long)); }
    }
  }
  return { position: new Float32Array(position), normal: new Float32Array(normal) };
}

export function createPanes(THREE, scene) {
  let mesh = null;
  let shown = '';

  function material() {
    const m = new THREE.MeshStandardMaterial({ color: TINT, roughness: .06, metalness: 0, transparent: true, opacity: CLEAR, depthWrite: false, side: THREE.DoubleSide, forceSinglePass: true });
    m.onBeforeCompile = s => {
      s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', `diffuseColor.a = mix(${CLEAR.toFixed(2)}, ${FLAT.toFixed(2)}, pow(1. - abs(dot(normalize(vViewPosition), normal)), 3.));\n#include <opaque_fragment>`);
    };
    m.customProgramCacheKey = () => 'garden-panes';
    return m;
  }
  function clear() {
    if (!mesh) return;
    mesh.removeFromParent();
    mesh.geometry.dispose();
    mesh.material.dispose();
    mesh = null;
  }

  return {
    get count() { return mesh ? mesh.geometry.attributes.position.count / 3 : 0; },
    /** pieces: the glasshouses that are built, twice a second */
    show(pieces) {
      const key = pieces.map(({ spot }) => `${spot.x},${spot.y},${spot.z}`).join();
      if (key === shown) return;
      shown = key;
      clear();
      if (!pieces.length) return;
      const spots = pieces.map(p => p.spot);
      const { position, normal } = geometryOf(spots);
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(position, 3));
      g.setAttribute('normal', new THREE.BufferAttribute(normal, 3));
      g.computeBoundingSphere();
      mesh = new THREE.Mesh(g, material());
      mesh.name = 'garden-panes';
      mesh.position.set(spots[0].x, spots[0].y, spots[0].z);
      mesh.renderOrder = 3;
      scene.add(mesh);
    },
  };
}
