#!/usr/bin/env node
/**
 * bake-palace-gate.mjs, the light form of a surveyed palace gate: public/models/heroes/palace-gate-<name>.glb.
 *   The survey of Daehanmun (public/models/khs/daehanmun.glb) is 18 MB and about 460,000 triangles. Until it has arrived, and from beyond
 *   138 m, this copy stands in its place. The survey is photographed square on from every side and from inside, colour and depth. Each
 *   depth picture gives one sheet of the form (tiles, eaves, brackets, doors, floor), thinned out, and each triangle takes its colours from
 *   the picture that sees it best. Thinning the survey itself tears its thousands of small parts. One picture, one draw.
 *   Usage: node scripts/bake-palace-gate.mjs [name] [--sheet out.jpg]   (needs Chromium)
 */
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { createRequire } from 'node:module';
import { execFileSync } from 'node:child_process';
import { Document, NodeIO } from '@gltf-transform/core';
import { EXTMeshoptCompression, KHRMeshQuantization } from '@gltf-transform/extensions';
import { reorder, quantize } from '@gltf-transform/functions';
import { MeshoptEncoder, MeshoptDecoder } from 'meshoptimizer';

const ROOT = path.resolve(import.meta.dirname, '..'), arg = k => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : null; };
const name = process.argv[2]?.startsWith('--') || !process.argv[2] ? 'daehanmun' : process.argv[2];
// Place in the landmark's frame, as in sites of src/landmarks/palace-detail.js: height, turn, pivot.
// raw: pivot and turn that bring the survey's front square to +Z before it is photographed. The gates of raw are kept in that frame:
// the palace's site list places them (copies in palace-detail.js), Donhwamun is a landmark of its own and is turned here.
// upper: second storey, [lowest, highest], half its width and depth.
const PLACE = {
  donhwamun: { y: .06, turn: -.065, pivot: [0, 0, 0], raw: [[-4.86, -7.08, -3.33], Math.PI / 2 + .065], columns: { x: [-12.7, -8.3, -3, 3, 8.3, 12.7], z: [-4.4, 0, 4.4], r: .34, top: 5.9 }, floor: 0, upper: { rows: [9.1, 12.9], wide: 11.9, half: 3.6 } },
  injeongmun: { size: 1024, y: 0, turn: 0, pivot: [0, 0, 0], raw: [[3.1, -4.52, 6.43], Math.PI / 2], columns: { x: [-6.37, -2.28, 2.43, 6.47], z: [-3.19, -.04, 3.11], r: .26, top: 4.9 }, floor: 0 },
  junghwamun: { size: 1024, y: 0, turn: 0, pivot: [0, 0, 0], raw: [[0, 0, 0], 0], columns: { x: [-6.5, -2.5, 2.5, 6.5], z: [-3, 0, 3], r: .24, top: 5.4 }, floor: 0 },
  daehanmun: { y: .06, turn: 1.3766, pivot: [0, .25, 0], columns: { x: [-6.6, -2.4, 2.4, 6.6], z: [-3.3, 0, 3.3], r: .3, top: 4.3 }, floor: .25 } }[name];
