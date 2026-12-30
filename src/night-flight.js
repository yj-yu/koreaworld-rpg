const release = lights => {
  lights.removeFromParent();
  lights.geometry.dispose();
  lights.material.dispose();
};

// Distance on the larger axis, matching the square used for visibility.
// Keep completed lights for immediate return. A cancelled first build
// stops at the next frame boundary, before publishing partial geometry.
export function nightRoads(scene, build) {
  let visit, layer;
  return function update(distance, altitude, light) {
    if (distance > 40000 && !layer) {
      visit = null;
      return;
    }
    if (!visit && distance <= 35000 && altitude > 75 && light > .44) {
      const current = visit = {};
      build(() => current !== visit).then(mesh => {
        if (!mesh) return;
        if (current !== visit) return release(mesh);
        scene.add(layer = mesh);
      }).catch(e => console.warn('Seoul road lights', e));
    }
    if (!layer) return;
    layer.visible = light > .44 && altitude > 100 && distance < 30000;
    if (!layer.visible) return;
    const u = layer.material.uniforms;
    u.time.value = performance.now() * .001;
    u.altitude.value = altitude;
    u.horizon.value = scene.fog.far;
  };
}
