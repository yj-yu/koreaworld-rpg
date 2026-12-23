// The picture pipeline of the WebGPU build on a small street, with both backends and every tier.
// Software adapters: this checks looks, not speed. node tests/webgpu-pipeline.mjs [folder for pictures]
// --webgl2 or --webgpu checks one backend, as CI does.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { launch } from './helpers/webgpu-browser.mjs';
import { webgpuPlugin } from '../scripts/vite-webgpu.mjs';

const root = process.cwd(), only = process.argv.find(a => /^--webg/.test(a))?.slice(2) || process.env.MODE, save = process.argv.slice(2).find(a => !a.startsWith('--')), types = { '.js': 'text/javascript', '.json': 'application/json', '.html': 'text/html' }, W = 480, H = 270;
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
  for (const mode of ['webgl2', 'webgpu'].filter(m => !only || m === only)) {
    const page = await browser.newPage();
    page.on('pageerror', e => console.log('PE', e.message));
    page.on('console', m => m.type() === 'error' && console.log('   ', m.text().slice(0, 1200)));
    await page.goto(`http://127.0.0.1:${server.address().port}/tests/webgpu/pipeline.html?touch=0&mirror=1`);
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
      if (tier === 'high') {
        const near = [20, 45, 70, 95, 120, 255, 170, 195].map(v => [v, 255]), got = await page.evaluate(() => api.cells());
        assert.ok(got.every((c, i) => c.every((v, k) => Math.abs(v - near[i][k]) < 3)), mode + ' cells: ' + JSON.stringify(got));
      }
      await page.evaluate(() => api.draw(24));
      const a = await shot(tier);
      assert.equal(await page.evaluate(() => api.picture.failed), false, mode + ' ' + tier);
      assert.deepEqual(await page.evaluate(() => api.errors), [], mode + ' ' + tier);
      assert.ok(new Set(a).size > 40, `${mode} ${tier}: blank`);
      await page.evaluate(() => api.draw(5));
      const still = diff(a, await shot(tier + '-still'));
      assert.ok(still < 1.2, `${mode} ${tier}: a still view moves by ${still}`);
      // The shadow boxes fill their picture, two in a row, also after a change of tier.
      const sun = await page.evaluate(() => { const c = api.picture.cascades, { width, height, depthTexture: { image } } = c.shadowMap; return { width, height, w: image.width, h: image.height, m: c.tier.shadowMap, n: c.tier.cascades.length }; });
      assert.deepEqual([sun.width, sun.height, sun.w, sun.h], [2, Math.ceil(sun.n / 2), 2, Math.ceil(sun.n / 2)].map(k => k * sun.m), `${mode} ${tier}: shadow picture`);
      const green = at(a, 376, 154);
      assert.ok(green[1] > 1.5 * green[0] && green[1] > 1.5 * green[2], `${mode} ${tier}: a material with its own fragment is missing, ${green}`);
      // Shade behind the wall, and the open ground beside it, both under the same sky.
      assert.ok(luma(a, 215, 152) < .75 * luma(a, 440, 152), `${mode} ${tier}: no sun shadow`);
      // The red box stands behind the wet strip and shows upside down in it, also through a thin clear layer.
      const redness = p => { let s = 0; for (let y = 180; y < 192; y++) for (let x = 180; x < 190; x++) { const [r, g] = at(p, x, y); s += r - g; } return s / 120; };
      await page.evaluate(() => { api.veil.visible = true; api.draw(24); });
      const veiled = redness(await shot(tier + '-veiled'));
      await page.evaluate(() => { api.veil.visible = false; api.picture.chain(api.scene).reflections.strength.value = 0; api.draw(24); });
      const dull = await shot(tier + '-dull'), image = redness(a) - redness(dull);
      assert.ok(image > 12, `${mode} ${tier}: no mirror image on the wet strip, ${image}`);
      assert.ok(veiled - redness(dull) > .7 * image, `${mode} ${tier}: a clear layer wipes the mirror image, ${veiled - redness(dull)} of ${image}`);
      // Contact shadows sit where things meet the ground, not all over it, and end with the sun.
      const touch = await page.evaluate(() => api.touch());
      await page.evaluate(() => { api.sun.intensity = 0; api.draw(2); });
      const night = await page.evaluate(() => api.touch());
      await page.evaluate(() => { api.sun.intensity = 3.2; });
      assert.ok(touch > .03 && touch < 6 && night === 0, `${mode} ${tier}: contact shadows on ${touch}% of the picture, without sun ${night}%`);
      await page.evaluate(() => { api.picture.chain(api.scene).reflections.strength.value = 1; api.draw(24); });
      // Walk a box and a row of instances to the right and left. A trail shows as red on grey ground.
      await page.evaluate(() => { for (let i = 1; i < 9; i++) { api.mover.position.x = -2 + i * .25; api.place(3 - i * .15); api.draw(1); } });
      const walked = await shot(tier + '-walked');
      let trail = 0;
      for (let y = 120; y < 161; y++) for (let x = 206; x < 222; x++) { const [r, g] = at(walked, x, y); if (r > g * 1.35 + 6) trail++; }
      assert.ok(trail < 8, `${mode} ${tier}: ${trail} pixels of trail`);
      let ghost = 0; // the same in the mirror below it
      for (let y = 166; y < 180; y++) for (let x = 207; x < 217; x++) { const [r, g] = at(walked, x, y); ghost += Math.max(0, r - g) / 140; }
      assert.ok(ghost < 12, `${mode} ${tier}: the mirror image leaves a trail, ${ghost}`);
      await page.evaluate(() => { api.mover.position.x = -2; api.place(3); api.draw(12); });
      if (quality === 'high') {
        await page.evaluate(() => { api.sky(.2, .4, 1); api.draw(12); api.count(); });
        const cool = await shot(tier + '-sky-cool');
        await page.evaluate(() => { api.sky(1, .5, .2); api.draw(12); });
        const warm = await shot(tier + '-sky-warm'), now = at(warm, 440, 152), old = at(cool, 440, 152);
        assert.equal(await page.evaluate(() => api.built), 0, mode + ': a new sky must not build shaders again');
        assert.ok(now[0] > old[0] + 4 && now[2] < old[2] - 4, `${mode}: ground under a blue sky ${old}, under a red one ${now}`);
        await page.evaluate(() => { api.sky(.6, .6, .6); api.draw(12); });
        const { each, left } = await page.evaluate(() => api.arrive()), sum = each.reduce((x, y) => x + y);
        assert.ok(sum >= 10 && left === 0, `${mode}: ${sum} shaders built, ${left} objects still waiting`);
        assert.ok(each.filter(Boolean).length > 2, `${mode}: shaders of ten new objects came in ${each}`);
        // So little time that all but one wait in every picture.
        const tight = await page.evaluate(() => api.arrive(.001));
        assert.ok(tight.left === 0 && tight.each.filter(Boolean).length >= 10, `${mode}: one shader a picture, built ${tight.each}, ${tight.left} still waiting`);
        assert.equal(await page.evaluate(() => api.picture.failed), false);
        assert.equal(await page.evaluate(() => api.errors.length), 0, mode + ': errors while shaders waited');
      }
      // Values that change while everything stands still have to arrive all the same. One tier is enough.
      // The eye getting used to a new picture would change it as well.
      if (quality === 'high') await page.evaluate(() => { const e = api.eye = api.picture.chain(api.scene).exposure; e.kept = e.measure; e.measure = () => {}; });
      if (quality === 'high') for (const [what, change] of [['a colour asked from the material', 'api.paint[0].userData.tint.setRGB(.7, .1, .1)'], ['a shared value', 'api.level.value = .5'], ['a plain colour', 'api.grey.color.set(0x5a7a5a)'],
        ['the sun', 'api.sun.intensity = 2; api.sun.color.set(0xffc080)'], ['a surface seen from inside', 'api.grey.side = 1; api.grey.needsUpdate = true'], ['a surface seen from outside again', 'api.grey.side = 0; api.grey.needsUpdate = true'], ['a swapped shape', 'api.boards[1].geometry = new api.T.BoxGeometry(.5, 1.4, .2)'], ['a moved board', 'api.boards[2].position.y = 3.2']]) {
        const before = await shot(tier + '-before');
        // Long enough for the blend over earlier frames to settle: after 10 frames its rest alone came to 0.6.
        await page.evaluate(`${change}; api.draw(24)`);
        const skipped = await shot(tier + '-skipped');
        await page.evaluate('api.picture.still.off = api.picture.quick.off = true; api.draw(10); api.picture.still.off = api.picture.quick.off = false');
        const written = await shot(tier + '-written');
        assert.ok(diff(before, skipped) > .02, `${mode} ${tier}: ${what} did not change the picture`);
        assert.ok(diff(skipped, written) < .6, `${mode} ${tier}: ${what} is late or missing, ${diff(skipped, written)}`);
      }
      if (quality === 'high') await page.evaluate("api.paint[0].userData.tint.setRGB(.1, .1, .5); api.level.value = .2; api.grey.color.set(0x8a8a8a); api.sun.intensity = 3.2; api.sun.color.set(0xfff3de); api.boards[2].position.y = 2.6; api.eye.measure = api.eye.kept; api.draw(16)");
      // The shortcut of quick.js is in use, and the short list for shadows holds what the whole walk of Three finds.
      const { drawn, written, lists } = await page.evaluate(async () => {
        const { projectCasters } = await import('/src/webgpu/cull/casters.js'), { quick } = api.picture, pipe = api.r.drawingPipeline, { scene, camera, T } = api;
        quick.drawn = quick.written = 0; api.draw(4);
        const used = { drawn: quick.drawn, written: quick.written };
        const hidden = new T.Group(), order = new T.Group(), box = () => Object.assign(new T.Mesh(new T.BoxGeometry(), new T.MeshStandardMaterial()), { castShadow: true, frustumCulled: false });
        hidden.visible = false; hidden.add(box()); order.renderOrder = 3; order.add(box()); scene.add(hidden, order); scene.updateMatrixWorld();
        const walk = (project, off) => { const out = []; quick.off = off; pipe.begin(camera, {}); project.call(pipe, scene, camera, 0, { push: (o, g, m, group, z) => o.castShadow && out.push([o.id, group, z]), pushLight: l => out.push([l.id]) }, null); quick.off = false; return JSON.stringify(out); };
        const lists = [walk(projectCasters, false), walk(pipe.project, true), walk(pipe.project, false)];
        scene.remove(hidden, order);
        return { ...used, lists };
      });
      assert.ok(drawn > 20 && written < drawn, `${mode} ${tier}: ${drawn} objects took the shortcut, ${written} of them were written again`);
      assert.ok(lists[0].length > 20 && lists[0] === lists[1] && lists[1] === lists[2], `${mode} ${tier}: shadow lists differ: ${lists.join(' | ')}`);
      const own = await page.evaluate(() => api.lists());
      assert.ok(own.draws > 12 && own.changes > 2, `${mode} ${tier}: a list changed by its shadow was not tried: ${JSON.stringify(own)}`);
      assert.equal(own.early, 0, `${mode} ${tier}: ${own.early} of ${own.draws} draws used the list before it was sent`);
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
      // A room in front of the city: both show, and both go on moving. One tier is enough.
      if (tier === 'medium') {
        await page.evaluate(() => api.inside(8));
        const blue = (a, x) => { let n = 0; for (let y = 120; y < 240; y++) for (let i = x - 60; i < x + 60; i++) { const [r, , b] = at(a, i, y); if (b > r * 1.6 && b > 40) n++; } return n; };
        const reds = a => { let n = 0; for (let y = 90; y < 170; y++) for (let x = 0; x < W; x++) { const [r, , b] = at(a, x, y); if (r > b * 1.5 && r > 40) n++; } return n; };
        const inside = await shot(tier + '-inside');
        await page.evaluate(() => { api.stool.position.x = 1; api.mover.visible = false; api.inside(8); });
        const sign = at(inside, 240, 70);
        assert.ok([0x3c, 0x6e, 0xa0].every((v, k) => Math.abs(sign[k] - v) < 18), `${mode}: a sign in screen colours shows as ${sign}`);
        const later = await shot(tier + '-inside-later');
        assert.ok(blue(inside, 175) > 300 && blue(later, 305) > 300, `${mode} ${tier}: the room in front is missing or stands still, ${blue(inside, 175)} ${blue(later, 305)}`);
        assert.ok(reds(inside) > reds(later) + 100, `${mode} ${tier}: the city behind a room stands still, ${reds(inside)} ${reds(later)}`);
        assert.deepEqual(await page.evaluate(() => { api.stool.position.x = -1; api.mover.visible = true; api.scene.remove(api.porch); api.room = null; api.draw(8); return api.errors; }), [], `${mode} ${tier}: a room in front`);
      }
      const full = await page.evaluate(() => api.vehicles());
      // Cars in the game carry three more places than this one (cabin, lamps of its own), and 15 fit.
      assert.ok(full > 8 && full <= 12, `${mode} ${tier}: a car passes too many values to its pixels, ${full}`);
      console.log(`[PASS] ${mode} ${tier}: shadow, no trail (${trail} px, mirror ${ghost.toFixed(1)}), still view changes by ${still.toFixed(2)} of 255, mirror image ${image.toFixed(0)}, contact ${touch.toFixed(2)}%`);
    }
    // What players get today: contact shadows, but no mirror and none of its work.
    const plain = await browser.newPage();
    await plain.goto(`http://127.0.0.1:${server.address().port}/tests/webgpu/pipeline.html?touch=0`);
    await plain.waitForFunction('window.ready');
    await plain.evaluate(m => window.start(m), mode);
    const off = await plain.evaluate(() => { api.use('high'); api.draw(8); const c = api.picture.chain(api.scene); return [c.reflections, !!c.contact, api.picture.failed, api.errors.length]; });
    assert.deepEqual(off, [null, true, false, 0], mode + ' without mirrors');
    console.log(`[PASS] ${mode}: mirrors cost nothing while they are off`);
    await plain.close();
  }
} finally { await browser.close(); server.close(); }
