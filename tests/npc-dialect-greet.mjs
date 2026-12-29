// 지방 말씨 인사 되살림(public/npc/npc.js): 시민이 플레이어를 알아보는 길 인사(10266f944)와 시민끼리 인사(1473e9f05)가 들어오며
// 혼잣말 줄에 군중 조건(!cr)이 붙어 npc-dialect 가 고정한 줄이 바뀜. 군중 침묵은 말풍선 고르기(bt)로 옮기고, 새 인사 길에도 그 지방 말씨를 넣음.
// npc.js 의 실제 greetFor 와 시민끼리 인사 줄을 잘라 돌려 봄: 부산 어른은 말씨 인사가 나오고, 아이, 비, 서울(말씨 없음)은 나오지 않음
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DIALECTS, dialectFor } from '../public/npc/dialect.js';

const rd = p => readFileSync(new URL('../' + p, import.meta.url), 'utf8');
const npc = rd('public/npc/npc.js'), T = JSON.parse(rd('public/data/npc/templates.json')), rc = T.ui.rc;

// 1. 군중 시민의 혼잣말은 숨기고 인사, 재회, 표본 시민의 대화를 표시한다.
const lines = npc.split('\n');
const amb = lines.find(l => l.includes('const amb = ')), bt = lines.find(l => l.includes('const bt = '));
assert.ok(amb.startsWith('        const amb = !quietMode && '), 'ambient line as pinned by npc-dialect');
assert.ok(bt.endsWith(": cr ? '' : amb);"), 'crowd citizens still have no ambient bubble');
// Exercise the actual guard, including the other reasons to show a line.
const guard = lines.slice(0,lines.indexOf(amb)).findLast(line => line.trimStart().startsWith('if (!cr ||'));
assert.ok(guard, 'missing crowd bubble guard');
const visible = new Function('cr','welcome','a','simT','nc',guard + ' return true; } return false;');
assert.equal(visible(true,null,{gm:11},10,false),true,'a greeting is visible');
assert.equal(visible(true,null,{gm:10},10,false),false,'expired greetings stay silent');
assert.equal(visible(true,null,{},10,false),false,'no crowd monologue');
assert.equal(visible(true,{}, {},10,false),true,'a returning guide can greet the player');
assert.equal(visible(true,null,{npc:{npc_id:31}},10,true),true,'a census speaker can reply');
assert.equal(visible(false,null,{},10,false),true,'named citizens keep ambient lines');

// 2. 길 인사(greetFor): 실제 코드를 잘라 돌림
const i = npc.indexOf('  const greetFor = '), j = npc.indexOf('\n  };\n', i) + 5;
assert.ok(i > 0 && j > i);
const mk = (curDia, simT, english = false) => new Function('ui', 'curDia', 'simT', 'fmtTpl', 'isKid', 'globalThis', npc.slice(i, j) + '\nreturn greetFor;')(
  T.ui, curDia, simT, (t, v) => t.replace(/\{(\d+)\}/g, (_, k) => v[k] ?? ''), n => !!n.kid, { __i18n:{on:english} });
