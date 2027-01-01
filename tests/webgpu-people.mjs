// The realistic people on the WebGPU renderer, with both backends: their pictures arrive layer by layer, they stand in
// the picture and cast a shadow. Software adapters, so this checks looks, not speed.
// node tests/webgpu-people.mjs [folder for pictures]
import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { launch } from './helpers/webgpu-browser.mjs';
import { THREE_EDITS } from '../scripts/vite-webgpu.mjs';

const root = process.cwd(), save = process.argv[2], W = 480, H = 270, types = { '.js': 'text/javascript', '.json': 'application/json', '.html': 'text/html', '.webp': 'image/webp' };
if (!fs.existsSync(path.join(root, 'public/people-packs/list.json'))) { console.log('[SKIP] no people-packs in this checkout'); process.exit(0); }
const server = http.createServer((req, res) => {
  const rel = decodeURIComponent(req.url.split('?')[0]).replace(/^\/three\//, '/node_modules/three/build/'), file = path.join(root, rel);
  if (!file.startsWith(root + path.sep) || !fs.existsSync(file)) return void res.writeHead(404).end();
  res.writeHead(200, { 'content-type': types[path.extname(file)] || 'application/octet-stream' });
  if (file.endsWith('three.tsl.js')) return void res.end(THREE_EDITS.reduce((code, [from, to]) => code.replace(from, () => to), fs.readFileSync(file, 'utf8')));
  fs.createReadStream(file).pipe(res);
});
await new Promise(r => server.listen(0, '127.0.0.1', r));
const browser = await launch();
const light = (a, i) => .21 * a[i] + .72 * a[i + 1] + .07 * a[i + 2];
try {
  await Promise.all(['webgpu', 'webgl2'].map(async mode => {
    const page = await browser.newPage(); page.on('pageerror', e => console.log('PE', mode, e.message));
    await page.goto(`http://127.0.0.1:${server.address().port}/tests/webgpu/people.html?gpu=${mode === 'webgl2' ? 'gl' : 'target'}&tier=medium`);
    await page.waitForFunction('window.ready', null, { timeout: 60000 });
    if (mode === 'webgpu' && !await page.evaluate(() => api.webgpu)) return console.log('[SKIP] webgpu: no adapter');
    assert.equal(await page.evaluate(() => api.lacking()), '', mode);
    // A module may shorten its lists for a picture, as the metro entrances do. They must be whole again when shaders were made ahead, too.
    assert.equal(await page.evaluate(() => api.ahead()), 'begin,end', mode);
    const layers = await page.evaluate(() => api.layers());
    for (const [kind, got] of Object.entries(layers)) [[220, 40, 90], [20, 60, 200], [20, 60, 200]].forEach((want, i) => assert.ok(want.every((v, c) => Math.abs(v - got[i][c]) < 4), `${mode} ${kind} layer ${i}: ${got[i]}`));
    const shot = async name => { const a = Buffer.from(await page.evaluate(() => api.shot()), 'base64'); assert.equal(a.length, W * H * 4, mode + ' ' + name); if (save) { const ppm = Buffer.alloc(W * H * 3); for (let i = 0; i < W * H; i++) a.copy(ppm, i * 3, i * 4, i * 4 + 3); fs.writeFileSync(path.join(save, `people-${mode}-${name}.ppm`), Buffer.concat([Buffer.from(`P6 ${W} ${H} 255\n`), ppm])); } return a; };
    const empty = await shot('empty'), stats = await page.evaluate(() => api.people(3));
    assert.equal(stats.pending, 0, `${mode}: ${JSON.stringify(stats)}`); assert.equal(stats.shown[0] + stats.shown[1] + stats.shown[2], 3, `${mode}: ${JSON.stringify(stats)}`);
    assert.equal(stats.stores, 8, `${mode}: stores without a copy in script memory`); assert.equal(stats.copies, 0, `${mode}: script memory holds a copy of the points`);
    const full = await shot('people'); let body = 0, shade = 0;
    // The floor is one plain grey, so a pixel of it that only got darker lies in a shadow, and one with other colours is a person.
    for (let i = 0; i < full.length; i += 4) {
      const was = light(empty, i), now = light(full, i); if (Math.abs(was - now) < 8) continue;
      const k = now / was, same = [0, 1, 2].every(c => Math.abs(full[i + c] - empty[i + c] * k) < 14); if (same && k > .3 && k < .92 && (mode === 'webgl2' ? H - 1 - (i / 4 / W | 0) : i / 4 / W | 0) > H * .5) shade++; else body++;
    }
    assert.ok(body > 6000, `${mode}: only ${body} pixels of people`); assert.ok(shade > 1200, `${mode}: only ${shade} pixels of shadow`);
    // The picture is full everywhere, so the browser need not blend the page behind the canvas into it.
    assert.ok(full.every((v, i) => i % 4 < 3 || v === 255), `${mode}: the picture lets the page shine through`);
    if (mode === 'webgpu') assert.equal(await page.evaluate(() => api.canvas()), 'opaque');
    assert.deepEqual(await page.evaluate(() => api.errors), [], mode);
    console.log(`[PASS] ${mode}: layers ${Object.keys(layers).join(' and ')}, ${body} pixels of people, ${shade} of shadow`); await page.close();
  }));
} finally { await browser.close(); server.close(); }
