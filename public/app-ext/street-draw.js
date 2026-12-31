// One draw for the four kinds of lettering on the same atlas, another for
// two patrol kits. Join only meshes that would all be drawn in this view.
// Stop names, collisions and the PC light bars still read the original meshes.
const scenes = new WeakMap();
const letters = ['position', 'normal', 'color', 'uv', 'aSgEm'];
const markers = ['position', 'normal', 'color'];

// A kit has its own origin, so that a falling cone never jitters at large
// coordinates. Keep the translation relative to the first vehicle. Each
// patrol colours its own reflectors and coat, even as the lights alternate.
function kit(part, dest, v, origin, fresh) {
  const o = part.mesh, m = o.matrixWorld.elements, a = o.geometry.attributes;
  const dx = m[12]-origin[12], dy = m[13]-origin[13], dz = m[14]-origin[14];
  if (fresh || a.position.version !== part.pose || dx !== part.x || dy !== part.y || dz !== part.z) {
    const p = a.position.array, xyz = dest.position.array;
    for (let i = 0, j = v*3; i < p.length; i += 3, j += 3) {
      xyz[j] = p[i]+dx; xyz[j+1] = p[i+1]+dy; xyz[j+2] = p[i+2]+dz;
    }
    dest.normal.array.set(a.normal.array, v*3);
    dest.position.needsUpdate = dest.normal.needsUpdate = true;
    part.pose = a.position.version; part.x = dx; part.y = dy; part.z = dz;
  }
  const c = o.material.color;
  if (fresh || a.color.version !== part.paint || !part.tint.equals(c)) {
    const color = a.color.array, rgb = dest.color.array;
    for (let i = 0, j = v*3; i < color.length; i += 3, j += 3) {
      rgb[j] = color[i]*c.r; rgb[j+1] = color[i+1]*c.g; rgb[j+2] = color[i+2]*c.b;
    }
    dest.color.needsUpdate = true;
    part.paint = a.color.version; part.tint.copy(c);
  }
}

