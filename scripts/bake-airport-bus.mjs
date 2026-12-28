#!/usr/bin/env node
// 지방 공항 버스 굽기: 한국공항공사 전국공항 버스노선(data/bus/airports/kac.json, 공공누리 제1유형)을 게임이 이미 가진 노선에 맞추어
// 공항마다 public/data/airport-bus/<공항>.json으로 쓴다. 읽는 쪽과 형식: public/traffic-ext/airport-bus-core.js.
// 새 노선, 정류장, 시각을 만들지 않는다. 게임 자료에서 추정인 첫차, 막차, 횟수와 어림셈이던 공항 리무진 요금만 공사가 실은 값으로 바꾼다.
// 맞추는 규칙: scripts/airport-bus/match.mjs, 청사 앞 정류장으로 보는 거리: scripts/airport-bus/game.mjs, 글 읽는 규칙: scripts/airport-bus/parse.mjs.
// 맞지 않은 줄은 싣지 않고 --report가 까닭과 함께 보여 준다.
//   node scripts/bake-airport-bus.mjs [--check] [--report]
import fs from 'node:fs';
import path from 'node:path';
import { ROOT } from './bus/lib.mjs';
import { coachRoutes, localRoutes, terminals } from './airport-bus/game.mjs';
import { isCoach, matchCoach, matchLocal } from './airport-bus/match.mjs';
import { KAC } from './import-airport-bus.mjs';

export const OUT = path.join(ROOT, 'public/data/airport-bus');

export function build(kac = JSON.parse(fs.readFileSync(KAC, 'utf8'))) {
  const T = terminals(), local = localRoutes(T), coach = coachRoutes(T), files = new Map(), airports = [];
  for (const t of T) {
    const rows = kac.rows.filter(r => r.airport === t.code);
    const L = matchLocal(rows.filter(r => !isCoach(r)), local.get(t.code)), C = matchCoach(rows.filter(isCoach), coach.get(t.code));
    const b = L.entries.map(e => [e.id, e.anchor, e.clear, e.wd, e.hol]).sort((x, y) => (x[0] < y[0] ? -1 : 1));
    const c = C.entries.map(e => [e.from, e.to, e.anchor, e.clear, e.wd, e.fare]).sort((x, y) => (x[0] + x[1] < y[0] + y[1] ? -1 : 1));
    if (b.length + c.length) files.set(t.code + '.json', JSON.stringify({ b, c }));
    airports.push({ ...t, rows, local: local.get(t.code), coach: coach.get(t.code), L, C });
  }
  files.set('index.json', JSON.stringify({
    source: `Korea Airports Corporation airport bus routes (한국공항공사 전국공항 버스노선) via github.com/iseohyun/transit (commit ${kac.meta.commit}, built ${kac.meta.built})`,
    license: 'KOGL Type 1', release: kac.meta.built, commit: kac.meta.commit, estimated: true,
    method: 'Values are the corporation\'s listing, undated; rows that say halted or reduced service are left out. Only fields the game marked as estimated are replaced, on routes the game already has. '
      + 'A terminal stop is a game stop within max(250, frontage / 2 + 150) m of the terminal centre. Listed times are read as departures from the first stop the row lists; '
      + 'runs from a headway are (last - first) / headway + 1 and stay marked estimated when the headway is a range. Fares are the listed adult cash fare from the airport to the end of the line.',
    // [공항, 공사가 실은 줄 수, 채운 시내버스 노선, 채운 시외와 리무진 노선, 요금을 아는 행선지]
    a: airports.map(a => [a.code, a.rows.length, a.L.entries.length, a.C.entries.length, a.C.entries.filter(e => e.fare).length]),
  }));
  return { files, airports };
}

const hm = m => String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0');
const say = d => (!d ? 'times kept' : d.length === 3 && d[2] > 0 && d[2] < d[1] ? `${hm(d[0])} to ${hm(d[1])}, ${d[2]} runs` : `${d.filter(t => t >= 0).length} departures ${hm(d[0])} to ${hm(d.filter(t => t >= 0).at(-1))}`);
function report({ airports }) {
  for (const a of airports) {
    const nos = [...new Set(a.local.map(r => r.no))], est = a.local.filter(r => r.est.includes('hours') || r.est.includes('runs')).length;
    console.log(`\n## ${a.code} ${a.ko}: listing ${a.rows.length} rows. Game before: ${a.local.length} local routes at the terminal stops (${nos.length} numbers, ${est} with estimated times), ${a.coach.length} coach lines`);
    for (const e of a.L.entries) console.log(`  bus ${e.row.no} -> ${e.id}: ${say(e.wd)}${e.hol ? ', holidays ' + say(e.hol) : ''}${e.clear ? '' : ' (still estimated)'}`);
    for (const e of a.C.entries) console.log(`  coach ${e.from} > ${e.to}: ${say(e.wd)}${e.fare ? `, fare ${e.fare} won` : ''}`);
    const why = new Map(); for (const l of [...a.L.left, ...a.C.left]) why.set(l.why, [...(why.get(l.why) || []), l.row.no]);
    for (const [k, v] of why) console.log(`  left out (${v.length}): ${k}: ${v.join(' | ')}`);
  }
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const B = build(), check = process.argv.includes('--check');
  if (check) {
    const have = fs.existsSync(OUT) ? fs.readdirSync(OUT).sort() : [], want = [...B.files.keys()].sort();
    const stale = want.filter(f => !have.includes(f) || fs.readFileSync(path.join(OUT, f), 'utf8') !== B.files.get(f)).concat(have.filter(f => !want.includes(f)));
    if (stale.length) { console.error('[bake-airport-bus] out of date: ' + stale.join(', ') + '. Run node scripts/bake-airport-bus.mjs'); process.exit(1); }
  } else {
    fs.rmSync(OUT, { recursive: true, force: true }); fs.mkdirSync(OUT, { recursive: true });
    for (const [f, s] of B.files) fs.writeFileSync(path.join(OUT, f), s);
  }
  if (process.argv.includes('--report')) report(B);
  console.log(`[bake-airport-bus] ${check ? 'up to date' : 'wrote'}: ${[...B.files].map(([f, s]) => `${f} ${Buffer.byteLength(s)} B`).join(', ')}`);
}
