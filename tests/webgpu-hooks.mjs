// What WebGLRenderer does for a material and Three's node renderer does not (src/webgpu/renderer.js, ports.js), on both
// backends: calls before a draw, also on the quick path, new letters of the signs sent alone, and shadows with a shape of
// their own for dogs and window parts, the street that glass mirrors, and bars thinner than a pixel. node tests/webgpu-hooks.mjs [--gl or --target] [--frames or --models]
import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { launch } from './helpers/webgpu-browser.mjs';
import { webgpuPlugin } from '../scripts/vite-webgpu.mjs';

const root = process.cwd(), plugin = webgpuPlugin(), types = { '.js': 'text/javascript', '.html': 'text/html' };
const server = http.createServer((req, res) => {
  const file = path.join(root, decodeURIComponent(req.url.split('?')[0]).replace(/^\/three\//, '/node_modules/three/build/'));
  if (!file.startsWith(root + path.sep) || !fs.existsSync(file)) return void res.writeHead(404).end();
  res.writeHead(200, { 'content-type': types[path.extname(file)] || 'application/octet-stream' });
  if (/build[\\/]three\.tsl\.js$/.test(file)) return void res.end(plugin.transform.call({ error(m) { throw Error(m); } }, fs.readFileSync(file, 'utf8'), file).code);
  fs.createReadStream(file).pipe(res);
});
await new Promise(r => server.listen(0, '127.0.0.1', r));
const browser = await launch(), only = ['target', 'gl'].filter(m => process.argv.includes('--' + m));
// Keep --thin and --usual for reproducing past failures. CI also gives
// the frame checks the first three material tests, up to the glass.
const group = ['usual', 'thin', 'frames', 'models'].find(p => process.argv.includes('--' + p));
try {
  for (const mode of only.length ? only : ['target', 'gl']) {
    const page = await browser.newPage(); page.on('pageerror', e => console.log('PE', e.message)); page.on('console', m => m.type() === 'error' && console.log('   ', m.text().slice(0, 600)));
    await page.goto(`http://127.0.0.1:${server.address().port}/tests/webgpu/hooks.html?touch=0&tier=high&gpu=${mode}`); await page.waitForFunction('window.ready', null, { timeout: 90000 });
    if (mode === 'target' && !await page.evaluate('api.webgpu')) { console.log('[SKIP] webgpu: no adapter'); continue; }
    if (!group || group === 'thin' || group === 'frames') {
      const bars = await page.evaluate('api.bars()'); console.log(mode, 'bars', JSON.stringify(bars));
      assert.ok(bars.seen.every(d => d > .05) && bars.after.every(d => Math.abs(d) < .02), mode + ': thin bars before a lit window vanish, or stay when they are gone');
      const leave = await page.evaluate('api.leave()'); console.log(mode, 'leave', JSON.stringify(leave));
      assert.ok(leave.trail < 40 && leave.crowd < 40 && leave.start < 40 && leave.glow < 600, mode + ': a walker leaves lines behind, or a window that went dark still glows');
    }
    if (!group || group === 'usual' || group === 'frames') {
      const hook = await page.evaluate('api.hook()'); console.log(mode, 'hook', JSON.stringify(hook));
      assert.ok(hook.quick && hook.right && hook.objects === 2); assert.equal(hook.calls, 24, mode + ': once for each object and picture, not for shadows');
      assert.ok(hook.dark < 20 && hook.lit > 180, mode + ': a value that a hook changes is not drawn');
      const late = await page.evaluate('api.late()'); console.log(mode, 'late', JSON.stringify(late));
      assert.ok(late.threw && late.same, mode + ': a failed compile leaves its state behind');
      assert.ok(late.shown[0] > 120 && late.shown[1] < 60 && late.gone.every((v, i) => Math.abs(v - late.floor[i]) < 12) && !late.failed && late.said === 0, mode + ': a picture that came late is not shown, or the canvas stands still');
      const glass = await page.evaluate('api.glass()'); console.log(mode, 'glass', JSON.stringify(glass));
      assert.ok(glass.done && glass.target === null && glass.off < 60, mode + ': a view for the glass disturbs the picture');
      for (const [name, i] of [['red', 0], ['green', 1], ['blue', 2]]) assert.ok(glass[name][i] > 120 && glass[name].every((v, k) => k === i || v < glass[name][i] * .9), `${mode}: ${name} is not where the glass shader looks for it`);
    }
    if (!group || group === 'usual' || group === 'models') {
      const letters = await page.evaluate('api.letters()'); console.log(mode, 'letters', JSON.stringify(letters));
      // The edges of letters tremble a little between two pictures. A letter that was not sent would differ everywhere.
      assert.ok(letters.shown > 200 && letters.off < letters.shown * .08 && letters.moves, mode + ': a new letter looks different when it is sent alone');
      assert.ok(letters.copies === 1 && letters.bytes === 64 * 64, mode + ': more than the new letter was sent');
      const dogs = await page.evaluate('api.dogs()'); console.log(mode, 'dogs', JSON.stringify(dogs));
      // The sun stands to the right at 56 degrees, so a shadow lies to the left of its dog by two thirds of its height.
      for (const [kind, long, tall] of [['maltese', .5, .35], ['jindo', 1.05, .66]]) {
        const { n, x, z, at: [dx, dz] } = dogs[kind];
        assert.ok(n > 150 && Math.abs(z[1] - z[0] - long) < .25 && Math.abs((z[0] + z[1]) / 2 - dz) < .25 && x[0] - dx < -.2 && x[0] - dx > -tall - .3 && x[1] - dx < .25, `${mode}: the shadow of the ${kind} is not its own`);
      }
      const sheet = await page.evaluate('api.sheet()'); console.log(mode, 'sheet', JSON.stringify(sheet));
      for (const [turn, want] of [['first', [0, 1, 2]], ['second', [2, 0, 1]]]) assert.deepEqual(sheet[turn].map(c => c.indexOf(Math.max(...c))), want, mode + ': a board still shows its old picture');
      const rooms = await page.evaluate('api.rooms()'); console.log(mode, 'rooms', JSON.stringify(rooms));
      assert.ok(rooms.count === 1 && rooms.on[0].lit > .8 && rooms.on[0].tones > 5, mode + ': no furniture behind the lit window');
      assert.ok(rooms.on[1].lit === 0 && rooms.off.every(p => p.lit === 0), mode + ': furniture where there is no room');
      const part = await page.evaluate('api.window()'); console.log(mode, 'window', JSON.stringify(part));
      // A pane two metres wide, one to two metres up.
      [[part.x, [-1.33, -.6]], [part.z, [-1, 1]]].forEach(([got, want]) => assert.ok(got.every((v, i) => Math.abs(v - want[i]) < .15), mode + ': the shadow of a window part is not its own'));
      // After the shadows: the board that comes and goes here moves a few of their edge pixels.
      const fitted = await page.evaluate('api.fitted()'); console.log(mode, 'fitted', JSON.stringify(fitted));
      assert.ok(fitted.seen > 1000 && fitted.off < fitted.seen * .05, mode + ': a shape whose points became floats is drawn with the old shader');
      const shade = await page.evaluate('api.shade()'); console.log(mode, 'shade', JSON.stringify(shade));
      assert.ok(shade.shade > 40 && shade.end === shade.shade && shade.sun === 0 && shade.wrong === '' && shade.kept, mode + ': the hooks for shadows are not called as WebGLRenderer calls them');
      assert.ok(shade.first < .7 && shade.second > .93, mode + ': what the hook leaves out casts a shadow, or the rest casts none');
      const bent = await page.evaluate('api.bent()'); console.log(mode, 'bent', JSON.stringify(bent));
      assert.ok(Math.abs(bent.widths[0] - .4) < .12 && Math.abs(bent.widths[1] - 1) < .15, mode + ': copies do not bend each by its own amount');
      assert.ok(!bent.failed && bent.said === 1 && bent.calls === 3 && bent.good[2] > 1.5 * bent.good[0] && bent.bad[1] < 1.3 * bent.bad[0], mode + ': one thing that cannot be drawn ends the picture, or is tried for ever');
      const points = await page.evaluate('api.points()'); console.log(mode, 'points', JSON.stringify(points));
      assert.ok(points.scale < .9 && points.calls > 40, mode + ': the hook of points is not called');
      assert.ok(Math.abs(points.wide - 1) < .1 && Math.abs(points.deep - 1) < .1 && Math.abs(points.at - 1) < .06, mode + ': a point one metre wide has another size');
    }
    assert.deepEqual(await page.evaluate('api.errors'), [], mode); await page.close();
    console.log(`[PASS] ${mode}: renderer hooks (${group || 'all'})`);
  }
} finally { await browser.close(); server.close(); }
