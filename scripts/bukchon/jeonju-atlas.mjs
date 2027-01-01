#!/usr/bin/env node
// Picture of the Jeonju Hanok Village houses: public/models/heroes/tex/jeonju-atlas.jpg, 512 x 1024, and what of it shines at night, jeonju-glow.jpg, 256 x 512.
// Upper half: the Bukchon kit picture as it is (scripts/bukchon/atlas.py). Lower half: wooden shop signs drawn here.
// The words say what a shop sells. They are not names of real shops, and which house carries which one is an estimate.
// Fonts: Nanum Brush Script and Song Myung (SIL OFL 1.1), only drawn into the picture:
//   npm pack @fontsource/nanum-brush-script @fontsource/song-myung    unpack each into FONTS/<name>/
//   FONTS=/some/dir node scripts/bukchon/jeonju-atlas.mjs             (needs playwright)
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import { createRequire } from 'node:module';
import { WIDE, TALL } from './jeonju-signs.mjs';
const { chromium } = createRequire(import.meta.url)('playwright');
const ROOT = path.resolve(import.meta.dirname, '../..'), TEX = path.join(ROOT, 'public/models/heroes/tex'), FONTS = process.env.FONTS;
if (!FONTS) throw Error('set FONTS, see the head of this file');
const page = `<!doctype html><link rel=stylesheet href=/f/nanum-brush-script/package/index.css><link rel=stylesheet href=/f/song-myung/package/index.css><canvas id=c width=1024 height=2048></canvas><script>
window.draw = async (WIDE, TALL) => {
  const F = ['"Nanum Brush Script"', '"Song Myung"'], all = WIDE.join('') + TALL.join('');
  for (const f of F) await document.fonts.load('60px ' + f, all);
  const g = c.getContext('2d'), im = new Image(); im.src = '/bukchon-atlas.jpg'; await im.decode();
  g.imageSmoothingQuality = 'high'; g.fillStyle = '#5a3f2a'; g.fillRect(0, 1024, 1024, 1024); g.drawImage(im, 0, 0, 1024, 1024);
  let seed = 7; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  // Boards: [ground, letters, frame], weathered planks, lighter ones and lacquered ones
  const B = [['#5b3b24', '#f3e7cc', '#3a2416'], ['#b98d5c', '#23160d', '#7a5533'], ['#2a211c', '#eadfc6', '#15100d'], ['#8a5f3a', '#fff4dc', '#5a3b22'], ['#d8c4a0', '#2b1c12', '#7a5b3c']];
  const board = (x, y, w, h, k, tall) => {
    const [bg, ink, edge] = B[k % B.length]; g.fillStyle = bg; g.fillRect(x, y, w, h);
    for (let i = 0; i < (tall ? w : h); i += 2) { g.fillStyle = 'rgba(' + (rnd() < .5 ? '0,0,0,' : '255,240,210,') + (rnd() * .13).toFixed(3) + ')'; tall ? g.fillRect(x + i, y, 1 + rnd() * 2, h) : g.fillRect(x, y + i, w, 1 + rnd() * 2); }
    g.strokeStyle = edge; g.lineWidth = 10; g.strokeRect(x + 5, y + 5, w - 10, h - 10); g.fillStyle = ink; return ink;
  };
  g.textAlign = 'center'; g.textBaseline = 'middle';
  const fit = (t, f, max, size) => { do g.font = size + 'px ' + f; while (g.measureText(t).width > max && --size > 20); return size; };
  WIDE.forEach((t, i) => { const w = 1024 / 3, h = 128, x = i % 3 * w, y = 1024 + (i / 3 | 0) * h; board(x, y, w, h, i, false); const f = F[i % 2]; fit(t, f, w - 44, i % 2 ? 84 : 118); g.fillText(t, x + w / 2, y + h / 2 + (i % 2 ? 0 : 6)); });
  TALL.forEach((t, i) => { const w = 128, h = 384, x = i * w, y = 1664; board(x, y, w, h, i + 2, true); const q = [...t].filter(s => s !== ' '), f = F[(i + 1) % 2], s = Math.min((h - 40) / q.length, 104); g.font = Math.round(s * (f === F[0] ? 1.16 : .9)) + 'px ' + f; q.forEach((s2, n) => g.fillText(s2, x + w / 2, y + h / 2 + (n - (q.length - 1) / 2) * s)); });
  const o = document.createElement('canvas'); o.width = 512; o.height = 1024; const k = o.getContext('2d'); k.imageSmoothingQuality = 'high'; k.drawImage(im, 0, 0); k.drawImage(c, 0, 1024, 1024, 1024, 0, 512, 512, 512);
  // What shines at night: rooms behind glass and paper, and the signs under their lamps
  const e = document.createElement('canvas'); e.width = 512; e.height = 1024; const q = e.getContext('2d'); q.fillRect(0, 0, 512, 1024);
  const lit = (x0, y0, x1, y1, amount) => { const d = k.getImageData(x0, y0, x1 - x0, y1 - y0); for (let i = 0; i < d.data.length; i += 4) { const v = (d.data[i] + d.data[i + 1] + d.data[i + 2]) / 765 * amount; d.data[i] = 255 * Math.min(1, v * 1.25); d.data[i + 1] = 225 * Math.min(1, v); d.data[i + 2] = 170 * Math.min(1, v * .72); } q.putImageData(d, x0, y0); };
  for (const x of [81, 130]) lit(x, 47, x + 45, 92, .55);
  for (const b of [0, 256]) for (let i = 0; i < 4; i++) lit(b + 11 + i * 61, 250, b + 62 + i * 61, 302, .8);
  for (let x = 0; x < 512; x += 128) lit(x + 5, 348, x + 123, 397, 1.9);
  lit(0, 512, 512, 1024, .55);
  const e2 = document.createElement('canvas'); e2.width = 256; e2.height = 512; const q2 = e2.getContext('2d'); q2.imageSmoothingQuality = 'high'; q2.drawImage(e, 0, 0, 256, 512);
  return [o.toDataURL('image/jpeg', .88), e2.toDataURL('image/jpeg', .85)];
};</script>`;
const type = { '.css': 'text/css', '.woff2': 'font/woff2', '.jpg': 'image/jpeg' };
const sv = http.createServer((q, a) => {
  const u = decodeURIComponent(q.url.split('?')[0]); if (u === '/') { a.setHeader('content-type', 'text/html'); return a.end(page); }
  const f = u.startsWith('/f/') ? path.join(FONTS, path.normalize(u.slice(3))) : path.join(TEX, path.basename(u));
  fs.readFile(f, (e, d) => { a.writeHead(e ? 404 : 200, { 'content-type': type[path.extname(f)] ?? 'application/octet-stream' }); a.end(d); });
}).listen(0);
const b = await chromium.launch(process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : {}), p = await b.newPage(); await p.goto(`http://127.0.0.1:${sv.address().port}/`);
const pics = await p.evaluate(([w, t]) => draw(w, t), [WIDE, TALL]);
['jeonju-atlas.jpg', 'jeonju-glow.jpg'].forEach((f, i) => { const out = Buffer.from(pics[i].split(',')[1], 'base64'); fs.writeFileSync(path.join(TEX, f), out); console.log(f, out.length, 'bytes'); }); await b.close(); sv.close();
