// The simple shapes that stand for a palace, temple or royal tomb beyond about a kilometre had one pure red for every
// wall. Seen from there a hall is red posts, cream plaster and the shade under the eaves, so the walls take the mean of
// those. Bodies without a roof get one, and the burial mounds of the tombs are grass instead of a red box.
// node scripts/patches/palace-far-look.mjs [--write]
import fs from 'node:fs';
import { parseExact } from '../lib/json-merge.mjs';

const FILE = new URL('../../public/data/landmarks-meta.json', import.meta.url);
const RED = 0x9a3a2a, WALL = 0x86695c, STONE = 0x99907f, ROOF = 0x4b5159, GRASS = 0x7d8450;
const num = v => typeof v === 'object' ? Number(v.rawJSON) : v, round = (v, n = 2) => Number(v.toFixed(n));
const Q = Math.SQRT1_2;

export function farLook(id, shapes) {
  const plain = shapes.map(s => s.map(num)), out = [];
  plain.forEach((s, i) => {
    if (s[0] !== 'b' || s.at(-1) !== RED) return out.push(shapes[i]);
    const [, x, y, z, w, h, d, ry] = s;
    const roofed = plain.some(o => o[0] === 'f' && Math.hypot(o[1] - x, o[3] - z) < 1);
    if (roofed) return out.push(['b', x, y, z, w, h, d, ry, WALL]);
    if (h === 1.9 || h === 4.6 && w === 10.4) { // one mound, or a king and a queen side by side
      const twin = d > 15, r = w / 2;
      for (const side of twin ? [-1, 1] : [0]) {
        const off = side * (d / 2 - r);
        const mx = round(x + Math.sin(ry) * off), mz = round(z + Math.cos(ry) * off);
        out.push(['f', mx, y, mz, r, r, round(r * .8), round(r * .8), round(h * .57), 8, ry, GRASS], ['f', mx, round(y + round(h * .57)), mz, round(r * .8), round(r * .8), round(r * .23), round(r * .23), round(h * .43), 8, ry, GRASS]);
      }
      return;
    }
    const body = round(h * .6), long = Math.max(w, d), short = Math.min(w, d), ridge = Math.max(.6, (long - short * .7) * Q);
    out.push(['b', x, y, z, w, body, d, ry, id.includes('-gate-') ? STONE : WALL],
      ['f', x, round(y + body), z, round(w * Q + 1, 1), round(d * Q + 1, 1), round(w >= d ? ridge : .6, 1), round(w >= d ? .6 : ridge, 1), round(h - body), 4, ry, ROOF]);
  });
  return out;
}

if (process.argv[1] === new URL(import.meta.url).pathname) {
  const text = fs.readFileSync(FILE, 'utf8'), data = parseExact(text);
  let sites = 0;
  for (const [id, shapes] of Object.entries(data.farShapes)) {
    if (!shapes.some(s => num(s.at(-1)) === RED)) continue;
    data.farShapes[id] = farLook(id, shapes);
    sites++;
  }
  console.log(sites + ' sites had red far walls');
  if (process.argv.includes('--write') && sites) fs.writeFileSync(FILE, JSON.stringify(data) + (text.endsWith('\n') ? '\n' : ''));
}
