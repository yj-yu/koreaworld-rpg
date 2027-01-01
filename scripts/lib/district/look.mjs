// Pictures of a district in the running game, and the ground heights the models stand on. Called by scripts/<district>/look.mjs:
// npx vite --port 5199 --host 127.0.0.1 &   first, then:
// node scripts/<district>/look.mjs OUT [view ...]     JPEGs of the views in views.json (all without a name). HOUR=22 for night
// node scripts/<district>/look.mjs --ground           rewrites ground.json from the height function of the game
// A view is [x, z, heading, eye height, pitch, field of view] in world metres. Software drawing: numbers of draws are right, speed is not.
import fs from 'node:fs';
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
export async function look(dir) {
  const [out, ...only] = process.argv.slice(2), views = JSON.parse(fs.readFileSync(process.env.VIEWS || new URL('views.json', dir)));
  const names = Object.keys(views).filter(n => !only.length || only.includes(n)), first = views[names[0]];
  const browser = await chromium.launch({ executablePath: [process.env.CHROMIUM_PATH, '/opt/pw-browsers/chromium'].find(p => p && fs.existsSync(p)), args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--no-sandbox'] });
  const page = await browser.newPage({ viewport: { width: 1120, height: 630 } });
  page.on('pageerror', e => console.log('page error', e.message));
  await page.route('https://cdn.jsdelivr.net/**', r => r.fulfill({ status: 200, body: '', contentType: 'text/css' }));
  await page.goto(process.env.URL || 'http://127.0.0.1:5199/?lang=ko&touch=0');
  await page.waitForFunction(() => window.__game && document.getElementById('start').style.display === 'block', null, { timeout: 150000 });
  await page.evaluate(async ([x, z, hour]) => {
    const g = __game; window.pause = ms => new Promise(r => setTimeout(r, ms)); window.__loopHook = () => {};
    window.go = async (x, z, n) => { await g.teleport(x, z); await g.streamer.ensureInitial(x, z); for (let i = 0; i < n; i++) { g.tick(1, 1 / 30); g.streamer.flushCommits?.(4); await pause(60); } };
    await g.ensureAll?.(); g.env.setQuality('med'); g.hour = hour; if (hour >= 19 || hour < 6) g.env.pinTod('night'); await go(x, z, 80);
  }, [first[0], first[1], +(process.env.HOUR || 13)]);
  if (out === '--ground') {
    const file = new URL('ground.json', dir), G = JSON.parse(fs.readFileSync(file)); G.dm.fill(0);
    for (let j = 0; j < G.nz; j += 50) for (let i = 0; i < G.nx; i += 50) {
      const part = await page.evaluate(async ([i, j, G]) => {
        const { heightAt } = await import('/src/streamer.js'), o = []; await go(G.x0 + i * G.cell, G.z0 + j * G.cell, 15);
        for (let b = j; b < Math.min(j + 50, G.nz); b++) for (let a = i; a < Math.min(i + 50, G.nx); a++) o.push([b * G.nx + a, Math.round(heightAt(G.x0 + a * G.cell, G.z0 + b * G.cell) * 10)]);
        return o;
      }, [i, j, { ...G, dm: 0 }]);
      for (const [k, h] of part) G.dm[k] = h;
    }
    fs.writeFileSync(file, JSON.stringify(G) + '\n');
  } else {
    fs.mkdirSync(out, { recursive: true });
    for (const n of names) {
      const shot = await page.evaluate(async ([x, z, heading, eye, pitch, fov]) => {
        const g = __game, O = g.manifest.origin; await g.shot(O.lat - z / O.kz, O.lon + x / O.kx, heading, eye, pitch, fov, 0);
        for (let i = 0; i < 20; i++) { g.streamer.flushCommits?.(4); await pause(60); }
        const { info } = g.renderer; info.autoReset = false; info.reset(); g.renderer.render(g.scene, g.camera); info.autoReset = true;
        return { draws: info.render.calls, triangles: info.render.triangles, img: g.renderer.domElement.toDataURL('image/jpeg', .9) };
      }, views[n]);
      fs.writeFileSync(`${out}/${n}.jpg`, Buffer.from(shot.img.split(',')[1], 'base64')); console.log(n, shot.draws, 'draws', shot.triangles, 'triangles');
    }
  }
  await browser.close();
}
