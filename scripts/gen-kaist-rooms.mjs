#!/usr/bin/env node
// The eight public lobbies of the KAIST campus, from the room code of yj-yu/kaist-rpg.
//
//   node scripts/gen-kaist-campus.mjs ../kaist-rpg     # writes where the doorways are
//   node scripts/gen-kaist-rooms.mjs ../kaist-rpg      # needs a Chromium for the signs (CHROME=/path/to/chrome)
//
// Furniture is a list of boxes in millimetres, not a model: public/campus/<room>.json. Signs and pictures of a room are
// drawn once here, on one sheet: public/campus/<room>.webp. public/campus/rooms.js builds a room when a walker comes near.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import { chromium } from 'playwright';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SRC = path.resolve(process.argv[2] || '../kaist-rpg'), OUT = path.join(ROOT, 'public/campus');
const { lobbies } = JSON.parse(fs.readFileSync(path.join(ROOT, 'scripts/regional-landmarks/reusable/kaist-campus.json'), 'utf8'));

// Runs in the page: the original room, with recorders in place of meshes.
async function furnish({ code, spec }) {
  const url = URL.createObjectURL(new Blob([code], { type: 'text/javascript' })), decorate = (await import(url)).default;
  const boxes = [], panes = [], prints = [], sheets = [];
  const box = (x, y, d, w, h, t, color, angle = 0, roll = 0) => boxes.push([x, y, d, w, h, t, color, angle, roll]);
  const glass = (x, y, d, w, h, angle = 0) => panes.push([x, y, d, w, h, angle]);
  const picture = (canvas, x, y, d, w, h, angle = 0) => {
    let at = sheets.indexOf(canvas);
    if (at < 0) at = sheets.push(canvas) - 1;
    prints.push([x, y, d, w, h, angle, at]);
  };
  const sign = (text, x, y, d, w, h, style = {}, angle = 0) => {
    const canvas = document.createElement('canvas'), p = canvas.getContext('2d'), density = Math.min(145, 768 / w, 300 / h);
    canvas.width = Math.max(24, Math.round(w * density)); canvas.height = Math.max(12, Math.round(h * density));
    if (style.paper) { p.fillStyle = style.paper; p.fillRect(0, 0, canvas.width, canvas.height); }
    let size = Math.floor(canvas.height * .72);
    const font = () => { p.font = `600 ${size}px "Noto Sans CJK KR", sans-serif`; };
    font(); size = Math.min(size, Math.floor(size * canvas.width * .92 / Math.max(1, p.measureText(text).width))); font();
    p.fillStyle = style.ink || '#edede7'; p.textAlign = 'center'; p.textBaseline = 'middle';
    p.fillText(text, canvas.width / 2, canvas.height / 2);
    picture(canvas, x, y, d, w, h, angle);
  };
  // Walls, floor and ceiling (content/interior-mesh.js). The floor and the long walls are cut later, for their shading.
  const [left, right, depth] = spec.room, H = spec.ceiling, bands = spec.bands || [spec.room];
  const wall = spec.colors?.wall || '#cfcac0', floor = spec.colors?.floor || '#a0988c', ceiling = spec.colors?.ceiling || '#e6e2d6';
  let from = 0;
  bands.forEach(([l, r, to], i) => {
    const mid = (from + to) / 2, long = to - from;
    box((l + r) / 2, -.065, mid, r - l, .13, long, floor);
    box((l + r) / 2, H + .06, mid, r - l + .2, .12, long, ceiling);
    for (const u of [l - .065, r + .065]) box(u, H / 2, mid, .13, H, long, wall);
    if (i) for (const [a, b] of [[bands[i - 1][0], l], [bands[i - 1][1], r]]) if (a !== b) box((a + b) / 2, H / 2, from, Math.abs(b - a), H, .13, wall);
    from = to;
  });
  const [bl, br] = bands.at(-1);
  box((bl + br) / 2, H / 2, depth + .065, br - bl + .23, H, .13, wall);
  const shell = boxes.length;
  decorate({ box, glass, sign, picture });
  return { boxes, shell, panes, prints, sheets: sheets.map(c => ({ w: c.width, h: c.height, url: c.toDataURL('image/png') })) };
}

