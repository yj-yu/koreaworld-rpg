// Real wall colours, cladding and storeys of buildings round Seoul Nat'l Univ. station: data/snu-station/<area>.json -> public/data/building-colors.json
//   node scripts/snu-station/build.mjs            writes the entries of every area, leaves all other entries as they are
//   node scripts/snu-station/build.mjs --check    fails when the registry is behind the area files
//   node scripts/snu-station/build.mjs --list X0 X1 Z0 Z1 [min height]    the buildings of a box: id, centre, height, storeys, shops
// Fields of an entry are in scripts/snu-station/README.md.
import fs from 'node:fs';
import { decodeChunk } from '../../src/chunk-decode.js';
const ROOT = new URL('../../', import.meta.url), at = p => new URL(p, ROOT), json = p => JSON.parse(fs.readFileSync(at(p)));
const { origin } = json('public/chunks/manifest.json'), FILE = 'public/data/building-colors.json', DIR = 'data/snu-station/';
export const AREAS = ['sharosu', 'station-back', 'gwanak-west', 'nakseongdae', 'station', 'west', 'north', 'gwanak-ro', 'bongcheon-ro'];
const memo = new Map();
export function buildingsOf(chunk) {
  if (!memo.has(chunk)) { const b = fs.readFileSync(at(`public/chunks/c_${chunk}.bin`)); memo.set(chunk, decodeChunk(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)).buildings); }
  return memo.get(chunk);
}
// the mean of the corners: the same centre that the game compares with the registry
export const centre = p => { let x = 0, z = 0; for (let i = 0; i < p.length; i += 2) { x += p[i]; z += p[i + 1]; } return [x / (p.length / 2), z / (p.length / 2)]; };
const inside = (x, z, p) => { let c = false; for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) if ((p[i + 1] > z) !== (p[j + 1] > z) && x < (p[j] - p[i]) * (z - p[i + 1]) / (p[j + 1] - p[i + 1]) + p[i]) c = !c; return c; };

// one area entry -> one registry entry (outside Seoul: scripts/regional-streets/build.mjs has its own). The id is checked against the centre written beside it, because ids move when chunks are rebuilt
export function entry(e, area, district = 'snu-station') {
  const [chunk, i] = e.id.split('/'), b = buildingsOf(chunk)[+i];
  if (!b) throw new Error(`${area} ${e.id}: no such building`);
  const [x, z] = centre(b.pts);
  if (Math.hypot(x - e.at[0], z - e.at[1]) > 1.5) throw new Error(`${area} ${e.id} ${e.n}: the building now stands at ${x.toFixed(1)}, ${z.toFixed(1)}`);
  const out = { n: e.n, lat: +(origin.lat - z / origin.kz).toFixed(7), lon: +(origin.lon + x / origin.kx).toFixed(7), r: 2, wall: e.wall };
  for (const k of ['roof', 'accent']) if (e[k]) out[k] = e[k];
  out.style = e.style; out.detail = e.detail || [];
  for (const k of ['floors', 'bayWidth', 'windows', 'frontage']) if (e[k]) out[k] = e[k];
  if (e.estimated?.length) out.estimated = e.estimated;
  // A measured floor count need not equal the existing lit window grid.
  // Signs and room capacity use this grid, even behind decorative trim.
  if (e.windowRows) {
    out.floors = e.windowRows;
    out.estimated = e.estimated.map(k => k === 'windowRows' ? 'floors' : k);
  }
  out.area = district + '/' + area;
  return out;
}
// The registry text with one line for each of our entries. Every other line stays as it was written.
export function merged(district = 'snu-station', areas = AREAS, dir = DIR, make = entry) {
  const rows = [];
  for (const a of areas) if (fs.existsSync(at(`${dir}${a}.json`))) for (const e of json(`${dir}${a}.json`).buildings) rows.push(make(e, a, district));
  const twice = rows.find((r, i) => rows.some((q, j) => j < i && q.lat === r.lat && q.lon === r.lon));
  if (twice) throw new Error(`${twice.n}: listed twice`);
  // Several districts share the list, so each one keeps the spot it has. A new district starts at the end.
  const own = l => l.includes(`"area":"${district}/`), all = fs.readFileSync(at(FILE), 'utf8').split('\n'), first = all.findIndex(own);
  const lines = all.filter(l => !own(l)), end = lines.findLastIndex(l => l === '  ]'), spot = first < 0 ? end : first;
  if (end < 1) throw new Error('building-colors.json: end of the list not found');
  lines[end - 1] = lines[end - 1].replace(/,$/, '') + ','; lines.splice(spot, 0, ...rows.map(r => '    ' + JSON.stringify(r) + ','));
  const last = end + rows.length - 1; lines[last] = lines[last].replace(/,$/, '');
  return { text: lines.join('\n'), n: rows.length };
}
if (process.argv[1]?.endsWith('snu-station/build.mjs')) {
  const [cmd, ...n] = process.argv.slice(2);
  if (cmd === '--list') {
    const [x0, x1, z0, z1, min = 0] = n.map(Number);
    for (let tx = Math.floor(x0 / 500); tx <= Math.floor(x1 / 500); tx++) for (let tz = Math.floor(z0 / 500); tz <= Math.floor(z1 / 500); tz++) {
      const shops = JSON.parse(fs.readFileSync(at(`public/chunks/s_${tx}_${tz}.json`)));
      buildingsOf(`${tx}_${tz}`).forEach((b, i) => {
        const [x, z] = centre(b.pts); if (x < x0 || x > x1 || z < z0 || z > z1 || b.h < min) return;
        console.log(JSON.stringify({ id: `${tx}_${tz}/${i}`, at: [+x.toFixed(1), +z.toFixed(1)], h: +b.h.toFixed(1), estimatedHeight: !!b.hEst, use: b.k, shops: shops.filter(s => inside(s[0], s[1], b.pts)).map(s => s[4]).slice(0, 6) }));
      });
    }
  } else {
    const { text, n: count } = merged(), same = text === fs.readFileSync(at(FILE), 'utf8');
    JSON.parse(text);
    if (cmd === '--check') { if (!same) { console.error('building-colors.json is behind data/snu-station: run node scripts/snu-station/build.mjs'); process.exit(1); } }
    else if (!same) fs.writeFileSync(at(FILE), text);
    console.log('snu-station:', count, 'buildings', same ? '(unchanged)' : '(written)');
  }
}
