// The full 2048 px pictures of asphalt, paving, grass and leaves (4.2 MB) take the place of the 512 px start pair
// (src/pbr-textures.js) once the line has nothing more urgent. The start pair is the same picture two mip levels down, so
// the new one is first held at that level and then opened up over a second: the ground gets finer, nothing jumps.
import { sendInStrips } from './picture-strips.js';
const LEVELS = 2, OPEN = 1200, REST = 1500, PATIENCE = 60000;
const sleep = ms => new Promise(done => setTimeout(done, ms));

// Bytes per ms of what this page has loaded so far. A cached file counts as fast: the full pair is then likely cached, too.
export function lineRate(entries) {
  let bytes = 0, from = Infinity, to = 0;
  for (const e of entries) if (/\/textures\//.test(e.name) && e.responseEnd) { bytes += e.encodedBodySize; from = Math.min(from, e.startTime); to = Math.max(to, e.responseEnd); }
  return bytes / Math.max(1, to - from);
}

// playing(): the loading screen is gone. busy(): city tiles are on their way.
export async function quietLine({ playing, busy, now = () => performance.now(), wait = sleep }) {
  for (let since = 0, start = 0; ; await wait(300)) {
    if (!playing()) continue;
    const t = now();
    start ||= t;
    if (busy()) since = 0; else since ||= t;
    if (since && t - since >= REST || t - start >= PATIENCE) return;
  }
}

// load(name): the full picture as an ImageBitmap texture. again(): the start pair, anew. Resolves when the full pair is on show.
export async function fullScans({ renderer, street, load, again, quiet, frame = requestAnimationFrame }) {
  const gl = renderer.getContext(), canvas = renderer.domElement;
  const show = (both, on) => { [street.tScanTint.value, street.tScanRelief.value] = both; street.uScans.value = on; };
  let life = 0, full = null, at = null;
  // A lost context takes the full pair with it, whose pixels are not kept. Start over: the start pair, then the full one.
  canvas.addEventListener('webglcontextlost', () => {
    life++;
    if (!full) return; // the start pair keeps its pixels
    show([null, null], 0);
    for (const t of full) t.dispose();
    full = null;
  });
  canvas.addEventListener('webglcontextrestored', async () => {
    const mine = life, both = !street.uScans.value && await again();
    if (both) { if (mine === life && !street.uScans.value) show(both, 1); else for (const t of both) t.dispose(); }
    await at; // a run that noticed the loss ends by itself
    if (mine === life) at = sharpen();
  });
  // The finest level the card may read of each. three keeps no such setting.
  const finest = (pair, lod) => {
    for (const t of pair) { renderer.state.bindTexture(gl.TEXTURE_2D, renderer.properties.get(t).__webglTexture); gl.texParameterf(gl.TEXTURE_2D, gl.TEXTURE_MIN_LOD, lod); }
    renderer.state.unbindTexture();
  };
  async function sharpen() {
    await quiet();
    const mine = life, stale = () => life !== mine || gl.isContextLost(), pair = [];
    // One after the other: unpacked, each takes 16 MB of memory.
    for (const name of ['scan_tint', 'scan_relief']) {
      const t = stale() ? null : await load(name), image = t?.image;
      if (t) pair.push(t);
      const sent = !t || stale() ? null : image.close ? await sendInStrips(renderer, t, stale, true) : 0;
      if (sent) { t.image = { width: image.width, height: image.height }; await renderer.texPack?.sheet?.(t); } // blocks on the card: a quarter of the memory
      else if (sent === 0) { await globalThis.__koopWork?.turn(); if (!stale()) renderer.initTexture(t); }
      image?.close?.();
      if (sent === null || stale()) { for (const p of pair) p.dispose(); return; }
    }
    const old = [street.tScanTint.value, street.tScanRelief.value];
    finest(pair, LEVELS);
    show(full = pair, 1);
    for (const t of old) t?.dispose();
    await new Promise(done => {
      let t0 = 0;
      const step = t => {
        if (stale()) return done();
        t0 ||= t;
        const k = Math.min(1, (t - t0) / OPEN);
        finest(pair, LEVELS * (1 - k));
        if (k < 1) frame(step); else done();
      };
      frame(step);
    });
  }
  await (at = sharpen());
}
