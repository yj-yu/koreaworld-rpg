import { LinearFilter, RGBAFormat, UnsignedByteType } from 'three/webgpu';

// One picture on the graphics card for all textures that show the same image.
// The parts of one model often hold clones of one picture, one for each material and slot. WebGLRenderer uploads the
// image once for all of them. The node renderer uploads it once for each: at Gangnam that was 20 copies of three
// pictures, 91 MB on a phone. Samplers stay separate, so repeat and filter may differ from clone to clone.
const plain = t => !!t.source && !t.isRenderTargetTexture && !t.isDepthTexture && !t.isFramebufferTexture && !t.isStorageTexture
  && !t.isExternalTexture && !t.isVideoTexture && !t.isHTMLTexture && !t.isCubeTexture && !t.isData3DTexture;
const keyOf = (t, o) => [o.width, o.height, o.depth, o.levels, t.format, t.type, t.internalFormat, t.colorSpace, t.flipY, t.premultiplyAlpha, t.unpackAlignment, !!t.isArrayTexture, !!t.isDataArrayTexture].join();

// Finished colour pictures, the same ones as in scripts/vite-three-lean.mjs. A picture painted in parts is never finished.
const packs = (t, o) => t.source.dataReady && t.format === RGBAFormat && t.type === UnsignedByteType && t.magFilter === LinearFilter && !t.internalFormat && !t.mipmaps.length
  && !t.isArrayTexture && !t.isDataArrayTexture && !(o.depth > 1) && o.width * o.height >= 32768 && o.width % 4 === 0 && o.height % 4 === 0;

// A picture may be late even after the first ten seconds. Poll less often then. Nothing kept by
// the timer should hold a discarded model, its bindings or the renderer alive.
function look(store, item, note, left, delay) {
  const textures = store.deref(), texture = item.deref(), data = note.deref();
  if (!textures || !texture || !data?.isDefaultTexture || !textures.has(texture) || textures.get(texture) !== data) return;
  const image = texture.image;
  if (image && image.complete !== false) { texture.needsUpdate = true; return; }
  if (--left <= 0) delay = Math.min(2000, delay * 2);
  setTimeout(look, delay, store, item, note, left, delay);
}

// A canvas at rest (lib/canvas-rest.js) or a picture still on its way (lib/picture-stream.js) answers with a size and no pixels.
// WebGLRenderer draws without it and asks again. Three's node renderer noted it as sent with nothing on the card, and the list of
// bindings that wanted it threw. In a compile that left the target of the compile set, and the canvas froze for the visit.
// Now Three's own blank picture holds the place, and the real one is sent once it is there.
export function holdPlaces(textures, backend, { every = 100, tries = 100 } = {}) {
  const { updateTexture } = textures;
  textures.updateTexture = function (texture, options) {
    const generation = updateTexture.call(this, texture, options);
    if (texture.isRenderTargetTexture || texture.isDepthTexture || texture.isFramebufferTexture) return generation;
    const card = backend.get(texture);
    if (card.texture || card.externalTexture) return generation;
    const data = this.get(texture);
    backend.createDefaultTexture(texture);
    data.isDefaultTexture = true;
    setTimeout(look, every, new WeakRef(this), new WeakRef(texture), new WeakRef(data), tries, every);
    return generation;
  };
}

export function sharePictures(backend) {
  const { createTexture, updateTexture, generateMipmaps, destroyTexture } = backend;
  const sources = new WeakMap(), used = new WeakMap(); // source -> key -> picture, texture -> picture
  // done: called with a picture that was just sent, for pack.js.
  const stats = { saved: 0, sent: null };
  // Puts another texture of the card in the place of a picture, for every texture that shows it.
  stats.swap = (renderer, picture, texture, format) => {
    const old = picture.data.texture;
    picture.data.texture = texture; picture.data.format = format;
    const { _textures: textures } = renderer, { bindingUtils: bind } = backend;
    for (const t of picture.textures) {
      const data = backend.get(t);
      for (const k in data) if (k.startsWith('view-')) delete data[k];
      data.texture = texture; data.format = format;
      // Three only makes a bind group again when it is asked to draw something that changed. Here it is made at once.
      for (const group of textures.get(t).bindGroups || []) {
        const kept = backend.get(group); if (!kept.group) continue;
        kept.groups = {}; kept.versions = {}; kept.group = null;
        // Another picture of the group was just thrown away (lib/picture-stream.js). Three makes the group again at its next
        // draw. Made here it would fail halfway, and what it had listed so far would spoil the next group of any object.
        if (group.bindings.some(b => b.isSampler && !b.texture)) continue;
        kept.group = bind.createBindGroup(group, bind.createBindingsLayout(group));
      }
    }
    // Something drawn earlier in this frame may still show the old one.
    setTimeout(() => old.destroy(), 1000);
  };
  stats.pictureOf = texture => used.get(texture);
  // A part was written straight into the picture (copyPart in renderer.js), so its smaller copies have to be made again. Without
  // this they stayed empty, and the letters of every sign a few steps away were missing.
  stats.painted = texture => { const picture = used.get(texture); if (picture) picture.fresh = true; };
  backend.createTexture = function (texture, options) {
    if (!plain(texture)) return createTexture.call(this, texture, options);
    let keys = sources.get(texture.source);
    if (!keys) sources.set(texture.source, keys = new Map());
    const key = keyOf(texture, options), known = keys.get(key), data = this.get(texture);
    if (known) { Object.assign(data, known.data); stats.saved++; }
    else {
      createTexture.call(this, texture, options);
      // Without a descriptor Three fell back to a shared stand-in, which must not be counted or destroyed here.
      if (!data.textureDescriptorGPU) return;
    }
    const picture = known || { keys, key, users: 0, textures: new Set(), packed: null, version: NaN, fresh: false, data: { texture: data.texture, textureDescriptorGPU: data.textureDescriptorGPU, format: data.format, initialized: true } };
    if (!known) keys.set(key, picture);
    picture.users++; picture.textures.add(texture); used.set(texture, picture);
  };
  backend.updateTexture = function (texture, options) {
    const picture = used.get(texture);
    if (picture) {
      if (picture.version === texture.source.version) return;
      picture.version = texture.source.version; picture.fresh = true;
      // Blocks cannot be drawn into, so the picture gets its full form back first.
      if (picture.packed) { const full = picture.packed; picture.packed = null; stats.swap(full.renderer, picture, backend.device.createTexture(picture.data.textureDescriptorGPU), full.format); }
    }
    updateTexture.call(this, texture, options);
    if (picture && stats.sent && packs(texture, options)) stats.sent(picture, texture);
  };
  backend.generateMipmaps = function (texture) {
    const picture = used.get(texture);
    if (picture) { if (!picture.fresh) return; picture.fresh = false; }
    generateMipmaps.call(this, texture);
  };
  backend.destroyTexture = function (texture, standIn) {
    const picture = used.get(texture);
    if (picture && !standIn) {
      used.delete(texture); picture.textures.delete(texture);
      if (--picture.users) { this.delete(texture); return; }
      picture.keys.delete(picture.key);
    }
    destroyTexture.call(this, texture, standIn);
  };
  return stats;
}