const busan = dialectFor('부산'), koOf = d => new Set(d.lines.map(l => l[0]));
assert.equal(busan, DIALECTS.gs);
const run = (dia, npcOf, rain) => {
  const out = [];
  for (let t = 0; t < 40; t++) for (let hs = 0; hs < 64; hs++) out.push(mk(dia, t)({ hs0: hs * 37, npc: npcOf(hs) }, .2, null, 13, rain));
  return out;
};
const adult = () => ({ age: 40 }), kid = () => ({ age: 9, kid: 1 });
const greet = history => mk(null,0)({hs0:3,npc:adult()},.2,history,13,false);
assert.ok(greet([{r:1,t:'바람이 좋아요'}]).includes('바람이 좋아요'));
assert.equal(greet([{r:2,t:'제 이름은 새봄이에요'}]),greet([]),'a personal introduction stays in the chat');
assert.equal(greet([{r:1,t:'바람이 좋아요'},{r:2,t:'새봄입니다'}]),greet([{r:1,t:'바람이 좋아요'}]));
assert.equal(greet([{r:3,t:'약속 장소에 왔어요'}]),greet([]),'arrivals stay in the chat');
assert.ok(rc.again.walk.includes(greet([{r:1,t:T.ui.gr},{t:'안녕하세요!'}])));
for (const [group, phrases] of Object.entries({
  hello:['안녕하세요!', '감사합니다', 'Hello!', 'Thank you'],
  way:['시청역이 어디예요?', '역까지 어떻게 가요?', 'How do I get to City Hall?'],
  meal:['점심은 드셨어요?', 'Have you eaten?'],
  care:['어디 아파요?', 'Are you okay?'],
  ask:['오늘도 영업해요?', 'Is it open today?'],
  talk:['어제 강변에서 동네 친구들이랑 산책하고 왔어요.', '제 이름은 새봄', '0101234', 'a@b.kr', '비밀이야', '공원\n산책', '👋🏽']
})) for (const t of phrases) {
  const line = greet([{r:1,t:'국밥 맛있죠'}, {r:1,t}, {t:'네.'}]);
  assert.ok(rc.again[group].includes(line), t);
  assert.ok(!line.includes(t) && !line.includes('...'), 'no fragments of personal chat in the street');
}
const inEnglish = mk(null,0,true);
for (const hs0 of [3,6]) {
  const again = t => inEnglish({hs0,npc:adult()}, .2, [{r:1,t}], 13, false);
  assert.ok(again('Nice day').includes('Nice day'));
  assert.ok(rc.again.talk.includes(again('바람이 좋아요')), 'don’t inject untranslated chat into English');
}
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
const start = lines.findIndex(l => l.includes("const L = ui.rc?.[g1 < 13 && g2 < 13 ? 'pk' : 'p']"));
assert.ok(start > 0, 'missing pair greeting');
const end = lines.indexOf('    }', start);
assert.ok(end > start);
// A matched cast greeting continues the outer loop. Execute one iteration,
// including the speaker selection and the original dialect fallback.
const pair = new Function('ui', 'curDia', 'g1', 'g2', 'ph', 'a', 'b', 'simT', 'g', 'kn', 'sim',
  'do {\n' + lines.slice(start, end).join('\n') + '\n} while (false)');
const pg = (dia, g1, g2) => Array.from({ length: 100 }, (_, ph) => {
  const a = { hs0: ph }, b = { hs0: 2 }, g = {};
  pair({ rc }, dia, g1, g2, ph, a, b, 10, g, false, { greet: () => assert.fail('unrelated pair') });
  assert.equal(g.first, ph & 1 ? a : b);
  assert.equal(g.until, 12.4);
  assert.equal(g.first.gm, g.until);
  assert.equal(g.first.gl, g.line);
  assert.equal((g.first === a ? b : a).gl, undefined);
  return g.line;
});
assert.equal(pg(busan, 40, 70).filter(l => gs.has(l)).length, 50);
assert.ok(!pg(busan, 9, 10).some(l => allD.has(l)) && pg(busan, 9, 10).every(l => rc.pk.includes(l)));
assert.ok(pg(null, 40, 70).every(l => rc.p.includes(l)), 'Seoul pairs unchanged');
for (const accepted of [false, true]) {
  const a = { hs0: 3 }, b = { hs0: 2 }, g = { a, b };
  let calls = 0;
  pair({ rc }, busan, 40, 70, 3, a, b, 10, g, true, {
    greet(current, now) {
      calls++;
      assert.equal(current, g);
      assert.equal(current.first, a);
      assert.equal(now, 10);
      if (accepted) a.gl = current.line = 'cast';
      return accepted;
    }
  });
  assert.equal(calls, 1);
  assert.equal(g.line, accepted ? 'cast' : busan.lines[3 % busan.lines.length][0]);
  assert.equal(a.gl, g.line);
  assert.equal(b.gl, undefined);
}

// 4. 영어 화면: 말씨 줄은 이미 풀이가 있음
const en = JSON.parse(rd('public/i18n/en.json'));
for (const l of [...rc.cb, ...Object.values(rc.again).flat()]) {
  assert.ok(en[l], 'English reunion greeting for ' + l);
  assert.equal(en[l].includes('{0}'), l.includes('{0}'));
}
for (const l of allD) assert.ok(en[l], 'English gloss for ' + l);
assert.ok(!/[\u00b7\u2013\u2014]/.test(npc));

console.log(`[PASS] npc dialect greetings: crowd ambient lines stay silent, greetings and replies are visible; in Busan about half of adult street greetings (${nD}/${bAd.length}) and half of adult citizen-to-citizen greetings use the local dialect line; kids, rain and Seoul keep the standard lines; Gwangju and Daejeon get theirs; English glosses exist`);
