// Pictures of roads at fixed places, from the built game (npm run build first).
// 빌드된 게임에서 정한 자리의 도로 사진을 찍는다.
//   node tools/road-view.cjs OUTDIR views.json      views: [{ "n": "name", "lat": 37.5, "lon": 127, "h": 90, "eye": 1.7, "p": 0, "fov": 60 }]
// h: heading in degrees (0 north, 90 east), eye: metres above the ground, p: pitch (negative looks down).
// CHROMIUM_PATH=browser, DIST=other/dist compares another build. W and H set the picture size (default 960 x 540).
const http = require('http'), fs = require('fs'), path = require('path'), { chromium } = require('playwright');
const DIST = path.resolve(process.env.DIST || path.join(__dirname, '../dist')), out = process.argv[2], views = JSON.parse(fs.readFileSync(process.argv[3]));
const W = +(process.env.W || 960), H = +(process.env.H || 540);
fs.mkdirSync(out, { recursive: true });
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.wasm': 'application/wasm' };
const server = http.createServer((q, a) => {
  let u = decodeURIComponent(q.url.split('?')[0]); if (u.endsWith('/')) u += 'index.html';
  fs.readFile(path.join(DIST, path.normalize(u)), (e, d) => { a.writeHead(e ? 404 : 200, { 'content-type': TYPES[path.extname(u)] || 'application/octet-stream' }); a.end(d); });
}).listen(0, '127.0.0.1');
(async () => {
  const t0 = Date.now(), log = (...m) => console.log(((Date.now() - t0) / 1e3).toFixed(0) + 's', ...m);
  const exe = process.env.CHROMIUM_PATH || ['/opt/pw-browsers/chromium'].find(f => fs.existsSync(f));
  const browser = await chromium.launch({ ...(exe ? { executablePath: exe } : {}), args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const page = await browser.newPage({ viewport: { width: W, height: H } }); page.setDefaultTimeout(240000);
  page.on('pageerror', e => log('page error', e.message));
  await page.goto(`http://127.0.0.1:${server.address().port}/?lat=${views[0].lat}&lon=${views[0].lon}&lang=ko&relief=1`);
  await page.waitForSelector('#start'); await page.waitForFunction(() => getComputedStyle(document.querySelector('#start')).display !== 'none');
  await page.waitForTimeout(1500); await page.evaluate(() => document.querySelector('#start').click());
  await page.waitForFunction(() => window.__game?.st?.pos && window.__game.shot); await page.waitForTimeout(4000); log('started');
  await page.evaluate(async () => {
    const G = __game; await G.landmarks.ensureReady?.(); G.env.sampleFps = null; if (G.frameGuard) G.frameGuard.sample = () => null; G.env.setQuality('high');
    const s = document.createElement('style'); s.textContent = 'body>*:not(#c):not(script){visibility:hidden!important}body::after,body.explore::after{display:none!important}#c{visibility:visible!important}'; document.head.append(s);
    // the game's own loop is stopped; frames are drawn only when asked
    const queue = []; window.requestAnimationFrame = f => { queue.push(f); return 1; };
    window.frame = n => new Promise(ok => { const go = () => { if (!n--) return ok(); queue.splice(0).forEach(f => f(performance.now())); setTimeout(go, 10); }; go(); });
    window.lastFrame = () => queue.splice(0).forEach(f => f(performance.now()));
  });
  for (const v of views) {
    const r = await page.evaluate(async v => {
      const G = __game, X = (v.lon - 126.978) * 88237.38, Z = (37.5665 - v.lat) * 110950;
      G.teleport(X, Z); await frame(2);
      await Promise.race([G.landmarks.ensureNear({ x: X, z: Z }), new Promise(r => setTimeout(r, 40000))]);
      await frame(v.warm ?? 10); G.env.setQuality('high'); G.env.applyTod(v.tod || 0, true);
      let done = 0; Promise.resolve(G.shot(v.lat, v.lon, v.h, v.eye ?? 1.7, v.p ?? 0, v.fov ?? 60, 0)).then(() => done = 1, () => done = 2);
      for (let k = 0; k < 400 && !done; k++) await frame(1);
      await frame(8); lastFrame();
      const d = G.renderer.domElement.toDataURL('image/jpeg', .9), cam = G.camera.position.toArray().map(n => +n.toFixed(1)).join(); G.endShot();
      return { d, cam };
    }, v).catch(e => ({ error: e.message }));
    if (r.error) { log(v.n, 'failed', r.error); process.exitCode = 1; continue; }
    fs.writeFileSync(path.join(out, v.n + '.jpg'), Buffer.from(r.d.split(',')[1], 'base64')); log(v.n, 'camera', r.cam);
  }
  await browser.close(); server.close();
})().catch(e => { console.error(e); process.exit(1); });
