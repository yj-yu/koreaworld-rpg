// A drawn picture goes to the graphics card a band of rows at a time, one band a frame, instead of all at once on the frame that
// first draws it: a 1024 x 1764 board atlas held a phone frame for 10 to 17 ms in one piece, a band of 128 rows about 1 ms.
// three keeps the texture as its own: it makes the empty storage (with room for the small mips) and then counts the picture as sent,
// so it never sends the whole picture again unless the owner asks (needsUpdate) or the context is lost and back.
// The bands come from the same canvas with the unpack settings three uses, so the pixels on the card are the same.
// One band a frame for all pictures together. Code that shows the texture waits for the promise (a band not sent yet reads as
// transparent black).
const ROW_PX = 131072; // pixels in one band: 1024 x 128 (512 KB)
const NEAREST = 1003, LINEAR = 1006, RGBA = 1023, RED = 1028, UBYTE = 1009; // three's filters, RGBAFormat, RedFormat and UnsignedByteType
const later = f => (globalThis.requestAnimationFrame || (g => setTimeout(g, 16)))(f);

// the card has the texture's current picture
export const onCard = (renderer, texture) => !!renderer?.properties?.has?.(texture) && renderer.properties.get(texture).__version === texture.version;

const queue = [];
let pumping = false;
function pump() {
  const job = queue[0];
  if (!job) { pumping = false; return; }
  if (job.band()) queue.shift(); // finished (or given up): the next picture starts on the next frame
  later(pump);
}

// Resolves true once the whole picture is on the card (also when it was already), false when it is not sent in bands here
// (the WebGPU renderer, no WebGL2, a picture three would resize or convert, a lost context, the texture disposed or redrawn on the way).
// On false three sends it whole when it is next drawn, as before.
export function sendInStrips(texture, { renderer = globalThis.__game?.renderer, px = ROW_PX } = {}) {
  const image = texture?.image, gl = renderer?.getContext?.(), state = renderer?.state;
  if (renderer?.isWebGPURenderer) return Promise.resolve(false); // its context is a stand-in: the empty storage would count as the sent picture
  if (!image || !gl || !state?.pixelStorei || !state.bindTexture || !renderer.properties?.has || !renderer.initTexture) return Promise.resolve(false);
  if (onCard(renderer, texture)) return Promise.resolve(true);
  const W = image.width, H = image.height, max = renderer.capabilities?.maxTextureSize || 4096;
  const plain = typeof gl.texStorage2D === 'function' && texture.isCanvasTexture && texture.type === UBYTE
    && (texture.format === RGBA || texture.format === RED && texture.colorSpace === '' && gl.RED !== undefined)
    && !texture.mipmaps?.length && texture.internalFormat === null && !texture.premultiplyAlpha && !texture.onUpdate
    && ['', 'srgb', 'srgb-linear'].includes(texture.colorSpace) && W > 0 && H > 0 && W <= max && H <= max
    && (globalThis.HTMLCanvasElement && image instanceof HTMLCanvasElement || globalThis.OffscreenCanvas && image instanceof OffscreenCanvas);
  if (!plain || gl.isContextLost()) return Promise.resolve(false);
  const source = texture.source, step = Math.max(16, Math.floor(px / W));
  // vite-three-lean marks storage eligible for block compression as
  // mutable. It may already be BC7 or ASTC. Only a whole upload can
  // redefine it as RGBA and notify the packer of the new picture.
  if (renderer.properties.has(source) && renderer.properties.get(source).__fixed === false) return Promise.resolve(false);
  source.dataReady = false;
  try { renderer.initTexture(texture); } catch { return Promise.resolve(false); } finally { source.dataReady = true; } // storage only, the bands follow
  const props = renderer.properties.get(texture), handle = props.__webglTexture, version = texture.version;
  if (!handle) return Promise.resolve(false);
  return new Promise(resolve => {
    let y = 0;
    const band = () => {
      // three sent it whole meanwhile (needsUpdate, a restored context), or it is gone or resized: nothing left to do here
      const mine = renderer.properties.has(texture) && renderer.properties.get(texture) === props && props.__webglTexture === handle;
      if (gl.isContextLost() || !mine || texture.version !== version || image.width !== W || image.height !== H) {
        if (!gl.isContextLost() && mine && texture.version === version) texture.needsUpdate = true; // resized: whole, as before
        resolve(false);
        return true;
      }
      const h = Math.min(step, H - y);
      state.bindTexture(gl.TEXTURE_2D, handle);
      state.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, texture.flipY);
      state.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
      state.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE); // what three picks when the primaries match (sRGB and linear sRGB)
      state.pixelStorei(gl.UNPACK_ALIGNMENT, texture.unpackAlignment);
      state.pixelStorei(gl.UNPACK_ROW_LENGTH, 0);
      state.pixelStorei(gl.UNPACK_SKIP_PIXELS, 0);
      state.pixelStorei(gl.UNPACK_SKIP_ROWS, y); // with a flipped picture rows count in the flipped picture, so source and target rows match
      try { gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, y, W, h, texture.format === RED ? gl.RED : gl.RGBA, gl.UNSIGNED_BYTE, image); }
      finally { state.pixelStorei(gl.UNPACK_SKIP_ROWS, 0); }
      y += h;
      if (y < H) return false;
      if (texture.generateMipmaps && texture.minFilter !== NEAREST && texture.minFilter !== LINEAR) gl.generateMipmap(gl.TEXTURE_2D); // the small mips once, after the last band
      resolve(true);
      return true;
    };
    queue.push({ band });
    if (!pumping) { pumping = true; later(pump); }
  });
}
