// Ported TSL shaders against the shipped GLSL, pixel by pixel.
// WebGPU runs on the software adapter, so this checks looks, not speed.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { launch } from './helpers/webgpu-browser.mjs';
import { THREE_EDITS } from '../scripts/vite-webgpu.mjs';
import { sampled } from './helpers/coverage.mjs';
import { ROOM } from '../src/webgpu/lean-wgsl.js';

const root = process.cwd(), types = { '.js': 'text/javascript', '.json': 'application/json', '.html': 'text/html' };
const server = http.createServer((req, res) => {
  const rel = decodeURIComponent(req.url.split('?')[0]).replace(/^\/three\//, '/node_modules/three/build/'), file = path.join(root, rel);
  if (!file.startsWith(root + path.sep) || !fs.existsSync(file)) return void res.writeHead(404).end();
  res.writeHead(200, { 'content-type': types[path.extname(file)] || 'application/octet-stream' });
  // The same corrections to Three as in the build.
  if (file.endsWith('three.tsl.js')) return void res.end(THREE_EDITS.reduce((code, [from, to]) => code.replace(from, () => to), fs.readFileSync(file, 'utf8')));
  fs.createReadStream(file).pipe(res);
});
await new Promise(r => server.listen(0, '127.0.0.1', r));
const browser = await launch();
// Rounding on hard edges differs between drivers. A wrong formula moves far more pixels than this.
const LIMIT = { mean: .25, share: .004 };
let compared = 0;
try {
  // Each scene needs fresh globals. Release its WebGL or WebGPU context
  // as soon as the pixels are copied out, including on a failed draw.
  async function withPage(read) {
    const page = await browser.newPage();
    try {
      await page.goto(`http://127.0.0.1:${server.address().port}/tests/webgpu/page.html`);
      await page.waitForFunction('window.ready');
      return await read(page);
    } finally {
      await page.close();
    }
  }
  // node tests/webgpu-parity.mjs [name...]
  // A pull request draws one scene of each kind. A direct run draws all of them.
  const only = process.argv.length > 2 ? process.argv.slice(2) : sampled ? ['roads', 'wall', 'letters', 'car', 'headlamps', 'lampShadows', 'tree', 'props', 'lake', 'riverLights', 'cityLights', 'lighthouse', 'people', 'crowd'] : [], names = (await withPage(p => p.evaluate('window.names'))).filter(n => !only.length || only.includes(n));
  for (const name of names) {
    const [ref, ...ports] = await Promise.all(['glsl', 'webgpu', 'webgl2'].map(m =>
      withPage(p => p.evaluate(([m, n]) => window.draw(m, n), [m, name]))));
    assert.deepEqual(ref.errors, [], name + ' GLSL');
    assert.equal(new Set(Object.values(ref.shots)).size, Object.keys(ref.shots).length, name + ': two views are the same picture');
    ports.forEach((out, i) => {
      const mode = ['webgpu', 'webgl2'][i];
      if (out.skipped) return console.log(`[SKIP] ${name} ${mode}: ${out.skipped}`);
      assert.deepEqual(out.errors, [], `${name} ${mode}`);
      if (mode === 'webgpu') assert.ok(out.room.bytes <= ROOM, `${name}: ${out.room.name} needs ${out.room.bytes} bytes for its variables, Safari takes ${ROOM}`);
      for (const [view, data] of Object.entries(ref.shots)) {
        const a = Buffer.from(data, 'base64'), b = Buffer.from(out.shots[view], 'base64');
        assert.ok(new Set(a).size > 20, `${name} ${view}: reference is blank`);
        let sum = 0, far = 0;
        for (let p = 0; p < a.length; p += 4) {
          const d = Math.max(Math.abs(a[p] - b[p]), Math.abs(a[p + 1] - b[p + 1]), Math.abs(a[p + 2] - b[p + 2]));
          sum += d; if (d > 8) far++;
        }
        const mean = sum / (a.length / 4), share = far / (a.length / 4);
        assert.ok(mean < LIMIT.mean && share < LIMIT.share, `${name} ${mode} ${view}: mean ${mean.toFixed(3)}, ${(share * 100).toFixed(2)}% of pixels differ`);
        console.log(`[PASS] ${name} ${mode} ${view}: mean ${mean.toFixed(3)} of 255, ${(share * 100).toFixed(3)}% over 8`);
        compared++;
      }
    });
  }
} finally { await browser.close(); server.close(); }
assert.ok(compared, 'nothing compared');
