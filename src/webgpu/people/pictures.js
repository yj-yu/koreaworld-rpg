// What the realistic people (public/people) need from the graphics chip beside drawing: which packed pictures it reads,
// whether its limits are high enough, and changing one layer of a stack without touching the others.
import { kindOf } from '../../../public/people/squeeze.js';

const LEAST = { maxTextureDimension2D: 4096, maxTextureArrayLayers: 256, maxSampledTexturesPerShaderStage: 16 };
const LEAST_GL = { MAX_TEXTURE_SIZE: 4096, MAX_ARRAY_TEXTURE_LAYERS: 256, MAX_VERTEX_TEXTURE_IMAGE_UNITS: 8, MAX_TEXTURE_IMAGE_UNITS: 16 };

export function packingOf({ device, gl }) {
  if (!device) return gl ? kindOf(gl) : null;
  const has = n => device.features.has('texture-compression-' + n);
  return has('bc') ? 'bc' : has('astc') && has('etc2') ? 'astc' : null;
}
export function lackingOf({ device, gl }) {
  for (const [name, least] of Object.entries(device ? LEAST : LEAST_GL)) {
    const have = device ? device.limits[name] : gl.getParameter(gl[name]);
    if (have < least) return `${name} ${have}`;
  }
  return '';
}

// levels: [{ width, height, data }], the whole picture first. Three makes the empty stack and never fills it itself,
// because its source says that the data is not ready (public/people/art.js).
export function writeLayer(renderer, texture, layer, levels) {
  renderer.initTexture(texture);
  const { backend } = renderer, { device, gl } = backend, packed = texture.isCompressedTexture === true, own = backend.get(texture);
  if (device) {
    const whole = n => packed ? Math.ceil(n / 4) * 4 : n; // packed pictures are copied in blocks of four, also where the picture is smaller
    levels.forEach(({ width, height, data }, mipLevel) => {
      const w = whole(width), h = whole(height);
      device.queue.writeTexture({ texture: own.texture, mipLevel, origin: [0, 0, layer] }, data, { bytesPerRow: packed ? w * 4 : width * 4, rowsPerImage: packed ? h / 4 : h }, [w, h, 1]);
    });
    return;
  }
  backend.state.bindTexture(gl.TEXTURE_2D_ARRAY, own.textureGPU);
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
  levels.forEach(({ width, height, data }, k) => {
    if (packed) gl.compressedTexSubImage3D(gl.TEXTURE_2D_ARRAY, k, 0, 0, layer, width, height, 1, own.glInternalFormat, data);
    else gl.texSubImage3D(gl.TEXTURE_2D_ARRAY, k, 0, 0, layer, width, height, 1, gl.RGBA, gl.UNSIGNED_BYTE, data);
  });
  backend.state.unbindTexture();
}
