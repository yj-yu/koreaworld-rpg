// Builds people away from the frame: packs in, compact arrays out.
import { createParts } from './parts.js';
import { createStore, createShelf } from './pack.js';
import { get } from './fetch.js';
import { MeshoptSimplifier } from '../lib/meshopt_simplifier.js';
import { loadMotion } from '../avatar/motion-clips.js';

let parts = null; const SIDE = 128, seen = new Map();
const pixels = (base, shelf) => name => { if (!seen.has(name)) seen.set(name, (async () => { const list = await shelf.ready, b = await createImageBitmap(await get(base + list.path(name, 'webp', true), 'blob'), { premultiplyAlpha: 'none', colorSpaceConversion: 'none', resizeWidth: SIDE, resizeHeight: SIDE, resizeQuality: 'medium' }), c = new OffscreenCanvas(SIDE, SIDE).getContext('2d', { willReadFrequently: true }); c.drawImage(b, 0, 0); b.close(); return c.getImageData(0, 0, SIDE, SIDE); })().catch(e => { seen.delete(name); throw e; })); return seen.get(name); };
const buffers = (x, out = []) => { if (ArrayBuffer.isView(x)) out.push(x.buffer); else if (x && typeof x === 'object') for (const k in x) buffers(x[k], out); return out; };

self.onmessage = async ({ data: { id, base, motion, room, look, level, pose } }) => {
  try {
    if (base) { await MeshoptSimplifier.ready; const shelf = createShelf(base); parts = createParts({ base, simplifier: MeshoptSimplifier, pack: createStore(base, undefined, { shelf, room, idle: 15e3 }), pixels: pixels(base, shelf), bank: await loadMotion(motion) }); self.postMessage({ id, out: await parts.start() }); return; }
    const out = await parts.build(look, level, pose); self.postMessage({ id, out }, [...new Set(buffers({ kinds: out.kinds, mesh: out.mesh }))]);
  } catch (e) { self.postMessage({ id, error: `${e?.message || e} ${e?.stack || ''}` }); }
};
