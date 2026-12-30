// One shared instanced unit box (Lambert, instance colours) for the small box built street details: alley gas pipes and meters,
//   downpipes and air conditioner units (alley-life.js), small park furniture (small-parks-seoul.js) and market gate frames
//   (market-gates-seoul.js). Each user hands over its own matrices and colours under a key; the pool copies them into one mesh on
//   the next frame, so these details cost one draw call (and one shadow draw) together instead of one each (phone budget 120).
//   box-surface.js draws tubes, fans and brick piers on the boxes that stand for them.
//   The picture reads only the boxes near the view (view-cull.js); the sun's
//   shadow those in reach of its map (thinShadow). Other cameras and WebGPU draw all of them.
//   Colours are linear RGB, as Color.setRGB would store them. Out of the main bundle (public/props-ext).
const MAX = 32000;
import { wearProp } from '../app-ext/prop-wear.js';
import { boxSurface } from './box-surface.js';
import { cullToView, thinShadow } from './view-cull.js';
export function boxPool(THREE, scene) {
  let P = scene.userData.boxPool;
  if (P) { P.refs++; return P; }
  const mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), wearProp(boxSurface(new THREE.MeshLambertMaterial()), { plain: true, foot: false, amount: .8, where: 'boxWorn' }), MAX);
  mesh.name = 'street-boxes'; mesh.frustumCulled = false; mesh.castShadow = true; mesh.count = 0;
  mesh.setColorAt(0, new THREE.Color(1, 1, 1));
  // Writes can be coalesced before a draw. Keep the previous dirty span
  // until Three has actually uploaded it, including the first allocation.
  for (const a of [mesh.instanceMatrix, mesh.instanceColor]) { a.onUpload(() => a.clearUpdateRanges()); a.keepsArray = true; }
  // half the size of a turned box along the axes of the world: half of the sum of its edges there
  const cull = cullToView(scene, mesh, { count: () => mesh.count, boxOf(i, b) {
    const A = mesh.instanceMatrix.array, o = i * 16;
    for (let q = 0; q < 3; q++) { const h = (Math.abs(A[o + q]) + Math.abs(A[o + 4 + q]) + Math.abs(A[o + 8 + q])) / 2; b[q] = A[o + 12 + q] - h; b[q + 3] = A[o + 12 + q] + h; }
  } });
  const shade = thinShadow(scene, mesh);
  const parts = new Map();
  // Clients reuse scratch arrays, so compare the last packed values, not
  // the source references. A repeated tile must not rebuild the view grid.
  const same = (dst, offset, src, length) => {
    // A changing tail (for example a newly placed last box) should also
    // fail fast rather than scanning the whole street first.
    const tail = Math.max(0, length - 16);
    for (let i = tail; i < length; i++) if (!Object.is(dst[offset + i], src[i])) return false;
    for (let i = 0; i < tail; i++) if (!Object.is(dst[offset + i], src[i])) return false;
    return true;
  };
  let raf = 0;
  const flush = () => {
    raf = 0;
    const A = mesh.instanceMatrix.array, C = mesh.instanceColor.array;
    let n = 0, first = MAX, last = 0;
    for (const p of parts.values()) {
      const k = Math.min(p.n, MAX - n);
      // set() replaces the record, even for a reused scratch array. A
      // change of length can also move or uncover a later part.
      if (k && (p.offset !== n || p.used !== k) &&
          (n + k > mesh.count || !same(A, n * 16, p.m, k * 16) || !same(C, n * 3, p.c, k * 3))) {
        A.set(p.m.subarray(0, k * 16), n * 16);
        C.set(p.c.subarray(0, k * 3), n * 3);
        first = Math.min(first, n);
        last = n + k;
      }
      p.offset = n;
      p.used = k;
      n += k;
    }
    if (last || n !== mesh.count) { mesh.count = n; cull.changed(); shade.changed(); }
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
    // What the other users have on one wall, as [along0, along1, y0, y1] seen from the point x, y, z of the wall with the direction u along it.
    //   list: such points { x, y, z, ux, uz }; the answer has one array of rectangles for each. Boxes further than r m along or .7 m off the wall are left out.
    onWalls(key, list, r) {
      const out = list.map(() => []), X = list.map(q => q.x), Z = list.map(q => q.z), x0 = Math.min(...X) - 9, x1 = Math.max(...X) + 9, z0 = Math.min(...Z) - 9, z1 = Math.max(...Z) + 9;
      for (const [k, p] of parts) if (k !== key) for (let i = 0, a = p.m; i < p.n * 16; i += 16) if (a[i + 12] > x0 && a[i + 12] < x1 && a[i + 14] > z0 && a[i + 14] < z1) for (let j = 0; j < list.length; j++) {
        const q = list[j], x = a[i + 12] - q.x, z = a[i + 14] - q.z;
        if (x > 9 || x < -9 || z > 9 || z < -9 || Math.abs(x * q.uz - z * q.ux) > .7) continue;
        const w = (Math.abs(a[i] * q.ux + a[i + 2] * q.uz) + Math.abs(a[i + 8] * q.ux + a[i + 10] * q.uz)) / 2, t = x * q.ux + z * q.uz, h = Math.abs(a[i + 5]) / 2, y = a[i + 13] - q.y;
        if (t - w < r && t + w > -r) out[j].push([t - w, t + w, y - h, y + h]);
      }
      return out;
    },
    clear(key) { if (parts.delete(key)) later(); },
    get count() { return mesh.count; },
    release() {
      if (--P.refs > 0) return;
      cancelAnimationFrame(raf); cull.dispose(); shade.dispose(); mesh.removeFromParent(); mesh.geometry.dispose(); mesh.material.dispose(); mesh.dispose?.();
      delete scene.userData.boxPool;
    },
  };
  return P;
}
