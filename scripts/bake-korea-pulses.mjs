#!/usr/bin/env node
// 서울 밖 대도시 맥박(city pulse) 굽기: public/npc/region-pop.js의 지역 합성 인구(실제 건물 수용력, cp 타일)를
// 도시 중심 24 km 창에서 돌려 서울 pulse.json과 같은 모양의 요약을 만든다. 뉴스 층(public/news/news.js)이
// public/data/news/korea.json pulses 목록으로 읽어 그 도시 출퇴근 정체를 시뮬레이션에서 만든다.
//   node scripts/bake-korea-pulses.mjs          -> public/data/news/pulse-<id>.json, korea.json pulses 갱신
//   node scripts/bake-korea-pulses.mjs --check  -> 다시 구워 같은지만 본다 (결정적)
// 담는 것: 시군구(도시 구)별 시간대 체류 인구(평일, 주말, 천 명), 평일 구 간 통근 상위 40쌍(하루 사람 수), 출발 시각 분포.
// 관측 생활인구가 없어 ow, oe는 비워 둔다. 모두 추정치(est: true).
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';
import { buildKR, decodeKCap, regionPopulation } from '../public/npc/region-pop.js';
import { decodeCapacity, stateAt, ACT, ROLE, NO_CHUNK } from '../public/npc/citizen-sim.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const rj = p => JSON.parse(fs.readFileSync(path.join(ROOT, p), 'utf8'));
const check = process.argv.includes('--check');
// id, 출력 파일, 도시 중심(korea.json cities와 같은 지점), 시도(뉴스 sd)
export const CITIES = [
  ['busan', 'news/pulse-busan.json', 35.1577, 129.0596, '부산'],
  ['daegu', 'news/pulse-daegu.json', 35.8657, 128.5935, '대구'],
  ['incheon', 'news/pulse-incheon.json', 37.4563, 126.7052, '인천'],
  ['gwangju', 'news/pulse-gwangju.json', 35.1531, 126.8516, '광주'],
  ['daejeon', 'news/pulse-daejeon.json', 36.3512, 127.3848, '대전'],
  ['ulsan', 'news/pulse-ulsan.json', 35.5383, 129.3383, '울산'],
  ['suwon', 'news/pulse-suwon.json', 37.2636, 127.0286, '경기'],
  ['changwon', 'news/pulse-changwon.json', 35.2213, 128.6811, '경남'],
];
const AGENTS = 30000, RW = 48, WD = [10, 11, 12], WE = [13, 14];

