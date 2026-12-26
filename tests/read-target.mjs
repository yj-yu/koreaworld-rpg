// One-off stills read their pixels a frame later on WebGL2 (public/ui/read-target.js): the right pixels come back, the caller
// gets a promise, and ?rt=sync or a WebGL1 context keep the old answer at once.
// Run: node tests/read-target.mjs (needs Playwright's Chromium, CHROMIUM_PATH optional)
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { launch } from './helpers/webgpu-browser.mjs';

const src = readFileSync(new URL('../public/ui/read-target.js', import.meta.url), 'utf8');
const browser = await launch();
try {
  const page = await browser.newPage();
  await page.setContent('<canvas id="c" width="8" height="4"></canvas>');
  const r = await page.evaluate(async src => {
    const url = URL.createObjectURL(new Blob([src], { type: 'text/javascript' })), { readTarget, whenRead } = await import(url);
    const shot = async (kind, defer = false) => {
      const cv = document.createElement('canvas'); cv.width = 8; cv.height = 4;
      const gl = cv.getContext(kind, { preserveDrawingBuffer: true }); gl.clearColor(1, 0, .5, 1); gl.clear(gl.COLOR_BUFFER_BIT);
      let scheduled = 0;
      const renderer = { setRenderTarget() {}, getContext: () => gl };
      if (defer) renderer.deferReadback = poll => {
        scheduled++;
        requestAnimationFrame(() => poll());
        return true;
      };
      const out = new Uint8Array(8 * 4 * 4), got = readTarget(renderer, null, 8, 4, out);
      const later = typeof got?.then === 'function', seen = [...await whenRead([got], px => px.slice(0, 4))];
      return { scheduled, later, seen, same: out.every((v, i) => v === [255, 0, 128, 255][i % 4]) };
    };
    return { two: await shot('webgl2'), one: await shot('webgl'), paced: await shot('webgl2', true) };
  }, src);
  assert.equal(r.two.later, true, 'WebGL2 answers a frame later'); assert.deepEqual(r.two.seen, [255, 0, 128, 255]); assert.ok(r.two.same, 'every pixel read');
  assert.equal(r.one.later, false, 'WebGL1 answers at once'); assert.ok(r.one.same);
  assert.deepEqual(r.paced, { ...r.two, scheduled: 1 }, 'paced read copies the same pixels once');
  console.log('read-target: 3 passed');
} finally { await browser.close(); }
