#!/usr/bin/env node
// 랜덤 시민 빙의 스폰 표 (public/data/npc/spawn-pool.json).
// 첫 화면 기본 시작은 생활 시뮬레이션 시민 한 명의 하루 중 한 순간이다. 이상한 곳(건물 안, 차도, 옥상, 빈 들판, 물)에
// 떨어지지 않게, 스폰 자리는 서울 지하철역 출구 앞 보도(subway-stations.json exits, 게임의 역 출구 스폰과 같은 3.2 m 앞)만 쓴다.
// 시민 일과(routines.json) 중 낮 시간(7:30~20:00) 활동 블록이고, 그 블록의 장소가 출구에서 MAXD m 안일 때만 후보가 된다.
// 집에서 쉬는 블록과 20세 미만 시민은 뺀다. 결과는 부팅 때 index.html이 받아 고르므로 작게 유지한다.
// 다시 만들기 (시민, 일과, 역 출구, 청크가 바뀌면): node scripts/build-spawn-pool.mjs --no-audit --out=/tmp/spawn-all.json,
// npm run build 후 미리보기 서버(4173)를 띄우고 node scripts/audit-spawn-spots.cjs /tmp/spawn-all.json, 그다음 node scripts/build-spawn-pool.mjs.
// 검사한 출구가 떨어져 빠진 시민은 다음으로 가까운 출구를 더 검사하면 들어온다: 그 출구들만 담은 json({ exits })을 만들어
//   node scripts/audit-spawn-spots.cjs <json> --append (표에 없는 출구만 검사해 덧붙인다). 2026-12-21에 24곳을 더해 120명에서 125명.
// --check 는 차이만 확인한다.
import fs from 'node:fs';

const MAXD = 1200, H0 = 7.5, H1 = 20;
const R = p => JSON.parse(fs.readFileSync(new URL('../' + p, import.meta.url)));
const cit = R('public/data/npc/seoul-citizens.json').citizens, rt = R('public/data/npc/routines.json');
const st = R('public/data/subway-stations.json').stations;
const OUT = new URL(process.argv.find(a => a.startsWith('--out='))?.slice(6) || '../public/data/npc/spawn-pool.json', import.meta.url);

// audit/spawn-spots.tsv (scripts/audit-spawn-spots.cjs, 브라우저에서 실제 청크로 검사): 보도 위이거나 6 m 안에 보도가 있고,
// 차도와 건물에 걸리지 않은 출구만 쓴다. 검사 파일이 있으면 검사하지 않은 출구는 쓰지 않는다.
const AUD = new URL('../audit/spawn-spots.tsv', import.meta.url), ok = new Map();
if (fs.existsSync(AUD) && !process.argv.includes('--no-audit')) for (const l of fs.readFileSync(AUD, 'utf8').split('\n')) { const c = l.split('\t'); if (c.length > 6) ok.set(c[0] + ',' + c[1], c[6] === '1'); }
// 철길 옆 출구 빼기: 스폰 자리(출구 앞 3.2 m)에서 4 m 안에 그려지는 지상 선로(public/rail, 상태 0, 2)가 있으면 쓰지 않는다
//   (상암 디지털미디어시티 출구가 수색기지 선로 위에 시민을 떨어뜨렸음).
const rail = [];
const RD = new URL('../public/rail/', import.meta.url);
if (fs.existsSync(RD)) for (const f of fs.readdirSync(RD)) for (const L of Object.values(JSON.parse(fs.readFileSync(new URL(f, RD))).t || {})) for (const [, a] of L) {
  let x = 0, z = 0, s = 0;
  for (let i = 0; i < a.length; i += 3) { x += a[i]; z += a[i + 1]; s += a[i + 2]; if ((s & 3) === 0 || (s & 3) === 2) rail.push([x / 10, z / 10]); }
}
const onRail = e => { const h = e[2] * Math.PI / 180, x = (e[1] - 126.978) * 88237.38064104556 - Math.sin(h) * 3.2, z = -(e[0] - 37.5665) * 110950 - Math.cos(h) * 3.2; return rail.some(p => Math.abs(p[0] - x) < 4 && Math.abs(p[1] - z) < 4 && Math.hypot(p[0] - x, p[1] - z) < 4); };
const exits = [];
for (const s of st) for (const e of s.exits || []) {
  if (e[4] === 0) continue; // No street stairs for a building link.
  const x = [+e[0].toFixed(6), +e[1].toFixed(6), +e[2].toFixed(1), s.name];
  if ((!ok.size || ok.get(x[0] + ',' + x[1])) && !onRail(x)) exits.push(x);
}
const dist = (a, b, c, d) => Math.hypot((b - d) * 88200, (a - c) * 111000);
const near = (lat, lon) => { let bi = -1, bd = 1e9; exits.forEach((e, i) => { const d = dist(lat, lon, e[0], e[1]); if (d < bd) { bd = d; bi = i; } }); return [bi, Math.round(bd)]; };

const used = new Map(), c = [];
for (const n of cit) {
  const plan = rt.plans?.[n.uuid];
  if (!plan || n.age < 20) continue;
  const an = { ...n.anchors, home: { ...n.anchors.home, ...(rt.homes?.[n.uuid] || {}) }, hike: rt.hikes?.[n.uuid] }, bl = [];
  for (const [a, b, act, k, , , why] of plan) {
    const s = Math.max(a, H0), e = Math.min(b, H1), p = an[k];
    // 집에서 먹는 끼니(이유 meal_home)는 집에 있는 시간이다. 역 출구에서 시작할 일과가 아니다
    if (e - s < .25 || act === 'home_rest' || why === 'meal_home' || !p) continue;
    const [i, d] = near(p.lat, p.lon);
    if (i < 0 || d > MAXD) continue;
    if (!used.has(i)) used.set(i, used.size);
    bl.push([+s.toFixed(2), +e.toFixed(2), used.get(i), d]);
  }
  if (bl.length) c.push([n.uuid, bl]);
}
const ex = [...used.keys()].sort((a, b) => used.get(a) - used.get(b)).map(i => exits[i]);
const out = { v: 1, note: '랜덤 시민 빙의 스폰: 역 출구 앞 보도 [lat, lon, 출구 방향 deg, 역], 시민 [uuid, [[시작 h, 끝 h, 출구, 거리 m]]]. scripts/build-spawn-pool.mjs', maxD: MAXD, exits: ex, c };
const txt = JSON.stringify(out) + '\n';
if (process.argv.includes('--check')) {
  const cur = fs.existsSync(OUT) ? fs.readFileSync(OUT, 'utf8') : '';
  if (cur !== txt) { console.error('spawn-pool.json is stale: run node scripts/build-spawn-pool.mjs'); process.exit(1); }
  console.log('spawn-pool.json up to date');
} else {
  fs.writeFileSync(OUT, txt);
  console.log(`spawn pool: ${c.length} citizens, ${c.reduce((a, x) => a + x[1].length, 0)} blocks, ${ex.length} exits, ${(txt.length / 1024).toFixed(1)} KB`);
}
