// The picture pipeline of the WebGPU build on a small street, with both backends and every tier.
// Software adapters: this checks looks, not speed. node tests/webgpu-pipeline.mjs [folder for pictures]
// --webgl2 or --webgpu checks one backend, --cold, --still, --first, --high or --top one part of it. CI runs each backend and part by itself.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { launch } from './helpers/webgpu-browser.mjs';
import { webgpuPlugin } from '../scripts/vite-webgpu.mjs';

const root = process.cwd(), only = process.argv.find(a => /^--webg/.test(a))?.slice(2) || process.env.MODE, part = process.argv.find(a => /^--(cold|still|first|high|top)$/.test(a))?.slice(2), save = process.argv.slice(2).find(a => !a.startsWith('--')), types = { '.js': 'text/javascript', '.json': 'application/json', '.html': 'text/html' }, W = 480, H = 270;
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
    // At half the width, which is enough for whole shadows and four times as quick.
    // The sun shadow on a page that has drawn nothing yet, on open pavement. Three still signs have theirs from the first
    // picture on, and something that leaves takes its shadow along. No box may keep what an earlier picture left in it.
    if (!part || part === 'cold') {
      const cold = await browser.newPage(), errors = [];
      cold.on('pageerror', e => errors.push(e.message));
      await cold.goto(page.url() + '&w=240'); await cold.waitForFunction('window.ready'); await cold.evaluate(m => window.start(m), mode);
      const look = async (n, change = () => {}) => { await cold.evaluate(change); return Buffer.from(await cold.evaluate(n => { api.draw(n); return api.shot(); }, n), 'base64'); };
      const warm = await look(34, () => {
        api.use('high'); api.camera.position.set(16, 6, -4); api.camera.lookAt(14, .7, -11);
        api.boards.forEach((b, i) => { b.name = 'street-boxes'; b.material = api.grey; b.position.set(11 + 3 * i, 1.7, -11); b.scale.set(2.4, 1.4, 1); });
        api.draw(1); api.picture.chain(api.scene).exposure.measure = () => {};
      });
      const kept = await look(32), full = await look(32, () => { api.picture.cascades.keeps = false; }), again = await look(32), back = await look(32, () => { api.picture.cascades.keeps = true; });
      for (const [what, a, b] of [['right after the start', warm, full], ['kept', kept, full], ['kept anew', back, again]]) assert.ok(diff(a, b) < .6, `${mode}: shadows of still signs are missing ${what}, ${diff(a, b)}`);
      for (const keeps of [true, false]) {
        const clean = await look(32, `api.picture.cascades.keeps = ${keeps}; api.boards.forEach(b => { b.visible = false; }); api.mover.visible = false`);
        const there = await look(24, () => { api.mover.visible = true; api.mover.position.set(14, 1, -11); });
        const gone = await look(32, () => { api.mover.visible = false; });
        assert.ok(diff(clean, there) > 1.5, `${mode}: the box in the test is not seen`);
        assert.ok(diff(clean, gone) < .3, `${mode}: a shadow stays behind when its box has left, ${diff(clean, gone)}, still shadows ${keeps ? 'kept' : 'drawn'}`);
      }
      // The signs turn where they stand, once. Then one goes on turning like a carousel and has to leave the kept ones.
      const straight = await look(64, () => { api.picture.cascades.keeps = true; api.boards.forEach(b => { b.visible = true; }); });
      await look(32, () => { api.boards.forEach(b => { b.rotation.y = Math.PI / 2; }); });
      const turned = await look(32), truly = await look(32, () => { api.picture.cascades.keeps = false; });
      assert.ok(diff(straight, turned) > .6, `${mode}: the signs in the test do not turn`);
      assert.ok(diff(turned, truly) < .6, `${mode}: signs turned where they stand and their shadows did not, ${diff(turned, truly)}`);
      // The sun goes on by a hair and both near boxes need a new kept map: never in one picture, but in two that follow.
      const fills = await cold.evaluate(() => {
        const { r, sun, picture: { cascades: c } } = api, own = r.setRenderTarget, x = sun.position.x, out = []; let n = 0; c.keeps = true; api.draw(24);
        r.setRenderTarget = function (t, ...a) { if (t && t === c.keptMap) n++; return own.call(this, t, ...a); };
        api.draw(80, i => { out.push(n); n = 0; if (i % 20 === 5) sun.position.x += 2; });
        delete r.setRenderTarget; sun.position.x = x; return [Math.max(...out), out.filter(Boolean).length];
      });
      assert.ok(fills[0] === 1 && fills[1] === 8, `${mode}: ${fills[0]} kept maps filled in one picture, in ${fills[1]} of 80 pictures`);
      // A black sun has no shadow to draw. Back again, it has all of them in its first picture.
      const boxes = await cold.evaluate(() => { const c = api.picture.cascades, was = api.sun.intensity, out = []; for (const v of [0, 0, was]) { api.sun.intensity = v; api.draw(1); out.push(c.drawn); } return [...out, c.tier.cascades.length]; });
      assert.deepEqual(boxes.slice(0, 3), [0, 0, boxes[3]], `${mode}: shadow boxes drawn without sun and at its return: ${boxes}`);
      await look(24, () => { api.picture.cascades.keeps = false; });
      // The same for signs that move a little.
      await look(32, () => { api.picture.cascades.keeps = true; });
      await look(32, () => { api.boards.forEach(b => { b.position.z += 1.5; }); });
      const moved = await look(32), there = await look(32, () => { api.picture.cascades.keeps = false; });
      assert.ok(diff(moved, there) < .6, `${mode}: signs moved and their shadows did not, ${diff(moved, there)}`);
      const spun = await cold.evaluate(() => { api.picture.cascades.keeps = true; const [b, other] = api.boards, { still } = api.picture.cascades; api.draw(60, () => { b.rotation.y += .02; }); return [still.has(b), still.has(other)]; });
      assert.deepEqual(spun, [false, true], `${mode}: a sign that turns all the time is taken for a still one`);
      assert.deepEqual(errors, []); await cold.close();
      console.log(`[PASS] ${mode}: shadows of still things on a new page, after they left, turned and moved`);
    }
    if (part === 'cold') continue;
    // What stands still is not written or drawn again, and still looks the same as when it is. Whole pictures are compared,
    // so half the width will do here too.
    if (!part || part === 'still') {
      const tier = 'high';
      const small = await browser.newPage(); small.on('pageerror', e => console.log('PE', e.message));
      await small.goto(page.url() + '&w=240'); await small.waitForFunction('window.ready'); await small.evaluate(m => window.start(m), mode);
      const shot = async () => Buffer.from(await small.evaluate(() => api.shot()), 'base64');
      assert.equal(await small.evaluate(() => api.use('high')), tier);
      await small.evaluate(() => { api.sky(.6, .6, .6); api.draw(32); });
      // Values that change while everything stands still have to arrive all the same. One tier is enough.
      // The eye getting used to a new picture would change it as well.
      await small.evaluate(() => { const e = api.eye = api.picture.chain(api.scene).exposure; e.kept = e.measure; e.measure = () => {}; });
      for (const [what, change] of [['a colour asked from the material', 'api.paint[0].userData.tint.setRGB(.7, .1, .1)'], ['a shared value', 'api.level.value = .5'], ['a plain colour', 'api.grey.color.set(0x5a7a5a)'],
        ['the sun', 'api.sun.intensity = 2; api.sun.color.set(0xffc080)'], ['a surface seen from inside', 'api.grey.side = 1; api.grey.needsUpdate = true'], ['a surface seen from outside again', 'api.grey.side = 0; api.grey.needsUpdate = true'], ['a finer cut-out', 'api.leaf.alphaTest = .9'], ['a swapped shape', 'api.boards[1].geometry = new api.T.BoxGeometry(.5, 1.4, .2)'], ['a moved board', 'api.boards[2].position.y = 3.2']]) {
        const before = await shot();
        // Long enough for the blend over earlier frames to settle: after 10 frames its rest alone came to 0.6.
        await small.evaluate(`${change}; api.draw(24)`);
        const skipped = await shot();
        await small.evaluate('api.picture.still.off = api.picture.quick.off = true; api.again(10); api.picture.still.off = api.picture.quick.off = false');
        const written = await shot();
        assert.ok(diff(before, skipped) > .02, `${mode} ${tier}: ${what} did not change the picture`);
        assert.ok(diff(skipped, written) < .6, `${mode} ${tier}: ${what} is late or missing, ${diff(skipped, written)}`);
      }
      // A shape thrown away while objects still use it is sent again, one with lists of its own and one that shares them.
      {
        await small.evaluate(() => { api.second.visible = false; api.draw(16); });
        const before = await shot();
        await small.evaluate(() => { api.boards[0].geometry.dispose(); api.twin.dispose(); api.again(10); });
        const after = await shot(), off = diff(before, after);
        assert.ok(off < .6, `${mode} ${tier}: a shape that was thrown away is missing, ${off}`);
        await small.evaluate(() => { api.second.visible = true; });
      }
      await small.evaluate("api.paint[0].userData.tint.setRGB(.1, .1, .5); api.level.value = .2; api.grey.color.set(0x8a8a8a); api.sun.intensity = 3.2; api.sun.color.set(0xfff3de); api.boards[2].position.y = 2.6; api.eye.measure = api.eye.kept; api.draw(16)");
      // Shadows of still things are kept in a map of their own. The picture is the same as when all are drawn, also after one moved.
      {
        await small.evaluate(() => { api.boards.forEach(b => { b.name = 'street-boxes'; }); if (api.eye) api.eye.measure = () => {}; api.draw(24); });
        const pictures = async name => {
          const kept = await shot(), used = await small.evaluate(() => { const c = api.picture.cascades, n = [...c.still.marks.keys()].length, on = c.boxes[0].kept >= 0; c.keeps = false; api.again(16); return on ? n : 0; });
          const all = await shot(); await small.evaluate(() => { api.picture.cascades.keeps = true; api.draw(16); });
          assert.equal(used, 3, `${mode} ${tier}: ${used} still things`);
          assert.ok(diff(kept, all) < .6, `${mode} ${tier}: kept shadows look different ${name}, ${diff(kept, all)}`);
          return kept;
        };
        const before = await pictures('still');
        await small.evaluate(() => { api.boards[0].position.x -= 1.5; api.draw(24); });
        assert.ok(diff(before, await pictures('moved')) > .02);
        await small.evaluate(() => { api.boards[0].position.x += 1.5; api.boards.forEach(b => { b.name = ''; }); if (api.eye) api.eye.measure = api.eye.kept; api.draw(24); });
      }
      {
        const { still, creeping } = await small.evaluate(() => api.creep());
        assert.ok(creeping < still + 40, `${mode} ${tier}: a sun that creeps writes the city again, ${creeping} objects in 10 pictures against ${still}`);
      }
      // The city is not chosen again for a camera at rest, although its lens moves by part of a pixel in every picture.
      if (mode === 'webgpu') {
        const { out, drawn } = await small.evaluate(() => api.parked());
        console.log(`       city chosen ${out} times in 80 and 40 pictures from one place, the same again after a house left`);
        assert.ok(drawn > 0 && out[0] >= 32 && out[0] < 80 && out[2] >= 32 && out[2] < 80 && !out[1] && !out[3], `the city is chosen again for a camera at rest: ${out}, ${drawn} triangles`);
      }
      assert.deepEqual(await small.evaluate(() => [api.picture.failed, api.errors.length]), [false, 0], `${mode}: errors while things stood still`);
      await small.close();
      console.log(`[PASS] ${mode}: what stands still looks the same as when it is written and drawn again`);
    }
    if (part === 'still') continue;
    for (const [quality, tier] of [['med', 'medium'], ['low', 'phone'], ['high', 'high'], ['ultra', mode === 'webgpu' ? 'top' : 'high']]) {
      if (part && part !== { med: 'first', low: 'first', high: 'high', ultra: 'top' }[quality]) continue;
      assert.equal(await page.evaluate(q => api.use(q), quality), tier);
      if (tier === 'high') {
        const near = [20, 45, 70, 95, 120, 255, 170, 195].map(v => [v, 255]), got = await page.evaluate(() => api.cells());
        assert.ok(got.every((c, i) => c.every((v, k) => Math.abs(v - near[i][k]) < 3)), mode + ' cells: ' + JSON.stringify(got));
      }
      // After a pause the eye takes the light at once. Otherwise it would still be getting used to it, by the clock.
      await page.evaluate(async () => { api.draw(24); await new Promise(r => setTimeout(r, 1100)); api.draw(4); });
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
        const tight = await page.evaluate(() => api.arrive(.001)), stray = await page.evaluate(async () => [await api.gone('material'), await api.gone('geometry')]);
        assert.ok(stray.every(n => n === 0), `${mode}: an object that loses its material or shape before its shader exists has ${stray} built on the spot`);
        assert.ok(tight.left === 0 && tight.each.filter(Boolean).length >= 10, `${mode}: one shader a picture, built ${tight.each}, ${tight.left} still waiting`);
        assert.equal(await page.evaluate(() => api.picture.failed), false);
        assert.equal(await page.evaluate(() => api.errors.length), 0, mode + ': errors while shaders waited');
      }
      // The shortcut of quick.js is in use, and the short list for shadows holds what the whole walk of Three finds.
      const { drawn, written, lists, casters } = await page.evaluate(async () => {
        const { projectCasters } = await import('/src/webgpu/cull/casters.js'), { quick } = api.picture, pipe = api.r.drawingPipeline, { scene, camera, T } = api;
        quick.drawn = quick.written = 0; api.draw(4);
        const used = { drawn: quick.drawn, written: quick.written }, { backend } = api.r, own = backend.draw, casters = [0, 0];
        // Shadows as well: the quads that clear or copy a box must not send its casters the long way round.
        let last = quick.drawn;
        backend.draw = function (o, info) { if (o.material.isShadowPassMaterial) casters[quick.drawn === last ? 1 : 0]++; last = quick.drawn; return own.call(this, o, info); };
        api.draw(8); backend.draw = own;
        const hidden = new T.Group(), order = new T.Group(), box = () => Object.assign(new T.Mesh(new T.BoxGeometry(), new T.MeshStandardMaterial()), { castShadow: true, frustumCulled: false });
        hidden.visible = false; hidden.add(box()); order.renderOrder = 3; order.add(box()); scene.add(hidden, order); scene.updateMatrixWorld();
        const walk = (project, off) => { const out = []; quick.off = off; pipe.begin(camera, {}); project.call(pipe, scene, camera, 0, { push: (o, g, m, group, z) => o.castShadow && out.push([o.id, group, z]), pushLight: l => out.push([l.id]) }, null); quick.off = false; return JSON.stringify(out); };
        const lists = [walk(projectCasters, false), walk(pipe.project, true), walk(pipe.project, false)];
        scene.remove(hidden, order);
        return { ...used, lists, casters };
      });
      assert.ok(drawn > 20 && written < drawn, `${mode} ${tier}: ${drawn} objects took the shortcut, ${written} of them were written again`);
      assert.ok(casters[0] > 8 * casters[1] && casters[0] > 20, `${mode} ${tier}: ${casters[0]} shadows took the shortcut, ${casters[1]} did not`);
      assert.ok(lists[0].length > 20 && lists[0] === lists[1] && lists[1] === lists[2], `${mode} ${tier}: shadow lists differ: ${lists.join(' | ')}`);
      // While the city loads, materials are built before the first picture. They must find the shadow map then.
      assert.ok(await page.evaluate(async () => { const { SunCascades } = await import('/src/webgpu/light/sun-cascades.js'), c = new SunCascades(new api.T.DirectionalLight()); return !!c.setupRenderTarget(c.shadow, { renderer: api.r }).depthTexture; }), `${mode} ${tier}: no shadow map for a material built early`);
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
      // The glow is made in one go with the numbers of BloomNode, by day and by night. It takes one
      // submit, and cars that drive send the steps of the copies that are drawn, 16 bytes each, not the whole list of 2 KB.
      if (mode === 'webgpu') {
        const day = await page.evaluate(() => api.glow());
        const dark = await page.evaluate(async () => {
          const air = api.scene.children.find(o => o.isHemisphereLight), was = [api.sun.intensity, air.intensity, api.scene.background];
          api.sun.intensity = air.intensity = 0; api.scene.background = new api.T.Color(0, 0, 0); api.draw(12);
          const got = await api.glow();
          [api.sun.intensity, air.intensity, api.scene.background] = was; api.draw(12);
          return got;
        });
        for (const [when, g] of [['by day', day], ['by night', dark]]) assert.ok(g.same && g.top > .01 && g.far < .01 * g.top, `${mode} ${tier}: another glow than before ${when}, ${JSON.stringify(g)}`);
        const { still, drive } = await page.evaluate(() => { const still = api.sends(16), drive = api.sends(16, i => { api.place(3 - i * i * .003); }); api.place(3); api.draw(12); return { still, drive }; });
        assert.ok(drive.bytes - still.bytes < 1000, `${mode} ${tier}: three driving copies send ${drive.bytes - still.bytes} bytes a picture`);
        assert.equal(day.submits, 1, `${mode} ${tier}: the glow takes ${day.submits} submits`);
        console.log(`       ${tier}: glow differs by ${day.far.toExponential(1)} of ${day.top.toFixed(3)}, at night ${dark.far.toExponential(1)} of ${dark.top.toFixed(3)}; a picture sends ${JSON.stringify(still)}, with driving copies ${JSON.stringify(drive)}`);
      }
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
    if (!part || part === 'first') {
      const small = await browser.newPage();
      await small.goto(`http://127.0.0.1:${server.address().port}/tests/webgpu/pipeline.html?touch=0`); await small.waitForFunction('window.ready');
      await small.evaluate(m => window.start(m), mode);
      const [whole, less] = await small.evaluate(() => api.steps()), [rest, moving, silent] = await small.evaluate(() => api.lens());
      assert.ok(Math.abs(whole - less) < 25, `${mode}: a world drawn at half the size reads blurred textures, ${less} against ${whole}`);
      // One picture alone shows a lamp of two pixels softer than many together do. Without its word there is almost nothing left.
      assert.ok(moving > .3 * rest && moving > 2 * silent, `${mode}: a moving lamp is wiped out, ${moving} against ${rest} at rest and ${silent} without its word`);
      assert.deepEqual(await small.evaluate(() => api.errors), [], mode + ': small picture');
      await small.close();
      console.log(`[PASS] ${mode}: textures stay sharp in a small world (${whole.toFixed(0)}, ${less.toFixed(0)}), a small moving lamp keeps its light (${rest}, ${moving}, else ${silent})`);
    }
    if (!part || part === 'first') {
      // The game's own renderer. A material that changes behind a stand-in, and 200 new objects at once.
      const own = await browser.newPage(); own.on('pageerror', e => console.log('PE', e.message));
      await own.goto(`http://127.0.0.1:${server.address().port}/tests/webgpu/pipeline.html?touch=0&tier=medium&gpu=${mode === 'webgl2' ? 'gl' : 'target'}`); await own.waitForFunction('window.ready');
      const { webgpu, out, crowds, errors, failed } = await own.evaluate(() => window.behind());
      assert.equal(webgpu, mode === 'webgpu'); assert.deepEqual([errors, failed], [[], false], mode + ': the renderer of the game');
      for (const [way, { first, waited, blinks, pipelines, shaders, colour }] of Object.entries(out)) {
        assert.equal(blinks, 0, `${mode}, ${way}: gone for ${blinks} pictures while its material changed`);
        assert.ok(colour[0] > 3 * colour[2], `${mode}, ${way}: the change does not show, ${colour}`);
        if (webgpu) assert.equal(first, 0, `${mode}, ${way}: ${first} pipelines built inside a picture for a new object`);
        if (way === 'no stand-in') { assert.ok(shaders > 0, `${mode}: the test changed nothing`); continue; }
        assert.ok(waited > 0, `${mode}, ${way}: the stand-in was ready before it was built`);
        assert.deepEqual([pipelines, shaders], [0, 0], `${mode}, ${way}: built inside the picture, behind a stand-in`);
      }
      const one = 132 << 10; // a box and its picture
      for (const [i, [most, objects]] of [[8 << 20, Infinity], [1 << 20, Infinity], [Infinity, 2]].entries()) {
        const { each, seen } = crowds[i], top = k => Math.max(...each.map(e => e[k]));
        if (i < 2) assert.equal(seen, 200, `${mode}: ${seen} of 200 new objects came`);
        assert.ok(top('bytes') <= most + one && top('sent') * (128 << 10) <= most + one, `${mode}: ${top('bytes')} bytes for new objects in one picture`);
        assert.ok(top('objects') <= objects, `${mode}: ${top('objects')} new objects in a picture without time`);
        // Whatever the time, something comes in every picture until all are here.
        const from = each.findIndex(e => e.sent), to = each.findLastIndex(e => e.sent);
        // On a slow machine a box can send its picture in one frame and be drawn first in the next: that frame brings it, with nothing sent.
        assert.ok(each.slice(from, to).every(e => e.sent > 0 || e.fresh > 0), `${mode}: a picture without any new object, ${each.map(e => `${e.sent}/${e.fresh}`)}`);
        assert.deepEqual([top('gone'), webgpu ? top('pipelines') : 0], [0, 0], `${mode}: new objects went away again or were built inside a picture`);
      }
      await own.close();
      console.log(`[PASS] ${mode}: materials change behind a stand-in, 200 new objects took ${crowds.map(c => c.each.filter(e => e.sent).length)} pictures, at most ${crowds.map(c => Math.max(...c.each.map(e => e.sent)))} in one`);
    }
    if (part && part !== 'top') continue;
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
