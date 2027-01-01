// 플레이어 성격 추정 모형(public/god/b5.js) 회복 검증: 합성 플레이어로 "모형이 가정한 세계라면 얼마나 맞히는가"를 잰다.
// 실제 사람에 대한 타당도가 아니다 (docs/research/PLAYER-B5.md 한계 참고).
// 생성 모형은 추정 모형과 일부러 다르게 둔다: 문항은 1~5 정수로 반올림, 장면 선택은 효용 + 굼벨 잡음의 이산 선택.
// 실행: node research/player-b5/validate.mjs [N]
import { readFileSync } from 'node:fs';
import { T5, ITEMS, ITEM, FEATS, SJT_R, estimate, sjtObs, nextItem, rng, gauss } from '../../public/god/b5.js';
const J = JSON.parse(readFileSync(new URL('../../public/data/god/vignettes.json', import.meta.url)));
const scenes = []; for (const g of ['open', 'beat']) for (const v of Object.values(J[g])) for (const sc of v) scenes.push(sc.c.map(c => c.b5 || {}));
const N = +process.argv[2] || 2000, r = rng(2026);
let BETA = 1;
const gum = () => -Math.log(-Math.log(r() + 1e-12) + 1e-12);
function player() {
  const th = T5.map(() => gauss(r));
  const items = n => Object.fromEntries(ITEMS.slice(0, n).map((it, i) => { const k = T5.indexOf(it[0]), y = ITEM.lambda * th[k] + Math.sqrt(1 - ITEM.lambda ** 2) * gauss(r), x = Math.max(1, Math.min(5, Math.round(ITEM.center + ITEM.sd * y))); return [i, it[1] > 0 ? x : 6 - x]; }));
  const sjt = n => Array.from({ length: n }, () => { const keys = scenes[Math.floor(r() * scenes.length)], u = keys.map(o => T5.reduce((a, k, i) => a + (o[k] || 0) * th[i], 0) * BETA + gum()); return [keys, u.indexOf(Math.max(...u))]; });
  const log = h => { const o = { hours: h }; for (const f of FEATS) { let z = 0, r2 = 0; for (const [k, c] of Object.entries(f[5])) { z += c * th[T5.indexOf(k)]; r2 += c * c; } z += Math.sqrt(1 - r2) * gauss(r); const v = f[3] + f[4] * z, x = f[2] === 'log' ? Math.expm1(v) : v; o[f[0]] = f[0] === 'powers' || f[0] === 'together' ? x : Math.max(0, x) * h; } return o; };
  const answer = i => { const it = ITEMS[i], k = T5.indexOf(it[0]), y = ITEM.lambda * th[k] + Math.sqrt(1 - ITEM.lambda ** 2) * gauss(r), x = Math.max(1, Math.min(5, Math.round(ITEM.center + ITEM.sd * y))); return it[1] > 0 ? x : 6 - x; };
  return { th, items, sjt, log, answer };
}
const corr = (a, b) => { const n = a.length, ma = a.reduce((x, y) => x + y) / n, mb = b.reduce((x, y) => x + y) / n; let c = 0, va = 0, vb = 0; for (let i = 0; i < n; i++) { c += (a[i] - ma) * (b[i] - mb); va += (a[i] - ma) ** 2; vb += (b[i] - mb) ** 2; } return c / Math.sqrt(va * vb); };
// 장면 선택 효용 계수 BETA를 문헌 가정(장면 하나의 표준화 점수와 특성의 상관 = SJT_R)에 맞춘다
function itemValidity(beta) {
  const xs = [], ys = [];
  for (let i = 0; i < 20000; i++) {
    const th = T5.map(() => gauss(r)), keys = scenes[Math.floor(r() * scenes.length)], u = keys.map(o => T5.reduce((a, k, j) => a + (o[k] || 0) * th[j], 0) * beta + gum());
    for (const [k, y] of sjtObs(keys, u.indexOf(Math.max(...u)))) { xs.push(th[T5.indexOf(k)]); ys.push(y); }
  }
  return corr(xs, ys);
}
{ let lo = 0.01, hi = 3; for (let i = 0; i < 18; i++) { const m = (lo + hi) / 2; if (itemValidity(m) < SJT_R) lo = m; else hi = m; } BETA = (lo + hi) / 2; }
// 적응형 문항(CAT): 장면과 기록으로 이미 확실한 특성은 묻지 않고, 정보 이득이 큰 문항부터 묻는다
let askedSum = 0, askedN = 0;
const cat = base => p => { const ev = base(p), it = {}; for (;;) { const i = nextItem(estimate({ ...ev, items: it }), it); if (i < 0) break; it[i] = p.answer(i); } askedSum += Object.keys(it).length; askedN++; return { ...ev, items: it }; };
const SC = [
  ['장면 10번', p => ({ sjt: p.sjt(10) })],
  ['장면 30번', p => ({ sjt: p.sjt(30) })],
  ['플레이 기록 2시간', p => ({ log: p.log(2) })],
  ['장면 30번 + 기록 2시간', p => ({ sjt: p.sjt(30), log: p.log(2) })],
  ['문항 20개', p => ({ items: p.items(20) })],
  ['문항 20개 + 장면 30번 + 기록 2시간', p => ({ items: p.items(20), sjt: p.sjt(30), log: p.log(2) })],
  ['정밀 검사 문항 50개', p => ({ items: p.items(50) })],
  ['문항 50개 + 장면 30번 + 기록 2시간', p => ({ items: p.items(50), sjt: p.sjt(30), log: p.log(2) })],
  ['적응형 문항만', cat(() => ({}))],
  ['장면 30번 + 기록 2시간 + 적응형 문항', cat(p => ({ sjt: p.sjt(30), log: p.log(2) }))],
];
const rows = [];
for (let [name, mk] of SC) {
  const T = T5.map(() => []), M = T5.map(() => []); let cov = 0, sdS = 0;
  for (let i = 0; i < N; i++) {
    const p = player(), e = estimate(mk(p));
    T5.forEach((_, k) => { T[k].push(p.th[k]); M[k].push(e.mu[k]); const z = (p.th[k] - e.mu[k]) / e.sd[k]; if (Math.abs(z) < 1.2816) cov++; sdS += e.sd[k]; });
  }
  const rs = T5.map((_, k) => corr(T[k], M[k]));
  if (askedN) { name += ` (평균 ${(askedSum / askedN).toFixed(1)}문항)`; askedSum = askedN = 0; }
  rows.push([name, ...rs.map(x => (Number.isFinite(x) ? x.toFixed(2) : '정보 없음')), (cov / N / 5 * 100).toFixed(0) + '%', (sdS / N / 5).toFixed(2)]);
}
console.log('| 증거 | ' + T5.join(' | ') + ' | 80% 구간 적중 | 평균 사후 SD |');
console.log('|---|' + T5.map(() => '---:').join('|') + '|---:|---:|');
for (const r of rows) console.log('| ' + r.join(' | ') + ' |');
console.log(`\n합성 플레이어 ${N}명, 장면 선택 효용 계수 ${BETA.toFixed(3)} (장면 하나의 타당도 ${SJT_R}에 맞춤), 시드 2026.`);
