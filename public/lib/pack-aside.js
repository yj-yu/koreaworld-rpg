// Block packing for the WebGPU renderer. The encoder of tex-pack.js is written for WebGL, so it works in a small WebGL context
// of its own beside the game and hands the finished blocks over as bytes. The context goes again when nothing came for a while.
import { createEncoder, LIMIT } from './tex-pack.js';
const FORMAT = { 'bc7-rgba': 36492, 'astc-4x4': 37808 }, FEATURE = { 'bc7-rgba': 'texture-compression-bc', 'astc-4x4': 'texture-compression-astc' }; // three's names for the formats
const REST = 20000, WAIT = 15000;
let side = null, broken = false, timer = 0, busy = 0;

function open(device) {
  if (side && !side.gl.isContextLost()) return side;
  const canvas = typeof OffscreenCanvas === 'undefined' ? document.createElement('canvas') : new OffscreenCanvas(1, 1);
  const gl = canvas.getContext('webgl2', { antialias: false, depth: false, alpha: false, powerPreference: 'high-performance' });
  const encoder = gl && createEncoder(gl, { bc7: device.features.has(FEATURE['bc7-rgba']) });
  if (!encoder || !device.features.has(FEATURE[encoder.name])) { gl?.getExtension('WEBGL_lose_context')?.loseContext(); return null; }
  return side = { gl, encoder, format: FORMAT[encoder.name] };
}
function rest() {
  clearTimeout(timer);
  timer = setTimeout(() => { if (busy || !side) return; side.gl.getExtension('WEBGL_lose_context')?.loseContext(); side = null; }, REST);
}

// Can pictures be packed for this renderer? Known before the first one.
export function packs(renderer) {
  const device = renderer?.backend?.isWebGPUBackend && renderer.backend.device;
  if (!device || broken) return false;
  return ['bc7-rgba', 'astc-4x4'].some(n => device.features.has(FEATURE[n]));
}
// The levels of a picture from `skip` on: { format, levels }. null when it would suffer from packing or the card cannot do it.
export async function pack(renderer, bitmap, srgb, skip) {
  const w = bitmap.width >> skip, h = bitmap.height >> skip;
  if (!packs(renderer) || w < 4 || h < 4 || w & 3 || h & 3) return null; // WebGPU takes whole blocks only
  busy++; let tex = null, gl = null;
  try {
    const s = open(renderer.backend.device);
    if (!s) { broken = true; return null; }
    gl = s.gl; const until = async f => { for (const t0 = performance.now(); !f(); await new Promise(r => setTimeout(r, 8))) if (gl.isContextLost() || performance.now() - t0 > WAIT) throw Error('Picture packing took too long'); };
    await until(s.encoder.ready);
    tex = gl.createTexture(); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.bindBuffer(gl.PIXEL_UNPACK_BUFFER, null); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
    gl.texImage2D(gl.TEXTURE_2D, 0, srgb ? gl.SRGB8_ALPHA8 : gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, bitmap); gl.generateMipmap(gl.TEXTURE_2D);
    const e = s.encoder.encode(tex, bitmap.width, bitmap.height, Math.floor(Math.log2(Math.max(bitmap.width, bitmap.height))) + 1, srgb, 'bytes', skip);
    await until(() => e.done());
    return e.finish(LIMIT) ? { format: s.format, levels: e.levels } : null;
  } catch (e) { if (!gl?.isContextLost()) { broken = true; console.warn('Pictures stay unpacked', e); } return null; }
  finally { if (tex && !gl.isContextLost()) gl.deleteTexture(tex); busy--; rest(); }
}
