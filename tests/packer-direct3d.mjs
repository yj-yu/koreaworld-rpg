// Chrome on Windows (ANGLE on Direct3D), public/lib/tex-pack.js:
// 1. the encoder's shader has one output, the error of level 0 comes from a second pass, no draw goes into two targets, and every block
//    of every level and the error are the ones of the single pass;
// 2. a chip whose first blocks are wrong is waited for, the first texture of the game is still checked, and a chip that never gets it
//    right is turned down as before;
// 3. a picture of the stream (stats.now) does not wait for that chip, and is packed once the chip is right;
// 4. the chip is tried from the start, before any texture waits for the packer.
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { existsSync, readFileSync } from 'node:fs';

const source = readFileSync('public/lib/tex-pack.js', 'utf8');
assert.match(source, /createEncoder\(gl, \{ bc7, clean, scores, d3d: \/Direct3D\/\.test\(renderer\.gpuName \|\| ''\) \}\)/, 'the packer asks for the Direct3D form by the card\'s name');
assert.match(source, /\$\{one \? 'out uvec4 either; uniform bool second; uvec4 block; vec4 miss;' : 'layout\(location=0\) out uvec4 block; layout\(location=1\) out vec4 miss;'\}/, 'one shader text, one or two outputs');
console.log('packer direct3d: source ok');