function batch(T, scene, cones, retired) {
  const parts = [], fields = cones ? markers : letters;
  // At most 0.80 MB of spare vertex and index storage per renderer.
  // A larger district uses its existing individual meshes.
  const cap = cones ? 3200 : 12288;
  let geo, white, fresh, host, geometry, material;
  const frustum = new T.Frustum(), pv = new T.Matrix4();
  function join(mesh) {
    const part = { mesh, source:mesh.geometry, tint:cones && mesh.material.color.clone() };
    parts.push(part); fresh = true;
    function leave() {
      restore();
      mesh.removeEventListener('removed', leave);
      part.source.removeEventListener('dispose', leave);
      parts.splice(parts.indexOf(part), 1); fresh = true;
      if (!parts.length || cones && parts.length < 2) {
        geo?.dispose(); white?.dispose();
        geo = white = null;
      }
      if (!parts.length) retired();
    }
    mesh.addEventListener('removed', leave);
    part.source.addEventListener('dispose', leave);
  }
  function write(first, count, n) {
    if (fresh && (!geo || geo.attributes.position.count < count)) {
      geo?.dispose(); geo = new T.BufferGeometry();
      const size = Math.min(cap, Math.ceil(count * 1.25));
      for (const key of fields) {
        const dim = first.geometry.attributes[key].itemSize;
        const buffer = new T.BufferAttribute(new Float32Array(size * dim), dim);
        if (cones) buffer.setUsage(T.DynamicDrawUsage);
        geo.setAttribute(key, buffer);
      }
      geo.setIndex(new T.BufferAttribute(new Uint16Array(size * 3), 1));
      if (cones && !white) {
        white = first.material.clone();
        white.color.setRGB(1, 1, 1);
      }
    }
    let v = 0, k = 0;
    for (const part of parts) {
      const g = part.mesh.geometry;
      if (fresh) {
        if (!cones) for (const name of fields) {
          const a = g.attributes[name];
          geo.attributes[name].array.set(a.array, v * a.itemSize);
        }
        for (let i = 0; i < g.index.count; i++) geo.index.array[k++] = v + g.index.array[i];
      }
      if (cones) kit(part, geo.attributes, v, first.matrixWorld.elements, fresh);
      v += g.attributes.position.count;
    }
    if (fresh) {
      if (!cones) for (const key of fields) geo.attributes[key].needsUpdate = true;
      geo.index.needsUpdate = true;
      geo.setDrawRange(0, n);
      // The exact per-mesh view tests already passed. Reuse the first
      // lettering's sort point without a second pass over all the glyphs.
      geo.boundingSphere = first.geometry.boundingSphere;
      fresh = false;
    }
  }
  function prepare(camera) {
    if (parts.length < 2) return;
    const first = parts[0].mesh;
    if (!cones) frustum.setFromProjectionMatrix(pv.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
    let count = 0, n = 0;
    for (const {mesh:o, source} of parts) {
      const m = o.matrixWorld.elements, g = o.geometry;
      if (!o.visible || g !== source || !o.layers.test(camera.layers) || !o.material.visible ||
          o.material.transparent || !g.index || o.renderOrder || g.drawRange.start || g.drawRange.count !== Infinity ||
          m[0] !== 1 || m[5] !== 1 || m[10] !== 1 || m[1] || m[2] || m[4] || m[6] || m[8] || m[9]) return;
      let p = o.parent;
      while (p && p !== scene && p.visible && !p.renderOrder) p = p.parent;
      if (p !== scene) return;
      if (cones) {
        if (o.material.roughness !== .7 || o.material.map || !o.castShadow || !o.receiveShadow || o.frustumCulled) return;
      } else if (m[12] || m[13] || m[14] || o.material !== first.material ||
                 o.castShadow || o.receiveShadow || !frustum.intersectsObject(o)) return;
      count += g.attributes.position.count; n += g.index.count;
    }
    if (!count || count > cap || n > count * 3) return;
    if (fresh || cones) write(first, count, n);
    host = first; geometry = first.geometry; material = first.material;
    first.geometry = geo;
    if (cones) first.material = white;
    for (let i = 1; i < parts.length; i++) parts[i].mesh.visible = false;
  }
  function restore() {
    if (!host) return;
    host.geometry = geometry; host.material = material;
    host = geometry = material = null;
    for (let i = 1; i < parts.length; i++) parts[i].mesh.visible = true;
  }
  return { join, prepare, restore };
}

export function groupStreet(T, scene, o, cones = false) {
  if (!scene?.isScene) return;
  let groups = scenes.get(scene);
  if (!groups) {
    const before = scene.onBeforeRender, after = scene.onAfterRender;
    scenes.set(scene, groups = { retire(key) {
      groups[key] = null;
      // A later feature can be wrapping us. Leave that chain intact.
      if (groups.letters || groups.markers || scene.onBeforeRender !== prepare || scene.onAfterRender !== restore) return;
      scene.onBeforeRender = before;
      scene.onAfterRender = after;
      scenes.delete(scene);
    } });
    function prepare(r, s, camera) {
      // A lost context can interrupt a draw before the matching callback.
      groups.letters?.restore(); groups.markers?.restore();
      before.apply(this, arguments);
      if (!r?.isWebGLRenderer || scene.overrideMaterial || !camera?.isCamera || camera.isArrayCamera) return;
      groups.letters?.prepare(camera);
      groups.markers?.prepare(camera);
    }
    function restore() {
      groups.letters?.restore(); groups.markers?.restore();
      after.apply(this, arguments);
    }
    scene.onBeforeRender = prepare;
    scene.onAfterRender = restore;
  }
  const key = cones ? 'markers' : 'letters';
  (groups[key] ||= batch(T, scene, cones, () => groups.retire(key))).join(o);
}
