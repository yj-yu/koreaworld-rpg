// PEOPLE_PACKS=<folder with the .kpl packs> node scripts/people/thumbs.mjs
// Bakes the wardrobe's three sheets of small pictures from the realistic people: looks, hair, eyes. Same order and same sizes
// as scripts/render-wardrobe.mjs, so public/avatar/avatar-style.css only has to swap the files (class aw-real).
// Run it again when faces, hair, clothes or wardrobe.js change.
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { createRequire } from 'node:module';
import assert from 'node:assert/strict';

const ROOT = path.resolve(import.meta.dirname, '../..'), PACKS = process.env.PEOPLE_PACKS || path.join(ROOT, 'public/people-packs'), OUT = path.join(ROOT, 'public/avatar');
const load = async () => { try { return createRequire(import.meta.url)(path.join(process.env.NODE_PATH || path.join(path.dirname(process.execPath), '..', 'lib', 'node_modules'), 'playwright')); } catch { return import('playwright'); } };
const { chromium } = await load(), TYPES = { '.js': 'text/javascript', '.json': 'application/json', '.webp': 'image/webp' };
const server = http.createServer((req, res) => {
  const u = decodeURIComponent(req.url.split('?')[0]); if (u === '/') { res.writeHead(200, { 'content-type': 'text/html' }); return res.end('<!doctype html><script type=importmap>{"imports":{"three":"/three/build/three.module.js"}}</script>'); }
  const f = u.startsWith('/people-packs/') ? path.join(PACKS, u.slice(14)) : path.join(ROOT, u.startsWith('/three/') ? 'node_modules' : 'public', u);
  fs.readFile(f, (e, d) => { res.writeHead(e ? 404 : 200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' }); res.end(d); });
}).listen(0, '127.0.0.1'); await new Promise(ok => server.once('listening', ok));

const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
try {
  const page = await browser.newPage(), errors = []; page.on('pageerror', e => errors.push(e.message)); await page.goto(`http://127.0.0.1:${server.address().port}/`);
  const sheets = await page.evaluate(async () => {
    // avatar.js is only asked for its lists, but it expects the game's shared library to be there
    const T = await import('three'); globalThis.__koopLib = { THREE: T, getSh: () => ({}), lruG: (m, k) => m.get(k), ldJ: (k, d) => d, mkEl: t => document.createElement(t), makeGeo: () => new T.BufferGeometry() };
    const { createPeople } = await import('/people/people.js'), { createProps } = await import('/people/props.js'), { createSolo } = await import('/people/actor.js'), { createPoser } = await import('/people/poser.js'), { lookFrom } = await import('/people/wardrobe.js');
    const { loadMotion } = await import('/avatar/motion-clips.js'), { photograph } = await import('/ui/people-photo.js'), { collection } = await import('/avatar/collection.js'), { hairCuts, eyeChoices } = await import('/avatar/avatar.js');
    const ui = (await (await fetch('/data/world-static.json')).json()).avatarUi, bank = await loadMotion('/avatar-assets/motion.bin'), stage = { THREE: T, bank, people: createPeople({ THREE: T, base: '/people-packs/' }), props: createProps({ THREE: T }) }, renderer = new T.WebGLRenderer();
    const bake = async (rows, w, h, cols, view, yaw) => {
      const sheet = document.createElement('canvas'), ctx = sheet.getContext('2d'); sheet.width = w * cols; sheet.height = h * Math.ceil(rows.length / cols);
      for (const [i, raw] of rows.entries()) {
        const one = document.createElement('canvas'); one.width = w; one.height = h; const s = await createSolo(stage, lookFrom(raw), '');
        createPoser(bank, s.person).apply({ clip: 'stand', phase: 0 }, []); s.person.face.set({ ...s.look.mood }); s.person.settle(0);
        photograph(T, renderer, s, one, { view, yaw, background: [0xd2dedc, 0xe7dbcf, 0xd7dde8, 0xead7d5, 0xd8d4df][i % 5] }); ctx.drawImage(one, i % cols * w, Math.floor(i / cols) * h); s.dispose();
      }
      let q = .9, out; do { out = sheet.toDataURL('image/webp', q).split(',')[1]; q -= .06; } while (out.length * .75 > 63000 && q > .4); return out;
    };
    const eyes = { body: 'm', head: 'm-suit-head', hair: 'm-crop', top: 'm-casual2-top', brow: 1, mouth: 1, cheek: 0 };
    return {
      'people-looks': await bake(collection, 128, 224, 5, 'full'),
      'people-eyes': await bake(eyeChoices.map(face => ({ ...eyes, face })), 128, 72, 5, 'eyes', 0),
      'people-hair': await bake([...hairCuts, ...ui.hairStyles].map(([id]) => ({ body: id.startsWith('f-') ? 'f' : 'm', head: id.startsWith('f-') ? 'f-suit-head' : 'm-suit-head', hair: id, top: id.startsWith('f-') ? 'f-casual-top' : 'm-casual2-top', colors: { hair: '#3a2a20', top: '#f3efdf' } })), 128, 128, 4, 'face', .5),
    };
  });
  assert.deepEqual(errors, []);
  for (const [name, data] of Object.entries(sheets)) { const bytes = Buffer.from(data, 'base64'); assert.ok(bytes.length < 64000, name + ' ' + bytes.length); fs.writeFileSync(path.join(OUT, name + '.webp'), bytes); console.log(name, bytes.length); }
} finally { await browser.close(); server.close(); }
