// A drawn sheet kept packed on the graphics chip: one byte a pixel instead of four, with all smaller steps (people/squeeze.js, in a worker).
//   const map = await pack(THREE, renderer, canvas); null where the chip or the renderer cannot take it, then use the canvas itself.
import { kindOf, FORMAT } from '../../people/squeeze.js';
export const canPack = renderer => { const gl = renderer?.getContext?.(); return typeof Worker === 'function' && typeof OffscreenCanvas === 'function' && gl?.getExtension && !renderer.isWebGPURenderer ? kindOf(gl) : null; };
export async function pack(THREE, renderer, canvas) {
  const kind = canPack(renderer); if (!kind || canvas.width % 4 || canvas.height % 4) return null; let w = null, url = '';
  try {
    // packed pictures cannot be turned over while they are sent, so this one is drawn upside down
    const up = new OffscreenCanvas(canvas.width, canvas.height), c = up.getContext('2d'); c.translate(0, canvas.height); c.scale(1, -1); c.drawImage(canvas, 0, 0); url = URL.createObjectURL(await up.convertToBlob()); up.width = up.height = 0;
    w = new Worker(new URL('../../people/pictures-worker.js', import.meta.url), { type: 'module' });
    const levels = await new Promise((ok, no) => { const t = setTimeout(() => no(Error('slow')), 60000); w.onmessage = e => { clearTimeout(t); e.data.error ? no(Error(e.data.error)) : ok(e.data.out); }; w.onerror = e => { clearTimeout(t); no(Error(e.message || 'worker')); }; w.postMessage({ id: 1, url, use: 'colour', kind }); });
    const t = new THREE.Texture(); return Object.assign(t, { mipmaps: levels, image: { data: levels[0].data, width: canvas.width, height: canvas.height }, isCompressedTexture: true, format: FORMAT[kind].colour, flipY: false, generateMipmaps: false, magFilter: 1006, minFilter: 1008, colorSpace: THREE.SRGBColorSpace, anisotropy: 4, needsUpdate: true });
  } catch (e) { console.warn('sheet stays unpacked:', e.message); return null; } finally { w?.terminate(); if (url) URL.revokeObjectURL(url); }
}