export function bakePulses() {
  const O = rj('public/chunks/manifest.json').origin, toLL = (x, z) => [O.lat - z / O.kz, O.lon + x / O.kx], toXZ = (la, lo) => [(lo - O.lon) * O.kx, -(la - O.lat) * O.kz];
  const idx = rj('public/data/npc/korea-capacity.json'), KR = buildKR(rj('public/data/gov/korea-gov.json'), rj('public/data/economy/national.json'), rj('public/data/korea-demography.json'), idx);
  const sb = fs.readFileSync(path.join(ROOT, 'public/data/citizens/capacity.bin')), sc = decodeCapacity(sb.buffer.slice(sb.byteOffset, sb.byteOffset + sb.byteLength)), seoul = new Set();
  for (let i = 0; i < sc.n; i++) seoul.add(sc.tx[i] + ',' + sc.tz[i]);
  const tc = new Map(), tile = k => { if (!tc.has(k)) { const f = path.join(ROOT, 'public/korea/cp_' + k + '.bin'); tc.set(k, fs.existsSync(f) ? (b => decodeKCap(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)))(zlib.inflateRawSync(fs.readFileSync(f))) : new Map()); } return tc.get(k); };
  const out = new Map(), seg = new Float32Array(70), st = [0, 0, 0, 0], r5 = v => Math.round(v * 1e5) / 1e5, k1 = v => Math.round(v / 100) / 10;
  for (const [id, file, la, lo, sd] of CITIES) {
    const [x, z] = toXZ(la, lo), cx = Math.floor(x / 500), cz = Math.floor(z / 500);
    const P = regionPopulation(KR, cx, cz, { RW, toLL, skip: (a, b) => seoul.has(a + ',' + b), tile, count: AGENTS, seed: 2026 });
    const R = P.region, ppa = P.realPerAgent, zone = c => R.unitOf[c];
    // 구역 = 창 안 시군구 가운데 거주자가 있는 곳
    const Zn = R.near.length, res = new Float64Array(Zn), zx = new Float64Array(Zn), zz = new Float64Array(Zn), zw = new Float64Array(Zn);
    for (let c = 0; c < P.cap.n; c++) { const u = zone(c); if (u < 0) continue; const w = P.cap.res[c] + P.cap.jobs[c]; res[u] += P.cap.res[c]; zw[u] += w; zx[u] += (P.cap.tx[c] + 0.5) * 500 * w; zz[u] += (P.cap.tz[c] + 0.5) * 500 * w; }
    const keep = [...res.keys()].filter(u => res[u] > 0).sort((a, b) => res[b] - res[a]).slice(0, 25), zi = new Int16Array(Zn).fill(-1); keep.forEach((u, i) => { zi[u] = i; });
    const G = keep.length, wd = Array.from({ length: G }, () => new Float64Array(24)), we = Array.from({ length: G }, () => new Float64Array(24)), dep = new Float64Array(24), od = new Float64Array(G * G);
    const whereAt = (i, day, w, h) => { stateAt(P, i, day, w, h, seg, st); return st[0] === ACT.HOME ? P.home[i] : st[0] === ACT.TRANSIT ? (st[3] < 0.5 ? st[1] : st[2]) : st[1]; };
    for (let i = 0; i < P.N; i++) {
      for (const [days, w, acc] of [[WD, false, wd], [WE, true, we]]) for (const day of days) for (let h = 0; h < 24; h++) { const g = zi[zone(whereAt(i, day, w, h + 0.5))]; if (g >= 0) acc[g][h] += ppa / days.length; }
      let prev = -1; for (let t = 0; t < 48; t++) { const a = stateAt(P, i, WD[0], false, t / 2 + 0.25, seg, st)[0]; if (a === ACT.TRANSIT && prev !== ACT.TRANSIT) dep[t >> 1]++; prev = a; }
      const a = zi[zone(P.home[i])], b = P.work[i] !== NO_CHUNK ? zi[zone(P.work[i])] : -1;
      if (a >= 0 && b >= 0 && a !== b && P.role[i] !== ROLE.SHOPKEEPER) od[a * G + b] += ppa;
    }
    const pairs = []; for (let a = 0; a < G; a++) for (let b = 0; b < G; b++) if (od[a * G + b] > 0) pairs.push([a, b, Math.round(od[a * G + b])]);
    pairs.sort((p, q) => q[2] - p[2] || p[0] - q[0] || p[1] - q[1]);
    const dm = Math.max(...dep) || 1;
    const gus = keep.map((u, g) => { const U = R.near[u], [gla, glo] = zw[u] ? toLL(zx[u] / zw[u], zz[u] / zw[u]) : [U.lat, U.lon];
      return { n: U.name, c: U.prov + ' ' + U.name, la: r5(gla), lo: r5(glo), wd: Array.from(wd[g], k1), we: Array.from(we[g], k1), ow: null, oe: null }; });
    const pulse = {
      id, sd, source: `public/npc/region-pop.js (real building capacity public/korea/cp_*.bin, ${RW / 2} km window around ${R.label}), ${AGENTS} agents, weekdays ${WD.length}, weekend days ${WE.length}, seed 2026; no observed living population outside Seoul`,
      est: true, agents: AGENTS, personsPerAgent: Math.round(ppa * 10) / 10, unit: '1000 persons', fit: null,
      dep: Array.from(dep, v => Math.round(v / dm * 1000) / 1000), od: pairs.slice(0, 40), gus,
    };
    out.set(file, Buffer.from(JSON.stringify(pulse) + '\n'));
  }
  // Avoid rewriting unrelated market coordinates or attribution in the shared news file.
  const raw = fs.readFileSync(path.join(ROOT, 'public/data/news/korea.json'));
  const news = JSON.parse(raw), pulses = CITIES.map(c => c[0]);
  if (JSON.stringify(news.pulses) === JSON.stringify(pulses)) {
    out.set('news/korea.json', raw);
  } else {
    news.pulses = pulses;
    out.set('news/korea.json', Buffer.from(JSON.stringify(news, null, raw.includes('\n  ') ? 2 : 0) + '\n'));
  }
  return out;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const t0 = Date.now(), out = bakePulses();
  let bad = 0;
  for (const [p, b] of out) { const f = path.join(ROOT, 'public/data', p); if (check) { if (!fs.existsSync(f) || !fs.readFileSync(f).equals(b)) bad++; } else fs.writeFileSync(f, b); }
  if (check) { console.log(bad ? `[FAIL] ${bad} pulse files differ` : `[PASS] korea pulses reproduce (${out.size} files)`); process.exit(bad ? 1 : 0); }
  for (const [p, b] of out) if (p.includes('pulse-')) { const q = JSON.parse(b); console.log(p, q.gus.length, 'zones, top', q.od.slice(0, 2).map(([a, c, v]) => `${q.gus[a].n}->${q.gus[c].n} ${v}`).join(', '), 'dep peak', q.dep.indexOf(1)); }
  console.log(`done (${Date.now() - t0} ms)`);
}
