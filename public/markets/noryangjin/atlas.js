// The pictures of the fish market: seafood.webp (1024 x 1024, shared by all markets) with sheet.webp (signs, boards, tanks, food) below it.
// A worker joins and packs them at half a byte a pixel (1.2 MB with all smaller steps). Until it is done everything shows in plain colours.
import seafood, { plain } from '../sheets/seafood.js';
import own, { SIZE as OWN } from './sheet.js';
export const SIZE = [1024, 1024 + OWN[1]];
export const RELIEF = {}; // height of a heap by name: { up, w, d, h: 17 x 13 bytes }
const [W, H] = SIZE, rect = (x, y, w, h, e = 1) => [(x + e) / W, (y + h - e) / H, (x + w - e) / W, (y + e) / H]; // left, foot, right, top
export function cellsOf() {
  const cells = {};
  for (const [k, v] of Object.entries(seafood)) { cells[k] = rect(v.at % 4 * 256, (v.at / 4 | 0) * 192, 256, 192, 3); RELIEF[k] ||= { up: v.up, w: v.w, d: v.d, h: Uint8Array.from(atob(v.h), c => c.charCodeAt(0)) }; }
  for (const [k, [x, y, w, h]] of Object.entries(plain)) cells[k] = rect(x, y, w, h, 2); for (const [k, [x, y, w, h]] of Object.entries(own)) cells[k] = rect(x, y + 1024, w, h); return cells;
}
/** what the graphics chip reads */
export function kindOf(gl) { const has = n => !!gl?.getExtension?.(n); return has('WEBGL_compressed_texture_s3tc') ? 'dxt' : has('WEBGL_compressed_texture_etc') ? 'etc' : null; }
export function atlas(T, gl, ready) {
  const cells = cellsOf(), white = new T.DataTexture(new Uint8Array([200, 200, 200, 255]), 1, 1); white.needsUpdate = true; let dead = false, w = null; const A = { tex: white, cells, done: false, dispose() { dead = true; w?.terminate(); A.tex.dispose(); } };
  if (typeof Worker === 'undefined' || !ready) return A;
  const kind = kindOf(gl); w = new Worker(new URL('./pack-worker.js', import.meta.url), { type: 'module' });
  w.onerror = () => { w?.terminate(); w = null; };
  w.onmessage = ({ data }) => {
    w.terminate(); w = null; if (dead || data.error) { if (data.error) console.warn('fish market pictures', data.error); return; }
    const m = data.mips, t = new T.DataTexture(m[0].data, W, H, kind ? kind === 'dxt' ? 33776 : 37492 : 1022, kind ? 1009 : 33635); t.mipmaps = m;
    if (kind) { t.isCompressedTexture = true; t.isDataTexture = false; t.image = { width: W, height: H }; } else t.internalFormat = 'RGB565';
    t.minFilter = 1008; t.magFilter = 1006; t.generateMipmaps = false; t.anisotropy = 4; t.flipY = false; t.needsUpdate = true; white.dispose(); A.tex = t; A.done = true; ready(t);
  };
  w.postMessage({ files: ['../sheets/seafood.webp', './sheet.webp'].map(f => new URL(f, import.meta.url).href), w: W, h: H, kind }); return A;
}
