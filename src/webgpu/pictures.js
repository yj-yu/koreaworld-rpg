// One picture on the graphics card for all textures that show the same image.
// The parts of one model often hold clones of one picture, one for each material and slot. WebGLRenderer uploads the
// image once for all of them. The node renderer uploads it once for each: at Gangnam that was 20 copies of three
// pictures, 91 MB on a phone. Samplers stay separate, so repeat and filter may differ from clone to clone.
const plain = t => !!t.source && !t.isRenderTargetTexture && !t.isDepthTexture && !t.isFramebufferTexture && !t.isStorageTexture
  && !t.isExternalTexture && !t.isVideoTexture && !t.isHTMLTexture && !t.isCubeTexture && !t.isData3DTexture;
const keyOf = (t, o) => [o.width, o.height, o.depth, o.levels, t.format, t.type, t.internalFormat, t.colorSpace, t.flipY, t.premultiplyAlpha, t.unpackAlignment, !!t.isArrayTexture, !!t.isDataArrayTexture].join();

export function sharePictures(backend) {
  const { createTexture, updateTexture, generateMipmaps, destroyTexture } = backend;
  const sources = new WeakMap(), used = new WeakMap(); // source -> key -> picture, texture -> picture
  const stats = { saved: 0 };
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
    const picture = known || { keys, key, users: 0, version: NaN, fresh: false, data: { texture: data.texture, textureDescriptorGPU: data.textureDescriptorGPU, format: data.format, initialized: true } };
    if (!known) keys.set(key, picture);
    picture.users++; used.set(texture, picture);
  };
  backend.updateTexture = function (texture, options) {
    const picture = used.get(texture);
    if (picture) {
      if (picture.version === texture.source.version) return;
      picture.version = texture.source.version; picture.fresh = true;
    }
    updateTexture.call(this, texture, options);
  };
  backend.generateMipmaps = function (texture) {
    const picture = used.get(texture);
    if (picture) { if (!picture.fresh) return; picture.fresh = false; }
    generateMipmaps.call(this, texture);
  };
  backend.destroyTexture = function (texture, standIn) {
    const picture = used.get(texture);
    if (picture && !standIn) {
      used.delete(texture);
      if (--picture.users) { this.delete(texture); return; }
      picture.keys.delete(picture.key);
    }
    destroyTexture.call(this, texture, standIn);
  };
  return stats;
}
