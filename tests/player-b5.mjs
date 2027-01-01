// 플레이어 성격 추정 모형(public/god/b5.js) 시험: 닫힌 해와 일치, 장면 열쇠 형식, 합성 플레이어 회복과 구간 보정.
import { fileURLToPath } from 'node:url';
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { estimate, ITEMS, ITEM, predict, T5, profiles } from '../public/god/b5.js';
let fail = 0; const ok = (c, m) => { if (!c) { fail++; console.error('FAIL', m); } };
const P = JSON.parse(readFileSync(new URL('../public/data/npc/psyche.json', import.meta.url)));
// 1) 증거가 없으면 사전분포 그대로
const e0 = estimate({}, P.b5); ok(e0.pct.every(p => Math.abs(p - 50) < 1e-6) && e0.sd.every(s => Math.abs(s - 1) < 1e-9), 'prior');
// 2) 문항 하나: 사후평균 lambda*y, 사후분산 1 - lambda^2 (닫힌 해)
const e1 = estimate({ items: { 0: 5 } }), y = (5 - ITEM.center) / ITEM.sd, L = ITEM.lambda;
ok(Math.abs(e1.mu[2] - L * y) < 1e-9 && Math.abs(e1.sd[2] ** 2 - (1 - L * L)) < 1e-9, 'closed form single item');
ok(Math.abs(e1.mu[0]) < 1e-12, 'other traits untouched');
// 3) 역채점 문항: 1점은 정채점 5점과 같은 증거
const e2 = estimate({ items: { 5: 1 } }); ok(Math.abs(e2.mu[2] - e1.mu[2]) < 1e-9, 'reverse keyed');
ok(ITEMS.length === 50 && T5.every(k => ITEMS.slice(0, 20).filter(i => i[0] === k).length === 4 && ITEMS.filter(i => i[0] === k).length === 10), 'mini-ipip 4 and ipip-50 10 items per trait');
// 4) 모든 장면 선택지에 b5 열쇠
const J = JSON.parse(readFileSync(new URL('../public/data/god/vignettes.json', import.meta.url)));
for (const g of ['open', 'beat']) for (const [k, v] of Object.entries(J[g])) for (const sc of v) ok(sc.c.every(c => c.b5 && Object.keys(c.b5).every(t => T5.includes(t))), `b5 keys ${g}.${k}`);
// 4-1) 실제로 일어난 일의 선택 (public/god/moments.js): 열쇠 형식, 기록 자리, 같은 일이 되풀이되면 증거가 덜 는다
{ const { MOMENTS, momentKeys, recent } = await import('../public/god/moments.js');
  for (const [k, [t, c]] of Object.entries(MOMENTS)) ok(t && c.length >= 2 && c.every(([w, b]) => w && Object.entries(b).every(([x, v]) => T5.includes(x) && Math.abs(v) <= 1)) && momentKeys('ev.' + k).length === c.length, 'moment ' + k);
  ok(momentKeys('open.ok.0') === null && momentKeys('ev.none') === null, 'other scenes are not moments');
  ok(recent([['ev.seat', 0], ['open.ok.0', 1], ['ev.child', 2], ['ev.seat', 9]], 5).map(x => x[1]).join() === '그냥 갔다,자리를 양보했다', 'recent moments, newest first');
  const seat = momentKeys('ev.seat'), A = T5.indexOf('A'), est = l => estimate({ sjt: l }), one = est([[seat, 0, 'ev.seat']]), same = est(Array(6).fill([seat, 0, 'ev.seat'])), six = est([...Array(6)].map((_, i) => [seat, 0, 'x' + i]));
  ok(one.mu[A] > 0 && est([[seat, 1, 'ev.seat']]).mu[A] < 0, 'giving up a seat raises agreeableness, looking away lowers it');
  ok(same.mu[A] > one.mu[A] && same.sd[A] < one.sd[A] && same.sd[A] > six.sd[A], 'the same situation six times weighs less than six situations'); }
// 5) 예측: 같은 조건 평균과 비교 가능, 외향 높으면 외로움 확률이 낮다
const pr0 = predict(P, e0, { band: 1 }), pr1 = predict(P, e1, { band: 1 });
ok(Math.abs(pr0.ls.m - pr0.ls.base) < 0.15, 'prior prediction ~ population');
ok(pr1.lonely.m < pr0.lonely.m && pr1.ls.m > pr0.ls.m, 'E up -> lonely down, ls up');
// 6) 합성 플레이어 회복과 80% 구간 적중 (research/player-b5/validate.mjs)
const out = execFileSync(process.execPath, [fileURLToPath(new URL('../research/player-b5/validate.mjs', import.meta.url)), '400'], { encoding: 'utf8' });
const row = name => out.split('\n').find(l => l.startsWith('| ' + name + ' |'))?.split('|').map(s => s.trim()).filter(Boolean);
const items = row('문항 20개'); ok(items && items.slice(1, 6).every(v => +v > 0.7), 'items recovery > .7');
for (const l of out.split('\n').filter(l => /^\| [^|-]/.test(l) && !l.startsWith('| 증거'))) { const cov = parseFloat(l.split('|').at(-3)); ok(cov >= 70 && cov <= 90, 'coverage ' + l); }
// 여러 평가: 외향 문항에 강하게 답하면 E, 내향이면 I. 증거가 없으면 반반이고 흥미 유형은 여섯 글자 모두
{ const ix = ITEMS.map((it, i) => [it, i]).filter(([it]) => it[0] === 'E');
  const hi = profiles(estimate({ items: Object.fromEntries(ix.map(([it, i]) => [i, it[1] > 0 ? 5 : 1])) }, null)), lo = profiles(estimate({ items: Object.fromEntries(ix.map(([it, i]) => [i, it[1] > 0 ? 1 : 5])) }, null)), z = profiles(estimate({}, null));
  ok(hi.type[0] === 'E' && hi.p[0] > 0.8 && lo.type[0] === 'I' && lo.p[0] < 0.2, 'type4 E/I follows extraversion items');
  ok(Math.abs(z.p[0] - 0.5) < 1e-6 && z.riasec.length === 6 && z.code.length === 3, 'profiles neutral without evidence');
  ok(hi.riasec[0][0] === 'E' || hi.riasec[0][0] === 'S', 'extraverted interest code starts with E or S'); }
if (fail) { console.error(`player-b5: ${fail} failed`); process.exit(1); }
console.log('[PASS] player-b5 estimator, keys, prediction, synthetic recovery and 80% interval calibration');
