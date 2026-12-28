#!/usr/bin/env node
// 전국 버스터미널 목록 굽기: data/bus/terminals/upstream.tsv(OpenStreetMap ODbL 1.0, TAGO 터미널 번호 공공누리 제1유형)를
// 게임의 고속, 시외버스 터미널(data/bus/coach/terminals.tsv)과 맞추고 시도마다 public/data/bus-terminals/<시도>.json으로 쓴다.
// 맞추는 규칙: scripts/bus-terminals/reconcile.mjs. 읽는 쪽과 형식: public/traffic-ext/bus-terminals-core.js.
// 새 터미널에 서는 버스는 저장소의 노선 자료에서 거리로 찾은 것이다(추정): 고속, 시외버스가 서는 곳이 COACH m 안,
// 시내, 농어촌버스 정류장이 BUS m 안. 찾지 못한 터미널은 서는 버스 없이 자리와 이름만 싣는다. 노선이나 시간표를 새로 만들지 않는다.
//   node scripts/bake-bus-terminals.mjs [--check] [--report]
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { xz } from './lib/korea-cells.mjs';
import { DIR, ROOT, clean } from './bus/lib.mjs';
import { TYPES, fromTsv } from './bus-terminals/upstream.mjs';
import { RULE, reconcile } from './bus-terminals/reconcile.mjs';
import { PROVINCES, coachStops, grid, localStops, officialContext } from './bus-terminals/context.mjs';
import { FLAG } from '../public/traffic-ext/bus-terminals-core.js';
import { districtLookup, addSearchWords } from './bus-terminals/districts.mjs';

export const OUT = path.join(ROOT, 'public/data/bus-terminals'), COACH = 300, BUS = 150, NOS = 6;

export function build() {
  const district = districtLookup();
  const { meta, rows } = fromTsv(fs.readFileSync(path.join(DIR, 'terminals/upstream.tsv'), 'utf8'));
  const existing = fs.readFileSync(path.join(DIR, 'coach/terminals.tsv'), 'utf8').trim().split('\n').map(l => l.split('\t')).map(([id, lat, lon]) => ({ id, name: clean(id.replace(/\s*\(.*?\)/g, '')), lat: +lat, lon: +lon }));
  const ctx = officialContext(), { matched, added, rejected, absorbed } = reconcile(existing, rows, ctx.names);
  const C = coachStops(), coachNear = grid(C), own = new Map(C.map(s => [s.id, s])), busNear = grid(localStops()), upOf = new Map(matched.map(m => [m.at, m.row]));
  const list = [
    ...existing.map((e, i) => ({ ...e, up: upOf.get(i), added: 0 })),
    ...added.map(a => ({ ...a, up: a, added: 1 })),
  ].map(t => {
    const at = t, home = own.get('T:' + t.id);
    const coach = [...new Set([...(home ? [home] : []), ...coachNear(at, COACH).map(([, s]) => s)])];
    const nos = new Map(); for (const [, s] of busNear(at, BUS)) for (const [no, , runs] of s.routes) if (no) nos.set(no, Math.max(nos.get(no) || 0, runs));
    const near = ctx.district(at), [x, z] = xz(at.lon, at.lat);
    const area = district(Math.round(x), Math.round(z));
    const { prov, county, town } = area && (area.prov !== near.prov || area.county && area.county.split(' ')[0] !== near.county.split(' ')[0]) ? area : near;
    return {
      name: t.up?.name || t.name, also: t.added ? t.also : t.up && t.up.name !== t.name ? [t.name] : [], x: Math.round(x), z: Math.round(z), prov, county: [county, town].filter(Boolean).join(' '),
      type: t.up ? TYPES.indexOf(t.up.type) : -1, added: t.added, tago: +!!(t.up?.exp || t.up?.sub),
      coach: [...new Set(coach.map(s => s.name))].sort(), routes: coach.reduce((n, s) => n + [...s.routes.values()].reduce((a, b) => a + b, 0), 0),
      bus: nos.size, nos: [...nos].sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1)).slice(0, NOS).map(v => v[0]),
    };
  });
  const lost = list.filter(t => t.prov < 0);
  if (lost.length) throw new Error('no province for: ' + lost.map(t => t.name).join(', '));
  const files = new Map(), index = [];
  PROVINCES.forEach(([slug, ko], p) => {
    const L = list.filter(t => t.prov === p).sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : a.x - b.x || a.z - b.z));
    if (!L.length) return;
    const counties = [...new Set(L.map(t => t.county))].sort();
    const t = L.map(t => [t.name, t.x, t.z, t.type, counties.indexOf(t.county), (t.added ? FLAG.added : 0) | (t.tago ? FLAG.tago : 0), t.coach, t.bus, t.nos, ...(t.also.length ? [t.also] : [])]);
    files.set(slug + '.json', JSON.stringify({ c: counties, t }));
    const X = L.map(t => t.x), Z = L.map(t => t.z);
    index.push([slug, ko, L.filter(t => !t.added).length, L.length, Math.min(...X), Math.min(...Z), Math.max(...X), Math.max(...Z)]);
  });
  addSearchWords(files, index, list, district);
  files.set('index.json', JSON.stringify({
    districts: 'County search based on Statistics Korea SGIS (https://sgis.kostat.go.kr) KOGL Type 1, modified by vuski/admdongkor (https://github.com/vuski/admdongkor), CC BY 4.0.',
    source: `OpenStreetMap contributors via github.com/iseohyun/transit (commit ${meta.commit}, OSM extract ${meta.osm}); terminal ids from MOLIT TAGO express and intercity bus information; game coach terminals data/bus/coach/terminals.tsv`,
    license: 'ODbL-1.0 (places and names), KOGL Type 1 (TAGO ids)', release: meta.built, commit: meta.commit, estimated: true,
    method: `Nearest kr-dong-points town estimate, corrected on SGIS county conflicts. Service is matched by distance only: coach stops within ${COACH} m, local bus stops within ${BUS} m. Match rule m: ${JSON.stringify(RULE)}`,
    p: index,
  }));
  return { files, list, matched, added, rejected, absorbed };
}

