// The shade that drifting clouds throw on the city by day. public/app-ext/cloud-shade.js works out a small map of it on the
// CPU, a few rows a frame. In the WebGL renderer the map travels in the light of the street glow. Here a light whose map is new
// in every picture has every object written again, so the map lies in a buffer in the group that all objects share.
// The WebGL 2 backend has no storage buffers and keeps the one sun of the viewer's own place.
import { StorageBufferAttribute, Vector4 } from 'three/webgpu';
import { Fn, If, cameraWorldMatrix, float, mix, positionView, renderGroup, storage, uint, uniform, vec2, vec4 } from 'three/tsl';
import { SIZE } from '../../../public/app-ext/cloud-shade.js';

const STORAGE = 3; // AttributeType.STORAGE of Three, which it does not export
// Two neighbours in a row share a word: how much sun, and how far the viewer's own sun counts, as bytes. Two words a pixel.
const words = new Uint32Array(SIZE * SIZE), data = new StorageBufferAttribute(words, 1);
const cells = storage(data, 'uint', data.count).toReadOnly().setGroup(renderGroup).setName('cloudShade');
// x: parts of the map to a metre, y and z: where the world begins in it, w: one over the viewer's own share of the sun, 0 without clouds
const place = uniform(new Vector4()).setGroup(renderGroup);

export function pack(px, out = words) {
  for (let j = 0, k = 0; j < SIZE; j++) for (let i = 0; i < SIZE; i++, k++) {
    const a = k * 4, b = i < SIZE - 1 ? a + 4 : a;
    out[k] = px[a] | px[a + 1] << 8 | px[b] << 16 | px[b + 1] << 24;
  }
  return out;
}

// How much stronger or weaker the sun is here than where the viewer stands. The place in the world comes from the one before the
// eye, which every lit shader has: cars already hand on as many values as fit.
export const cloudShare = () => Fn(() => {
  const share = float(1).toVar();
  If(place.w.greaterThan(0), () => {
    const spot = cameraWorldMatrix.mul(vec4(positionView, 1)).toVar();
    const at = vec2(spot.x.mul(place.x).add(place.y), spot.z.mul(place.x).negate().add(place.z)).mul(SIZE).sub(.5).clamp(0, SIZE - 1).toVar();
    const cell = at.floor().min(vec2(SIZE - 1, SIZE - 2)).toVar(), part = at.sub(cell).toVar(), first = uint(cell.y).mul(SIZE).add(uint(cell.x)).toVar();
    const row = k => { const w = cells.element(k).toVar(); return vec4(w.bitAnd(255), w.shiftRight(8).bitAnd(255), w.shiftRight(16).bitAnd(255), w.shiftRight(24)); };
    const both = mix(row(first), row(first.add(SIZE)), part.y).toVar(), t = mix(both.xy, both.zw, part.x).div(255);
    share.assign(t.x.mul(place.w).add(t.y));
  });
  return share;
})();

let sent = null, version = -1;
export const cloudShade = {
  off: false, place: place.value, // off is for comparing
  // Runs before the world is drawn. clouds: what createCloudShade returns.
  follow(renderer, clouds) {
    if (this.off || !clouds?.stats.on || !renderer.backend.isWebGPUBackend) { place.value.w = 0; return; }
    const { light, map } = clouds, m = light.shadow.matrix.elements;
    place.value.set(m[0], m[12], m[13], light.distance);
    if (sent === map && version === map.version) return;
    sent = map; version = map.version;
    pack(map.image.data); data.needsUpdate = true;
    // Objects that did not change ask for no upload, so do it here.
    renderer._attributes.update(data, STORAGE);
  },
};
