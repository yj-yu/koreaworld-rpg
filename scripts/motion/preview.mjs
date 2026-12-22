#!/usr/bin/env node
// Contact sheets of motion.bin on the test bodies: one row per clip, side view and front view.
//   node scripts/motion/preview.mjs --rig <folder> --out sheet.jpg [--clips plain,run] [--body man] [--bin file]
//   ... --serve 8123   opens a page where the clips move (add ?clips=plain,talk,sit to the address)
//   ... --film clip.mp4 [--seconds 8]   films that page (needs ffmpeg)
// --figure (or &figure in the address) swaps the body for a plain jointed figure.
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { createRequire } from 'node:module';
const arg = (n, d) => { const i = process.argv.indexOf(`--${n}`); return i < 0 ? d : process.argv[i + 1]; };
const root = path.resolve('.'), rig = path.resolve(arg('rig')), bin = path.resolve(arg('bin', 'public/avatar-assets/motion.bin'));
const html = `<!doctype html><body style="margin:0"><script type="importmap">{"imports":{"three":"/node_modules/three/build/three.module.js","three/addons/":"/node_modules/three/examples/jsm/"}}</script><script type="module">
import * as T from 'three'; import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { loadMotion, makePose, samplePose, applyPose, applyHands, clipHands, phaseStep, naturalSpeed } from '/public/avatar/motion-clips.js';
const named = root => { const b = {}; root.traverse(o => { const n = o.userData.name || o.name; b[n] = o; if (/[LR]$/.test(n) && !n.includes('.')) b[n.replace(/([LR])$/, '.$1')] = o; }); return b; };
// A jointed figure: one capsule from each bone to the next, and a head.
const LINKS = [['Body', 'Torso', .12], ['Torso', 'Chest', .125], ['Chest', 'Neck', .1], ['Neck', 'Head', .05], ...['.L', '.R'].flatMap(s => [['Chest', 'UpperArm', .06], ['UpperArm', 'LowerArm', .043], ['LowerArm', 'Wrist', .034], ['Wrist', 'Middle2', .032], ['Middle2', 'Middle4', .022], ['Body', 'UpperLeg', .085], ['UpperLeg', 'LowerLeg', .068], ['LowerLeg', 'Foot', .048], ['Foot', 'Toe', .038], ['Toe', 'Toe', .034]].map(([a, b, r]) => [bonesOf(a, s), b + s, r]))];
function bonesOf(n, s) { return /^(Body|Chest)$/.test(n) ? n : n + s; }
const figure = (root, bones, mat) => { root.traverse(o => { if (o.isMesh) o.visible = false; });
  const P = n => bones[n].getWorldPosition(new T.Vector3()), add = (n, at, q, geo) => { const m = new T.Mesh(geo, mat), w = bones[n].getWorldQuaternion(new T.Quaternion()).invert(); m.position.copy(bones[n].worldToLocal(at)); m.quaternion.copy(w.multiply(q)); m.castShadow = true; bones[n].add(m); };
  for (const [a, b, r] of LINKS) { const u = P(a), v = a === b ? u.clone().add(new T.Vector3(0, 0, .05)) : P(b), d = v.clone().sub(u); add(a, u.add(v).multiplyScalar(.5), new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), d.clone().normalize()), new T.CapsuleGeometry(r, d.length(), 6, 16)); }
  add('Head', P('Head').add(new T.Vector3(0, .07, .02)), new T.Quaternion(), new T.SphereGeometry(.105, 24, 16).scale(.8, 1.15, .95)); };
// Everyone moves at the pace of their own clip over a floor with a half-metre grid, so a sliding foot shows.
window.stage = async (names, W, H, plain) => {
  const bank = await loadMotion('/motion.bin'), load = b => new GLTFLoader().loadAsync('/rig/skeleton-' + b + '.glb'), R = new T.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }), sc = new T.Scene();
  R.setSize(W, H); R.shadowMap.enabled = true; R.setClearColor(0xdfe3e6); sc.add(new T.HemisphereLight(0xffffff, 0x8a8f94, 1.8)); const L = new T.DirectionalLight(0xffffff, 2.4); L.position.set(3, 6, 4); L.castShadow = true; L.shadow.camera.left = L.shadow.camera.bottom = -7; L.shadow.camera.right = L.shadow.camera.top = 7; L.shadow.mapSize.set(2048, 2048); sc.add(L);
  const floor = new T.Mesh(new T.PlaneGeometry(60, 60), new T.MeshStandardMaterial({ color: 0xc3c9cd })); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; const grid = new T.GridHelper(60, 120, 0x8b949a, 0xa8b0b5); grid.position.y = .002; sc.add(floor, grid);
  const list = []; for (const [i, n] of names.entries()) { const g = (await load(i % 2 ? 'man' : 'woman')).scene, bones = named(g), mat = new T.MeshStandardMaterial({ color: [0x8fa3b0, 0xa89a86, 0x8aa58f, 0xa58a9b][i % 4], roughness: .75 });
    g.traverse(o => { if (o.isMesh) { o.frustumCulled = false; o.castShadow = true; o.material = mat; } }); g.updateMatrixWorld(true); const p = k => bones[k].getWorldPosition(new T.Vector3()), leg = p('UpperLeg.L').distanceTo(p('LowerLeg.L')) + p('LowerLeg.L').distanceTo(p('Foot.L'));
    if (plain) { applyHands(bank, bones, 'relaxed'); g.updateMatrixWorld(true); figure(g, bones, mat); }
    if (n.startsWith('sit')) { const b = new T.Mesh(new T.BoxGeometry(.5, .06, .4), new T.MeshStandardMaterial({ color: 0x6f7a80 })); b.position.set((i - (names.length - 1) / 2) * 1.05, .4, -.08); b.castShadow = true; sc.add(b); }
    sc.add(g); list.push({ g, bones, leg, by: bones.Body.position.y, c: bank.clips.get(n), ph: i * .37 % 1, x: (i - (names.length - 1) / 2) * 1.05, z: 0, pose: makePose(bank) }); }
  const span = Math.max(3.4, names.length * 1.05 + .5), cam = new T.PerspectiveCamera(26, W / H, .1, 60), d = span / 2 / Math.tan(13 * Math.PI / 180) / (W / H); cam.position.set(d * .42, 1.5, d * .95); cam.lookAt(0, .85, 0);
  document.body.append(R.domElement);
  window.step = dt => { for (const a of list) { const v = a.c.stride ? naturalSpeed(a.c, a.leg) : 0; a.ph += phaseStep(a.c, dt, v, a.leg); a.z += v * dt; if (a.z > 1.5) a.z -= 3; samplePose(a.c, a.ph, a.pose); applyPose(bank, a.pose, a.bones, a.leg, a.by); clipHands(bank, a.bones, a.c); a.g.position.set(a.x, 0, a.z); } R.render(sc, cam); return true; };
  window.shot = dt => { window.step(dt); return R.domElement.toDataURL('image/jpeg', .9); };
};
const ask = new URLSearchParams(location.search).get('clips');
if (ask !== null) { await window.stage((ask || 'plain,brisk,screen,call,wait,talk,sit').split(','), innerWidth, innerHeight, new URLSearchParams(location.search).has('figure')); let t = performance.now(); (function go(n) { window.step(Math.min(.05, (n - t) / 1000 || 0)); t = n; requestAnimationFrame(go); })(t); }
window.sheet = async (body, names, cols, W, H) => {
  const bank = await loadMotion('/motion.bin'), g = await new GLTFLoader().loadAsync('/rig/skeleton-' + body + '.glb');
  names = names || [...bank.clips.keys()];
  const R = new T.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }), sc = new T.Scene(); R.setSize(W * cols * 2, H * names.length); R.setScissorTest(true); R.setClearColor(0xdfe3e6);
  sc.add(new T.HemisphereLight(0xffffff, 0x8a8f94, 2.2)); const L = new T.DirectionalLight(0xffffff, 2.2); L.position.set(2, 4, 3); sc.add(L);
  const floor = new T.Mesh(new T.BoxGeometry(3, .02, 3), new T.MeshStandardMaterial({ color: 0xa9b0b5 })); floor.position.y = -.011; sc.add(floor, g.scene);
  const bones = {}; g.scene.traverse(o => { if (o.isMesh) { o.frustumCulled = false; if (!o.material.map) o.material = new T.MeshStandardMaterial({ color: 0x8fa3b0, roughness: .75 }); } bones[o.userData.name || o.name] = o; if (/[LR]$/.test(o.name) && !o.name.includes('.')) bones[o.name.replace(/([LR])$/, '.$1')] = o; });
  g.scene.updateMatrixWorld(true); const p = n => bones[n].getWorldPosition(new T.Vector3()), leg = p('UpperLeg.L').distanceTo(p('LowerLeg.L')) + p('LowerLeg.L').distanceTo(p('Foot.L')), by = bones.Body.position.y;
  const cam = new T.OrthographicCamera(-.62, .62, 1.85, -.08, .1, 20), pose = makePose(bank);
  names.forEach((n, r) => { const c = bank.clips.get(n); for (let k = 0; k < cols; k++) { samplePose(c, c.once ? k / (cols - 1) : k / cols, pose); applyPose(bank, pose, bones, leg, by); clipHands(bank, bones, c);
    for (let v = 0; v < 2; v++) { cam.position.set(v ? 0 : 5, 0, v ? 5 : 0); cam.lookAt(0, 0, 0); const x = (v * cols + k) * W, y = (names.length - 1 - r) * H; R.setViewport(x, y, W, H); R.setScissor(x, y, W, H); R.render(sc, cam); } } });
  return R.domElement.toDataURL('image/jpeg', .88);
};
window.ready = true;
</script>`;
const type = { '.js': 'text/javascript', '.glb': 'model/gltf-binary' };
const srv = http.createServer((q, s) => {
  const u = decodeURIComponent(q.url.split('?')[0]); if (u === '/') { s.setHeader('content-type', 'text/html'); return s.end(html); }
  const f = u === '/motion.bin' ? bin : u.startsWith('/rig/') ? path.join(rig, path.basename(u)) : path.join(root, path.normalize(u));
  if (!fs.existsSync(f)) { s.statusCode = 404; return s.end(); } s.setHeader('content-type', type[path.extname(f)] || 'application/octet-stream'); s.end(fs.readFileSync(f));
}).listen(+arg('serve', 0), '127.0.0.1');
await new Promise(r => srv.once('listening', r));
if (process.argv.includes('--serve')) { console.log(`http://127.0.0.1:${srv.address().port}/?clips=`); await new Promise(() => {}); }
const { chromium } = createRequire(process.env.PLAYWRIGHT_DIR ? process.env.PLAYWRIGHT_DIR + '/' : import.meta.url)('playwright'), b = await chromium.launch(), pg = await b.newPage();
pg.on('pageerror', e => console.error(String(e))); pg.on('console', m => m.type() === 'error' && console.error(m.text()));
await pg.goto(`http://127.0.0.1:${srv.address().port}/`); await pg.waitForFunction('window.ready');
if (arg('film')) {
  const { spawn } = await import('node:child_process'), names = arg('clips', 'plain,brisk,screen,call').split(','), ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', '30', '-c:v', 'mjpeg', '-i', '-', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '20', arg('film')], { stdio: ['pipe', 'inherit', 'inherit'] });
  await pg.evaluate(a => window.stage(...a), [names, +arg('w', 1280), +arg('h', 720), process.argv.includes('--figure')]);
  for (let i = 0; i < 30 * +arg('seconds', 8); i++) { const j = await pg.evaluate(() => window.shot(1 / 30)); if (!ff.stdin.write(Buffer.from(j.split(',')[1], 'base64'))) await new Promise(r => ff.stdin.once('drain', r)); }
  ff.stdin.end(); await new Promise(r => ff.on('close', r)); await b.close(); srv.close(); process.exit(0);
}
const d = await pg.evaluate(a => window.sheet(...a), [arg('body', 'woman'), arg('clips')?.split(',') || null, +arg('cols', 6), +arg('w', 110), +arg('h', 170)]);
fs.writeFileSync(arg('out', 'sheet.jpg'), Buffer.from(d.split(',')[1], 'base64')); await b.close(); srv.close();
