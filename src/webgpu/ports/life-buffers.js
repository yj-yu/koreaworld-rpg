// WebGPU promises only 8 vertex buffers per draw, and every attribute takes one. A citizen has 11. Here the
// per-vertex floats of such a mesh share one buffer on the GPU. The geometry of the game keeps its own arrays.
import { BufferAttribute, InterleavedBuffer, InterleavedBufferAttribute } from 'three/webgpu';

const LIMIT = 8, VERTEX = 1, INDEX = 2; // the last two are AttributeType of Three
const packs = new WeakMap(), turned = new WeakMap(), done = new WeakSet(), flatMaterials = new WeakSet();

const shareable = a => a.isBufferAttribute && !a.isInstancedBufferAttribute && !a.isStorageBufferAttribute && (a.kind || a.array) instanceof Float32Array;
function fill(pack) {
  let at = 0;
  const { buffer, sources } = pack, { array, stride, count } = buffer;
  for (const s of sources) {
    for (let v = 0; v < count; v++) for (let k = 0; k < s.itemSize; k++) array[v * stride + at + k] = s.array[v * s.itemSize + k];
    at += s.itemSize;
  }
  pack.versions = sources.map(s => s.version);
  buffer.needsUpdate = true;
}
function packOf(geometry, sources) {
  const key = sources.map(s => s.id).join();
  let all = packs.get(geometry);
  if (!all) packs.set(geometry, all = new Map());
  let pack = all.get(key);
  if (!pack) {
    const stride = sources.reduce((n, s) => n + s.itemSize, 0), count = sources[0].count;
    pack = { sources, buffer: new InterleavedBuffer(new Float32Array(stride * count), stride), views: new Map() };
    let at = 0;
    for (const s of sources) { pack.views.set(s, new InterleavedBufferAttribute(pack.buffer, s.itemSize, at)); at += s.itemSize; }
    fill(pack);
    all.set(key, pack);
  }
  return pack;
}

// A flat value comes from the first corner of a triangle on WebGPU and from the last one on WebGL. Lamps and
// windows of cars depend on it, so each triangle starts one corner later. Its winding stays the same.
function turn(index) {
  let t = turned.get(index);
  if (!t) turned.set(index, t = new BufferAttribute(new index.array.constructor(index.array.length), 1));
  if (t.source !== index.version) {
    const a = index.array, b = t.array;
    for (let i = 0; i + 2 < a.length; i += 3) { b[i] = a[i + 2]; b[i + 1] = a[i]; b[i + 2] = a[i + 1]; }
    t.source = index.version;
    t.needsUpdate = true;
  }
  return t;
}
export const drawsFlat = material => flatMaterials.add(material);

// Called while the first mesh of this area is built. All render objects share one prototype.
export function fitBuffers(renderer) {
  const objects = renderer._objects?._renderObjects;
  if (!renderer.backend.isWebGPUBackend || !objects?.size) return;
  const first = objects.values().next().value, proto = first.constructor.prototype, geometries = Object.getPrototypeOf(first._geometries);
  if (proto.koopFit) return;
  proto.koopFit = true;
  const { getAttributes } = proto, { getIndex } = geometries;
  const packed = new WeakMap(); // render object to its pack
  const upload = (self, buffer, type) => self._geometries.updateAttribute(buffer, type);
  proto.getAttributes = function () {
    const list = getAttributes.call(this);
    if (!done.has(list)) {
      done.add(list);
      packed.delete(this);
      const sources = list.filter(shareable);
      if (this.vertexBuffers.length > LIMIT && sources.length > 1) {
        const pack = packOf(this.geometry, sources);
        packed.set(this, pack);
        list.forEach((a, i) => { list[i] = pack.views.get(a) || a; });
        this.vertexBuffers = [...new Set(list.map(a => a.isInterleavedBufferAttribute ? a.data : a))];
        // The first mesh passes its upload step before this file is in place.
        for (const a of list) upload(this, a, VERTEX);
      }
    }
    const pack = packed.get(this);
    if (pack && pack.sources.some((s, i) => s.version !== pack.versions[i])) fill(pack);
    return list;
  };
  geometries.getIndex = function (object) {
    const index = getIndex.call(this, object);
    if (!index || !flatMaterials.has(object.material)) return index;
    const t = turn(index);
    this.updateAttribute(t, INDEX);
    return t;
  };
}
