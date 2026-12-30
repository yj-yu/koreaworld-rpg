// Keep each location independent. Sample equal angles so slow directions do not get fewer votes.
export const phoneTarget = 1_000_000;
export const phoneLimit = 1_500_000;
export const views = 12;

export function sceneStats(samples) {
  if (samples.length !== views || samples.some(([total, heritage]) =>
    !Number.isFinite(total) || total <= 0 || !Number.isFinite(heritage) || heritage < 0 || heritage > total))
    throw Error('Invalid or incomplete triangle sweep');
  const median = values => {
    values.sort((a, b) => a - b);
    return (values[views / 2 - 1] + values[views / 2]) / 2;
  };
  const total = median(samples.map(([n]) => n));
  const ordinary = median(samples.map(([n, exempt]) => n - exempt));
  return { total, ordinary, heritage: samples.some(([, n]) => n > 0), aboveTarget: ordinary > phoneTarget, over: ordinary > phoneLimit };
}

// Runs in the existing phone page. Count actual submitted primitives including instances,
// material groups and draw ranges, rather than the geometry stored in each model file.
export function sweep({ count, names }) {
  const { renderer, scene, camera, THREE, env } = window.__game;
  if (env.quality !== 'low') throw Error('Expected low quality for the phone triangle budget');
  const allowed = new Set(names), direct = renderer.renderBufferDirect;
  const start = camera.quaternion.clone(), up = new THREE.Vector3(0, 1, 0);
  const samples = [];
  let exempt = 0;
  renderer.renderBufferDirect = function (cam, world, geometry, material, object, group) {
    const before = this.info.render.triangles;
    const result = direct.call(this, cam, world, geometry, material, object, group);
    for (let node = object; node; node = node.parent) {
      if (allowed.has(node.name)) {
        exempt += this.info.render.triangles - before;
        break;
      }
    }
    return result;
  };
  try {
    for (let i = 0; i < count; i++) {
      camera.quaternion.copy(start);
      camera.rotateOnWorldAxis(up, i * 2 * Math.PI / count);
      exempt = 0;
      renderer.render(scene, camera);
      samples.push([renderer.info.render.triangles, exempt]);
    }
    return samples;
  } finally {
    renderer.renderBufferDirect = direct;
    camera.quaternion.copy(start);
    camera.updateMatrixWorld();
  }
}
