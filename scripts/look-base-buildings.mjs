#!/usr/bin/env node
// 거점 건물 사진: 게임을 띄워 정면을 비스듬히 찍는다. 사용: node scripts/look-base-buildings.mjs <지역> 이름 [이름 ...] [--night] [--phone] [--turn 도] [--far 배] [--out 폴더]
//   배포판(dist)이 아니라 지금 소스를 Vite로 띄운다. 처음 한 번 `npm run shaders`가 필요하다. 한 곳에 20 ~ 40초
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { createServer } from 'vite';
import { frontOf } from '../public/traffic-ext/base-shapes.js';

const args = process.argv.slice(2), flag = n => { const i = args.indexOf(n); return i < 0 ? false : !!args.splice(i, 1); }, value = (n, d) => { const i = args.indexOf(n); return i < 0 ? d : args.splice(i, 2)[1]; };
const night = flag('--night'), phone = flag('--phone'), turn = +value('--turn', 25), far = +value('--far', 1), out = path.resolve(value('--out', 'raw/base-look')), [region, ...names] = args;
const rows = JSON.parse(fs.readFileSync(`public/data/base-buildings/${region}.json`, 'utf8')).rows, list = names.map(n => rows.find(r => r.n === n || `${r.k}:${r.n}` === n || `${r.k}:${r.n}@${r.x},${r.z}` === n) || (console.error(`${n}: not in ${region}`), null)).filter(Boolean);
if (!list.length) process.exit(1);
const { chromium } = createRequire(import.meta.url)('playwright');
fs.mkdirSync(out, { recursive: true });
const vite = await createServer({ logLevel: 'error', server: { host: '127.0.0.1', port: 5321, strictPort: false, hmr: false } }); await vite.listen();
const exe = '/opt/pw-browsers/chromium', b = await chromium.launch({ ...(fs.existsSync(exe) ? { executablePath: exe } : {}), args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--no-sandbox'] });
try {
  const p = await b.newPage(phone ? { viewport: { width: 844, height: 390 }, isMobile: true, hasTouch: true } : { viewport: { width: 1280, height: 720 } });
  await p.goto(vite.resolvedUrls.local[0] + '?lang=ko&touch=' + +phone); await p.waitForFunction(() => window.__game && document.getElementById('start').style.display === 'block', null, { timeout: 200e3 });
  await p.evaluate(async h => { window.__loopHook = () => {}; document.getElementById('start').click(); const g = __game; await g.ensureAll?.(); g.env.setQuality('med'); if (h > 18) g.env.pinTod('night'); else g.hour = h; }, night ? 21 : 13);
  for (const r of list) {
    const F = r.p ? frontOf(r) : { x: 0, z: 0, nx: 0, nz: 1, L: 30 }, dist = Math.max(16, F.L * .75 + (r.h || 12) * .8) * far, a = Math.atan2(-F.nx, F.nz) + turn * Math.PI / 180, x = r.x + F.x, z = r.z + F.z;
    const [url, cost] = await p.evaluate(async ({ x, z, a, dist, h, hour }) => {
      const g = __game, o = g.manifest.origin, wait = ms => new Promise(r => setTimeout(r, ms)), run = async n => { for (let i = 0; i < n; i++) { g.streamer.flushCommits?.(4); g.tick(1, 1 / 30); await wait(40); } };
      await g.teleport(x, z); await g.streamer.ensureInitial(x, z); if (hour < 18) g.hour = hour; await run(90);
      const cx = x - Math.sin(a) * dist, cz = z + Math.cos(a) * dist, shot = () => g.shot(o.lat - cz / o.kz, o.lon + cx / o.kx, a * 180 / Math.PI, 3 + h * .2, h > 12 ? 6 : 2, 60, 0);
      await shot(); await run(30); await shot(); g.renderer.render(g.scene, g.camera); return [g.renderer.domElement.toDataURL('image/jpeg', .9), g.scene.getObjectByName('base-buildings')?.geometry.index.count / 3 || 0];
    }, { x, z, a, dist, h: r.h || 12, hour: night ? 21 : 13 });
    const f = path.join(out, `${region}-${r.n}${night ? '-night' : ''}${phone ? '-phone' : ''}.jpg`); fs.writeFileSync(f, Buffer.from(url.split(',')[1], 'base64')); console.log(f, `${cost} triangles`);
  }
} finally { await b.close(); await vite.close(); }
