// Pictures of the area in the running game. npx vite --port 5199 --host 127.0.0.1 &   first, then:
//   node scripts/snu-station/look.mjs OUT [view ...]     JPEGs of the views in views.json (all without a name)
//   HOUR=21 for night, PHONE=1 for the phone settings, URL=... for another server, VIEWS=file.json for your own views
// A view is [x, z, heading, eye height, pitch, field of view] in world metres. Software drawing: numbers of draws are right, speed is not.
import fs from 'node:fs';
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
const [out, ...only] = process.argv.slice(2), views = JSON.parse(fs.readFileSync(process.env.VIEWS || new URL('views.json', import.meta.url)));
const names = Object.keys(views).filter(n => !only.length || only.includes(n)), phone = !!process.env.PHONE, hour = +(process.env.HOUR || 13);
const browser = await chromium.launch({ executablePath: [process.env.CHROMIUM_PATH, '/opt/pw-browsers/chromium'].find(p => p && fs.existsSync(p)), args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--no-sandbox'] });
const page = await browser.newPage(phone ? { viewport: { width: 844, height: 390 }, isMobile: true, hasTouch: true } : { viewport: { width: 1120, height: 630 } });
page.on('pageerror', e => console.log('page error', e.message));
page.on('console', m => m.type() === 'error' && /shader|WebGL|sharosu/i.test(m.text()) && console.log('console', m.text().slice(0, 600)));
await page.route('https://cdn.jsdelivr.net/**', r => r.fulfill({ status: 200, body: '', contentType: 'text/css' }));
await page.goto(process.env.URL || `http://127.0.0.1:5199/?lang=ko&touch=${phone ? 1 : 0}`);
await page.waitForFunction(() => window.__game && document.getElementById('start').style.display === 'block', null, { timeout: 150000 });
await page.evaluate(async ([x, z, hour, phone]) => {
  const g = __game; window.pause = ms => new Promise(r => setTimeout(r, ms)); window.__loopHook = () => {};
  await g.ensureAll?.(); if (!phone) g.env.setQuality('med'); g.hour = hour; if (hour >= 19 || hour < 6) g.env.pinTod('night');
  await g.teleport(x, z); await g.streamer.ensureInitial(x, z);
  for (let i = 0; i < 90; i++) { g.tick(1, 1 / 30); g.streamer.flushCommits?.(4); await pause(50); }
}, [views[names[0]][0], views[names[0]][1], hour, phone]);
fs.mkdirSync(out, { recursive: true });
// the first shot of a session is taken twice: roads can still be missing in it
for (const n of [names[0], ...names]) {
  const shot = await page.evaluate(async ([x, z, heading, eye, pitch, fov]) => {
    const g = __game, O = g.manifest.origin; await g.shot(O.lat - z / O.kz, O.lon + x / O.kx, heading, eye, pitch, fov, 0);
    for (let i = 0; i < 20; i++) { g.streamer.flushCommits?.(4); await pause(50); }
    const { info } = g.renderer; info.autoReset = false; info.reset(); g.renderer.render(g.scene, g.camera); info.autoReset = true;
    return { draws: info.render.calls, triangles: info.render.triangles, img: g.renderer.domElement.toDataURL('image/jpeg', .9) };
  }, views[n]);
  fs.writeFileSync(`${out}/${n}.jpg`, Buffer.from(shot.img.split(',')[1], 'base64')); console.log(n, shot.draws, 'draws', shot.triangles, 'triangles');
}
await browser.close();
