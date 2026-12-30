#!/usr/bin/env node
// 고속, 시외버스 실제 시각표 굽기: data/bus/tago/coach.json(국토교통부 TAGO, 공공누리 제1유형, iseohyun/transit 고정 커밋)을
// 게임의 터미널 목록과 고속버스가 서는 곳에 맞추고, 떠나는 시도마다 public/data/coach-real/<시도>.json으로 쓴다.
// 맞추는 규칙: scripts/tago-coach/reconcile.mjs. 읽는 쪽과 형식: public/traffic-ext/coach-real-core.js.
// 게임 노선과 잇기: 쌍의 두 터미널을 끝에서 끝까지 다니는 게임 노선(방향마다 번호 하나)을 찾는다. 고속은 고속버스 노선, 시외는 시외버스 노선을
// 먼저 찾고 없으면 다른 쪽을 쓴다. 고속버스 노선을 다시 구우면(scripts/bake-coach.mjs) 이것도 다시 굽는다. 노선이나 길을 새로 만들지 않는다.
//   node scripts/bake-tago-coach.mjs [--check] [--report] [--list]
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { xz } from './lib/korea-cells.mjs';
import { DIR, ROOT } from './bus/lib.mjs';
import { fromTsv } from './bus-terminals/upstream.mjs';
import { PROVINCES } from './bus-terminals/context.mjs';
import { build as terminalList } from './bake-bus-terminals.mjs';
import { NEAR, resolve } from './tago-coach/reconcile.mjs';
import { validate } from './tago-coach/schema.mjs';
import { CLASS, FLAG, KINDS } from '../public/traffic-ext/coach-real-core.js';
import { KINDS as BUS_KINDS } from '../public/traffic-ext/bus-net.js';

export const OUT = path.join(ROOT, 'public/data/coach-real'), COACH = path.join(ROOT, 'public/bus/coach');
const json = f => JSON.parse(fs.readFileSync(f, 'utf8'));

/** 구운 고속버스 노선에서: 서는 곳, 실제로 놓인 방향의 번호(노선 x 2 + 돌아오는 길), 방향마다 서는 이름들 */
function gameRoutes() {
  const ix = json(path.join(COACH, 'index.json')), laid = new Set();
  for (const k of ix.t) for (const [, on] of json(path.join(COACH, `t_${k}.json`)).w) for (let i = 0; i < on.length; i += 3) laid.add(on[i]);
  const runs = [];
  ix.r.forEach(([, kind, S], n) => { for (const back of [0, 1]) if (laid.has(n * 2 + back)) runs.push({ rid: n * 2 + back, kind: BUS_KINDS[kind], names: (back ? [...S].reverse() : S).map(i => ix.s[i][0]) }); });
  return { stops: ix.s.map(([name, x, z]) => ({ name, x, z })), runs };
}

