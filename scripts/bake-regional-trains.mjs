#!/usr/bin/env node
// 서울 밖을 달리는 여객 열차의 실제 시각표를 16 km 타일로 굽는다. 읽는 쪽은 public/props-ext/timetable/.
//   입력: data/transit/regional-trains.json(코레일 시각표, CC BY 4.0), data/transit/korea-rail-tracks.json(OSM, ODbL). scripts/import-regional-trains.mjs가 만든다
//   출력: public/data/regional-trains.json  역 [이름, x, z], 열차 [종류, 번호, 요일 비트, 지연 25, 50, 90 %, 출발역, 종착역]
//         public/korea/tt_{gx}_{gz}.json  { w 길 [x, z, dx, dz, ...], p 지나는 열차 [길*2+거꾸로, 열차, 들어온 분, 나간 분, 역, 도착 분, 선 분, ...], g 선로 자료가 빠진 곳이 있는 타일 1 }
//   지방 선로 타일(public/data/railways.json의 k)이 있는 곳만 만든다. 역 사이를 지나는 시각은 거리로 나눈 추정이고, 역 시각은 시각표 그대로다.
// 사용: node scripts/bake-regional-trains.mjs [--check]
import fs from 'node:fs';
import path from 'node:path';
import { buildGraph, bridgeGaps, toXZ } from './regional-trains/rail-graph.mjs';
import { createRouter } from './regional-trains/pick-route.mjs';
import { TileSet, packWay, tileOf } from './regional-trains/cut-tiles.mjs';

const ROOT = path.resolve(import.meta.dirname, '..'), OUT = path.join(ROOT, 'public'), INDEX = 'data/regional-trains.json', CHECK = process.argv.includes('--check');
const read = f => JSON.parse(fs.readFileSync(path.join(ROOT, f), 'utf8'));

/** 지금 있는 파일 이름들. 더는 나오지 않는 타일을 지우는 데 쓴다 */
export const present = () => fs.readdirSync(path.join(OUT, 'korea')).filter(f => /^tt_/.test(f)).map(f => 'korea/' + f).concat(fs.existsSync(path.join(OUT, INDEX)) ? [INDEX] : []);
export function bake() {
  const src = read('data/transit/regional-trains.json'), graph = buildGraph(read('data/transit/korea-rail-tracks.json').tracks), gaps = bridgeGaps(graph);
  const router = createRouter(graph, src.stations), set = new TileSet(), pos = src.stations.map(([, la, lo]) => toXZ(lo, la).map(Math.round));
  const trains = src.trains.map(([type, no, mask, delay, stops], i) => {
    const legs = stops.slice(1).map((b, k) => { const a = stops[k]; return { ...router.leg(type, a[0], b[0], Math.max(1, b[1] - a[2])), dep: a[2], arr: b[1] }; });
    set.add(i, legs, stops.map(([s, arr, dep]) => [s, arr, dep, ...pos[s]]));
    return [type, no, mask, ...delay, stops[0][0], stops.at(-1)[0]];
  });
  for (const p of router.cut) set.gaps.add(tileOf(...p));
  const files = new Map(), rails = new Set(), k = read('public/data/railways.json').k;
  for (let i = 0; i < k.length; i += 2) rails.add(k[i] + '_' + k[i + 1]);
  const keys = [...set.tiles.keys()].filter(key => rails.has(key)).sort();
  for (const key of keys) {
    const { ways, passes } = set.tiles.get(key); passes.sort((a, b) => a[2] - b[2] || a[1] - b[1]);
    files.set(`korea/tt_${key}.json`, JSON.stringify({ w: ways.map(packWay), p: passes, ...(set.gaps.has(key) && { g: 1 }) }) + '\n');
  }
  const gapOnly = [...set.gaps].filter(key => rails.has(key) && !files.has(`korea/tt_${key}.json`)).sort();
  files.set(INDEX, JSON.stringify({
    src: 'Korail timetable via Mikolaj Kuranowski GTFS and korean-train-stats (CC BY 4.0); routes on OpenStreetMap tracks (ODbL)',
    from: src.from, to: src.to, types: src.types, tiles: keys, gaps: gapOnly, stations: src.stations.map(([n], i) => [n, ...pos[i]]), trains,
  }) + '\n');
  return { files, stats: { ...router.stats, gaps, tiles: keys.length, passes: keys.reduce((n, key) => n + set.tiles.get(key).passes.length, 0) } };
}

if (process.argv[1] && import.meta.filename === fs.realpathSync(process.argv[1])) {
  const { files, stats } = bake(), old = present();
  if (CHECK) {
    const bad = [...files].filter(([f, s]) => !old.includes(f) || fs.readFileSync(path.join(OUT, f), 'utf8') !== s).map(([f]) => f).concat(old.filter(f => !files.has(f)));
    console.log(`[regional-trains] --check: ${files.size} files, ${bad.length} different ${bad.slice(0, 5)}`); process.exit(bad.length ? 1 : 0);
  }
  for (const f of old) if (!files.has(f)) fs.rmSync(path.join(OUT, f));
  let bytes = 0, top = 0; for (const [f, s] of files) { fs.writeFileSync(path.join(OUT, f), s); bytes += s.length; if (f !== INDEX) top = Math.max(top, s.length); }
  console.log(`[regional-trains] ${stats.legs} legs (${stats.none.length} without tracks, ${stats.slowKtx} KTX on the old line), ${stats.tiles} tiles, ${stats.passes} passes, ${(bytes / 1024).toFixed(0)} KB, largest tile ${(top / 1024).toFixed(1)} KB, index ${(files.get(INDEX).length / 1024).toFixed(1)} KB`);
}
