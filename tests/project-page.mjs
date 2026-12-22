// Check the published research page without loading the renderer or rerunning the model.
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { inflateRawSync } from 'node:zlib';
import { figures } from '../scripts/project-peninsula.mjs';

const file = path => new URL('../' + path, import.meta.url);
const read = path => readFileSync(file(path), 'utf8').replaceAll('\r\n', '\n');
const html = read('public/project/index.html');
const script = read('public/project/project.js');
const ids = new Set();
for (const [, id] of html.matchAll(/ id="([^"]+)"/g)) {
  assert(!ids.has(id), 'Duplicate id ' + id);
  ids.add(id);
}
const root = new URL('https://yj-yu.github.io/koreaworld-rpg/project/');
const source = 'https://github.com/yj-yu/koreaworld-rpg/blob/main/';
for (const [, raw] of html.matchAll(/ (?:src|href)="([^"]+)"/g)) {
  if (raw.startsWith('#')) assert(ids.has(raw.slice(1)), raw);
  if (raw.startsWith(source)) assert(existsSync(file(raw.slice(source.length))), raw);
  const url = new URL(raw, root);
  if (url.origin !== root.origin) continue;
  assert(url.pathname.startsWith('/koreaworld-rpg/'), raw);
  if (url.pathname === '/koreaworld-rpg/') continue; // game entry point
  assert(existsSync(file('public/' + url.pathname.slice('/koreaworld-rpg/'.length))), raw);
}
for (const [, id] of script.matchAll(/\$\('#([\w-]+)'\)/g)) assert(ids.has(id), id);
for (const [, scene] of script.matchAll(/\['([a-z]+)', pick\(/g)) {
  assert(existsSync(file('public/project/img/seoul-' + scene + '.webp')), scene);
}
const reference = read('public/project/koop.bib').trim();
assert(html.includes(reference));
const cff = read('CITATION.cff');
for (const field of ['title', 'version']) {
  const value = cff.match(new RegExp('^' + field + ': "([^"]+)"', 'm'))[1];
  assert(reference.includes('{' + value + '}'), field);
}

// Visiting a landmark must select its mapped viewpoint, which differs from the building center.
const north = JSON.parse(inflateRawSync(readFileSync(file('public/north/atlas.bin'))));
const northWorld = read('public/app-ext/north-world.js');
const band = html.split('id="north"')[1].split('</section>')[0];
const targets = [...band.matchAll(/href="(\.\.\/\?lang=[^"]+)"/g)].map(m => new URL(m[1].replaceAll('&amp;', '&'), root).searchParams);
for (const key of ['ryugyong', 'namdae', 'puyong']) {
  const site = north.sites.find(s => s.key === key);
  const [lat, lon] = site.view || northWorld.match(new RegExp(key + ':\\s*\\[([\\d.]+),\\s*([\\d.]+)')).slice(1).map(Number);
  const links = targets.filter(t => +t.get('lat') === lat && +t.get('lon') === lon && t.get('label'));
  assert.deepEqual(links.map(t => t.get('lang')).sort(), ['en', 'ko'], key);
}

const living = JSON.parse(read('research/seoulsim/data/living-pop-gu-2025.json'));
const [header, ...rows] = read('public/project/seoul-2025.csv').trim().split('\n');
assert.equal(header, 'district_code,district_ko,district_en,day_type,hour_kst,seoul_2025,model_mean');
assert.equal(rows.length, 25 * 2 * 24);
const cells = new Set(), held = [];
for (const row of rows) {
  const [code, ko, en, kind, hour, observed, estimate] = row.split(',');
  const id = [code, kind, +hour].join(',');
  assert(!cells.has(id), id);
  cells.add(id);
  assert(living.gus.includes(code) && ['wd', 'we'].includes(kind) && Number.isInteger(+hour) && +hour >= 0 && +hour < 24, id);
  assert(ko.endsWith('구') && en.endsWith('-gu'), en);
  assert.equal(+observed, living.tot[code][kind][hour], id);
  assert(Number.isSafeInteger(+estimate) && +estimate > 0, id);
  if (kind !== 'wd' || +hour !== 14) held.push([+observed, +estimate]);
}
assert.equal(held.length, 1175);
// Correlation of mean predictions should be close to the reported mean of per-run correlations.
const mean = j => held.reduce((s, p) => s + p[j], 0) / held.length;
const x = mean(0), y = mean(1);
let xx = 0, yy = 0, xy = 0;
for (const [o, e] of held) {
  xx += (o - x) ** 2;
  yy += (e - y) ** 2;
  xy += (o - x) * (e - y);
}
const reported = +html.match(/class="metrics"[\s\S]*?<tbody>[\s\S]*?<td>[\d.]+<\/td><td>([\d.]+)<\/td>/)[1];
assert(Math.abs(xy / Math.sqrt(xx * yy) - reported) < 0.001);
// The peninsula snapshot must agree with every number quoted beside its figures.
const land = JSON.parse(read('public/project/peninsula.json')), quoted = figures(land), used = new Set();
for (const [, key, value] of html.matchAll(/data-p="(\w+)">([^<]*)/g)) {
  assert.equal(value, quoted[key], 'Rebuild with node scripts/project-peninsula.mjs --write: ' + key);
  used.add(key);
}
assert.deepEqual([...used].sort(), Object.keys(quoted).sort());
for (const [, id] of read('public/project/peninsula.js').matchAll(/\$\('#([\w-]+)'\)/g)) assert(ids.has(id), id);
for (const [ko, en, lat, lon, h, type, side] of land.sites) {
  assert(ko && en && !/[가-힣]/.test(en), ko);
  assert(lat > 33 && lat < 43.1 && lon > 124 && lon < 132 && h >= 0 && land.types[type], ko);
  // Each point sits on a square of its own side, or beside one on the coast and the border.
  const [lat0, lon0, kx, kz] = land.origin, { x0, z0, step, rows } = land.grid;
  const i = Math.floor(((lon - lon0) * kx - x0) / step), j = Math.floor(((lat0 - lat) * kz - z0) / step);
  const around = [-1, 0, 1].map(d => rows[j + d]?.slice(i - 1, i + 2) || '').join('');
  assert((side ? /[a-i]/ : /[0-8]/).test(around), ko);
}
for (const curve of land.reach.share) assert(curve.every((v, i) => v <= 1 && v >= (curve[i - 1] || 0)));

console.log('Project page links, citation, North Korean viewpoints and', rows.length, 'Seoul observations verified');
