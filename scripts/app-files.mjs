#!/usr/bin/env node
// The list of files that the downloadable apps (apps/desktop, apps/android) keep on the device: dist/app-files.txt.
// Runs last in the build, when every file has its final bytes. Usage: node scripts/app-files.mjs [dist]
//
// Plain text, because the Android app reads it without a library. One fact per line, fields between tabs:
//   build  <id of index.html>
//   pack   <id> <ticked at first: 1 or 0> <Korean name> <English name>
//   file   <path> <first 20 hex digits of the SHA-256> <bytes> <number of the pack> <key, only where it is not the hash>
// The key is what stands behind ? in an address of the file. Built modules carry their own (scripts/vite-public-modules.mjs).
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { pathToFileURL } from 'node:url';

export const PACKS = [
  ['base', 1, '기본 파일', 'Base game'],
  ['seoul', 1, '서울 건물', 'Seoul landmarks'],
  ['palaces', 0, '궁궐 실측 모델', 'Surveyed palaces'],
  ['capital', 0, '경기, 인천', 'Gyeonggi and Incheon'],
  ['gangwon', 0, '강원', 'Gangwon'],
  ['chungcheong', 0, '대전, 세종, 충청', 'Daejeon, Sejong and Chungcheong'],
  ['jeolla', 0, '광주, 전라', 'Gwangju and Jeolla'],
  ['gyeongsang', 0, '부산, 대구, 울산, 경상', 'Busan, Daegu, Ulsan and Gyeongsang'],
  ['jeju', 0, '제주', 'Jeju'],
  ['north', 0, '북한', 'North Korea'],
  ['regional', 0, '지역 탐색', 'Regional explorer'],
];
const AREA = { 서울: 'seoul', 경기: 'capital', 인천: 'capital', 강원: 'gangwon', 대전: 'chungcheong', 세종: 'chungcheong', 충남: 'chungcheong', 충북: 'chungcheong',
  광주: 'jeolla', 전북: 'jeolla', 전남: 'jeolla', 대구: 'gyeongsang', 경북: 'gyeongsang', 울산: 'gyeongsang', 부산: 'gyeongsang', 경남: 'gyeongsang', 제주: 'jeju' };
const TILE = 16000; // metres, the tiles of public/korea

// Pages for reading, not part of the game, and files whose address must always reach the site.
const OUT = /^(?:project|contribute)\/|^(?:_headers|sw\.js|app-files\.txt|ai\.txt|llms\.txt|robots\.txt|.*\.id|\..*|.*\/\..*)$/;
const HASHED = /^assets\/[^?/]+-[\w-]{8}\.(?:js|css|json)$/;

// Which pack a file belongs to. A wrong answer costs nothing but a download on the way: the apps fetch what they do not have.
export function sorter(dist) {
  const read = f => JSON.parse(fs.readFileSync(path.join(dist, f), 'utf8'));
  const { origin: O } = read('chunks/manifest.json'), { regions } = read('data/korea-atlas.json');
  const places = [['서울', '', O.lat, O.lon], ...read('data/world-static.json').districts.map(d => ['서울', d.name, d.lat, d.lon]), ...regions];
  const area = (lat, lon) => {
    let best = '', least = Infinity;
    for (const [sido, , a, o] of places) { const d = ((lat - a) * 1.25) ** 2 + (lon - o) ** 2; if (d < least) { least = d; best = sido; } }
    return AREA[best] || 'base';
  };
  // Keep the directory and sign index available offline. Route bodies
  // travel with the optional region, even across province boundaries.
  const buses = new Map();
  const busRoot = 'data/regional-transit/';
  const directory = busRoot + 'index.json';
  if (fs.existsSync(path.join(dist, directory))) {
    const regions = { chungcheong: 'chungcheong', gangwon: 'gangwon', gyeonggi: 'capital',
      gyeongbuk: 'gyeongsang', gyeongnam: 'gyeongsang', jeju: 'jeju', jeolla: 'jeolla' };
    for (const { id, bbox: [west, south, east, north] } of read(directory).regions) {
      const region = id.startsWith('kr-') && regions[id.split('-')[1]];
      const group = region || area((south + north) / 2, (west + east) / 2);
      // These are regional operators. Bucheon and Hanam both extend into Seoul.
      buses.set(busRoot + id + '.json', group === 'seoul' ? 'capital' : group);
    }
  }
  const heroes = new Map(), towns = new Map();
  for (const { id, lat, lon } of read('data/world-static.json').heroLandmarks) {
    if (!(lat && lon)) continue;
    const a = area(lat, lon), town = id.split('-')[0];
    heroes.set(id, a);
    if (!towns.has(town)) towns.set(town, {});
    towns.get(town)[a] = (towns.get(town)[a] || 0) + 1;
  }
  const hero = file => {
    // busan-tower, busan-tower-far and busan-tower-near-2 are one place; a model without a place goes with its town.
    for (let id = file; id; id = id.slice(0, Math.max(0, id.lastIndexOf('-')))) if (heroes.has(id)) return heroes.get(id);
    const votes = towns.get(file.split('-')[0]);
    return votes ? Object.keys(votes).sort((a, b) => votes[b] - votes[a])[0] : 'seoul';
  };
  return file => {
    if (buses.has(file)) return buses.get(file);
    if (/^data\/yeongju-[a-z]+\.bin$/.test(file)) return 'gyeongsang';
    if (file === 'data/slopes-hyoseok.bin') return 'gangwon';
    if (/^data\/slopes-(?:hangpaduri|bangju|altteureu|dongmun)\.bin$/.test(file)) return 'jeju';
    if (file.startsWith('korea/regional-pages/') || file.startsWith('korea/camp-search/') || file === 'app-ext/regional-index.json' ||
        file.startsWith('app-ext/regional/')) return 'regional';
    // Static trip directories belong with search, even when the playable
    // vehicles for the same area are installed as a separate bus pack.
    if (file === 'app-ext/regional-initials.json' || file.startsWith('korea/bus-links/') ||
        file.startsWith('korea/coach-links/') || file.startsWith('korea/rail-links/') ||
        file.startsWith('korea/rail-inbound/')) return 'regional';
    if (file.startsWith('models/khs/')) return 'palaces';
    if (file.startsWith('north/')) return 'north';
    if (file.startsWith('models/heroes/')) return hero(path.posix.basename(file).replace(/\.\w+$/, ''));
    const tile = /^korea\/\w+?_(-?\d+)_(-?\d+)\./.exec(file);
    if (tile) return area(O.lat - (+tile[2] + 0.5) * TILE / O.kz, O.lon + (+tile[1] + 0.5) * TILE / O.kx);
    return 'base';
  };
}

