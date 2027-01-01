#!/usr/bin/env node
// Pictures of the reserve forces training site, from the present sources. Usage: node scripts/look-reserve-training.mjs [--site id] [--night] [--phone] [--out folder] [view ...]
//   --site: a centre of visit/reserve/regions instead of Seocho, with views laid out from its plan
//   A view: name, eye x z, height over the ground, point looked at x z, pitch, field of view. Puts the grounds up by itself when the site is not yet in the list of places.
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { createServer } from 'vite';

const VIEWS = {
  street: [9272.5, 12755.5, 1.7, 9320, 12752.5, 0, 62], corner: [9298, 12766, 1.7, 9306, 12742, 0, 62], above: [9262, 12800, 32, 9306, 12752, -27, 55], desk: [9270.5, 12738.5, 1.7, 9276, 12728, 0, 60],
  inside: [9302, 12728.6, 1.6, 9306, 12740, 0, 66], room: [9286, 12748, 1.6, 9278, 12741.5, 0, 66], entry: [9252, 12748, 1.8, 9290, 12755, 2, 60], gate: [9270, 12660, 1.8, 9254, 12690, 3, 60], reception: [9208, 12690, 1.8, 9226, 12700, 6, 66],
  screen: [9184, 12741, 1.8, 9202, 12750, 5, 66], gear: [9196, 12722, 1.8, 9178, 12714, 3, 66], drill: [9187, 12728, 1.8, 9201, 12697, 6, 62], range: [9326, 12818, 1.8, 9346, 12834, 3, 66], site: [9150, 12640, 60, 9250, 12740, -24, 60],
};
const args = process.argv.slice(2), flag = n => { const i = args.indexOf(n); return i >= 0 && !!args.splice(i, 1); }, value = (n, d) => { const i = args.indexOf(n); return i < 0 ? d : args.splice(i, 2)[1]; };
const night = flag('--night'), phone = flag('--phone'), site = value('--site', ''), out = path.resolve(value('--out', 'raw/reserve-look')), START = [9268, 12748];
if (site) {
  const [{ REGIONS }, { regionPlan }] = await Promise.all(['regions/index.js', 'grounds/region.js'].map(f => import('../public/visit/reserve/' + f))), P = regionPlan(REGIONS.find(p => p.id === site)), T = P.town, [x0, z0, x1, z1] = P.yard, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, G = P.gate;
  const front = (d, n = 11) => [d.x + Math.sin(d.yaw) * n, d.z + Math.cos(d.yaw) * n, 1.8, d.x, d.z, 6, 66], S = P.stand;
  for (const k in VIEWS) delete VIEWS[k];
  START.splice(0, 2, T.x - 36, T.z);
  Object.assign(VIEWS, { street: [T.x - 31.5, T.z + 1.5, 1.7, T.x + 16, T.z - 1.5, 0, 62], site: [cx - 95, cz + 80, 62, cx, cz, -26, 60], back: [cx + 95, cz - 80, 62, cx, cz, -26, 60], gate: [G.x + G.uz * 16, G.z - G.ux * 16, 1.8, G.x, G.z, 3, 66], screen: front(P.doors.screen), reception: front(P.doors.reception), range: front(P.doors.range), gear: front(P.doors.gear), drill: [S.x + Math.sin(S.yaw) * 20, S.z + Math.cos(S.yaw) * 20, 1.8, S.x, S.z, 6, 62], drone: [P.doors.drone.x - 4, P.doors.drone.z, 2, P.doors.drone.x + 20, P.doors.drone.z, 0, 66] });
}
const names = args.length ? args : Object.keys(VIEWS);
const { chromium } = createRequire(import.meta.url)('playwright'); fs.mkdirSync(out, { recursive: true });
const vite = await createServer({ logLevel: 'error', server: { host: '127.0.0.1', port: 5327, strictPort: false, hmr: false } }); await vite.listen();
const exe = '/opt/pw-browsers/chromium', b = await chromium.launch({ ...(fs.existsSync(exe) ? { executablePath: exe } : {}), args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--no-sandbox'] });
try {
  const p = await b.newPage(phone ? { viewport: { width: 844, height: 390 }, isMobile: true, hasTouch: true } : { viewport: { width: 1280, height: 720 } });
  p.on('console', m => /error|warn/i.test(m.type()) && /reserve|visit|shader|THREE/i.test(m.text()) && console.log(m.text().slice(0, 600)));
  await p.goto(vite.resolvedUrls.local[0] + '?lang=ko&touch=' + +phone); await p.waitForFunction(() => window.__game && document.getElementById('start').style.display === 'block', null, { timeout: 200e3 });
  console.log(await p.evaluate(async ([dark, [sx, sz], site]) => {
    window.__loopHook = () => {}; document.getElementById('start').click(); const g = __game, wait = ms => new Promise(r => setTimeout(r, ms)); await g.ensureAll?.(); g.env.setQuality('med'); if (dark) g.env.pinTod('night'); else g.hour = 13;
    window.__run = async n => { for (let i = 0; i < n; i++) { g.streamer.flushCommits?.(4); g.tick(1, 1 / 30); await wait(40); } };
    await g.teleport(sx, sz); await g.streamer.ensureInitial(sx, sz); if (!dark) g.hour = 13; await __run(90);
    if (!site && !g.scene.getObjectByName('reserve-grounds')) { const [{ makeKit }, { createGrounds }, { PLAN }] = await Promise.all(['kit.js', 'reserve/grounds/index.js', 'reserve/grounds/plan.js'].map(f => import('/visit/' + f))); window.__grounds = await createGrounds(makeKit({ THREE: g.THREE, scene: g.scene, place: { id: 'reserve' } }), PLAN); }
    for (let i = 0; site && i < 20 && !g.scene.getObjectByName('reserve-grounds'); i++) await __run(10);
    await __run(10); const m = g.scene.getObjectByName('reserve-grounds'); return `${m.geometry.attributes.position.count / 3} triangles`;
  }, [night, START, site]));
  for (const n of names) {
    const url = await p.evaluate(async ([x, z, h, tx, tz, pitch, fov]) => {
      const g = __game, o = g.manifest.origin, shot = () => g.shot(o.lat - z / o.kz, o.lon + x / o.kx, Math.atan2(tx - x, z - tz) * 180 / Math.PI, h, pitch, fov, 0);
      await shot(); await __run(14); await shot(); g.renderer.render(g.scene, g.camera); return g.renderer.domElement.toDataURL('image/jpeg', .9);
    }, VIEWS[n]);
    const f = path.join(out, `${site && site + '-'}${n}${night ? '-night' : ''}${phone ? '-phone' : ''}.jpg`); fs.writeFileSync(f, Buffer.from(url.split(',')[1], 'base64')); console.log(f);
  }
} finally { await b.close(); await vite.close(); }
