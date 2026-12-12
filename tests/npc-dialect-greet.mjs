// 지방 말씨 인사 되살림(public/npc/npc.js): 시민이 플레이어를 알아보는 길 인사(10266f944)와 시민끼리 인사(1473e9f05)가 들어오며
// 혼잣말 줄에 군중 조건(!cr)이 붙어 npc-dialect 가 고정한 줄이 바뀜. 군중 침묵은 말풍선 고르기(bt)로 옮기고, 새 인사 길에도 그 지방 말씨를 넣음.
// npc.js 의 실제 greetFor 와 시민끼리 인사 줄을 잘라 돌려 봄: 부산 어른은 말씨 인사가 나오고, 아이, 비, 서울(말씨 없음)은 나오지 않음
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DIALECTS, dialectFor } from '../public/npc/dialect.js';

const rd = p => readFileSync(new URL('../' + p, import.meta.url), 'utf8');
const npc = rd('public/npc/npc.js'), T = JSON.parse(rd('public/data/npc/templates.json')), rc = T.ui.rc;

// 1. 군중 시민: 인사(a.gm) 말고는 말풍선 없음(예전 if (!cr) 블록과 같음), 혼잣말 줄은 npc-dialect 가 고정한 모양 그대로
const lines = npc.split('\n');
const amb = lines.find(l => l.includes('const amb = ')), bt = lines.find(l => l.includes('const bt = '));
assert.ok(amb.startsWith('        const amb = !quietMode && '), 'ambient line as pinned by npc-dialect');
assert.ok(bt.endsWith(": cr ? '' : amb);"), 'crowd citizens still have no ambient bubble');
assert.ok(npc.includes('if (!cr || a.gm > simT) {'), 'crowd citizens show their greeting bubble');

// 2. 길 인사(greetFor): 실제 코드를 잘라 돌림
const i = npc.indexOf('  const greetFor = '), j = npc.indexOf('\n  };\n', i) + 5;
assert.ok(i > 0 && j > i);
const mk = (curDia, simT) => new Function('ui', 'curDia', 'simT', 'fmtTpl', 'isKid', npc.slice(i, j) + '\nreturn greetFor;')(
  { rc }, curDia, simT, (t, v) => t.replace(/\{(\d+)\}/g, (_, k) => v[k] ?? ''), n => !!n.kid);
const busan = dialectFor('부산'), koOf = d => new Set(d.lines.map(l => l[0]));
assert.equal(busan, DIALECTS.gs);
const run = (dia, npcOf, rain) => {
  const out = [];
  for (let t = 0; t < 40; t++) for (let hs = 0; hs < 64; hs++) out.push(mk(dia, t)({ hs0: hs * 37, npc: npcOf(hs) }, .2, null, 13, rain));
  return out;
};
const adult = () => ({ age: 40 }), kid = () => ({ age: 9, kid: 1 });
const bAd = run(busan, adult, false), gs = koOf(busan);
const nD = bAd.filter(l => gs.has(l)).length;
assert.ok(nD > bAd.length * .3 && nD < bAd.length * .7, `Busan adult greetings: about half in dialect (${nD}/${bAd.length})`);
assert.ok(bAd.some(l => !gs.has(l)), 'standard greetings still appear');
const allD = new Set(Object.values(DIALECTS).flatMap(d => d.lines.map(l => l[0])));
assert.ok(!run(busan, kid, false).some(l => allD.has(l)), 'children keep the kid greeting');
assert.ok(!run(busan, adult, true).some(l => allD.has(l)), 'rain greeting comes first, as for the ambient bubble');
assert.ok(!run(null, adult, false).some(l => allD.has(l)), 'Seoul (no dialect) unchanged');
// 광주(전라), 대전(충청)도 그 지방 말씨
for (const sd of ['광주', '대전']) { const d = dialectFor(sd), o = run(d, adult, false); assert.ok(o.some(l => koOf(d).has(l)), sd); }
// 지난 대화 한 마디 인사는 그대로 먼저
const cb = mk(busan, 0)({ hs0: 3, npc: adult() }, .5, [{ r: 1, t: '국밥 맛있죠' }], 13, false);
assert.ok(cb.includes('국밥 맛있죠'), cb);

// 3. 시민끼리 인사: 지방 도시 어른끼리는 두 번에 한 번 말씨, 아이끼리는 아이 인사
const pl = lines.find(l => l.includes("const L = ui.rc?.[g1 < 13 && g2 < 13 ? 'pk' : 'p']"));
const pair = new Function('ui', 'curDia', 'g1', 'g2', 'ph', 'a', 'b', 'simT', pl + '\nif (L) { sp.gm = simT + 2.4; sp.gl = dl || L[ph % L.length]; }\nreturn sp.gl;');
assert.ok(npc.includes('if (L) { sp.gm = simT + 2.4; sp.gl = dl || L[ph % L.length]; }'));
const pg = (dia, g1, g2) => Array.from({ length: 100 }, (_, ph) => pair({ rc }, dia, g1, g2, ph, { hs0: 1 }, { hs0: 2 }, 0));
assert.equal(pg(busan, 40, 70).filter(l => gs.has(l)).length, 50);
assert.ok(!pg(busan, 9, 10).some(l => allD.has(l)) && pg(busan, 9, 10).every(l => rc.pk.includes(l)));
assert.ok(pg(null, 40, 70).every(l => rc.p.includes(l)), 'Seoul pairs unchanged');

// 4. 영어 화면: 말씨 줄은 이미 풀이가 있음
const en = JSON.parse(rd('public/i18n/en.json'));
for (const l of allD) assert.ok(en[l], 'English gloss for ' + l);
assert.ok(!/[\u00b7\u2013\u2014]/.test(npc));

console.log(`[PASS] npc dialect greetings: crowd stays silent except greetings (moved from the pinned ambient line to the bubble pick); in Busan about half of adult street greetings (${nD}/${bAd.length}) and half of adult citizen-to-citizen greetings use the local dialect line; kids, rain and Seoul keep the standard lines; Gwangju and Daejeon get theirs; English glosses exist`);
