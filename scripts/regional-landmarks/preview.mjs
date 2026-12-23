#!/usr/bin/env node
// Look at landmark models before they enter the game: six views on one sheet, with the mapped outlines (red), roads (grey)
// and collision boxes (blue) around them, plus a person of 1.7 m at the front.
//   node scripts/regional-landmarks/preview.mjs <id> [out.png] [--night] [--close]
// Reads the placement from bespoke/<id>.json. Waits for its turn, one browser at a time.
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright';
import { survey } from '../lib/modern-kit.mjs';

const ROOT = path.resolve(import.meta.dirname, '../..'), args = process.argv.slice(2), flags = args.filter(a => a.startsWith('--')), [id, out = `/tmp/preview/${id}.png`] = args.filter(a => !a.startsWith('--'));
const file = path.join(ROOT, 'scripts/regional-landmarks/bespoke', id + '.json'), e = fs.existsSync(file) && JSON.parse(fs.readFileSync(file, 'utf8'));
if (!e) throw new Error('no placement for ' + id);
const { hero, meta } = e, R = meta.r, S = survey(hero.lat, hero.lon, meta.ry, Math.max(60, R * 1.6));
const data = { r: R, h: hero.h, yOff: meta.yOff || 0, night: flags.includes('--night'), close: flags.includes('--close'), power: meta.emissiveNight, coll: meta.coll, b: S.buildings.map(b => b.P), roads: S.roads };

