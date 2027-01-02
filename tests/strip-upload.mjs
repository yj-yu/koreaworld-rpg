// public/lib/strip-upload.js with the real three: a canvas sent in bands of rows over several frames shows the same pixels
// as the same canvas sent whole by three (flipped or not, sRGB with mips, a height that is not a whole number of bands),
// three does not send it again, and a texture that is redrawn or disposed on the way is left to three.
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { noteUploads } from '../scripts/vite-three-lean.mjs';
const { sendInStrips } = await import('../public/lib/strip-upload.js');
assert.equal(await sendInStrips(null), false); assert.equal(await sendInStrips({ image: { width: 1, height: 1 } }, { renderer: null }), false); // nothing to do in node

const chrome = [process.env.CHROMIUM_PATH, '/usr/bin/google-chrome', '/opt/pw-browsers/chromium'].find(p => p && existsSync(p));
let chromium; try { ({ chromium } = await import('playwright')); } catch {}
if (!chrome || !chromium) { console.log('[SKIP] strip upload: no browser'); process.exit(0); }
const server = createServer((q, r) => {
  if (q.url === '/') return r.end('<!doctype html>');
  if (q.url === '/game/three.module.js') { r.setHeader('content-type', 'text/javascript'); return r.end(noteUploads(readFileSync('node_modules/three/build/three.module.js', 'utf8'))); } // as the game's build changes it
  if (!q.url.endsWith('.js')) return r.writeHead(404).end();
  r.setHeader('content-type', 'text/javascript');
  r.end(readFileSync(q.url === '/strip-upload.js' ? 'public/lib' + q.url : 'node_modules/three/build/' + q.url.split('/').pop()));
}).listen(0);
const browser = await chromium.launch({ executablePath: chrome, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--no-sandbox'] });
try {
  const page = await browser.newPage(), errors = [];
  page.on('pageerror', e => errors.push(String(e)));
  await page.goto(`http://127.0.0.1:${server.address().port}/`);
  const out = await page.evaluate(async () => {
    const T = await import('/three.module.js'), M = await import('/strip-upload.js');
    const S = 96, renderer = new T.WebGLRenderer({ preserveDrawingBuffer: true, premultipliedAlpha: false }), gl = renderer.getContext();
    renderer.setSize(S, S, false); renderer.setClearColor(0, 0);
    const uploads = []; const sub = gl.texSubImage2D;
    gl.texSubImage2D = function (...a) { uploads.push(a.length > 8 ? a[5] : a.at(-1).height); return sub.apply(this, a); };
    const canvas = (w, h) => { const cv = Object.assign(document.createElement('canvas'), { width: w, height: h }), c = cv.getContext('2d');
      for (let i = 0; i < 12; i++) { c.fillStyle = `hsla(${i * 30},80%,50%,${(i + 1) / 12})`; c.fillRect((i * 37) % w, (i * 53) % h, w / 3, h / 4); }
      c.fillStyle = '#fff'; c.font = '900 20px sans-serif'; c.fillText('가나 AB', 4, h - 8); return cv; };
    const camera = new T.OrthographicCamera(-1, 1, 1, -1, -1, 1);
    // a plane seen smaller than the picture, so that the small mips are read too
    const view = (m, k) => { const s = new T.Scene(); const q = new T.Mesh(new T.PlaneGeometry(2 * k, 2 * k), new T.MeshBasicMaterial({ map: m, transparent: true, blending: T.NoBlending })); s.add(q); return s; };
    const shot = s => { renderer.render(s, camera); const d = new Uint8Array(S * S * 4); gl.readPixels(0, 0, S, S, gl.RGBA, gl.UNSIGNED_BYTE, d); return d.join(); };
    const pair = (w, h, set) => { const cv = canvas(w, h), a = new T.CanvasTexture(cv), b = new T.CanvasTexture(cv); set(a); set(b); return [a, b]; };
    const res = {};
    const cases = { flipped: [256, 300, t => {}], plain: [200, 170, t => { t.flipY = false; }], srgb: [512, 333, t => { t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; }],
      ink: [256, 175, t => { t.format = T.RedFormat; }],
      linear: [128, 128, t => { t.generateMipmaps = false; t.minFilter = T.LinearFilter; }] };
    for (const [name, [w, h, set]] of Object.entries(cases)) {
      const [whole, bands] = pair(w, h, set);
      uploads.length = 0;
      const ok = await M.sendInStrips(bands, { renderer, px: w * 64 });
      const rows = uploads.slice();
      uploads.length = 0;
      res[name] = { ok, rows: rows.length, sum: rows.reduce((s, r) => s + r, 0) === h, same: shot(view(whole, 1)) === shot(view(bands, 1)) && shot(view(whole, 0.3)) === shot(view(bands, 0.3)) };
      uploads.length = 0; shot(view(bands, 1)); res[name].again = uploads.length === 0; // three counts it as sent
    }
    // redrawn on the way: three sends it whole when it is drawn
    { const [whole, bands] = pair(256, 256, () => {}); const p = M.sendInStrips(bands, { renderer, px: 256 * 16 });
      await new Promise(r => requestAnimationFrame(r)); bands.needsUpdate = true; whole.needsUpdate = true;
      res.redrawn = [await p, shot(view(whole, 1)) === shot(view(bands, 1))]; }
    // disposed on the way: nothing more is sent
    { const [, bands] = pair(256, 256, () => {}); const p = M.sendInStrips(bands, { renderer, px: 256 * 16 });
      await new Promise(r => requestAnimationFrame(r)); bands.dispose(); uploads.length = 0; res.disposed = [await p, uploads.length]; }
    // two at once: one band a frame between them
    { const [, a] = pair(128, 128, () => {}), [, b] = pair(128, 128, () => {}); let on = true, seen = 0, most = 0; uploads.length = 0;
      const tick = () => { most = Math.max(most, uploads.length - seen); seen = uploads.length; if (on) requestAnimationFrame(tick); }; requestAnimationFrame(tick);
      const both = await Promise.all([M.sendInStrips(a, { renderer, px: 128 * 32 }), M.sendInStrips(b, { renderer, px: 128 * 32 })]); on = false; res.shared = [both, uploads.length, most]; }
    // the same with the upload list for compressed pictures (public/lib/tex-pack.js): the storage of the bands takes no other call
    { const G = await import('/game/three.module.js'), list = globalThis.__koopTexUp = [], other = new G.WebGLRenderer(), card = other.getContext();
      const look = m => { const s = new G.Scene(); s.add(new G.Mesh(new G.PlaneGeometry(2, 2), new G.MeshBasicMaterial({ map: m }))); other.setSize(S, S, false); other.render(s, new G.OrthographicCamera(-1, 1, 1, -1, -1, 1)); const d = new Uint8Array(4); card.readPixels(48, 48, 1, 1, card.RGBA, card.UNSIGNED_BYTE, d); return [...d]; };
      const cv = canvas(256, 256), c = cv.getContext('2d'), fill = s => { c.fillStyle = s; c.fillRect(0, 0, 256, 256); }, t = new G.CanvasTexture(cv);
      fill('#f00'); const p = M.sendInStrips(t, { renderer: other, px: 256 * 16 }); await new Promise(r => requestAnimationFrame(r));
      fill('#0f0'); t.needsUpdate = true; const sent = await p, green = look(t); fill('#00f'); t.needsUpdate = true; const blue = look(t), fixed = list.length;
      const u = new G.CanvasTexture(cv); look(u); // sent whole from the start: noted for packing
      res.listed = [sent, green, blue, fixed, list.length, card.getError()];
      // A mutable allocation may now hold compressed blocks. The band
      // path must leave the new picture pending for a full definition.
      fill('#f00'); u.needsUpdate = true;
      const partial = await M.sendInStrips(u, { renderer: other });
      const pending = !M.onCard(other, u);
      res.mutable = [partial, pending, look(u), list.length, card.getError()];
      delete globalThis.__koopTexUp; other.dispose(); }
    res.already = await M.sendInStrips((() => { const t = new T.CanvasTexture(canvas(32, 32)); renderer.initTexture(t); return t; })(), { renderer });
    return res;
  });
  assert.deepEqual(errors, []);
  const band = { ok: true, sum: true, same: true, again: true };
  assert.deepEqual(out, {
    ink: { ...band, rows: 3 }, flipped: { ...band, rows: 5 }, plain: { ...band, rows: 3 }, srgb: { ...band, rows: 6 }, linear: { ...band, rows: 2 },
    redrawn: [false, true], disposed: [false, 0], shared: [[true, true], 8, 1], listed: [false, [0, 255, 0, 255], [0, 0, 255, 255], 0, 1, 0], already: true,
    mutable: [false, true, [255, 0, 0, 255], 2, 0],
  });
  console.log('strip upload ok');
} finally { await browser.close(); server.close(); }
