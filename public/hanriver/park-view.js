// Matrix uploads happen before mesh.onBeforeRender. Cull in the scene hook,
// after camera changes, and chain the other city passes. Visits may overlap
// in tests, or another system may wrap our hook before we leave.
const watching = new WeakMap();
function beforePark(scene, draw) {
  let group = watching.get(scene);
  if (!group) {
    const before = scene.onBeforeRender, views = new Set();
    function render(renderer, target, cam, ...args) {
      before?.call(this, renderer, target, cam, ...args);
      for (const fn of views) fn(renderer, cam);
    }
    group = { before, views, render };
    watching.set(scene, group);
    scene.onBeforeRender = render;
  }
  group.views.add(draw);
  return () => {
    group.views.delete(draw);
    if (group.views.size || scene.onBeforeRender !== group.render) return;
    scene.onBeforeRender = group.before;
    watching.delete(scene);
  };
}

// Bank and plaza instances are placed directly in world coordinates.
// Every view of a tree keeps the same trunk, leaves and two colour rows.
export function watchPark(T, scene, views) {
  const frustum = new T.Frustum(), projection = new T.Matrix4();
  return beforePark(scene, (renderer, cam) => {
    const use = cam.isPerspectiveCamera && !cam.isArrayCamera && !renderer.isWebGPURenderer;
    const planes = use && frustum.setFromProjectionMatrix(projection.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)).planes;
    const eye = use && cam.matrixWorld.elements;
    const shade = renderer.shadowMap?.enabled !== false;
    for (const v of views) v?.draw(planes, eye, shade);
  });
}

// Model selection only depends on distance, with a 24 m overlap. A turn
// in place never changes the silhouette. The low preset keeps fine twigs
// on a closer ring, about 20 pixels for a 7 m tree at 390p and 65 degrees.
export const MAX_REACH = 168;
export const treeReach = () => globalThis.__game?.env?.quality === 'low' ? 108 : MAX_REACH;
export const farModel = (d2, old, reach) => d2 > (old ? reach - 24 : reach) ** 2;

// These rows are always packed from zero, even if the previous frame
// never reached the GPU. The last active prefix supersedes earlier ones.
function upload(attr, n) {
  if (!attr || !n) return;
  attr.clearUpdateRanges();
  if (n < attr.count) attr.addUpdateRange(0, n * attr.itemSize);
  attr.needsUpdate = true;
}

// Use the authored radius for reeds and willows. For trees derive a bound
// from the original models and each tree's own rotation and scale.
export function instanceView(meshes, radius, far = Infinity, reduced) {
  const source = meshes[0].instanceMatrix.array, all = new Float32Array(source.length);
  const seen = new Uint8Array(source.length / 16);
  const radii = radius ? null : new Float32Array(seen.length);
  const distant = reduced && new Uint8Array(seen.length);
  const parts = reduced ? meshes.concat(reduced) : meshes;
  const colors = meshes.map(m => m.instanceColor?.array.slice());
  let reach = 0, count = 0;
  for (const m of parts) {
    m.frustumCulled = false;
    if (radii) {
      m.geometry.computeBoundingSphere();
      const b = m.geometry.boundingSphere;
      reach = Math.max(reach, b.radius + b.center.length() + .1); // leaf motion
    }
  }
  const limit = (far + (radius || 0)) ** 2;
  function publish(batch, n) {
    for (const m of batch) {
      m.count = n;
      if (m === batch[0] || m.instanceMatrix !== batch[0].instanceMatrix) upload(m.instanceMatrix, n);
      upload(m.instanceColor, n);
    }
  }
  function sync() {
    if (reduced) for (let i = 0; i < reduced.length; i++) reduced[i].visible = meshes[i].visible && reduced[i].count > 0;
  }
  return {
    sync,
    reset(n) {
      count = n;
      all.set(source.subarray(0, n * 16));
      seen.fill(1, 0, n);
      publish(meshes, n);
      if (reduced) {
        for (const m of reduced) m.count = 0;
        sync();
      }
      if (radii) for (let i = 0, j = 0; i < n; i++, j += 16) {
        // The three axes are orthogonal, only their lengths differ.
        const x = all[j] ** 2 + all[j + 1] ** 2 + all[j + 2] ** 2;
        const y = all[j + 4] ** 2 + all[j + 5] ** 2 + all[j + 6] ** 2;
        const z = all[j + 8] ** 2 + all[j + 9] ** 2 + all[j + 10] ** 2;
        radii[i] = reach * Math.sqrt(Math.max(x, y, z));
      }
    },
    draw(planes, eye, shade) {
      if (!count || !meshes.some(m => m.visible)) return;
      // Keep every shadow caster, including on frames that reuse the map.
      if (shade && parts.some(m => m.castShadow)) planes = null;
      if (!planes && meshes[0].count === count) return;
      const threshold = distant && treeReach();
      let changed = false, n = 0, farCount = 0;
      for (let i = 0, j = 12; i < count; i++, j += 16) {
        let keep = 1;
        if (planes) {
          const x = all[j], y = all[j + 1], z = all[j + 2], r = radius || radii[i];
          if (distant) {
            // The same 24 m overlap as the planted grid. Keep the decision
            // around a turn even while a row is outside the view.
            distant[i] = farModel((x - eye[12]) ** 2 + (z - eye[14]) ** 2, distant[i], threshold);
            if (distant[i]) keep = 2;
          }
          if (limit < Infinity && (x - eye[12]) ** 2 + (y - eye[13]) ** 2 + (z - eye[14]) ** 2 > limit) keep = 0;
          else for (let k = 0; k < 6; k++) {
            const p = planes[k], normal = p.normal;
            if (x * normal.x + y * normal.y + z * normal.z + p.constant < -r) { keep = 0; break; }
          }
        }
        if (seen[i] !== keep) { changed = true; seen[i] = keep; }
        if (!keep) continue;
        const batch = keep === 2 ? reduced : meshes, row = keep === 2 ? farCount++ : n++;
        // Until the first change both compacted prefixes are still in place.
        if (changed) for (let m = 0; m < batch.length; m++) {
          if (!m || batch[m].instanceMatrix !== batch[0].instanceMatrix) {
            const dst = batch[m].instanceMatrix.array;
            for (let k = 0; k < 16; k++) dst[row * 16 + k] = all[i * 16 + k];
          }
          if (colors[m]) for (let k = 0; k < 3; k++) batch[m].instanceColor.array[row * 3 + k] = colors[m][i * 3 + k];
        }
      }
      if (!changed) return;
      publish(meshes, n);
      if (reduced) { publish(reduced, farCount); sync(); }
    },
  };
}
