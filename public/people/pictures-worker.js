// Opens pictures and packs away from the frame: fetch, resize, all smaller steps, and packing for the graphics chip (squeeze.js).
import { squeeze, half, second } from './squeeze.js';
import { openPack, free } from './pack.js';
import { get } from './fetch.js';

const straight = { premultiplyAlpha: 'none', colorSpaceConversion: 'none' };
self.onmessage = async ({ data: { id, url, w, h, half: less, use, kind, pack } }) => {
  try {
    if (pack) { const out = await openPack(pack); free(pack); self.postMessage({ id, out }, [...new Set(Object.values(out.a).map(x => x.buffer))]); return; }
    const blob = await get(url, 'blob');
    let b = await createImageBitmap(blob, straight); w ||= b.width >> (less ? 1 : 0); h ||= b.height >> (less ? 1 : 0); if (kind) { w -= w % 4; h -= h % 4; }          // whole blocks only
    if (b.width !== w || b.height !== h) { b.close(); b = await createImageBitmap(blob, { ...straight, resizeWidth: w, resizeHeight: h, resizeQuality: 'medium' }); }
    const c = new OffscreenCanvas(w, h).getContext('2d', { willReadFrequently: true }); c.drawImage(b, 0, 0); b.close();
    let step = { data: c.getImageData(0, 0, w, h).data, w, h }; c.canvas.width = c.canvas.height = 0; const levels = []; if (use === 'pair') second(step.data);
    for (;;) { levels.push({ width: step.w, height: step.h, data: kind ? squeeze(kind, use, step.data, step.w, step.h) : new Uint8Array(step.data.buffer) }); const last = step; if (last.w > 1 || last.h > 1) step = half(last.data, last.w, last.h, use === 'slope'); if (kind) free(last.data.buffer); if (step === last) break; }
    self.postMessage({ id, out: levels }, levels.map(l => l.data.buffer));
  } catch (e) { self.postMessage({ id, error: String(e?.message || e) }); }
};