export function build() {
  const src = json(path.join(DIR, 'tago/coach.json')), { rows } = fromTsv(fs.readFileSync(path.join(DIR, 'terminals/upstream.tsv'), 'utf8'));
  const gazetteer = terminalList().list, { stops, runs } = gameRoutes();
  // 터미널: 같은 곳(목록의 같은 터미널)으로 맞은 TAGO 번호는 한 마디로 묶는다(고속 창구와 시외 창구)
  const nodes = [], nodeOf = new Map(), byKey = new Map();
  for (const [id, name, osm, lat, lon] of src.terminals) {
    const at = lat == null ? [null, null] : xz(lon, lat), row = rows.find(r => r.exp === id || r.sub === id || osm && r.osm === osm);
    const m = resolve({ id, name, osm, osmName: row?.name, x: at[0], z: at[1] }, { rows, gazetteer, stops });
    if (!m.gz) throw new Error(`no terminal in the list for ${id} ${name}`);
    let n = byKey.get(m.gz.name);
    if (!n) { byKey.set(m.gz.name, n = { names: m.names, x: m.gz.x, z: m.gz.z, prov: m.gz.prov, county: m.gz.county, near: m.est, label: m.gz.name, added: !!m.gz.added, tago: [], rules: [] }); nodes.push(n); }
    if (!n.tago.includes(name)) n.tago.push(name);
    n.rules.push(m.rule); nodeOf.set(id, n);
  }
  nodes.sort((a, b) => (a.label < b.label ? -1 : 1)).forEach((n, i) => { n.i = i; });
  const owner = new Map();
  for (const n of nodes) for (const s of n.names) { if (owner.has(s)) throw new Error(`coach stop ${s} belongs to both ${owner.get(s).label} and ${n.label}`); owner.set(s, n); }
  // 쌍마다 끝에서 끝까지 다니는 게임 노선
  const routes = src.routes.map(([kind, from, to, min, max, fares, deps, untimed]) => ({ kind, a: nodeOf.get(from), b: nodeOf.get(to), min, max, fares, deps, untimed, rids: [] }));
  const seen = new Set();
  for (const r of routes) { const k = [r.kind, r.a.i, r.b.i].join(); if (seen.has(k)) throw new Error(`two upstream rows for ${r.kind} ${r.a.label} > ${r.b.label}`); seen.add(k); }
  const ends = (r, run) => r.a.names.includes(run.names[0]) && r.b.names.includes(run.names.at(-1)), taken = new Set();
  for (const same of [true, false]) for (const r of routes) {
    if (r.rids.length) continue;
    r.rids = runs.filter(q => q.kind in CLASS && (CLASS[q.kind] === r.kind) === same && !taken.has(q.rid) && ends(r, q)).map(q => q.rid);
    for (const rid of r.rids) taken.add(rid);
  }
  for (const r of routes) r.through = r.rids.length ? 0 : +runs.some(q => { const i = q.names.findIndex(n => r.a.names.includes(n)); return i >= 0 && q.names.slice(i + 1).some(n => r.b.names.includes(n)); });
  // 파일: 떠나는 터미널의 시도마다
  const provs = PROVINCES.map(([slug, ko], p) => ({ slug, ko, p, routes: routes.filter(r => r.a.prov === p) })).filter(P => P.routes.length || nodes.some(n => n.prov === P.p));
  const files = new Map(), G = src.grades;
  for (const P of provs) {
    if (!P.routes.length) continue;
    const L = [...P.routes].sort((x, y) => x.a.i - y.a.i || x.b.i - y.b.i || KINDS.indexOf(x.kind) - KINDS.indexOf(y.kind));
    files.set(P.slug + '.json', JSON.stringify({ r: L.map(r => [r.a.i, r.b.i, KINDS.indexOf(r.kind), r.min, r.max, Object.entries(r.fares).map(([g, f]) => [G.indexOf(g), f]).sort((x, y) => x[0] - y[0]).flat(), r.deps.map(d => d[0]), r.deps.map(d => d[2]).join(''), r.untimed, r.rids]) }));
  }
  const index = {
    source: `MOLIT TAGO express bus information and intercity bus information via github.com/iseohyun/transit (commit ${src.commit}, countries/kr/bus/intercity.json, hash ${src.hash}); terminals matched to data/bus/terminals/upstream.tsv and public/bus/coach/index.json`,
    license: 'KOGL Type 1 (departures, grades, fares); ODbL-1.0 (terminal names and places, OpenStreetMap contributors)', release: src.built, sample: src.sample, commit: src.commit, hash: src.hash, estimated: false,
    method: `One sampled day (${src.sample}) of ${routes.length} terminal pairs, not the full network and not per weekday. Departures, grades, adult fares and trip minutes are as published. Estimated: which game route carries which departure when several share a pair (dealt in turn), the boarding place of a terminal flagged near (a coach stop of the same name within ${NEAR} m), and age discounts (game rule). Intercity rows timed 23:59 are read as unscheduled and only counted.`,
    g: G, t: nodes.map(n => [n.names, n.x, n.z, provs.findIndex(P => P.p === n.prov), n.near ? FLAG.near : 0, n.label, n.tago]), p: provs.map(P => [P.slug, P.ko, P.routes.length]),
  };
  files.set('index.json', JSON.stringify(index));
  validate(index, new Map([...files].filter(([f]) => f !== 'index.json').map(([f, s]) => [f, JSON.parse(s)])));
  return { files, nodes, routes, provs };
}

