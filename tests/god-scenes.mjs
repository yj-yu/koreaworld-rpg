// 깃든 하루 장면과 소원 (public/data/god/vignettes.json, wishes.json): 시계와 달력에 맞는 장면이 늘 있고, 글이 규칙을 지키는지 본다.
// 1. 마음 상태마다 평일과 쉬는 날의 24시간 어느 때나 고를 첫 장면과 소원이 하나 이상 있다 (h, wd 규칙은 vignette.js, wish.js와 같다)
// 2. 선택지마다 성격 5요인 열쇠(b5)가 있고, 생활 활동(fx.act)은 life.json에 있는 것, 소원 활동(fx)은 가게 메뉴나 시민 대화에 있는 것
// 3. 자리표시는 vars()가 채우는 것만 쓰고, 장면 안 선택지는 1~3개 (1, 2, 3 키)
import assert from 'node:assert/strict';
import fs from 'node:fs';

const J = p => JSON.parse(fs.readFileSync(p, 'utf8'));
const V = J('public/data/god/vignettes.json'), W = J('public/data/god/wishes.json'), LIFE = J('public/data/life.json'), CI = J('public/data/city-interact.json');
const acts = new Set(Object.keys(LIFE.acts)), shopFx = new Set(Object.values(CI.menu).flat().map(r => r[2])).add('talk').add('jeong');
const VARS = new Set(['n', 'a', 'o', 'g', 'h', 'w', 'l', 'f', 'c', 'nb', 'nx', 'tr']);
const SITS = ['lonely', 'relief', 'st_work', 'st_money', 'st_family', 'st_health', 'st_study', 'busy', 'good', 'low', 'fine', 'ok'];
const fits = (s, hr, rest) => s.mo == null && (s.wd == null || s.wd === +!rest) && (!s.h || (s.h[0] <= s.h[1] ? hr >= s.h[0] && hr < s.h[1] : hr >= s.h[0] || hr < s.h[1]));
const vars = t => [...String(t).matchAll(/\{(\w+)\}/g)].map(m => m[1]);

for (const sit of SITS) for (const rest of [false, true]) for (let hr = 0; hr < 24; hr++) {
  const open = V.open[sit] || V.open[sit === 'relief' ? 'fine' : 'ok'];
  assert.ok(open.some(s => fits(s, hr, rest)), `첫 장면 없음: ${sit} ${rest ? '쉬는 날' : '평일'} ${hr}시`);
  const ws = W.w[sit] || W.w[sit === 'relief' ? 'fine' : 'ok'];
  assert.ok(ws.some(s => fits(s, hr, rest)), `소원 없음: ${sit} ${rest ? '쉬는 날' : '평일'} ${hr}시`);
}
let nc = 0;
for (const [k, arr] of [...Object.entries(V.open), ...Object.entries(V.beat)]) for (const s of arr) {
  assert.ok(s.c.length >= 1 && s.c.length <= 3, `${k}: 선택지 ${s.c.length}개`);
  if (s.h) assert.ok(s.h.length === 2 && s.h.every(x => x >= 0 && x <= 24), `${k}: h ${s.h}`);
  for (const v of vars(s.t)) assert.ok(VARS.has(v), `${k}: 모르는 자리표시 {${v}}`);
  for (const c of s.c) {
    nc++;
    assert.ok(c.b5 && Object.keys(c.b5).length, `${k}: b5 없음 (${c.l})`);
    assert.ok(c.l && c.r && c.e, `${k}: l, r, e가 다 있어야 함 (${c.l})`);
    if (c.fx?.act) assert.ok(acts.has(c.fx.act), `${k}: 모르는 생활 활동 ${c.fx.act}`);
    for (const t of [c.l, c.r, c.e, c.f]) for (const v of vars(t || '')) assert.ok(VARS.has(v), `${k}: 모르는 자리표시 {${v}}`);
  }
}
for (const [k, arr] of Object.entries(W.w)) for (const w of arr) {
  assert.ok(['meet', 'stay', 'act', 'earn'].includes(w.k), `${k}: 소원 종류 ${w.k}`);
  if (w.k === 'act') for (const f of w.fx) assert.ok(shopFx.has(f), `${k}: 이룰 곳 없는 활동 ${f} (${w.t})`);
  if (w.k === 'meet' || w.k === 'stay') assert.ok(['f', 'c', 'nb', 'h', 'l', 'w'].includes(w.to), `${k}: to ${w.to}`);
}
for (const s of W.sm) if (s.k === 'act') for (const f of s.fx) assert.ok(shopFx.has(f), `작은 소원 ${s.id}: ${f}`);
console.log(`[PASS] god scenes: ${SITS.length} states x 24 h x workday/rest day all have a scene and a wish; ${nc} choices keyed; activities exist`);
