// The picture pipeline of the WebGPU build on a small street, with both backends and every tier.
// Software adapters: this checks looks, not speed. node tests/webgpu-pipeline.mjs [folder for pictures]
import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { launch } from './helpers/webgpu-browser.mjs';
import { webgpuPlugin } from '../scripts/vite-webgpu.mjs';

const root = process.cwd(), save = process.argv[2], types = { '.js': 'text/javascript', '.html': 'text/html' }, W = 480, H = 270;
const plugin = webgpuPlugin(), self = { error(m) { throw Error(m); } };
const server = http.createServer((req, res) => {
  const rel = decodeURIComponent(req.url.split('?')[0]).replace(/^\/three\//, '/node_modules/three/build/'), file = path.join(root, rel);
  if (!file.startsWith(root + path.sep) || !fs.existsSync(file)) return void res.writeHead(404).end();
  res.writeHead(200, { 'content-type': types[path.extname(file)] || 'application/octet-stream' });
  // The same small changes to Three as in the build.
  if (/build\/three\.tsl\.js$/.test(file)) return void res.end(plugin.transform.call(self, fs.readFileSync(file, 'utf8'), file).code);
  fs.createReadStream(file).pipe(res);
});
await new Promise(r => server.listen(0, '127.0.0.1', r));
const browser = await launch();
const at = (a, x, y) => [...a.subarray((y * W + x) * 4, (y * W + x) * 4 + 3)];
const luma = (a, x, y, r = 3) => { let s = 0, n = 0; for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) { const p = at(a, x + i, y + j); s += .21 * p[0] + .72 * p[1] + .07 * p[2]; n++; } return s / n; };
const diff = (a, b) => { let s = 0; for (let i = 0; i < a.length; i += 4) s += Math.max(Math.abs(a[i] - b[i]), Math.abs(a[i + 1] - b[i + 1]), Math.abs(a[i + 2] - b[i + 2])); return s / (a.length / 4); };
try {
  for (const mode of ['webgl2', 'webgpu']) {
    const page = await browser.newPage();
    page.on('pageerror', e => console.log('PE', e.message));
    page.on('console', m => m.type() === 'error' && console.log('   ', m.text().slice(0, 1200)));
    await page.goto(`http://127.0.0.1:${server.address().port}/tests/webgpu/pipeline.html?touch=0`);
    await page.waitForFunction('window.ready');
    const up = await page.evaluate(m => window.start(m), mode);
    if (up.skipped) { console.log(`[SKIP] ${mode}: ${up.skipped}`); continue; }
    const shot = async name => {
      const a = Buffer.from(await page.evaluate(() => api.shot()), 'base64');
      if (save) { const ppm = Buffer.alloc(W * H * 3); for (let i = 0; i < W * H; i++) a.copy(ppm, i * 3, i * 4, i * 4 + 3); fs.writeFileSync(path.join(save, `${mode}-${name}.ppm`), Buffer.concat([Buffer.from(`P6 ${W} ${H} 255\n`), ppm])); }
      return a;
    };
    for (const [quality, tier] of [['med', 'medium'], ['low', 'phone'], ['high', 'high'], ['ultra', mode === 'webgpu' ? 'top' : 'high']]) {
      assert.equal(await page.evaluate(q => api.use(q), quality), tier);
      await page.evaluate(() => api.draw(24));
      const a = await shot(tier);
      assert.equal(await page.evaluate(() => api.picture.failed), false, mode + ' ' + tier);
      assert.deepEqual(await page.evaluate(() => api.errors), [], mode + ' ' + tier);
      assert.ok(new Set(a).size > 40, `${mode} ${tier}: blank`);
      await page.evaluate(() => api.draw(5));
      const still = diff(a, await shot(tier + '-still'));
      assert.ok(still < 1.2, `${mode} ${tier}: a still view moves by ${still}`);
      const green = at(a, 376, 154);
      assert.ok(green[1] > 1.5 * green[0] && green[1] > 1.5 * green[2], `${mode} ${tier}: a material with its own fragment is missing, ${green}`);
      // Shade behind the wall, and the open ground beside it, both under the same sky.
      assert.ok(luma(a, 215, 152) < .75 * luma(a, 440, 152), `${mode} ${tier}: no sun shadow`);
      // Walk a box and a row of instances to the right and left. A trail shows as red on grey ground.
      await page.evaluate(() => { for (let i = 1; i < 9; i++) { api.mover.position.x = -2 + i * .25; api.place(3 - i * .15); api.draw(1); } });
      const walked = await shot(tier + '-walked');
      let trail = 0;
      for (let y = 120; y < 162; y++) for (let x = 206; x < 222; x++) { const [r, g] = at(walked, x, y); if (r > g * 1.35 + 6) trail++; }
      assert.ok(trail < 8, `${mode} ${tier}: ${trail} pixels of trail`);
      await page.evaluate(() => { api.mover.position.x = -2; api.place(3); api.draw(12); });
      // Three skips objects that did not change. None of them may keep the motion of an older camera or its own last step.
      const move = await page.evaluate(async () => {
        const out = {};
        api.camera.position.x += .4; api.draw(1); out.walk = await api.motion(); api.draw(2); out.stop = await api.motion();
        api.mover.position.x += .1; api.draw(1); out.box = await api.motion(); api.draw(2); out.boxStop = await api.motion();
        api.place(2.85); api.draw(1); out.copies = await api.motion(); api.draw(1); out.copiesStop = await api.motion();
        api.camera.position.x -= .4; api.place(3); api.mover.position.x = -2; api.draw(12);
        return out;
      });
      for (const k of ['stop', 'boxStop', 'copiesStop']) assert.ok(move[k] < 1e-4, `${mode} ${tier}: still things move, ${k} ${move[k]}`);
      assert.ok(move.walk > .1, `${mode} ${tier}: the camera walked but nothing moved, ${move.walk}`);
      // x scale of the camera times metres over distance to the front face
      assert.ok(Math.abs(move.box / (.974 * .1 / 8.5) - 1) < .1, `${mode} ${tier}: a moving box, ${move.box}`);
      assert.ok(Math.abs(move.copies / (.974 * .15 / 13.7) - 1) < .1, `${mode} ${tier}: moving copies, ${move.copies}`);
      console.log(`[PASS] ${mode} ${tier}: shadow, no trail (${trail} px), still view changes by ${still.toFixed(2)} of 255`);
    }
  }
} finally { await browser.close(); server.close(); }
