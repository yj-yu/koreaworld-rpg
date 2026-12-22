// node scripts/render-wardrobe.mjs
// Bake three small WebP sheets from the same rig and parts used at runtime.
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import assert from 'node:assert/strict';
async function loadPw() {
  try { return await import('playwright'); } catch {}
  const req = createRequire(import.meta.url);
  for (const r of [process.env.NODE_PATH, path.join(path.dirname(process.execPath), '..', 'lib', 'node_modules'), '/usr/lib/node_modules', '/usr/local/lib/node_modules'].filter(Boolean)) { try { return req(path.join(r, 'playwright')); } catch {} }
  console.error('[FAIL] wardrobe: Node Playwright를 찾지 못함'); process.exit(1);
}
const { chromium } = await loadPw();
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
try {
  const page = await browser.newPage({ viewport: { width: 1200, height: 430 } });
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  await page.route('**/*', route => {
    const url = new URL(route.request().url());
    if (url.origin !== 'http://localhost') return route.abort();
    const f = url.pathname;
    if (f === '/') return route.fulfill({ contentType: 'text/html', body:
      '<style>body{margin:0}</style><script type=importmap>{"imports":{"three":"/three/build/three.module.js"}}</script>' });
    const file = path.join(f.startsWith('/three/') ? 'node_modules' : 'public', f);
    return fs.existsSync(file) ? route.fulfill({ path: file }) : route.fulfill({ status: 404, body: '' });
  });
  await page.goto('http://localhost/');
  const result = await page.evaluate(async () => {
      const T = await import('three'), { GLTFLoader } = await import('/three/examples/jsm/loaders/GLTFLoader.js');
      const data = async name => (await fetch('data/' + name + '.json')).json();
      const sh = await data('streamer-shaders');
      globalThis.__koopLib = {
        THREE: T, GLTFLoader, getSh: () => sh, lruG: (m, k) => m.get(k), ldJ: (key, fallback) => fallback,
        mkEl(t, o, p) { const e = Object.assign(document.createElement(t), o); p?.appendChild(e); return e; },
        makeGeo(pk) {
          const g = new T.BufferGeometry();
          for (const [k, a, n] of sh.ui.stS.ga) if (pk[k]) g.setAttribute(a, new T.BufferAttribute(pk[k], n));
          if (pk.idx) g.setIndex(new T.BufferAttribute(pk.idx, 1));
          return g;
        },
      };
      const av = await import('/avatar/avatar.js'), look = await import('/avatar/look.js');
      await av.loadAvatarMeta();
      av.setAvatarUi((await data('world-static')).avatarUi);
      const mgr = av.createAvatarManager({ st: {}, skins: { casual: new T.Group() } });
      if (!await mgr.ensureReady()) throw Error('avatar load');
      const scene = new T.Scene(), renderer = new T.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
      globalThis.__game = { renderer, env: { tod: 'noon' } }; // 게임처럼 얼굴을 텍스처로 찍어 입힌다

      const { collection } = await import('/avatar/collection.js');
      const hair = [...av.hairCuts, ...(await data('world-static')).avatarUi.hairStyles];
      const key = new T.DirectionalLight(0xfff8e8, 1.85);
      key.position.set(3, 5, 5);
      scene.add(key, new T.HemisphereLight(0xffffff, 0xe6ebff, 1.65));
      const bake = async (rows, w, h, cols, portrait, eyes = false) => {
        const sheet = document.createElement('canvas'), ctx = sheet.getContext('2d');
        sheet.width = w * cols;
        sheet.height = h * Math.ceil(rows.length / cols);
        renderer.setSize(w, h);
        const ry = eyes ? .064 : portrait ? .29 : 1.02, rx = ry * w / h;
        const camera = new T.OrthographicCamera(-rx, rx, ry, -ry, .01, 10);
        for (const [i, item] of rows.entries()) {
          const d = await mgr.makeDouble(item);
          camera.position.set(0, look.baseHeight(item.body) * (portrait ? .899 : .49), 4);
          renderer.setClearColor([0xd2dedc,0xe7dbcf,0xd7dde8,0xead7d5,0xd8d4df][i % 5]);
          scene.add(d.obj);
          d.obj.rotation.y = eyes ? 0 : portrait ? .58 : .23;
          d.step(1/60, 0, undefined, { yaw: 0, hdY: 0, gaitMode: 0, pq: .3 });
          if (eyes) {
            d.obj.updateMatrixWorld(true);
            let face;
            d.obj.traverse(o => { if (o.userData.face) face = o; });
            if (face) {
              const [l, r] = face.userData.blink.eyes.map(e => e.ctr.clone());
              const c = face.localToWorld(l.lerp(r, .5));
              camera.position.set(c.x, c.y + .003, c.z + 3);
            }
          }
          renderer.render(scene, camera);
          ctx.drawImage(renderer.domElement, i % cols * w, Math.floor(i / cols) * h);
          scene.remove(d.obj);
          d.dispose();
        }
        return sheet.toDataURL('image/webp', .89).split(',')[1];
      };
      return {
        looks: await bake(collection, 128, 224, 5, false),
        eyes: await bake(av.eyeChoices.map(face => ({
          body: 'm', head: 'm-suit-head', face, brow: 1, mouth: 1, cheek: 0,
        })), 128, 72, 5, true, true),
        hair: await bake(hair.map(([id]) => ({
          body: 'm', head: 'm-suit-head', hair: id, top: 'm-casual2-top', colors: { hair: '#513627', top: '#f3efdf' },
        })), 128, 128, 4, true),
      };
  });
  assert.deepEqual(errors, []);
  for (const [name, data] of Object.entries(result)) {
    const bytes = Buffer.from(data, 'base64');
    assert.ok(bytes.length < 64000);
    fs.writeFileSync('public/avatar/' + name + '.webp', bytes);
    console.log(name, bytes.length);
  }
} finally { await browser.close(); }
