// Every shop wall of the running game in the box of a place, so that fronts can be chosen for it.
//   npx vite --port 5199 --host 127.0.0.1 &   then:   node scripts/regional-streets/walls.mjs PLACE OUT.json
// One line a wall: at = its middle (the key in data/*/fronts/*.json), face = heading it looks to, tile, top of its building, bays, bay width, height, foot, and the signs on each bay.
import fs from 'node:fs';
import { createRequire } from 'node:module';
import { PLACES } from './places.mjs';
const { chromium } = createRequire(import.meta.url)('playwright'), [place, out = 'walls.json'] = process.argv.slice(2), BOX = PLACES[place].BOX;
const browser = await chromium.launch({ executablePath: [process.env.CHROMIUM_PATH, '/opt/pw-browsers/chromium'].find(p => p && fs.existsSync(p)), args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--no-sandbox'] });
const page = await browser.newPage({ viewport: { width: 320, height: 180 } }), all = new Map();
page.setDefaultTimeout(300000);
await page.route('https://cdn.jsdelivr.net/**', r => r.fulfill({ status: 200, body: '', contentType: 'text/css' }));
await page.goto(process.env.URL || 'http://127.0.0.1:5199/?lang=ko');
await page.waitForFunction(() => window.__game && document.getElementById('start').style.display === 'block');
for (let x = BOX[0] + 150; x < BOX[1]; x += 250) for (let z = BOX[2] + 150; z < BOX[3]; z += 250) {
  const got = await page.evaluate(async ([x, z, BOX]) => {
    const g = __game, pause = ms => new Promise(r => setTimeout(r, ms)), res = []; window.__loopHook = () => {};
    await g.ensureAll?.(); await g.teleport(x, z); await g.streamer.ensureInitial(x, z);
    for (let i = 0; i < 70; i++) { g.tick(1, 1 / 30); g.streamer.flushCommits?.(4); await pause(40); }
    const { shopFronts } = await import('/props-ext/shop-frames.js');
    for (const [key, e] of g.streamer.relief.tiles) {
      const a = e.group?.userData.shopGeo?.attributes; if (!a?.position?.array?.length) continue;
      const signs = e.signMesh?.userData.signInfo || [], blds = g.streamer.collider.byChunk.get(key) || [];
      for (const [fx, fz, rx, rz, nx, nz, y, h, w, , , n] of shopFronts(a.position.array, a.normal.array, a.uv.array, 0, 0, Infinity)) {
        const L = w * n, mx = fx + rx * L / 2, mz = fz + rz * L / 2, shops = Array.from({ length: n }, () => []);
        if (mx < BOX[0] || mx > BOX[1] || mz < BOX[2] || mz > BOX[3]) continue;
        for (const s of signs) { const dx = s[0] - fx, dz = s[1] - fz, t = dx * rx + dz * rz; if (Math.abs(dx * nx + dz * nz) < 1.2 && t > 0 && t < L && s[2] - y < 4.6 && s[5] * nx + s[6] * nz > .9) shops[Math.min(n - 1, Math.floor(t / w))].push(s[3]); }
        const px = mx - nx * .4, pz = mz - nz * .4, b = blds.find(({ pts: p, x0, x1, z0, z1 }) => { let c = false; if (p && px >= x0 && px <= x1 && pz >= z0 && pz <= z1) for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) if (p[i + 1] > pz !== p[j + 1] > pz && px < (p[j] - p[i]) * (pz - p[i + 1]) / (p[j + 1] - p[i + 1]) + p[i]) c = !c; return c; });
        res.push({ at: [+mx.toFixed(1), +mz.toFixed(1)], face: Math.round((Math.atan2(nx, -nz) * 180 / Math.PI + 360) % 360), tile: key, top: b ? +(b.top - y).toFixed(1) : 0, n, w: +w.toFixed(2), h: +h.toFixed(2), y: +y.toFixed(2), shops });
      }
    }
    return res;
  }, [x, z, BOX]);
  for (const w of got) all.set(w.at + '|' + w.face, w);
  console.log(x, z, got.length, all.size);
}
await browser.close();
const list = [...all.values()].sort((a, b) => a.at[0] - b.at[0]);
fs.writeFileSync(out, '[\n' + list.map(w => JSON.stringify(w)).join(',\n') + '\n]\n');
console.log(list.length, 'walls', list.reduce((s, w) => s + w.n, 0), 'bays');
