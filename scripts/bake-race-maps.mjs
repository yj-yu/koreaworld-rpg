// 레이스를 고르는 화면의 코스 지도: 실제 도로, 건물 윤곽, 물과 녹지를 그린 그림(public/racing/maps/{코스}.webp)과 그 위에 얹을 코스 길(public/data/racing-maps.json).
//   node scripts/bake-race-maps.mjs [코스 id]
// 도로와 건물은 게임 지도(OpenStreetMap, Overture Maps, ODbL), 물과 녹지는 게임 지면(ESA WorldCover, CC BY 4.0)에서 읽는다.
// 코스(racing-circuits.json)나 줄(racing-lines.json)을 고치면 다시 돌린다. 시험: tests/race-rivals.mjs
import fs from 'node:fs';
import sharp from 'sharp';
import { cellOf } from './lib/korea-cells.mjs';
import { lcAt } from './lib/korea-landcover.mjs';
import { decodeTerrainTile } from '../src/chunk-decode.js';
import { MAP, frame } from '../public/racing/line-math.js';

const file = f => new URL('../public/' + f, import.meta.url), read = f => JSON.parse(fs.readFileSync(file(f), 'utf8')), { floor, round, hypot, max, min } = Math;
const PX = 2, GRID = 5; // 그림 한 칸의 픽셀, 지면을 읽는 간격(픽셀)
const LAND = [27, 42, 60], WATER = [22, 68, 104], GREEN = [27, 56, 57];
const HOUSE = '#31465e', INK = ['#8fa5bb', '#8399b0', '#788fa7', '#6a8199', '#526a83', '#435a72'];

const tiles = new Map();
/** 지면 색: 서울은 높이 타일의 분류(3 물, 1과 2 녹지), 밖은 WorldCover */
function ground(x, z) {
  const tx = floor(x / 1000), tz = floor(z / 1000), k = tx + '_' + tz;
  if (!tiles.has(k)) { const f = file(`chunks/height_${tx}_${tz}.bin`); let t = null; if (fs.existsSync(f)) { const b = fs.readFileSync(f); t = decodeTerrainTile(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)); } tiles.set(k, t); }
  const t = tiles.get(k), c = t ? t.cover[round((z - t.z0) / t.cell) * t.n + round((x - t.x0) / t.cell)] : lcAt(x, z);
  return t ? c === 3 ? WATER : c === 1 || c === 2 ? GREEN : LAND : c === 13 || c === 255 ? WATER : c >= 1 && c <= 11 ? GREEN : LAND;
}
/** 꺾임이 eps m 안이면 점을 줄인다 */
function thin(P, eps) {
  const keep = new Set([0, P.length - 1]), work = [[0, P.length - 1]];
  while (work.length) {
    const [a, b] = work.pop(), [ax, az] = P[a], [bx, bz] = P[b], l = hypot(bx - ax, bz - az) || 1; let far = eps, at = 0;
    for (let i = a + 1; i < b; i++) { const d = Math.abs((P[i][0] - ax) * (bz - az) - (P[i][1] - az) * (bx - ax)) / l; if (d > far) { far = d; at = i; } }
    if (at) { keep.add(at); work.push([a, at], [at, b]); }
  }
  return P.filter((_, i) => keep.has(i));
}

const { circuits } = read('data/racing-circuits.json'), lines = read('data/racing-lines.json'), only = process.argv[2], out = only ? read('data/racing-maps.json') : {};
fs.mkdirSync(file('racing/maps/'), { recursive: true });
for (const c of circuits) {
  if (only && only !== c.id) continue;
  const T = lines[c.id], end = c.checkpoints.at(-1), way = [];
  for (let i = 0; i < T.length; i += 3) way.push([T[i], T[i + 1]]);
  let last = 0, best = Infinity; way.forEach(([x, z], i) => { const d = hypot(x - end.x, z - end.z); if (d < best) { best = d; last = i; } });
  const path = thin(way.slice(0, last + 1), 3), F = frame(path), W = MAP.w * PX, H = MAP.h * PX, s = F.scale * PX;
  const X = x => +((x - F.x) * s + W / 2).toFixed(1), Y = z => +((z - F.z) * s + H / 2).toFixed(1), x0 = F.x - W / 2 / s, x1 = F.x + W / 2 / s, z0 = F.z - H / 2 / s, z1 = F.z + H / 2 / s;
  const gw = W / GRID, gh = H / GRID, soil = Buffer.alloc(gw * gh * 3);
  for (let j = 0; j < gh; j++) for (let i = 0; i < gw; i++) soil.set(ground(x0 + (i + .5) * GRID / s, z0 + (j + .5) * GRID / s), (j * gw + i) * 3);
  const d = P => { let o = 'M'; for (let i = 0; i < P.length; i += 2) o += (i ? 'L' : '') + X(P[i]) + ' ' + Y(P[i + 1]); return o; };
  const homes = [], roads = [[], [], [], [], [], []];
  for (let tx = floor(x0 / 500) - 1; tx <= floor(x1 / 500) + 1; tx++) for (let tz = floor(z0 / 500) - 1; tz <= floor(z1 / 500) + 1; tz++) {
    const q = cellOf(tx, tz);
    for (const P of q.b) if (P.length > 5) homes.push(d(P) + 'Z');
    for (const [hw, P, k] of q.r) if (k <= 5 && P.length > 3) roads[k].push(`<path d="${d(P)}" stroke-width="${max(k > 3 ? 1.3 : 2.6, min(hw * 2, 40) * s).toFixed(1)}"/>`);
  }
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}"><path d="${homes.join('')}" fill="${HOUSE}"/><g fill="none" stroke-linecap="round" stroke-linejoin="round">${[5, 4, 3, 2, 1, 0].map(k => `<g stroke="${INK[k]}">${roads[k].join('')}</g>`).join('')}</g></svg>`;
  const base = await sharp(soil, { raw: { width: gw, height: gh, channels: 3 } }).resize(W, H, { kernel: 'cubic' }).blur(3).png().toBuffer();
  const info = await sharp(base).composite([{ input: Buffer.from(svg), limitInputPixels: false }]).webp({ quality: 55, effort: 6 }).toFile(file(`racing/maps/${c.id}.webp`).pathname);
  out[c.id] = path.flat().map(v => round(v));
  console.log(c.id, path.length, 'points', round(1 / F.scale * 640), 'm wide', round(info.size / 1024), 'KB', homes.length, 'houses');
}
fs.writeFileSync(file('data/racing-maps.json'), JSON.stringify(out) + '\n');
