// 지방 말씨 인사(public/npc/dialect.js): 경상,전라,충청 도시의 시민 인사에 가벼운 그 고장 말씨 한 줄과 영어 풀이.
// 자료(손으로 쓴 존댓말 5줄씩, 쉼표 없음, 낮춤말,놀림 말 없음), 지역 덮기(korea-atlas sido, 도시 목록), 시민마다 같은 줄, 대화창 줄(translate="no" + 영어 풀이),
// 영어 화면 말풍선은 풀이로, npc.js(군중 다시 짤 때 지역, 가까운 어른 말풍선)와 npc-ui.js(첫 인사에만 한 줄) 연결
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const ROOT = process.cwd();
const rd = p => fs.readFileSync(path.join(ROOT, p), 'utf8');
const { DIALECT_OF, DIALECTS, dialectFor, lineFor, dialectHtml, DIALECT_CSS } = await import('../public/npc/dialect.js');

// 1. 자료: 세 고장, 5줄씩, 짧은 존댓말(고장마다 높임 끝맺음), 쉼표 없음, 낮춤말,놀림 말 없음, 영어 풀이 한 줄
assert.deepEqual(Object.keys(DIALECTS), ['gs', 'jl', 'cc']);
const POLITE = { gs: /(이소|데이|지예\?)$/, jl: /(씨요|라우|지라\?)$/, cc: /(세유|워유|쥬\?)$/ };
const BAD = ['촌놈', '촌스', '바보', '멍청', '시골뜨기', '깡촌', '놈', '년', '새끼', '해라', '했냐', '하냐'];
for (const [k, d] of Object.entries(DIALECTS)) {
  assert.ok(d.ko.endsWith(' 말씨') && /^[A-Z][a-z]+$/.test(d.en));
  assert.equal(d.lines.length, 5);
  assert.equal(new Set(d.lines.map(l => l[0])).size, 5);
  for (const [ko, en] of d.lines) {
    assert.ok(ko.length <= 12, 'short: ' + ko);
    assert.ok(POLITE[k].test(ko), `${k} polite ending: ${ko}`);
    assert.ok(!ko.includes(','), 'no comma in the Korean line (English i18n splits on ", "): ' + ko);
    for (const b of BAD) assert.ok(!ko.includes(b), `no rude or mocking word (${b}) in ${ko}`);
    assert.ok(/^[A-Z][A-Za-z ,'?]+$/.test(en) && !/[가-힣]/.test(en), 'plain English gloss: ' + en);
  }
}
// 2. 지역: 지도(korea-atlas.json regions) sido 마다 말씨 고장이거나 말씨 없는 곳(서울 둘레,강원,제주)
const atlas = JSON.parse(rd('public/data/korea-atlas.json'));
const sidos = new Set(atlas.regions.map(r => r[0])), NONE = new Set(['경기', '인천', '강원', '제주']);
for (const s of sidos) assert.ok(DIALECT_OF[s] || NONE.has(s), 'atlas sido covered: ' + s);
for (const s of Object.keys(DIALECT_OF)) assert.ok(sidos.has(s), 'dialect sido is an atlas sido: ' + s);
assert.deepEqual(Object.entries(DIALECT_OF).filter(([, v]) => v === 'gs').map(([k]) => k).sort(), ['경남', '경북', '대구', '부산', '울산']);
assert.deepEqual(Object.entries(DIALECT_OF).filter(([, v]) => v === 'jl').map(([k]) => k).sort(), ['광주', '전남', '전북']);
assert.deepEqual(Object.entries(DIALECT_OF).filter(([, v]) => v === 'cc').map(([k]) => k).sort(), ['대전', '세종', '충남', '충북']);
const { CITY_DATA } = await import('../public/journey/city-data.js');
const byDia = { gs: 0, jl: 0, cc: 0 };
for (const c of CITY_DATA.cities) { const d = DIALECT_OF[c.id.split(' ')[0]]; if (d) byDia[d]++; }
assert.ok(byDia.gs >= 10 && byDia.jl >= 8 && byDia.cc >= 6, 'stamp cities in each dialect area: ' + JSON.stringify(byDia));
assert.equal(dialectFor('서울'), null); assert.equal(dialectFor(undefined), null); assert.equal(dialectFor('경기'), null);
assert.equal(dialectFor('부산'), DIALECTS.gs); assert.equal(dialectFor('전남'), DIALECTS.jl); assert.equal(dialectFor('충북'), DIALECTS.cc);
// 3. 시민마다 같은 줄, 음수 씨앗도 범위 안, 다섯 줄 모두 쓰임
for (const d of Object.values(DIALECTS)) {
  const seen = new Set();
  for (let s = -40; s < 40; s++) { const l = lineFor(d, s); assert.ok(d.lines.includes(l)); assert.equal(lineFor(d, s), l); seen.add(l[0]); }
  assert.equal(seen.size, 5);
}
// 4. 대화창 줄: 말씨는 translate="no"(영어 화면에서도 그대로), 영어 풀이는 늘, 안전하게 escape
const h = dialectHtml(DIALECTS.gs, 1);
assert.equal(h, '<div class="npc-dia"><span class="npc-dia-ko" translate="no" lang="ko">🗣️ 반갑습니데이</span> <small class="npc-dia-en" lang="en">Gyeongsang flavour: "Nice to meet you"</small></div>');
const weird = { en: 'X<y>', lines: [['<b>', 'a "q" & b']] };
assert.ok(!dialectHtml(weird, 0).includes('<b>') && dialectHtml(weird, 0).includes('a &quot;q&quot; &amp; b'));
assert.ok(DIALECT_CSS.includes('.npc-dia-en{display:block'));
// 5. 영어 화면: translate="no" 는 i18n 이 건너뜀, 말풍선(글자만)은 풀이로
const i18n = rd('public/i18n/i18n.js');
assert.ok(i18n.includes(`closest('[translate="no"]')`));
const dict = JSON.parse(rd('public/i18n/en.json'));
const win = { __i18nStrict: false, __i18nDict: Promise.resolve({ ok: true, json: async () => dict }) };
const ctx = vm.createContext({ window: win, document: { documentElement: { lang: 'en', nodeType: 0 }, baseURI: 'http://x/' }, MutationObserver: class { observe() {} disconnect() {} takeRecords() { return []; } }, URL, fetch: () => win.__i18nDict, console, setTimeout: () => 0, clearTimeout() {}, Promise });
vm.runInContext(i18n, ctx);
await win.__i18n.enable();
for (const d of Object.values(DIALECTS)) {
  for (const [ko, en] of d.lines) assert.equal(win.__i18n.tr(ko), en, 'English bubble shows the gloss: ' + ko);
  assert.equal(win.__i18n.tr(d.ko), `${d.en} dialect`);
}
// 6. 연결: npc.js 는 군중을 다시 짤 때 detectRegion sido 로 말씨를 정하고(서울 구 안이면 없음), 가까운(8 m) 어른의 말풍선에만,
//    조용히 모드,비(비 말이 먼저),아이(아이 말)를 그대로 따름. npc-ui.js 는 첫 인사(ui.gr)에만 한 줄
const npc = rd('public/npc/npc.js'), ui = rd('public/npc/npc-ui.js');
assert.ok(npc.includes("import { dialectFor } from './dialect.js';"));
assert.ok(/krR = !dGu && streamer\.korea\?\.detectRegion\?\.\(cLat, cLon\);\n\s*curDia = krR \? dialectFor\(krR\.sido\) : null;/.test(npc), 'region set on crowd refresh');
const amb = npc.split('\n').find(l => l.includes('const amb = '));
assert.equal(amb, "        const amb = !quietMode && ((simT + (a.hs0 & 7)) % 9) < 3.6 ? (isR && dp < 11 ? RD.rainSay[a.hs0 & 1] : !isR && isKid(a.npc) && dp < 9 ? RD.kidSay[a.hs0 & 1] : curDia && !isR && dp < 8 ? curDia.lines[(a.hs0 >>> 3) % curDia.lines.length][0] : '') : '';");
assert.ok(npc.includes('onToast, show, dia: () => curDia,'));
assert.ok(ui.includes("import { dialectHtml, DIALECT_CSS } from './dialect.js';") && ui.includes('onToast, show, dia,\n  } = X;'));
assert.ok(ui.includes("const dl = text === ui.gr && dia?.();") && ui.includes("d: dl ? dialectHtml(dl, hashString(n.uuid)) : '' });"), 'first greeting only, same line per citizen');
assert.ok(ui.includes("(m.d || '') + esc(m.t)"), 'line shown above the greeting reply');
// 실제로 돌려 봄: 대화 줄 묶음 틀(templates.json ui.f[10])에 넣은 모양
const T = JSON.parse(rd('public/data/npc/templates.json'));
const fmt = (t, v) => t.replace(/\{(\d+)\}/g, (_, i) => v[i] ?? '');
const msg = fmt(T.ui.f[10], ['', dialectHtml(DIALECTS.cc, 7) + '안녕하세요', '']);
assert.ok(msg.startsWith('<div class="npc-msg"><div class="npc-dia"><span class="npc-dia-ko" translate="no" lang="ko">🗣️ 날씨 좋쥬?</span>') && msg.endsWith('안녕하세요</div>'), msg);
for (const s of [rd('public/npc/dialect.js'), npc, ui]) assert.ok(!/[\u00b7\u2013\u2014]/.test(s));

console.log(`[PASS] npc dialect: Gyeongsang, Jeolla, Chungcheong (5 short polite hand-written lines each, no commas or rude words) cover ${Object.keys(DIALECT_OF).length} provinces/metros of the atlas (none for the capital area, Gangwon, Jeju); same line per citizen; drawer greeting line kept in Korean (translate="no") with an English gloss; English bubbles show the gloss; wired into npc.js (region on crowd refresh, adults within 8 m, quiet mode/rain/kids kept) and npc-ui.js (first greeting only)`);