const chrome = [process.env.CHROMIUM_PATH, '/usr/bin/google-chrome', '/opt/pw-browsers/chromium'].find(p => p && existsSync(p));
let chromium; try { ({ chromium } = await import('playwright')); } catch {}
if (!chrome || !chromium) { console.log('[SKIP] packer direct3d: no browser'); process.exit(0); }
const server = createServer((q, r) => {
  if (q.url === '/') return r.end('<!doctype html>');
  r.setHeader('content-type', 'text/javascript'); r.end(source);
}).listen(0);
const browser = await chromium.launch({ executablePath: chrome, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--no-sandbox'] });
try {
  const page = await browser.newPage();
  await page.goto(`http://127.0.0.1:${server.address().port}/`);
  const out = await page.evaluate(async () => {
    const M = await import('/tex-pack.js'), gl = document.createElement('canvas').getContext('webgl2'), T = gl.TEXTURE_2D;
    if (!gl.getExtension('EXT_texture_compression_bptc')) return null;
    const wait = ms => new Promise(r => setTimeout(r, ms)), fail = m => { throw Error(m); };
    // Draws into two targets are counted. The blocks the card is given to decode can be spoiled: that is a chip whose blocks are wrong.
    let two = 0, spoil = 0, spoiled = 0;
    const attach = gl.framebufferTexture2D.bind(gl), send = gl.compressedTexImage2D.bind(gl);
    gl.framebufferTexture2D = (...a) => { if (a[1] === gl.COLOR_ATTACHMENT1) two++; return attach(...a); };
    gl.compressedTexImage2D = (...a) => { if (spoil > 0 && typeof a[7] === 'number') { spoil--; spoiled++; gl.bufferSubData(gl.PIXEL_UNPACK_BUFFER, a[7], new Uint8Array(a[6])); } return send(...a); };
    let seed = 7; const rnd = () => (seed = Math.imul(seed, 48271) >>> 0) >>> 24;
    const paint = {
      gradient: (x, y) => [x, y, 90, 255], noise: () => [rnd(), rnd(), rnd(), 255],
      glass: (x, y) => [40 + (x >> 3 & 1) * 150, 60 + (y >> 4 & 1) * 120, 200, x & 32 ? 255 : 40 + (y & 127)],
      soft: (x, y) => [128 + 90 * Math.sin(x / 9), 128 + 90 * Math.cos(y / 7), 128 + 60 * Math.sin((x + y) / 13), 255],
    };
    const make = (w, h, f) => {
      const t = gl.createTexture(), d = new Uint8Array(w * h * 4);
      for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i += 4) d.set(f(x, y), i);
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(T, t); gl.texImage2D(T, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, d); gl.generateMipmap(T); return t;
    };
    const ready = async e => { while (!e.ready()) await wait(5); return e; };
    const run = async (e, t, w, h, levels, srgb, limit = 1) => {
      const job = e.encode(t, w, h, levels, srgb, 'bytes'); while (!job.done()) await wait(2);
      return { ok: job.finish(limit), error: job.error, check: job.check, levels: job.levels };
    };
    // 1. the same blocks and the same error, and no draw into two targets
    let at = two; const single = await ready(M.createEncoder(gl, { bc7: true })), pictures = [];
    for (const [name, f] of Object.entries(paint)) for (const [w, h, levels] of name === 'soft' ? [[256, 256, 9], [256, 64, 9], [128, 128, 1]] : [[256, 256, 9]]) pictures.push({ name, w, h, levels, t: make(w, h, f) });
    const first = []; for (const p of pictures) for (const srgb of [true, false]) first.push(await run(single, p.t, p.w, p.h, p.levels, srgb));
    if (single.twice) fail('the single pass has the Direct3D form');
    if (two === at) fail('the single pass did not draw into two targets: the test counts nothing');
    at = two; const split = await ready(M.createEncoder(gl, { bc7: true, d3d: true })); let n = 0, blocks = 0;
    if (!split.twice || split.late) fail('no one-output form on Direct3D');
    for (const p of pictures) for (const srgb of [true, false]) {
      const a = first[n++], b = await run(split, p.t, p.w, p.h, p.levels, srgb), what = `${p.name} ${p.w}x${p.h} ${srgb ? 'sRGB' : 'linear'}`;
      if (!a.ok || !b.ok || a.error !== b.error) fail(`${what}: error ${a.error} became ${b.error}`);
      if (a.levels.length !== p.levels || b.levels.length !== p.levels) fail(`${what}: levels`);
      a.levels.forEach((l, i) => { const m = b.levels[i].data; blocks += l.data.length / 16; if (m.length !== l.data.length) fail(`${what}: size of level ${i}`); for (let k = 0; k < m.length; k++) if (m[k] !== l.data[k]) fail(`${what}: level ${i} block ${k >> 4} differs`); });
    }
    if (two !== at) fail('the Direct3D form drew into two targets ' + (two - at) + ' times');
    // 2. wrong blocks at first: not ready, then ready, and the first real texture is still checked
    spoil = 3; spoiled = 0;
    const slow = M.createEncoder(gl, { bc7: true, d3d: true }), t0 = performance.now(); let late = false;
    while (!slow.ready()) { late ||= slow.late; if (performance.now() - t0 > 60000) fail('never ready'); await wait(5); }
    if (spoiled !== 3 || spoil) fail('ready after ' + spoiled + ' wrong results, not 3');
    if (!late || slow.late) fail('late: ' + late + ' then ' + slow.late);
    const soft = pictures.find(p => p.name === 'soft'), real = await run(slow, soft.t, soft.w, soft.h, soft.levels, false, M.LIMIT);
    if (!real.ok || !(real.check < 1e-3)) fail('the first real texture was not checked: ' + real.check);
    if ((await run(slow, soft.t, soft.w, soft.h, soft.levels, false, M.LIMIT)).check != null) fail('the second texture was checked again');
    // a chip that never gets it right: ready when the patience is over, and the first texture turns the packer down
    spoil = Infinity; spoiled = 0;
    const never = M.createEncoder(gl, { bc7: true, d3d: true, patience: 2500 }), t1 = performance.now();
    while (!never.ready()) { if (performance.now() - t1 > 60000) fail('never gave up'); await wait(5); }
    const gaveUp = performance.now() - t1, tries = spoiled; let refused = '';
    try { await run(never, soft.t, soft.w, soft.h, soft.levels, false, M.LIMIT); } catch (e) { refused = e.message; }
    if (!/reads the blocks differently/.test(refused)) fail('a chip with wrong blocks was not turned down: ' + refused);
    // 3. the queue of the game: a picture of the stream does not wait for the chip
    spoil = 4; spoiled = 0;
    const props = new Map(), up = globalThis.__koopTexUp = []; let target = null;
    const renderer = {
      gpuName: 'ANGLE (Intel, Intel(R) UHD Graphics 770 (0x0000A780) Direct3D11 vs_5_0 ps_5_0, D3D11)',
      getContext: () => gl, properties: { has: t => props.has(t), get: t => props.get(t) }, initTexture() {},
      resetState() { target = null; }, state: { pixelStorei(k, v) { gl.pixelStorei(k, v); } },
      setRenderTarget(t) { target = t; }, getRenderTarget: () => target, getActiveCubeFace: () => 0, getActiveMipmapLevel: () => 0,
    };
    const stats = M.start(renderer, up, { bc7: true });
    const upload = (name, list = up) => { const t = { name, colorSpace: '', source: { version: 1 } }; props.set(t, { __webglTexture: make(256, 256, paint.soft) }); list.push([t, 256, 256, 9]); return t; };
    const early = await stats.now(upload('early')), left = spoil;
    if (early !== false || left < 1 || spoiled < 1) fail(`the stream waited for the chip: ${early}, ${left} wrong results to come, ${spoiled} seen`);
    let asks = 0, ok = false; const t3 = performance.now();
    while (!ok) { ok = await stats.now(upload('later')); asks++; if (performance.now() - t3 > 60000) fail('never packed'); if (!ok) await wait(50); }
    if (spoil || spoiled !== 4 || stats.packed !== 1) fail(`packed ${stats.packed} after ${spoiled} wrong results`);
    const kept = stats.kept; stats.stop();
    // 4. nobody asks: the packer tries the chip by itself, and the first picture finds it ready
    spoil = 2; spoiled = 0;
    const up2 = globalThis.__koopTexUp = [], idle = M.start(renderer, up2, { bc7: true }), t4 = performance.now();
    while (spoil) { if (performance.now() - t4 > 60000) fail('the chip was not tried before a texture came'); await wait(20); }
    await wait(1200); // the third try is right
    if (spoiled !== 2 || !await idle.now(upload('ready', up2)) || idle.kept) fail(`the first picture did not find a ready packer: ${spoiled} wrong results, ${idle.kept} kept`);
    idle.stop(); spoil = 0;
    return { pictures: first.length, blocks, gaveUp: Math.round(gaveUp), tries, asks, kept };
  });
  if (!out) console.log('[SKIP] packer direct3d: no BC7 in this browser');
  else {
    assert.ok(out.tries > 1 && out.gaveUp >= 2500 && out.gaveUp < 50000, `gave up after ${out.tries} tries and ${out.gaveUp} ms, patience 2500`);
    assert.ok(out.asks > 1 && out.kept === out.asks, `${out.asks} pictures asked, ${out.kept} kept whole while the chip was wrong`);
    console.log(`packer direct3d: ${out.pictures} pictures, ${out.blocks} blocks and their error the same from the shader with one output; a chip with wrong first blocks is tried from the start and waited for (${out.asks - 1} pictures of the stream stayed whole meanwhile) and one that stays wrong is turned down after ${out.tries} tries`);
  }
} finally { await browser.close(); server.close(); }