function report({ list, matched, added, rejected, absorbed }) {
  const served = L => [L.filter(t => t.coach.length).length, L.filter(t => !t.coach.length && t.bus).length, L.filter(t => !t.coach.length && !t.bus).length], A = list.filter(t => t.added);
  console.log(`matched ${matched.length} of the game's terminals (${['near', 'part', 'name', 'moved'].map(r => `${r} ${matched.filter(m => m.rule === r).length}`).join(', ')}), added ${added.length}, rejected ${rejected.length}, same place as a matched row ${absorbed.length}`);
  console.log(`added: coach ${served(A)[0]}, local bus only ${served(A)[1]}, no service found ${served(A)[2]}`);
  console.log('| province | before | after | added with coach | added with local bus only | added without service |\n|---|---:|---:|---:|---:|---:|');
  PROVINCES.forEach(([, ko], p) => { const L = list.filter(t => t.prov === p), N = L.filter(t => t.added); if (L.length) console.log(`| ${ko} | ${L.length - N.length} | ${L.length} | ${served(N).join(' | ')} |`); });
  if (process.argv.includes('--list')) { for (const t of A) console.log(`  + ${PROVINCES[t.prov][1]} ${t.county} ${t.name} [${t.coach.join(',')}] bus ${t.bus} ${t.nos.join(',')}`); for (const r of rejected) console.log(`  - ${r.row.name}: ${r.why}`); }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const B = build(), check = process.argv.includes('--check');
  if (check) {
    const have = fs.existsSync(OUT) ? fs.readdirSync(OUT).sort() : [], want = [...B.files.keys()].sort();
    const stale = want.filter(f => !have.includes(f) || fs.readFileSync(path.join(OUT, f), 'utf8') !== B.files.get(f)).concat(have.filter(f => !want.includes(f)));
    if (stale.length) { console.error('[bake-bus-terminals] out of date: ' + stale.join(', ') + '. Run node scripts/bake-bus-terminals.mjs'); process.exit(1); }
  } else {
    fs.rmSync(OUT, { recursive: true, force: true }); fs.mkdirSync(OUT, { recursive: true });
    for (const [f, s] of B.files) fs.writeFileSync(path.join(OUT, f), s);
  }
  if (process.argv.includes('--report') || !check) report(B);
  console.log(`[bake-bus-terminals] ${check ? 'up to date' : 'wrote'}: ${B.files.size} files, ${[...B.files.values()].reduce((n, s) => n + Buffer.byteLength(s), 0)} bytes, ${B.list.length} terminals`);
}
