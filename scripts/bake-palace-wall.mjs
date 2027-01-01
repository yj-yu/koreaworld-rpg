#!/usr/bin/env node
/**
 * bake-palace-wall.mjs, the far look of the wall of Deoksugung: public/palaces/deoksu-wall.jpg.
 *   The surveyed wall (public/models/khs/fence.glb, 4 m of it) has 14,736 triangles and 75 MB of pictures, too much for 180 m of street.
 *   Its colours are photographed here square on, from the front (upper 512 x 572) and from above (lower 512 x 256), so that the plain form in
 *   public/palaces/wall.js looks the same from 20 m on.
 *   Usage: node scripts/bake-palace-wall.mjs [out.jpg] [side.png]   (needs Chromium; side.png shows the cross-section)
 */
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { createRequire } from 'node:module';

const ROOT = path.resolve(import.meta.dirname, '..'), out = process.argv[2] || path.join(ROOT, 'public/palaces/deoksu-wall.jpg');
const { chromium } = createRequire(import.meta.url)('playwright');
const page = `<script type="importmap">{"imports":{"three":"/node_modules/three/build/three.module.js"}}</script><script type="module">
import * as T from 'three';
import { GLTFLoader } from '/node_modules/three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from '/node_modules/three/examples/jsm/libs/meshopt_decoder.module.js';
const { scene } = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync('/public/models/khs/fence.glb');
scene.position.set(-1.661, 4.516, -2.07);
const s = new T.Scene(), r = new T.WebGLRenderer({ preserveDrawingBuffer: true });
s.background = new T.Color(0x77736c); s.add(scene);
// the tints of finish() in src/landmarks/palace-detail.js; shadow of the relief from its own occlusion picture
scene.traverse(o => {
  if (!o.isMesh) return;
  const m = o.material, k = m.name === 'Material #27' ? [1.19, .96, .84] : [.84, .96, .92];
  o.material = new T.MeshBasicMaterial({ map: m.map, side: T.DoubleSide, color: new T.Color(k[0], k[0] * k[1], k[0] * k[2]) });
});
const shot = (w, h, c) => { r.setSize(w, h); r.render(s, c); return r.domElement.toDataURL('image/png'); };
const front = new T.OrthographicCamera(-2, 2, 4.465, 0, .1, 20); front.position.z = 8;
const top = new T.OrthographicCamera(-2, 2, .985, -.985, .1, 20); top.position.y = 9; top.rotation.x = -Math.PI / 2;
const side = new T.OrthographicCamera(-1.2, 1.2, 4.6, -.1, .1, 20); side.position.x = 8; side.rotation.y = Math.PI / 2;
const at = async u => { const i = new Image(); i.src = u; await i.decode(); return i; };
const c = document.createElement('canvas'); c.width = 512; c.height = 828; const g = c.getContext('2d'); g.imageSmoothingQuality = 'high';
g.drawImage(await at(shot(1024, 1144, front)), 0, 0, 512, 572); g.drawImage(await at(shot(1024, 512, top)), 0, 572, 512, 256);
window.done = [c.toDataURL('image/jpeg', .86), shot(480, 940, side)];
</script>`;
const type = { '.js': 'text/javascript', '.glb': 'model/gltf-binary' };
const server = http.createServer((q, a) => {
  if (q.url === '/') return a.writeHead(200, { 'content-type': 'text/html' }).end(page);
  const f = path.join(ROOT, path.normalize(q.url.split('?')[0]));
  if (!f.startsWith(ROOT) || !fs.existsSync(f)) return a.writeHead(404).end();
  a.writeHead(200, { 'content-type': type[path.extname(f)] || 'application/octet-stream' }).end(fs.readFileSync(f));
}).listen(0, '127.0.0.1');
await new Promise(r => server.on('listening', r));
const b = await chromium.launch({ executablePath: process.env.CHROMIUM || (fs.existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined), args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
try {
  const p = await b.newPage(); p.on('pageerror', e => console.error(e.message));
  await p.goto(`http://127.0.0.1:${server.address().port}/`);
  await p.waitForFunction(() => window.done, null, { timeout: 90000 });
  const [wall, side] = await p.evaluate(() => window.done), bytes = u => Buffer.from(u.split(',')[1], 'base64');
  fs.writeFileSync(out, bytes(wall)); if (process.argv[3]) fs.writeFileSync(process.argv[3], bytes(side));
  console.log(`[bake-palace-wall] ${path.relative(ROOT, out)} ${fs.statSync(out).size} bytes`);
} finally { await b.close(); server.close(); }
