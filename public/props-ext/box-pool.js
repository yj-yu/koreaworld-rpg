// One shared instanced unit box (Lambert, instance colours) for the small box built street details: alley gas pipes and meters,
//   downpipes and air conditioner units (alley-life.js), small park furniture (small-parks-seoul.js) and market gate frames
//   (market-gates-seoul.js). Each user hands over its own matrices and colours under a key; the pool copies them into one mesh on
//   the next frame, so these details cost one draw call (and one shadow draw) together instead of one each (phone budget 120).
//   box-surface.js draws tubes, fans and brick piers on the boxes that stand for them.
//   Colours are linear RGB, as Color.setRGB would store them. Out of the main bundle (public/props-ext).
const MAX = 32000;
import { wearProp } from '../app-ext/prop-wear.js';
import { boxSurface } from './box-surface.js';
export function boxPool(THREE, scene) {
  let P = scene.userData.boxPool;
  if (P) { P.refs++; return P; }
  const mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), wearProp(boxSurface(new THREE.MeshLambertMaterial()), { plain: true, foot: false, amount: .8 }), MAX);
  mesh.name = 'street-boxes'; mesh.frustumCulled = false; mesh.castShadow = true; mesh.count = 0;
  mesh.setColorAt(0, new THREE.Color(1, 1, 1));
  // Writes can be coalesced before a draw. Keep the previous dirty span
  // until Three has actually uploaded it, including the first allocation.
  for (const a of [mesh.instanceMatrix, mesh.instanceColor]) { a.onUpload(() => a.clearUpdateRanges()); a.keepsArray = true; }
  const parts = new Map();
  let raf = 0;
  const flush = () => {
    raf = 0;
    const A = mesh.instanceMatrix.array, C = mesh.instanceColor.array;
    let n = 0, first = MAX, last = 0;
    for (const p of parts.values()) {
      const k = Math.min(p.n, MAX - n);
      // set() replaces the record, even for a reused scratch array. A
      // change of length can also move or uncover a later part.
      if (k && (p.offset !== n || p.used !== k)) {
        A.set(p.m.subarray(0, k * 16), n * 16);
        C.set(p.c.subarray(0, k * 3), n * 3);
        first = Math.min(first, n);
        last = n + k;
      }
      p.offset = n;
      p.used = k;
      n += k;
    }
    mesh.count = n;
    if (last > first) for (const a of [mesh.instanceMatrix, mesh.instanceColor]) {
      const prev = a.updateRanges[0];
      const start = Math.min(first * a.itemSize, prev?.start ?? Infinity);
      const end = Math.max(last * a.itemSize, prev ? prev.start + prev.count : 0);
      a.clearUpdateRanges();
      a.addUpdateRange(start, end - start);
      a.needsUpdate = true;
    }
    if (n && !mesh.parent) scene.add(mesh); else if (!n && mesh.parent) mesh.removeFromParent();
  };
  const later = () => { raf ||= requestAnimationFrame(flush); };
  P = scene.userData.boxPool = {
    refs: 1, mesh, MAX,
    // m: 16 floats per box, c: 3 floats per box, n boxes (the arrays are read on the next frame, keep them alive)
    set(key, m, c, n) { parts.set(key, { m, c, n }); later(); },
    clear(key) { if (parts.delete(key)) later(); },
    get count() { return mesh.count; },
    release() {
      if (--P.refs > 0) return;
      cancelAnimationFrame(raf); mesh.removeFromParent(); mesh.geometry.dispose(); mesh.material.dispose(); mesh.dispose?.();
      delete scene.userData.boxPool;
    },
  };
  return P;
}