// Shelves, tallest first. Every picture keeps a two pixel rim.
function pack(items, width) {
  let x = 0, y = 0, row = 0;
  for (const s of [...items].sort((a, b) => b.H - a.H)) {
    if (x + s.W + 4 > width) { x = 0; y += row; row = 0; }
    Object.assign(s, { x: x + 2, y: y + 2 }); x += s.W + 4; row = Math.max(row, s.H + 4);
  }
  return y + row;
}
async function sheet(file, sheets) {
  const all = sheets.map(s => ({ ...s })), white = { W: 8, H: 8, white: true };
  let scale = 1, W = 1024, H;
  for (; ; scale *= .92) {
    for (const s of all) { s.W = Math.max(8, Math.round(Math.min(s.w, 1016) * scale)); s.H = Math.max(6, Math.round(s.h * Math.min(1, 1016 / s.w) * scale)); }
    if ((H = pack([...all, white], W)) <= 512) break;
  }
  H = 512;
  const layers = await Promise.all(all.map(async s => ({ left: s.x, top: s.y, input: await sharp(Buffer.from(s.url.split(',')[1], 'base64')).resize(s.W, s.H, { fit: 'fill' }).png().toBuffer() })));
  layers.push({ left: white.x, top: white.y, input: { create: { width: 8, height: 8, channels: 4, background: '#fff' } } });
  await sharp({ create: { width: W, height: H, channels: 4, background: { r: 230, g: 230, b: 225, alpha: 0 } } }).composite(layers).webp({ quality: 82, alphaQuality: 90 }).toFile(file);
  const uv = s => [s.x / W, s.y / H, (s.x + s.W) / W, (s.y + s.H) / H].map(v => Math.round(v * 65535));
  return { rects: all.map(uv), white: [(white.x + 4) / W, (white.y + 4) / H].map(v => Math.round(v * 65535)) };
}

const mm = v => Math.round(v * 1000), hex = c => parseInt(c.slice(1).replace(/^(.)(.)(.)$/, '$1$1$2$2$3$3'), 16);
const browser = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME } : {});
try {
  const page = await browser.newPage(), index = [];
  await page.goto('about:blank');
  for (const { building, name, at, dir, reach, spec } of lobbies) {
    const { id } = spec, code = fs.readFileSync(path.join(SRC, `content/interiors/${id}.js`), 'utf8');
    const made = await page.evaluate(furnish, { code, spec });
    const { rects, white } = await sheet(path.join(OUT, `${id}.webp`), made.sheets), colors = [];
    const color = c => { const h = hex(c); let i = colors.indexOf(h); if (i < 0) i = colors.push(h) - 1; return i; };
    fs.writeFileSync(path.join(OUT, `${id}.json`), JSON.stringify({
      colors: made.boxes.map(b => color(b[6])) && colors, shell: made.shell, white,
      boxes: made.boxes.flatMap(([x, y, d, w, h, t, c, a, r]) => [x, y, d, w, h, t].map(mm).concat(color(c), mm(a), mm(r))),
      panes: made.panes.flatMap(p => p.map(mm)), prints: made.prints.flatMap(p => p.slice(0, 6).map(mm).concat(rects[p[6]])),
    }) + '\n');
    index.push({ id, building, name, at, dir, bands: spec.bands || [spec.room], ceiling: spec.ceiling, high: +spec.height.toFixed(3),
      doors: (spec.openings || [{ x: 0, width: spec.width }]).map(o => [+o.x.toFixed(3), +o.width.toFixed(3)]),
      ramp: spec.rampLength || 0, reach, blocks: (spec.obstacles || []).map(o => o.map(v => +v.toFixed(2))) });
    console.log(id, made.boxes.length, 'boxes', made.panes.length, 'panes', made.prints.length, 'prints', (fs.statSync(path.join(OUT, `${id}.json`)).size >> 10) + ' KB', (fs.statSync(path.join(OUT, `${id}.webp`)).size >> 10) + ' KB');
  }
  fs.writeFileSync(path.join(OUT, 'rooms.json'), '[\n' + index.map(r => JSON.stringify(r)).join(',\n') + '\n]\n');
} finally { await browser.close(); }