export function listFiles(dist) {
  const names = fs.readdirSync(dist, { recursive: true, withFileTypes: true }).filter(e => e.isFile())
    .map(e => path.relative(dist, path.join(e.parentPath, e.name)).split(path.sep).join('/')).filter(f => !OUT.test(f)).sort();
  // Keep the legacy URL online for old tabs, but install just one copy
  // per tile. Only replace a raw file if this page's exact version exists.
  const version = /<html\b[^>]* data-sg="([a-f0-9]{12})"/.exec(fs.readFileSync(path.join(dist, 'index.html'), 'utf8'))?.[1];
  const packed = new Set();
  if (version) {
    for (const name of names) {
      if (name.startsWith('korea/sp' + version + '_')) packed.add(name.replace('sp' + version, 'sg'));
    }
  }
  const pack = sorter(dist), number = new Map(PACKS.map(([id], i) => [id, i]));
  const lines = ['build\t' + fs.readFileSync(path.join(dist, 'index.html.id'), 'utf8').trim(), ...PACKS.map(p => ['pack', ...p].join('\t'))];
  for (const f of names) {
    if (packed.has(f)) continue;
    if (/^korea\/sp[a-f0-9]{12}_/.test(f) && !f.startsWith('korea/sp' + version + '_')) continue;
    if (/[\t\n]/.test(f)) throw new Error('app files: a name with a tab ' + f);
    const bytes = fs.readFileSync(path.join(dist, f)), line = ['file', f, createHash('sha256').update(bytes).digest('hex').slice(0, 20), bytes.length, number.get(pack(f))];
    const own = f.endsWith('.js') && !HASHED.test(f) && /\n\/\/([\w-]{6})$/.exec(bytes.subarray(-9).toString());
    if (own) line.push(own[1]);
    lines.push(line.join('\t'));
  }
  return lines.join('\n') + '\n';
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const dist = process.argv[2] || 'dist';
  // With the tiles on another server (SPLIT_R2_ASSETS) there is no whole game here to list, and the apps load everything as the web does.
  if (!fs.existsSync(path.join(dist, 'chunks/c_0_0.bin'))) { console.log('[app-files] no map tiles in this build, no list'); process.exit(0); }
  const text = listFiles(dist), sum = PACKS.map(() => [0, 0]);
  for (const l of text.split('\n')) { const [kind, , , bytes, n] = l.split('\t'); if (kind === 'file') { sum[n][0]++; sum[n][1] += +bytes; } }
  fs.writeFileSync(path.join(dist, 'app-files.txt'), text);
  console.log('[app-files]', PACKS.map(([id], i) => `${id} ${sum[i][0]} files ${(sum[i][1] / 1e6).toFixed(0)} MB`).join(', '));
}
