// Palace pictures on the WebGPU renderer come up only as sharp as needed (public/lib/picture-stream.js), and look like whole ones.
// Both backends, software adapters: looks and memory, not speed.
// node tests/webgpu-palace.mjs [folder for pictures]
import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { launch } from './helpers/webgpu-browser.mjs';
import { THREE_EDITS } from '../scripts/vite-webgpu.mjs';

const root = process.cwd(), save = process.argv[2], W = 480, H = 270, types = { '.js': 'text/javascript', '.json': 'application/json', '.html': 'text/html', '.webp': 'image/webp' };
const server = http.createServer((req, res) => {
  const rel = decodeURIComponent(req.url.split('?')[0]).replace(/^\/three\//, '/node_modules/three/build/'), file = path.join(root, rel);
  if (!file.startsWith(root + path.sep) || !fs.existsSync(file)) return void res.writeHead(404).end();
  res.writeHead(200, { 'content-type': types[path.extname(file)] || 'application/octet-stream' });
  if (file.endsWith('three.tsl.js')) return void res.end(THREE_EDITS.reduce((code, [from, to]) => code.replace(from, () => to), fs.readFileSync(file, 'utf8')));
  fs.createReadStream(file).pipe(res);
});
await new Promise(r => server.listen(0, '127.0.0.1', r));
// Three by three pixels taken together: the temporal pass stops at another part of a pixel in every shot.
const apart = (a, b) => {
  let e = 0, n = 0;
  for (let y = 0; y < H - 2; y += 3) for (let x = 0; x < W; x += 3) for (let c = 0; c < 3; c++) { let d = 0; for (let j = 0; j < 9; j++) { const k = ((y + (j / 3 | 0)) * W + x + j % 3) * 4 + c; d += a[k] - b[k]; } e += (d / 9) ** 2; n++; }
  return +(-10 * Math.log10(e / n / 65025 + 1e-9)).toFixed(1);
};
const browser = await launch(), VIEWS = [40, 9, 2.5];
try {
  await Promise.all(['webgpu', 'webgl2'].map(async mode => {
    const page = await browser.newPage(); page.on('pageerror', e => console.log('PE', mode, e.message));
    await page.goto(`http://127.0.0.1:${server.address().port}/tests/webgpu/palace.html?gpu=${mode === 'webgl2' ? 'gl' : 'target'}&tier=medium`);
    await page.waitForFunction('window.ready', null, { timeout: 60000 });
    if (mode === 'webgpu' && !await page.evaluate(() => api.webgpu)) return console.log('[SKIP] webgpu: no adapter');
    const shot = async (z, name) => { const a = Buffer.from(await page.evaluate(z => api.shot(z), z), 'base64'); assert.equal(a.length, W * H * 4); if (save) { const ppm = Buffer.alloc(W * H * 3); for (let i = 0; i < W * H; i++) a.copy(ppm, i * 3, i * 4, i * 4 + 3); fs.writeFileSync(path.join(save, `${mode}-${name}-${z}.ppm`), Buffer.concat([Buffer.from(`P6 ${W} ${H} 255\n`), ppm])); } return a; };
    await page.evaluate(() => api.load(false)); const whole = []; for (const z of VIEWS) whole.push(await shot(z, 'whole'));
    assert.ok(await page.evaluate(() => api.load(true)) > 0, 'the model has pictures');
    const bytes = [], off = [];
    for (const [i, z] of [...VIEWS.entries(), [0, VIEWS[0]]]) { // and back again
      const now = await shot(z, 'stream'); off.push(apart(now, whole[i])); bytes.push((await page.evaluate(() => api.state())).bytes);
    }
    console.log(mode, 'packed', JSON.stringify(await page.evaluate(() => api.state().packed)), 'dB', off.join(), 'MB', bytes.map(b => (b / 2 ** 20).toFixed(1)).join());
    if (mode === 'webgpu') assert.ok(await page.evaluate(() => !api.packs || api.state().packed.every(Boolean)), 'every picture is packed into blocks (lib/pack-aside.js)');
    assert.ok(bytes[0] < bytes[2] / 4 && bytes[3] < bytes[2] / 2, `${mode}: far away takes less: ${bytes}`);
    assert.ok(off.every(d => d > 34), `${mode}: the pictures look different: ${off}`);
    assert.deepEqual(await page.evaluate(() => api.errors), [], mode);
    console.log(`[PASS] ${mode}: palace pictures`); await page.close();
  }));
} finally { await browser.close(); server.close(); }