if (!PLACE) throw Error('No place for ' + name);
const { chromium } = createRequire(import.meta.url)('playwright');
const page = `<script type="importmap">{"imports":{"three":"/node_modules/three/build/three.module.js"}}</script><script type="module">
import * as T from 'three';
import { GLTFLoader } from '/node_modules/three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from '/node_modules/three/examples/jsm/libs/meshopt_decoder.module.js';
import { MeshoptSimplifier as S } from '/node_modules/meshoptimizer/meshopt_simplifier.js';
import { finish } from '/src/landmarks/palace-detail.js';
await S.ready;
const { scene } = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync('/public/models/khs/${name}.glb');
const raw = ${JSON.stringify(PLACE.raw || null)}, whole = new T.Group(); whole.add(scene);
if (raw) { scene.position.set(...raw[0]).multiplyScalar(-1); whole.rotation.y = raw[1]; }
whole.updateMatrixWorld(true);
const pos = [], v = new T.Vector3(), done = new Set(), box = new T.Box3();
scene.traverse(o => {
  if (!o.isMesh) return;
  const p = o.geometry.attributes.position;
  for (let i = 0; i < p.count; i++) box.expandByPoint(v.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld));
  if (!done.has(o.material)) { finish('${name}', o.material); done.add(o.material); }
});
console.log('box', JSON.stringify(box));
// Pictures: [across, up, towards the eye], and where the eye starts looking
const { min, max } = box, X = [1, 0, 0], Y = [0, 1, 0], Z = [0, 0, 1], neg = a => a.map(q => -q), C = ${JSON.stringify(PLACE.columns)}, floor = ${PLACE.floor};
const half = C.z.at(-1), wide = C.x.at(-1), low = floor + 1, brow = floor + C.top - .35, eave = brow + 1.9;
// sheet: which depths belong to it (near, to: metres from the eye), rows kept, metres a step, triangles left, deepest jump it bridges
const views = [
  { n: 'top', x: X, y: neg(Z), z: Y, from: max.y + 1, sheet: { to: max.y + 1 - brow - 1.5, step: .2, left: 1900, jump: 1.6, calm: 1 } },
  { n: 'under', x: X, y: Z, z: neg(Y), from: -brow, sheet: { to: 4.5, step: .2, left: 1500, jump: 9, flat: .22 } },
  { n: 'front', x: X, y: Y, z: Z, from: max.z + 1, sheet: { reach: wide + 1.5, near: max.z + 1 - half - 1.7, to: max.z + 1 - half + .7, rows: [brow, eave], step: .16, left: 500, jump: .9 } },
  { n: 'back', x: neg(X), y: Y, z: neg(Z), from: 1 - min.z, sheet: { reach: wide + 1.5, near: 1 - min.z - half - 1.7, to: 1 - min.z - half + .7, rows: [brow, eave], step: .16, left: 400, jump: .9 } },
  { n: 'right', x: neg(Z), y: Y, z: X, from: max.x + 1, sheet: { reach: half + 1.5, near: max.x + 1 - wide - 1.7, to: max.x + 1 - wide + .7, rows: [floor, eave], step: .16, left: 400, jump: .9 } },
  { n: 'left', x: Z, y: Y, z: neg(X), from: 1 - min.x, sheet: { reach: half + 1.5, near: 1 - min.x - wide - 1.7, to: 1 - min.x - wide + .7, rows: [floor, eave], step: .16, left: 400, jump: .9 } },
  { n: 'doors', x: X, y: Y, z: Z, from: half - .6, rows: [floor, eave], sheet: { reach: wide + .9, to: half + .1, rows: [floor, eave], step: .16, left: 500, jump: .5 } },
  { n: 'floor', x: X, y: neg(Z), z: Y, from: low, k: .5, sheet: { to: low - min.y, step: .25, left: 220, jump: 9, calm: 1 } },
];
const upper = ${JSON.stringify(PLACE.upper || null)};
if (raw) {
  // The rim of the eaves, which closes the slit between the tiles and the rafters, and the upright sides of the base
  const far = { front: max.z + 1 - half, back: 1 - min.z - half, right: max.x + 1 - wide, left: 1 - min.x - wide };
  for (const w of views) if (far[w.n]) w.sheets = [{ ...w.sheet, soft: true }, { rows: [eave - .3, eave + .8], step: .2, jump: .9, to: far[w.n] - 1.4, left: 110 }, { rows: [min.y + .02, floor], step: .25, jump: 3, to: far[w.n] + .4, left: 60 }];
}
if (upper) {
  const { rows, wide: W, half: H } = upper, q = { rows, step: .16, jump: .9, soft: true }, more = { front: [max.z + 1 - H, W, 500], back: [1 - min.z - H, W, 400], right: [max.x + 1 - W, H, 250], left: [1 - min.x - W, H, 250] };
  for (const w of views) if (more[w.n]) { const [d, reach, left] = more[w.n]; w.sheets.push({ ...q, near: d - 1.7, to: d + .7, reach: reach + 1.5, left }, { rows: [rows[1] - .5, rows[1] + .7], step: .2, jump: .9, to: d - 1.4, left: 110 }); }
  views.push({ n: 'under upper', x: X, y: Z, z: neg(Y), from: -rows[0] - .7, k: .6, sheet: { to: 5, step: .25, left: 900, jump: 9, flat: .22 } });
  // From above, the upper eaves hide the inner half of the lower roof: it is photographed from under them
  views.push({ n: 'lower roof', x: X, y: neg(Z), z: Y, from: rows[0] + 1.1, k: .7, sheet: { to: rows[0] + 1.1 - eave + .8, step: .2, left: 1300, jump: 1.6, calm: 1 } });
  views[0].sheet.to = max.y + 1 - rows[1] + .6;
}
const dot = (a, x, y, z) => a[0] * x + a[1] * y + a[2] * z, corners = [0, 1, 2, 3, 4, 5, 6, 7].map(i => [i & 1 ? max.x : min.x, i & 2 ? max.y : min.y, i & 4 ? max.z : min.z]);
for (const w of views) { const a = corners.map(c => dot(w.x, ...c)), b = corners.map(c => dot(w.y, ...c)); w.a = [Math.min(...a), Math.max(...a)]; w.b = w.rows || [Math.min(...b), Math.max(...b)]; }
// Shelves of a 1536 x 768 sheet, as many pixels a metre as fit. A gate deep inside a palace is never seen nearer than 138 m: a smaller one
const SIZE = ${PLACE.size || 1536}, HIGH = SIZE / 2, GAP = 6; let scale = 60;
const place = () => { let x = GAP, y = GAP, h = 0; for (const w of [...views].sort((a, b) => (b.b[1] - b.b[0]) * (b.k || 1) - (a.b[1] - a.b[0]) * (a.k || 1))) { w.s = scale * (w.k || 1); w.w = Math.ceil((w.a[1] - w.a[0]) * w.s); w.h = Math.ceil((w.b[1] - w.b[0]) * w.s); if (x + w.w + GAP > SIZE) { x = GAP; y += h + GAP; h = 0; } w.px = x; w.py = y; x += w.w + GAP; h = Math.max(h, w.h); } return y + h + GAP <= HIGH && views.every(w => w.w + 2 * GAP <= SIZE); };
while (!place()) scale -= .25;
console.log('pixels a metre', scale);
const r = new T.WebGLRenderer({ preserveDrawingBuffer: true, alpha: true, antialias: true }), s = new T.Scene(), dark = new T.Scene(); r.setClearColor(0, 0); s.add(whole);
scene.traverse(o => { if (!o.isMesh) return; const m = o.material; o.material = new T.MeshBasicMaterial({ map: m.map, color: m.color, aoMap: m.aoMap, aoMapIntensity: .8, side: T.DoubleSide, alphaTest: m.alphaTest }); });
const depth = new T.ShaderMaterial({ side: T.DoubleSide, vertexShader: 'varying float d;void main(){vec4 p=modelViewMatrix*vec4(position,1.);d=-p.z;gl_Position=projectionMatrix*p;}', fragmentShader: 'varying float d;void main(){float q=d*256.;gl_FragColor=vec4(floor(q/256.)/255.,floor(mod(q,256.))/255.,0.,1.);}' });
const sheet = Object.assign(document.createElement('canvas'), { width: SIZE, height: HIGH }), G = sheet.getContext('2d');
for (const w of views) {
  const c = new T.OrthographicCamera(w.a[0], w.a[1], w.b[1], w.b[0], 0, 60);
  c.matrixAutoUpdate = false; c.matrix.makeBasis(new T.Vector3(...w.x), new T.Vector3(...w.y), new T.Vector3(...w.z)); c.matrix.setPosition(w.z[0] * w.from, w.z[1] * w.from, w.z[2] * w.from); c.matrixWorldNeedsUpdate = true;
  r.setSize(w.w, w.h); s.overrideMaterial = depth; r.render(s, c);
  const d = Object.assign(document.createElement('canvas'), { width: w.w, height: w.h }).getContext('2d', { willReadFrequently: true }); d.drawImage(r.domElement, 0, 0); const D = d.getImageData(0, 0, w.w, w.h).data;
  // A pixel on the outline mixes the edge with the empty ground: it holds no depth
  w.depth = (x, y) => { if (x < -2 || y < -2 || x > w.w + 2 || y > w.h + 2) return -1; x = Math.max(0, Math.min(w.w - 1, x | 0)); y = Math.max(0, Math.min(w.h - 1, y | 0)); const i = (y * w.w + x) * 4; return D[i + 3] > 254 ? D[i] + D[i + 1] / 256 : 1e3; };
  s.overrideMaterial = null; r.setSize(w.w * 3, w.h * 3); r.render(s, c);
  const f = Object.assign(document.createElement('canvas'), { width: w.w + 2 * GAP, height: w.h + 2 * GAP }), q = f.getContext('2d'); q.imageSmoothingQuality = 'high'; q.drawImage(r.domElement, GAP, GAP, w.w, w.h);
  // Colours run on past the outline, so that no edge takes in the empty ground of the sheet
  const im = q.getImageData(0, 0, f.width, f.height), a = im.data, W = f.width;
  for (let i = 0; i < a.length; i += 4) if (a[i + 3] < 200) a[i + 3] = 0; else a[i + 3] = 255;
  for (let n = 0; n < 14; n++) { const was = a.slice(); for (let i = 0; i < a.length; i += 4) { if (was[i + 3]) continue; let m = 0, R = 0, g = 0, b = 0; const x = i / 4 % W; for (const j of [x ? i - 4 : -1, x < W - 1 ? i + 4 : -1, i - 4 * W, i + 4 * W]) if (j >= 0 && was[j + 3]) { m++; R += was[j]; g += was[j + 1]; b += was[j + 2]; } if (m) { a[i] = R / m; a[i + 1] = g / m; a[i + 2] = b / m; a[i + 3] = 255; } } }
  q.putImageData(im, 0, 0); G.drawImage(f, w.px - GAP, w.py - GAP);
}
{ const i = G.getImageData(0, 0, SIZE, HIGH), a = i.data; for (let k = 0; k < a.length; k += 4) if (!a[k + 3]) { a[k] = 60; a[k + 1] = 58; a[k + 2] = 54; a[k + 3] = 255; } G.putImageData(i, 0, 0); }
// The sheets of the form, and round columns
const index = [];
for (const w of views) for (const sheet of w.sheets || [w.sheet]) {
  const { near = 0, to, step, left, jump, rows = w.b } = sheet, nx = Math.ceil((w.a[1] - w.a[0]) / step), ny = Math.ceil((rows[1] - rows[0]) / step), at = [], P = [], I = [];
  for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) {
    const u = w.a[0] + (w.a[1] - w.a[0]) * i / nx, h = rows[0] + (rows[1] - rows[0]) * j / ny;
    // Of a few points the nearest, so that a rail between two steps is not lost, or the middle one where small figures would grow into thorns
    const all = []; for (const e of [0, -.3, .3]) for (const f of [0, -.3, .3]) all.push(w.depth((u + e * step - w.a[0]) * w.s, (w.b[1] - h - f * step) * w.s));
    let d = all.map(d => d < 0 ? 1e3 : d).sort((a, b) => a - b)[sheet.calm ? 4 : 0];
    // Brackets are a thicket of small arms: thinned out as they are they look torn. The sheet keeps their mean slope, the picture shows the arms
    if (sheet.soft && d < to && d > near) {
      let m = 0, n = 0;
      for (let e = -4; e <= 4; e++) for (let f = -2; f <= 2; f++) { const q = w.depth((u + e * step * .8 - w.a[0]) * w.s, (w.b[1] - h - f * step * .8) * w.s); if (q > near && q < to && Math.abs(q - d) < 1.6) { m += q; n++; } }
      if (n) d = m / n;
    }
    if (d > to || d < near || Math.abs(u) > (sheet.reach || 99)) { at.push(-1); continue; }
    const c = w.from - d; at.push(P.length / 3); P.push(...[0, 1, 2].map(k => w.x[k] * u + w.y[k] * h + w.z[k] * c));
  }
  const deep = i => dot(w.z, P[i * 3], P[i * 3 + 1], P[i * 3 + 2]), tri = (...t) => { if (t.some(i => i < 0)) return; const d = t.map(deep); if (Math.max(...d) - Math.min(...d) < jump) I.push(...t); };
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i, b = a + 1, c = a + nx + 1, d = c + 1; if (at[a] >= 0 && at[d] >= 0) { tri(at[a], at[b], at[d]); tri(at[a], at[d], at[c]); } else { tri(at[a], at[b], at[c]); tri(at[b], at[d], at[c]); } }
  const [out, error] = S.simplify(new Uint32Array(I), new Float32Array(P), 3, left * 3, 1, ['Prune']), base = pos.length / 3;
  console.log(w.n, I.length / 3, out.length / 3, 'off by', (error * S.getScale(new Float32Array(P), 3)).toFixed(2));
  for (const c of P) pos.push(c);
  for (let t = 0; t < out.length; t += 3) {
    // Nearly upright faces of the ceiling would only show its picture pulled into streaks; the sheets of the sides stand there
    const [a, b, c] = [0, 1, 2].map(k => new T.Vector3().fromArray(P, out[t + k] * 3)), n = b.sub(a).cross(c.sub(a)).normalize();
    if (!(Math.abs(dot(w.z, n.x, n.y, n.z)) < (sheet.flat || 0))) index.push(base + out[t], base + out[t + 1], base + out[t + 2]);
  }
}
const SIDES = 8, posts = index.length;
for (const x of C.x) for (const z of C.z) for (let k = 0; k < SIDES; k++) {
  const p = (q, y) => { const a = q / SIDES * Math.PI * 2; pos.push(x + Math.cos(a) * C.r, y, z - Math.sin(a) * C.r); return pos.length / 3 - 1; };
  const a = p(k, floor), b = p(k + 1, floor), c = p(k + 1, floor + C.top), d = p(k, floor + C.top); index.push(a, b, c, a, c, d);
}
// Every triangle takes the picture that faces it and sees it
const post = views.find(w => w.n === 'front'), out = { p: [], u: [], n: [], i: [] }, spot = new Map(), used = {};
for (let t = 0; t < index.length; t += 3) {
  const q = [0, 1, 2].map(k => { const i = index[t + k] * 3; return [pos[i], pos[i + 1], pos[i + 2]]; });
  const e = q[1].map((c, k) => c - q[0][k]), f = q[2].map((c, k) => c - q[0][k]), n = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]], l = Math.hypot(...n) || 1;
  let best = null, most = -1;
  if (t >= posts) { best = post; }
  else for (const w of views) {
    const rows = w.rows, high = (q[0][1] + q[1][1] + q[2][1]) / 3; if (rows && (high < rows[0] || high > rows[1])) continue;
    const facing = Math.max(0, dot(w.z, n[0] / l, n[1] / l, n[2] / l)); if (facing < .05) continue;
    let sees = 0;
    for (const [a, b, c] of [[.34, .33, .33], [.6, .2, .2], [.2, .6, .2], [.2, .2, .6]]) {
      const m = [0, 1, 2].map(k => q[0][k] * a + q[1][k] * b + q[2][k] * c), far = w.from - dot(w.z, ...m);
      if (far > 0 && far < w.depth((dot(w.x, ...m) - w.a[0]) * w.s, (w.b[1] - dot(w.y, ...m)) * w.s) + .15) sees++;
    }
    const score = facing * (.02 + sees / 4) * (w.k ? .8 : 1); if (score > most) { most = score; best = w; }
  }
  if (!best) continue;
  used[best.n] = (used[best.n] || 0) + 1;
  for (const c of q) {
    const key = best.n + c.join(); let at = spot.get(key);
    if (at === undefined) { spot.set(key, at = out.p.length / 3); out.p.push(...c); out.n.push(0, 0, 0); if (t >= posts) { const x = C.x.reduce((m, o) => Math.abs(o - c[0]) < Math.abs(m - c[0]) ? o : m), z = C.z.reduce((m, o) => Math.abs(o - c[2]) < Math.abs(m - c[2]) ? o : m); out.u.push((best.px + (x + (Math.abs(c[0] - x) > .1 ? .7 : .2) * (c[2] > z ? 1 : -1) * C.r * .8 - best.a[0]) * best.s) / SIZE, (best.py + (best.b[1] - Math.min(c[1], brow - .1)) * best.s) / HIGH); } else out.u.push((best.px + (dot(best.x, ...c) - best.a[0]) * best.s) / SIZE, (best.py + (best.b[1] - dot(best.y, ...c)) * best.s) / HIGH); }
    for (let k = 0; k < 3; k++) out.n[at * 3 + k] += n[k]; out.i.push(at);
  }
}
for (let i = 0; i < out.n.length; i += 3) { const l = Math.hypot(out.n[i], out.n[i + 1], out.n[i + 2]) || 1; for (let k = 0; k < 3; k++) out.n[i + k] /= l; }
console.log('triangles', index.length / 3, 'of each picture', JSON.stringify(used), 'corners', out.p.length / 3);
window.done = { ...out, picture: sheet.toDataURL('image/jpeg', .84) };
</script>`;
const type = { '.js': 'text/javascript', '.glb': 'model/gltf-binary' };
const server = http.createServer((q, a) => {
  if (q.url === '/') return a.writeHead(200, { 'content-type': 'text/html' }).end(page);
  const f = path.join(ROOT, path.normalize(q.url.split('?')[0]));
  if (!f.startsWith(ROOT) || !fs.existsSync(f)) return a.writeHead(404).end();
  a.writeHead(200, { 'content-type': type[path.extname(f)] || 'application/octet-stream' }).end(fs.readFileSync(f));
}).listen(0, '127.0.0.1');
await new Promise(r => server.on('listening', r));
const b = await chromium.launch({ executablePath: process.env.CHROMIUM || (fs.existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined), args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
let got;
try {
  const p = await b.newPage(); p.on('pageerror', e => console.error(e.message)); p.on('console', m => { if (!/GL Driver/.test(m.text())) console.log(m.text()); });
  await p.goto(`http://127.0.0.1:${server.address().port}/`);
  await p.waitForFunction(() => window.done, null, { timeout: 300000 });
  got = await p.evaluate(() => window.done);
} finally { await b.close(); server.close(); }
const picture = Buffer.from(got.picture.split(',')[1], 'base64'); if (arg('--sheet')) fs.writeFileSync(arg('--sheet'), picture);
await MeshoptEncoder.ready; await MeshoptDecoder.ready;
const doc = new Document(), buf = doc.createBuffer(), put = (t, a) => doc.createAccessor().setType(t).setArray(a).setBuffer(buf);
const tex = doc.createTexture(name).setMimeType('image/jpeg').setImage(picture);
const mat = doc.createMaterial('Palace_gate').setBaseColorTexture(tex).setRoughnessFactor(.86).setMetallicFactor(0).setDoubleSided(true);
const prim = doc.createPrimitive().setAttribute('POSITION', put('VEC3', new Float32Array(got.p))).setAttribute('NORMAL', put('VEC3', new Float32Array(got.n))).setAttribute('TEXCOORD_0', put('VEC2', new Float32Array(got.u))).setIndices(put('SCALAR', new Uint16Array(got.i))).setMaterial(mat);
const c = Math.cos(PLACE.turn), s = Math.sin(PLACE.turn), [px, py, pz] = PLACE.pivot;
// The turned pivot goes into the corners, so that packing may set the node's own place
const P = prim.getAttribute('POSITION').getArray(), N = prim.getAttribute('NORMAL').getArray();
for (let i = 0; i < P.length; i += 3) { const x = P[i] - px, y = P[i + 1] - py + PLACE.y, z = P[i + 2] - pz, u = N[i], w = N[i + 2]; P[i] = c * x + s * z; P[i + 1] = y; P[i + 2] = c * z - s * x; N[i] = c * u + s * w; N[i + 2] = c * w - s * u; }
doc.createScene().addChild(doc.createNode('palace-gate-' + name).setMesh(doc.createMesh('palace-gate-' + name).addPrimitive(prim)));
await doc.transform(reorder({ encoder: MeshoptEncoder }), quantize({ quantizePosition: 14, quantizeNormal: 8, quantizeTexcoord: 12 }));
doc.createExtension(EXTMeshoptCompression).setRequired(true).setEncoderOptions({ method: EXTMeshoptCompression.EncoderMethod.FILTER });
const io = new NodeIO().registerExtensions([KHRMeshQuantization, EXTMeshoptCompression]).registerDependencies({ 'meshopt.encoder': MeshoptEncoder, 'meshopt.decoder': MeshoptDecoder });
const file = `public/models/heroes/palace-gate-${name}.glb`; fs.writeFileSync(path.join(ROOT, file), await io.writeBinary(doc));
execFileSync('node', ['scripts/watermark-assets.mjs', '--register', file], { cwd: ROOT, stdio: ['ignore', 'ignore', 'inherit'] });
console.log(`[bake-palace-gate] ${file} ${got.i.length / 3} triangles, ${fs.statSync(path.join(ROOT, file)).size} bytes, picture ${picture.length}`);