const LOCK = '/tmp/preview.lock';
for (let i = 0; ; i++) {
  try { fs.mkdirSync(LOCK); break; } catch { if (Date.now() - fs.statSync(LOCK, { throwIfNoEntry: false })?.mtimeMs > 9e4) fs.rmSync(LOCK, { recursive: true, force: true }); }
  if (i > 600) throw new Error('no turn'); await new Promise(r => setTimeout(r, 500));
}
const html = `<!doctype html><body style="margin:0"><canvas id=c width=1680 height=1050></canvas>
<script type=importmap>{"imports":{"three":"/three/build/three.module.js"}}</script><script type=module>
import * as T from 'three'; import { GLTFLoader } from '/three/examples/jsm/loaders/GLTFLoader.js';
const D = ${JSON.stringify(data)}, g = new T.WebGLRenderer({ canvas: c, antialias: true, preserveDrawingBuffer: true });
g.shadowMap.enabled = true; g.toneMapping = T.ACESFilmicToneMapping; g.toneMappingExposure = D.night ? .8 : 1; g.setScissorTest(true);
const s = new T.Scene(); s.background = new T.Color(D.night ? 0x0b1020 : 0xb9cfe2);
s.add(new T.HemisphereLight(0xdfeaff, 0x8a8478, D.night ? .25 : 1.5)); const sun = new T.DirectionalLight(0xfff1dc, D.night ? .15 : 3.2), q = Math.max(D.r, D.h);
sun.position.set(-q * .8, q * 1.6, q * 1.2); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -.0005; sun.shadow.normalBias = .1; Object.assign(sun.shadow.camera, { left: -q * 1.3, right: q * 1.3, top: q * 1.3, bottom: -q * 1.3, far: q * 5 }); s.add(sun);
const env = new T.Scene(); env.background = new T.Color(D.night ? 0x141c30 : 0x9fbbd6); s.environment = new T.PMREMGenerator(g).fromScene(env).texture; s.environmentIntensity = .5;
const gr = new T.Mesh(new T.CircleGeometry(D.r * 6, 40).rotateX(-Math.PI / 2), new T.MeshStandardMaterial({ color: 0x9a9a90, roughness: 1 })); gr.receiveShadow = true; s.add(gr);
const line = (P, y, col) => { const o = new T.LineLoop(new T.BufferGeometry().setFromPoints(P.map(p => new T.Vector3(p[0], y, p[1]))), new T.LineBasicMaterial({ color: col })); s.add(o); return o; };
const marks = D.b.map(P => line(P, .4, 0xff2020));
for (const w of D.roads) { const dx = w.b[0] - w.a[0], dz = w.b[1] - w.a[1], l = Math.hypot(dx, dz) || 1, m = new T.Mesh(new T.PlaneGeometry(l, w.hw * 2).rotateX(-Math.PI / 2), new T.MeshStandardMaterial({ color: 0x55585c })); m.position.set((w.a[0] + w.b[0]) / 2, .05, (w.a[1] + w.b[1]) / 2); m.rotation.y = Math.atan2(-dz, dx); m.receiveShadow = true; s.add(m); }
for (const k of D.coll) marks.push(line(Array.isArray(k) ? [[k[0], k[2]], [k[1], k[2]], [k[1], k[3]], [k[0], k[3]]] : k.pts, .7, 0x2050ff));
const man = new T.Mesh(new T.CapsuleGeometry(.24, 1.2, 4, 8), new T.MeshStandardMaterial({ color: 0xd04020 })); s.add(man);
const m = (await new GLTFLoader().loadAsync('/m.glb')).scene; m.position.y = D.yOff;
m.traverse(o => { if (!o.isMesh) return; o.castShadow = o.receiveShadow = true; const e = o.material.emissive; o.material.emissiveIntensity = e.r + e.g + e.b > .01 && D.night ? D.power : 0; }); s.add(m);
const box = new T.Box3().setFromObject(m); box.min.y = 0; const C = box.getCenter(new T.Vector3()), z = box.getSize(new T.Vector3()), L = Math.max(z.x, z.z, z.y * 1.2); man.position.set(box.min.x + z.x * .35, .84, box.max.z + 3);
const W = 560, H = 525, k = D.close ? .55 : 1, V = [[-.7, .45, 1.15], [.9, .4, -1], [0, .02, 1.3], [0, 1.9, 0], [1.3, .15, .25], 'eye'];
V.forEach((v, i) => { const cam = new T.PerspectiveCamera(42, W / H, .3, 5000), x = (i % 3) * W, y = (1 - (i / 3 | 0)) * H; for (const o of marks) o.visible = i === 3;
  if (v === 'eye') { cam.fov = 60; cam.position.set(C.x - L * .32 * k, 1.7, box.max.z + Math.max(9, L * .3) * k); cam.lookAt(C.x + z.x * .08, Math.min(z.y * .35, 14), C.z); }
  else { if (i === 3) cam.up.set(0, 0, -1); cam.position.set(C.x + v[0] * L * k, Math.max(2, v[1] * L * k + z.y * .3), C.z + v[2] * L * k); cam.lookAt(C.x, i === 3 ? 0 : z.y * .45, C.z); }
  cam.updateProjectionMatrix(); g.setViewport(x, y, W, H); g.setScissor(x, y, W, H); g.render(s, cam); });
document.title = 'done';
</script>`;
let browser;
try {
  browser = await chromium.launch(fs.existsSync('/opt/pw-browsers/chromium') ? { executablePath: '/opt/pw-browsers/chromium' } : {});
  const page = await browser.newPage({ viewport: { width: 1680, height: 1050 } });
  page.on('pageerror', x => console.error('page: ' + x.message)); page.on('console', m => m.type() === 'error' && console.error('page: ' + m.text()));
  await page.route('**/*', r => { const p = new URL(r.request().url()).pathname;
    if (p === '/') return r.fulfill({ contentType: 'text/html', body: html });
    if (p === '/m.glb') return r.fulfill({ body: fs.readFileSync(path.join(ROOT, 'public', meta.glb)) });
    if (p.startsWith('/three/')) return r.fulfill({ contentType: 'text/javascript', body: fs.readFileSync(path.join(ROOT, 'node_modules', path.normalize(p))) });
    return r.fulfill({ status: 404, body: '' }); });
  await page.goto('http://preview.local/');
  await page.waitForFunction(() => document.title === 'done', null, { timeout: 60000 });
  fs.mkdirSync(path.dirname(path.resolve(out)), { recursive: true });
  await page.locator('canvas').screenshot({ path: out, type: out.endsWith('.jpg') ? 'jpeg' : 'png' });
  console.log(out);
} finally { await browser?.close(); fs.rmSync(LOCK, { recursive: true, force: true }); }
