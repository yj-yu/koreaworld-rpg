// Every shop wall of the running game round Seoul Nat'l Univ. station (DISTRICT=1 Hongdae, 2 Jongno, 3 Gangnam, 4 Myeongdong, 5 Sinchon, 6 Konkuk Univ., 7 Seongsu, itaewon Itaewon), so that fronts can be chosen for it.
//   npx vite --port 5199 --host 127.0.0.1 &   then:   node scripts/snu-station/walls.mjs [OUT.json]
// Writes one line a wall: at = its middle (the key used in data/*/fronts/*.json), face = heading it looks to,
//   building, bays, bay width, height of the band, foot, and the real shops whose sign hangs on each bay of the ground floor (SHOPS=1: [name, x, z, trade] of each).
import fs from 'node:fs';
import { createRequire } from 'node:module';
import { DISTRICTS } from '../../public/props-ext/storefronts.js';
import { AREAS } from '../streets/areas.mjs';
const { chromium } = createRequire(import.meta.url)('playwright');
const out = process.argv[2] || 'walls.json', asked = process.env.DISTRICT || 0, street = AREAS[asked], which = street ? -1 : isNaN(asked) ? DISTRICTS.findIndex(d => d.files[0].startsWith(asked)) : +asked, BOX = (street || DISTRICTS[which]).box; // a key of scripts/streets/areas.mjs works too
// a district without stops of its own is walked in steps of 130 m
const grid = ([x0, x1, z0, z1]) => { const L = []; for (let x = x0 + 60; x < x1 + 60; x += 130) for (let z = z0 + 60; z < z1 + 60; z += 130) L.push([Math.min(x, x1), Math.min(z, z1)]); return L; };
const STOPS = [
  [[-2600, 9560], [-2300, 9420], [-2235, 9720], [-1960, 9760], [-1750, 9820], [-1950, 9500], [-1600, 9600]],
  [[-4640, 1130], [-4760, 1190], [-4870, 1330], [-4940, 1450], [-4990, 1600], [-5030, 1780], [-5080, 1960], [-4700, 1300], [-4800, 1500], [-4850, 1700], [-5120, 1450], [-5150, 1700]],
  [[480, -960], [540, -750], [640, -850], [600, -560], [760, -950], [740, -700], [880, -850], [860, -600], [960, -620], [1000, -1000], [1060, -760], [1150, -900], [1210, -620], [1120, -480], [1290, -520], [560, -420], [700, -330], [880, -300], [1060, -330], [1240, -300],
    [1000, -60], [1000, 120], [1180, -60], [1180, 120], [1100, 260], [1340, -80], [1340, 60], [1300, 240], [1500, -80], [1500, 60], [1480, 230], [1520, -220], [1660, -150], [1660, 0], [1640, 160], [1820, -180], [1820, 0], [1820, 180], [1970, -100], [1970, 60], [1970, 240], [1980, -240]],
  [[4130, 7000], [4130, 7150], [4130, 7300], [4130, 7450], [4130, 7600], [4130, 7750], [4130, 7900], [4280, 7050], [4280, 7200], [4330, 7350], [4280, 7650], [4350, 7820], [4430, 7050], [4430, 7200], [4430, 7330], [4470, 7450], [4500, 7600], [4480, 7750], [4500, 7920], [4580, 7050], [4580, 7200], [4580, 7350], [4620, 7500], [4640, 7650], [4640, 7800], [4640, 7950], [4740, 7050], [4740, 7200], [4740, 7350], [4760, 7500], [4760, 7650], [4760, 7800], [4760, 7950]],
  [[560, 330], [540, 560]],
  [[-3900, 900], [-3760, 900], [-3640, 850], [-3560, 900], [-3420, 900], [-3300, 900], [-3200, 1000], [-3900, 1060], [-3760, 1040], [-3640, 1030], [-3560, 1080], [-3450, 1060], [-3320, 1120], [-3850, 1200], [-3760, 1220], [-3640, 1200], [-3500, 1200], [-3380, 1230], [-3820, 1350], [-3700, 1360], [-3600, 1360], [-3500, 1370], [-3380, 1390]],
  [[7760, 2510], [7760, 3030], [8180, 2640], [8180, 3030]],
  [[6680, 2430], [6820, 2430], [6960, 2430], [7100, 2430], [7240, 2430], [7360, 2430], [6680, 2560], [6820, 2560], [6960, 2560], [7100, 2560], [7240, 2560], [7360, 2560], [6680, 2690], [6820, 2690], [6960, 2690], [7100, 2690], [7240, 2690], [7360, 2690], [6680, 2810], [6820, 2810], [6960, 2810], [7100, 2810], [7240, 2810], [7360, 2810]],
][which] || grid(BOX);
const browser = await chromium.launch({ executablePath: [process.env.CHROMIUM_PATH, '/opt/pw-browsers/chromium'].find(p => p && fs.existsSync(p)), args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--no-sandbox'] });
const page = await browser.newPage({ viewport: { width: 320, height: 180 } });
await page.route('https://cdn.jsdelivr.net/**', r => r.fulfill({ status: 200, body: '', contentType: 'text/css' }));
await page.goto(process.env.URL || 'http://127.0.0.1:5199/?lang=ko');
await page.waitForFunction(() => window.__game && document.getElementById('start').style.display === 'block', null, { timeout: 150000 });
const all = new Map();
for (const [x, z] of STOPS) {
  const got = await page.evaluate(async ([x, z, BOX, full]) => {
    const g = __game, pause = ms => new Promise(r => setTimeout(r, ms)); window.__loopHook = () => {};
    await g.ensureAll?.(); await g.teleport(x, z); await g.streamer.ensureInitial(x, z);
    for (let i = 0; i < 60; i++) { g.tick(1, 1 / 30); g.streamer.flushCommits?.(4); await pause(40); }
    const { shopFronts } = await import('/props-ext/shop-frames.js'), res = [];
    for (const [key, e] of g.streamer.relief.tiles) {
      const a = e.group?.userData.shopGeo?.attributes; if (!a?.position?.array?.length) continue;
      const signs = e.signMesh?.userData.signInfo || [], blds = g.streamer.collider.byChunk.get(key) || [];
      for (const f of shopFronts(a.position.array, a.normal.array, a.uv.array, 0, 0, Infinity)) {
        const [fx, fz, rx, rz, nx, nz, y, h, w, first, dir, n] = f, L = w * n, mx = fx + rx * L / 2, mz = fz + rz * L / 2;
        if (mx < BOX[0] || mx > BOX[1] || mz < BOX[2] || mz > BOX[3]) continue;
        const shops = Array.from({ length: n }, () => []);
        for (const s of signs) { const dx = s[0] - fx, dz = s[1] - fz, t = dx * rx + dz * rz; if (Math.abs(dx * nx + dz * nz) < 1.2 && t > 0 && t < L && s[2] - y < 4.6 && s[5] * nx + s[6] * nz > .9) shops[Math.min(n - 1, Math.floor(t / w))].push(full ? [s[3], s[0], s[1], s[4]] : s[3]); }
        const px = mx - nx * .4, pz = mz - nz * .4, b = blds.findIndex(b => { const p = b.pts; if (!p || px < b.x0 || px > b.x1 || pz < b.z0 || pz > b.z1) return false; let c = false; for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) if (p[i + 1] > pz !== p[j + 1] > pz && px < (p[j] - p[i]) * (pz - p[i + 1]) / (p[j + 1] - p[i + 1]) + p[i]) c = !c; return c; });
        res.push({ at: [+mx.toFixed(1), +mz.toFixed(1)], face: Math.round((Math.atan2(nx, -nz) * 180 / Math.PI + 360) % 360), tile: key, top: b < 0 ? 0 : +(blds[b].top - y).toFixed(1), n, w: +w.toFixed(2), h: +h.toFixed(2), y: +y.toFixed(2), shops });
      }
    }
    return res;
  }, [x, z, BOX, !!process.env.SHOPS]);
  for (const w of got) all.set(w.at + '|' + w.face, w);
  console.log(x, z, got.length, all.size);
}
await browser.close();
const list = [...all.values()].sort((a, b) => a.at[0] - b.at[0]);
fs.writeFileSync(out, '[\n' + list.map(w => JSON.stringify(w)).join(',\n') + '\n]\n');
console.log(list.length, 'walls', list.reduce((s, w) => s + w.n, 0), 'bays');
