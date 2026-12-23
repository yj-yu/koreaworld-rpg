#!/usr/bin/env node
// 시작 화면 '누구에게 깃들까' 고르기 표 (public/data/npc/who-pick.json).
// spawn-pool.json(scripts/build-spawn-pool.mjs)의 후보 시민마다 일과 블록별 활동과 마음 모형 입력(public/npc/psyche.js fromNpc와 같은 값)을 담는다.
// 이름, 나이, 직업, 동네는 게임이 어차피 받는 seoul-citizens.json에서 읽는다. 오늘 기분은 브라우저에서 psyche.js로 계산한다.
// 시작 화면의 고르기 모듈(public/npc/who-pick.js)이 풀을 받은 뒤 따로 받으므로 첫 부팅 경로는 그대로다.
// 다시 만들기 (spawn-pool, 시민, 일과가 바뀌면): node scripts/build-who-pick.mjs, --check 는 차이만 확인
import fs from 'node:fs';
import { fromNpc } from '../public/npc/psyche.js';

const R = p => JSON.parse(fs.readFileSync(new URL('../' + p, import.meta.url)));
const pool = R('public/data/npc/spawn-pool.json'), cit = R('public/data/npc/seoul-citizens.json').citizens, rt = R('public/data/npc/routines.json');
const by = new Map(cit.map(c => [c.uuid, c])), ACT = [];
const ai = a => { let i = ACT.indexOf(a); if (i < 0) i = ACT.push(a) - 1; return i; };
const c = [];
for (const [u, bl] of pool.c) {
  const n = by.get(u), plan = rt.plans?.[u];
  if (!n || !plan) continue;
  const job = rt.jobs?.[u]; // 어르신 일자리로 구운 사람은 카드에도 그 직업을 쓴다
  const d = fromNpc({ ...n, ...(job ? { occupation: job } : {}), plan, rel: rt.rel?.[u] || [] });
  // 풀 블록과 겹치는 활동을 쓴다. 교대 근무자에게는 20시부터 15분도 포함될 수 있다.
  const acts = bl.map(([s, e]) => ai((plan.find(r => r[0] < e && r[1] > s && r[2] !== 'home_rest') || plan.find(r => r[0] < e && r[1] > s))[2]));
  c.push([u, acts, [d.fz, d.emp ? 1 : 0, Math.round(d.inc), +d.workH.toFixed(2), +d.commH.toFixed(2), d.ties], ...(job ? [job] : [])]);
}
const out = { v: 1, note: '시작 화면 시민 고르기: [uuid, 풀 블록별 활동 번호, 마음 모형 입력 [가구원, 일함, 가구소득 만원, 주 근로시간, 통근시간, 아는 사람]]. scripts/build-who-pick.mjs', act: ACT, c };
const txt = JSON.stringify(out) + '\n', OUT = new URL('../public/data/npc/who-pick.json', import.meta.url);
if (process.argv.includes('--check')) {
  if ((fs.existsSync(OUT) ? fs.readFileSync(OUT, 'utf8') : '') !== txt) { console.error('who-pick.json is stale: run node scripts/build-who-pick.mjs'); process.exit(1); }
  console.log('who-pick.json up to date');
} else { fs.writeFileSync(OUT, txt); console.log(`who-pick: ${c.length} citizens, ${ACT.length} acts, ${(txt.length / 1024).toFixed(1)} KB`); }