/** 시도마다: 닿는 쌍(떠나거나 닿는), 터미널, 탈 수 있는 쌍(두 끝 모두 서는 곳이 있음), 게임 노선에 시각표가 실린 쌍, 지나는 노선으로만 닿는 쌍, 게임에 없는 쌍 */
export function coverage({ nodes, routes, provs }) {
  return provs.map(({ ko, p }) => {
    const R = routes.filter(r => r.a.prov === p || r.b.prov === p), T = nodes.filter(n => n.prov === p);
    return { ko, routes: R.length, terminals: T.length, boardable: T.filter(n => n.names.length).length, timed: R.filter(r => r.rids.length).length, through: R.filter(r => r.through).length, absent: R.filter(r => !r.rids.length && !r.through).length };
  });
}

function report(B) {
  const C = coverage(B), out = C.filter(c => !['서울', '경기', '인천'].includes(c.ko)), sum = k => out.reduce((n, c) => n + c[k], 0), R = B.routes;
  console.log(`pairs ${R.length}: timetable on a game route ${R.filter(r => r.rids.length).length} (${R.filter(r => r.rids.length > 1).length} shared by several game routes), reachable only on a passing route ${R.filter(r => r.through).length}, not in the game ${R.filter(r => !r.rids.length && !r.through).length}`);
  console.log('| province | pairs touching | terminals | boardable | timetable on a game route | passing route only | not in the game |\n|---|---:|---:|---:|---:|---:|---:|');
  for (const c of C) console.log(`| ${c.ko} | ${c.routes} | ${c.terminals} | ${c.boardable} | ${c.timed} | ${c.through} | ${c.absent} |`);
  console.log(`outside Seoul, Gyeonggi and Incheon: terminals ${sum('terminals')} (boardable ${sum('boardable')}); pairs with both ends outside ${R.filter(r => [r.a, r.b].every(n => !['서울', '경기', '인천'].includes(PROVINCES[n.prov][1]))).length}`);
  for (const n of B.nodes) if (n.near || !n.names.length || n.added || n.rules.some(r => r !== 'id')) console.log(`  ${n.label} (${n.tago.join(', ')}): rule ${[...new Set(n.rules)].join('+')}, stops [${n.names.join(', ')}]${n.near ? ' near' : ''}${n.added ? ', list-only terminal' : ''}`);
  if (process.argv.includes('--list')) for (const r of R) if (!r.rids.length) console.log(`  ${r.through ? 'passing' : 'absent '} ${r.kind} ${r.a.label} > ${r.b.label} ${r.deps.length}`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const B = build(), check = process.argv.includes('--check');
  if (check) {
    const have = fs.existsSync(OUT) ? fs.readdirSync(OUT).sort() : [], want = [...B.files.keys()].sort();
    const stale = want.filter(f => !have.includes(f) || fs.readFileSync(path.join(OUT, f), 'utf8') !== B.files.get(f)).concat(have.filter(f => !want.includes(f)));
    if (stale.length) { console.error('[bake-tago-coach] out of date: ' + stale.join(', ') + '. Run node scripts/bake-tago-coach.mjs'); process.exit(1); }
  } else {
    fs.rmSync(OUT, { recursive: true, force: true }); fs.mkdirSync(OUT, { recursive: true });
    for (const [f, s] of B.files) fs.writeFileSync(path.join(OUT, f), s);
  }
  if (process.argv.includes('--report') || !check) report(B);
  console.log(`[bake-tago-coach] ${check ? 'up to date' : 'wrote'}: ${B.files.size} files, ${[...B.files.values()].reduce((n, s) => n + Buffer.byteLength(s), 0)} bytes, ${B.routes.length} pairs, ${B.nodes.length} terminals`);
}
