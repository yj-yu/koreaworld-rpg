// Rain, snow and leaves that the GPU moves (src/webgpu/effects/weather.js), on the small street of the pipeline test.
// The WebGL 2 backend has none and keeps the rain of the game. Software adapters: this checks what falls and lands, not speed.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { launch } from './helpers/webgpu-browser.mjs';
import { webgpuPlugin } from '../scripts/vite-webgpu.mjs';
import { TIERS } from '../src/webgpu/light/tiers.js';

const root = process.cwd(), types = { '.js': 'text/javascript', '.html': 'text/html' };
const plugin = webgpuPlugin(), self = { error(m) { throw Error(m); } };
const server = http.createServer((req, res) => {
  const rel = decodeURIComponent(req.url.split('?')[0]).replace(/^\/three\//, '/node_modules/three/build/'), file = path.join(root, rel);
  if (!file.startsWith(root + path.sep) || !fs.existsSync(file)) return void res.writeHead(404).end();
  res.writeHead(200, { 'content-type': types[path.extname(file)] || 'application/octet-stream' });
  // The same small changes to Three as in the build.
  if (/build[\\/]three\.tsl\.js$/.test(file)) return void res.end(plugin.transform.call(self, fs.readFileSync(file, 'utf8'), file).code);
  fs.createReadStream(file).pipe(res);
});
await new Promise(r => server.listen(0, '127.0.0.1', r));
// A tier without numbers of its own switched all of it off for the visit: High on a phone had none.
const { MOST } = await import('../src/webgpu/effects/weather.js');
for (const name of Object.keys(TIERS)) for (const k of ['rain', 'snow', 'leaves']) assert.ok(MOST[name]?.[k] > 0, `${name}: how much ${k} falls`);
const browser = await launch();
const missing = 'THREE.NodeBuilder: Material "ShaderMaterial" is not compatible.'; // the rain of the game, which the build translates and this page does not
try {
  const open = async mode => {
    const page = await browser.newPage();
    page.on('pageerror', e => console.log('PE', e.message));
    page.on('console', m => m.type() === 'error' && !m.text().startsWith(missing) && console.log('   ', m.text().slice(0, 1200)));
    await page.goto(`http://127.0.0.1:${server.address().port}/tests/webgpu/pipeline.html?touch=0&w=240`);
    await page.waitForFunction('window.ready');
    const up = await page.evaluate(m => window.start(m), mode);
    if (up.skipped) { console.log(`[SKIP] ${mode}: ${up.skipped}`); return null; }
    await page.evaluate(() => { api.use('low'); api.draw(2); });
    assert.equal(await page.evaluate(() => !!api.picture.weather), mode === 'webgpu', mode + ': weather');
    return page;
  };
  await (await open('webgl2'))?.close();
  const page = await open('webgpu');
  if (page) {
    for (const kind of ['rain', 'snow', 'leaves']) {
      const got = await page.evaluate(async k => {
        const w = window.w = api.weather(k), wx = api.picture.weather, before = wx.flocks.size;
        await w.ready(50);
        w.step(k === 'rain' ? 20 : 70, k, k === 'rain' ? 33 : 90);
        const { a, eye, count } = await w.places(), at = eye.map(v => Math.round(v / 32) * 32), n = { fall: 0, under: 0, roof: 0, ground: 0, odd: 0, lost: 0 };
        for (let i = 0; i < a.length; i += 4) {
          const x = a[i] + at[0], y = a[i + 1] + at[1], z = a[i + 2] + at[2], s = a[i + 3], inside = x > 1.3 && x < 4.7 && z > -6.7 && z < -3.3;
          if (!(x + y + z + s < 1e9)) n.lost++;
          else if (s === 0 && y > -1) { n.fall++; if (inside && y < 2.7) n.under++; }
          else if (s < 0) { if (inside && Math.abs(y - 3.1) < .1) n.roof++; else if (Math.abs(y) < .15) n.ground++; else if (inside && y < 2.7) n.under++; else n.odd++; }
        }
        return { before, count, n, restarts: await w.restarts(), off: wx.off, failed: api.picture.failed, hidden: w.hidden(), drawn: wx.flocks.get(k).meshes.map(m => m.geometry.instanceCount), errors: api.errors.splice(0) };
      }, kind);
      const { n } = got;
      assert.deepEqual([got.before, got.off, got.failed, got.hidden, n.lost], [0, false, false, true, 0], kind + ' ' + JSON.stringify(got));
      assert.deepEqual(got.errors.filter(e => !e.startsWith(missing)), [], kind);
      assert.ok(n.fall > got.count * .2 && n.ground > got.count * .005 && n.roof > 0, `${kind}: falls and lands, ${JSON.stringify(n)}`);
      // A gust carries a few in from the side.
      if (kind !== 'leaves') assert.ok(n.under < got.count * .002, `${kind}: under the canopy, ${JSON.stringify(n)}`);
      // The wide sheets once said so for the whole picture, and every edge was a staircase in the rain.
      if (kind !== 'leaves') assert.ok(got.restarts > 0 && got.restarts < .05, `${kind}: ${got.restarts} of the picture has no smooth edges`);
      // The sky clears: nothing left to move or to draw. The rain of the game is as it was.
      const clear = await page.evaluate(k => { __game.streamer = null; w.step(3, 'none'); const out = [api.picture.weather.flocks.size, !!api.scene.getObjectByName('weather-' + k), w.hidden()]; w.end(); return out; }, kind);
      assert.deepEqual(clear, [0, false, kind === 'leaves'], kind + ': clear sky');
      console.log(`[PASS] webgpu ${kind}: ${got.count} moved by the GPU, ${n.ground} on the ground, ${n.roof} on the canopy, ${n.under} under it`);
    }
    // An error in it must bring back the rain of the game and never stop the picture.
    const broken = await page.evaluate(async () => {
      const w = api.weather('rain'), wx = api.picture.weather; await w.ready(); const was = w.hidden();
      wx.above.draw = () => { throw Error('on purpose'); }; w.step(2);
      const out = [was, wx.off, w.hidden(), api.picture.failed, wx.flocks.size]; w.end(); api.scene.fog = null; api.errors.length = 0; return out;
    });
    assert.deepEqual(broken, [true, true, false, false, 0], 'rain after an error');
    console.log('[PASS] webgpu: after an error the rain of the game comes back');
  }
} finally { await browser.close(); server.close(); }
