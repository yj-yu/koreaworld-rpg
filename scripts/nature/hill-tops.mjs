// Summit list for public/nature/hill-tops.js -> public/data/nature/hill-tops.json
//   Input: data/places/overture-peaks.json (Overture base land class peak = OpenStreetMap contributors, ODbL) and the game's own 10 m height tiles.
//   Output rows: [key, name, x, z, metres in the source or null]. The spot is the highest ground of the height tiles within 40 m of the mapped
//   peak (the smooth 10 m heights put the top a few metres off the mapped point; the shift is an adjustment to the game ground, not a survey).
// Run: node scripts/nature/hill-tops.mjs [--check]
import fs from 'node:fs';
import { decodeTerrainTile } from '../../src/chunk-decode.js';
const J = f => JSON.parse(fs.readFileSync(f, 'utf8')), O = J('public/chunks/manifest.json').origin, src = J('data/places/overture-peaks.json'), NEAR = 40;
// key: [name in the source, latitude to tell equal names apart]
const PICK = {
  baegundae: ['북한산(백운대)', 37.6586], bibong: ['비봉', 37.6256], hyangnobong: ['향로봉', 37.6251], samobawi: ['사모바위', 37.6281], jokduribong: ['족두리봉', 37.618], seunggabong: ['승가봉', 37.629], munsubong: ['문수봉', 37.6324],
  uisangbong: ['의상봉', 37.6482], yongchulbong: ['용출봉', 37.6439], wonhyobong: ['원효봉', 37.6575], sinseondae: ['도봉산신선대', 37.6987], inwangsan: ['인왕산', 37.585], bugaksan: ['북악산(백악산)', 37.593], ansan: ['안산', 37.5769],
  bongsan: ['봉산', 37.6124], gaehwasan: ['개화산', 37.5817], suraksan: ['수락산', 37.6993], buramsan: ['불암산', 37.6637], bonghwasan: ['봉화산', 37.6085], yongmasan: ['용마산', 37.5712], achasan: ['아차산', 37.5668], manguri: ['망우산', 37.5933],
  umyeonsan: ['우면산', 37.4705], maebong: ['매봉', 37.428], daemosan: ['대모산', 37.4748], guryongsan: ['구룡산', 37.4689], gwanaksan: ['관악산', 37.4451], samseongsan: ['삼성산', 37.4359], cheongnyongsan: ['청룡산', 37.4739],
  palbongflag: ['팔봉국기봉', 37.4347], hakbawi: ['학바위 국기봉', 37.4399], jaunam: ['자운암 국기봉', 37.4468], seonyucheon: ['선유천 국기봉', 37.4628], dolsan: ['국기봉(돌산바위)', 37.4615], hoamsan: ['호암산(민주동산 국기봉)', 37.451], gitdae: ['깃대봉국기봉', 37.441],
  gitdaebong: ['깃대봉', 37.4407], yukbong: ['육봉국기봉', 37.4311], palbong: ['팔봉', 37.4342], mojabong: ['모자봉', 37.4498], seodalsan: ['서달산', 37.4972], guksabong: ['국사봉', 37.4928],
};
const C = new Map(), tile = (a, b) => { const k = a + '_' + b; if (!C.has(k)) { const f = `public/chunks/height_${k}.bin`, u = fs.existsSync(f) && fs.readFileSync(f); C.set(k, u ? decodeTerrainTile(u.buffer.slice(u.byteOffset, u.byteOffset + u.length)) : null); } return C.get(k); };
const H = (x, z) => { const t = tile(Math.floor(x / 1000), Math.floor(z / 1000)); if (!t) return NaN; const u = (x - t.x0) / t.cell, v = (z - t.z0) / t.cell, i = Math.floor(u), j = Math.floor(v), n = t.n, h = t.heights, a = u - i, b = v - j; return (h[j * n + i] * (1 - a) + h[j * n + i + 1] * a) * (1 - b) + (h[(j + 1) * n + i] * (1 - a) + h[(j + 1) * n + i + 1] * a) * b; };
const rows = Object.entries(PICK).map(([k, [n, la]]) => {
  const r = src.rows.filter(r => r[0] === n && Math.abs(r[1] - la) < .0015).sort((a, b) => Math.abs(a[1] - la) - Math.abs(b[1] - la))[0]; if (!r) throw new Error('[hill-tops] no peak ' + n);
  const x = (r[2] - O.lon) * O.kx, z = -(r[1] - O.lat) * O.kz; let b = [H(x, z), 0, 0];
  if (!Number.isFinite(b[0])) throw new Error('[hill-tops] no ground at ' + n);
  for (let i = -NEAR; i <= NEAR; i += 5) for (let j = -NEAR; j <= NEAR; j += 5) if (Math.hypot(i, j) <= NEAR) { const h = H(x + i, z + j); if (h > b[0] + .05) b = [h, i, j]; }
  return [k, n, +(x + b[1]).toFixed(1), +(z + b[2]).toFixed(1), r[3]];
});
const out = JSON.stringify({ source: `Overture Maps base land class peak ${src.release} (OpenStreetMap contributors, ODbL 1.0)`, note: 'x, z: highest ground of the game heights within 40 m of the mapped peak', cols: ['key', 'name', 'x', 'z', 'elevationM'], rows });
const file = 'public/data/nature/hill-tops.json';
if (process.argv.includes('--check')) { if (!fs.existsSync(file) || fs.readFileSync(file, 'utf8') !== out) { console.error('hill-tops.json is stale: run node scripts/nature/hill-tops.mjs'); process.exit(1); } } else fs.writeFileSync(file, out);
console.log('hill-tops.json', out.length, 'B;', rows.length, 'summits');
