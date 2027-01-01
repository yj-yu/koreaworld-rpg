// 65세 이상 취업자 직업 (public/npc/ko-personas.js oldWeights, OLD_JOBS): 2023 노인실태조사 일하는 노인 직종
//   (단순 노무 33.0, 농림어업 20.3, 서비스 14.4, 판매 12.5 %)을 따르고, 농림어업은 시도 농업 비를 곱한다(서울 적고 전남 많음)
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { sampleKoPersona, oldWeights, OLD_JOBS } from '../public/npc/ko-personas.js';
const T = JSON.parse(fs.readFileSync('public/data/npc/ko-personas-tables.json', 'utf8'));
const w = oldWeights(T.kscoSido[0][0], T.ksco);
assert.ok(Math.abs(w.reduce((a, b) => a + b, 0) - 1) < 1e-9, '합 1');
for (const [k, v] of Object.entries(OLD_JOBS)) assert.ok(Math.abs(w[T.ksco.indexOf(k)] - v / 100) < 1e-9, k);
const mix = (sido, a0) => { const c = {}; let n = 0;
  for (let i = 0; i < 30000; i++) { const p = sampleKoPersona(T, { sido, sex: i & 1, age: a0 + i % 10, seed: i * 104729 + 7, employed: true }); c[p.ksco] = (c[p.ksco] || 0) + 1; n++; }
  for (const k in c) c[k] /= n; return c; };
const W = { 서울: 5181, 경기: 7849, 전남: 1008, 경북: 1485, 충남: 1311 };
const old = {}; for (const s of Object.keys(W)) old[s] = mix(s, 66);
console.log('[info] 65+', Object.entries(old).map(([s, c]) => s + ' 단순노무 ' + (c['단순노무'] * 100).toFixed(0) + ' 농림어업 ' + (c['농림어업'] * 100).toFixed(0)).join(', '));
assert.ok(old['서울']['단순노무'] > .3 && old['서울']['농림어업'] < .08, '서울 노인은 단순 노무가 많고 농사는 적음');
assert.ok(old['전남']['농림어업'] > .45 && old['경북']['농림어업'] > .45, '전남, 경북 일하는 노인 절반 넘게 농사(상한 .6)');
const young = mix('서울', 35);
assert.ok(young['단순노무'] < .2 && young['전문가'] > old['서울']['전문가'] * 2, '젊은 층은 원본 표 그대로');
console.log('[PASS] old-jobs');
