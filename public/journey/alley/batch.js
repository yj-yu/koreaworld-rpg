// The whole set is a local model inside an eight-metre half extent. Bake
// object matrices into fixed-point vertices (under 0.25 mm per step).
// Scenery is uploaded once. Only actors, signals and rain change in flight.
const EXTENT = 8;
const BYTES_PER_VERTEX = 12;
const MAX_PIXELS = 115200;
export function surfaceSize(width, height, ratio) {
  const scale = Math.min(ratio, Math.sqrt(MAX_PIXELS / (width * height)));
  return [Math.max(1, Math.floor(width * scale)), Math.max(1, Math.floor(height * scale))];
}

function count(group) {
  let vertices = 0, indices = 0;
  group.traverseVisible(obj => {
    if (!obj.isMesh) return;
    const n = obj.isInstancedMesh ? obj.count : 1;
    vertices += obj.geometry.attributes.position.count * n;
    indices += (obj.geometry.index?.count ?? obj.geometry.attributes.position.count) * n;
  });
  return [vertices, indices];
}

export function batch(T, dynamic = false) {
  const model = new T.Mesh(undefined, new T.MeshStandardMaterial({
    roughness: .9, vertexColors: true, side: T.DoubleSide,
  }));
  model.name = dynamic ? 'alley-cast' : 'alley-set';
  model.scale.setScalar(EXTENT);
  model.frustumCulled = false;
  const inst = new T.Matrix4(), transform = new T.Matrix4(), normals = new T.Matrix3();
  const tint = new T.Color(), color = new T.Color(), point = new T.Vector3();
  let xyz, normal, rgb, elements, vertices, indices;
  function allocate(n, m) {
    if (n > 65535) throw Error('Too many alley vertices');
    const geometry = new T.BufferGeometry();
    const make = (array, size, normalized) => {
      const a = new T.BufferAttribute(array, size, normalized);
      if (dynamic) a.setUsage(T.DynamicDrawUsage);
      return a;
    };
    xyz = make(new Int16Array(n * 3), 3, true);
    normal = make(new Int8Array(n * 3), 3, true);
    rgb = make(new Uint8Array(n * 3), 3, true);
    elements = make(new Uint16Array(m), 1, false);
    geometry.setAttribute('position', xyz);
    geometry.setAttribute('normal', normal);
    geometry.setAttribute('color', rgb);
    geometry.setIndex(elements);
    model.geometry.dispose();
    model.geometry = geometry;
  }
  function append(source, matrix) {
    const { attributes, index } = source.geometry;
    const start = vertices;
    normals.getNormalMatrix(matrix);
    for (let i = 0; i < attributes.position.count; i++) {
      point.fromBufferAttribute(attributes.position, i).applyMatrix4(matrix).divideScalar(EXTENT);
      if (Math.max(Math.abs(point.x), Math.abs(point.y), Math.abs(point.z)) > 1) throw Error('Outside alley bounds');
      xyz.setXYZ(vertices, point.x, point.y, point.z);
      point.fromBufferAttribute(attributes.normal, i).applyNormalMatrix(normals);
      normal.setXYZ(vertices, point.x, point.y, point.z);
      color.copy(tint);
      if (attributes.color) {
        color.r *= attributes.color.getX(i);
        color.g *= attributes.color.getY(i);
        color.b *= attributes.color.getZ(i);
      }
      rgb.setXYZ(vertices++, Math.min(1, color.r), Math.min(1, color.g), Math.min(1, color.b));
    }
    const length = index?.count ?? attributes.position.count;
    for (let i = 0; i < length; i++) elements.array[indices++] = start + (index ? index.getX(i) : i);
  }
  function sync(group) {
    group.updateMatrixWorld(true);
    const [n, m] = count(group);
    if (!xyz || n > xyz.count || m > elements.count) {
      allocate(dynamic ? Math.max(n, 9500) : n, dynamic ? Math.max(m, 38000) : m);
    }
    vertices = indices = 0;
    group.traverseVisible(obj => {
      if (!obj.isMesh) return;
      if (!obj.isInstancedMesh) {
        tint.copy(obj.material.color);
        append(obj, obj.matrixWorld);
        return;
      }
      for (let j = 0; j < obj.count; j++) {
        obj.getMatrixAt(j, inst);
        tint.copy(obj.material.color);
        if (obj.instanceColor) obj.getColorAt(j, tint);
        append(obj, transform.multiplyMatrices(obj.matrixWorld, inst));
      }
    });
    for (const attr of [xyz, normal, rgb, elements]) {
      attr.clearUpdateRanges();
      const length = attr === elements ? indices : vertices * 3;
      if (length) attr.addUpdateRange(0, length);
      attr.needsUpdate = true;
    }
    model.geometry.setDrawRange(0, indices);
  }
  return {
    model, sync,
    get bytes() { return xyz ? xyz.count * BYTES_PER_VERTEX + elements.array.byteLength : 0; },
    dispose() {
      model.removeFromParent();
      model.material.dispose();
      model.geometry.dispose();
    },
  };
}

// The source scene remains the owner of the articulated cat and its
// animation state. Only the two packed meshes reach the WebGL renderer.
export function compactRenderer(T, renderer) {
  const stage = new T.Scene();
  const cast = batch(T, true), set = batch(T);
  const sky = new T.HemisphereLight(), sun = new T.DirectionalLight();
  stage.add(sky, sun, sun.target, cast.model, set.model);
  let previous, width = 0, height = 0;
  function render(world, cam) {
    const scenery = world.getObjectByName('alley-scenery');
    if (scenery !== previous) {
      set.sync(scenery);
      previous = scenery;
    }
    stage.background = world.background;
    for (const child of world.children) {
      if (child.isDirectionalLight) {
        sun.position.copy(child.position);
        sun.color.copy(child.color);
        sun.intensity = child.intensity;
      } else if (child.isHemisphereLight) {
        sky.color.copy(child.color);
        sky.groundColor.copy(child.groundColor);
        sky.intensity = child.intensity;
      }
    }
    scenery.visible = false;
    try { cast.sync(world); }
    finally { scenery.visible = true; }
    renderer.render(stage, cam);
  }
  return {
    render,
    setSize(w, h) {
      const [x, y] = surfaceSize(w, h, globalThis.devicePixelRatio || 1);
      if (x === width && y === height) return;
      width = x;
      height = y;
      renderer.setSize(x, y, false);
    },
    get bytes() { return width * height * 8 + set.bytes + cast.bytes; },
    dispose() {
      previous = null;
      set.dispose();
      cast.dispose();
      stage.clear();
    },
  };
}
