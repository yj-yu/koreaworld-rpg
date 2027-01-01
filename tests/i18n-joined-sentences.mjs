// 여러 문장을 한 글자 덩어리로 이어 붙여도 영어 화면에서 문장마다 옮겨지는지 본다 (public/i18n/i18n.js find0, lookOne).
// 전에는 '{r} 생활비 기준(모형 추정), ..' 같은 틀의 앞자리가 앞 문장들을 통째로 삼켜 'Based on Moon(Estimated): ..'가 되었다. 159회차
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const root = new URL('../', import.meta.url), rd = f => fs.readFileSync(new URL(f, root), 'utf8');
const dict = JSON.parse(rd('public/i18n/en.json')), win = { __i18nStrict: false }, HAN = /[가-힣]/;
const ctx = vm.createContext({ window: win, document: { documentElement: { lang: 'en', nodeType: 0 }, baseURI: 'http://x/' }, MutationObserver: class { observe() {} disconnect() {} takeRecords() { return []; } }, URL, fetch: async () => ({ ok: true, json: async () => dict }), console, setTimeout, clearTimeout });
vm.runInContext(rd('public/i18n/i18n.js'), ctx);
await win.__i18n.enable();
const tr = s => win.__i18n.tr(s), sq = s => s.replace(/\s+/g, ' ').trim();

// 1. 생활 화면의 돈 설명을 한 덩어리로 이은 것
const T = JSON.parse(rd('public/data/life-ui.json')).t, fill = (s, v) => s.replace(/\{(\w+)\}/g, (_, k) => v[k]);
const parts = [fill(T.bodyMoney, { i: '3,470,000원', c: '2,090,000원', s: '1,380,000원' }), fill(T.bodyStock, { v: '39,000,000원' }), fill(T.bodySpWork, { v: '4,140,000원' }), fill(T.bodyRegUtil, { r: '서울', u: '난방비(추정)', v: '80,000원' })];
assert.equal(sq(tr(parts.join(' '))), sq(parts.map(tr).join(' ')));
assert.doesNotMatch(tr(parts.join(' ')), /Moon|Gagura/);

// 그림 글자로 시작하는 키 뒤에 다른 문장이 이어질 때: 첫 문장이 다음 문장의 자리에 빨려 들어가지 않는다
for (const [x, y] of [['🌊 파도를 12번 이어서 넘었어요!', '150,000원 씨와는 친구 사이예요.']]) assert.equal(sq(tr(x + ' ' + y)), sq(tr(x) + ' ' + tr(y)));

// 시민 기억에는 대화 전체가 아니라 답의 첫 문장만 들어간다.
const { ui } = JSON.parse(rd('public/data/npc/templates.json'));
for (const [reply, en] of [['오늘은 뭘 먹을까요?', 'What should I have?'], ['홍대입구 쪽에 자주 가요.', 'I often go to Hongik Univ.'], ['홍대입구 쪽에 자주 가.', 'I often go to Hongik Univ.']]) {
  const memory = fill(ui.f[17], [ui.gr, reply]);
  assert.equal(tr(memory), fill(dict[ui.f[17]], [tr(ui.gr), en]));
}

// 2. 사전의 문장을 둘씩 이은 것: 따로 옮긴 것과 같아야 한다 (고치기 전 6.0% 가 달랐고 지금 1.6%)
const put = k => k.replace(/\{(\w+)\}(.?)/g, (_, n, x) => (x && '시분초세년월일명개회위곳층번주배원건천만억조'.includes(x) ? '12' : /^(r|p|place|g)$/.test(n) ? '서울' : /^(n|name|a)$/.test(n) ? '김하나' : '150,000원') + x);
const K = Object.keys(dict).filter(k => HAN.test(k) && /[.!?]$/.test(k) && !/[.!?…]\s/.test(k) && k.length > 12 && k.length < 90);
const slot = K.filter(k => /\{\w+\}/.test(k)), plain = K.filter(k => !k.includes('{'));
let n = 0; const bad = [];
slot.forEach((k, i) => {
  const b = put(k), eb = tr(b); if (HAN.test(eb)) return;
  for (const a of [plain[i * 37 % plain.length], put(slot[(i * 53 + 7) % slot.length])]) {
    const ea = tr(a); if (HAN.test(ea) || a === b) continue;
    for (const [ko, en] of [[a + ' ' + b, ea + ' ' + eb], [b + ' ' + a, eb + ' ' + ea]]) { n++; if (sq(tr(ko)) !== sq(en)) bad.push(ko); }
  }
});
assert.ok(n > 800, 'pairs ' + n);
assert.ok(bad.length / n < .025, `joined sentences that read differently: ${bad.length} of ${n}\n${bad.slice(0, 5).join('\n')}`);
console.log(`i18n joined sentences ok: ${bad.length} of ${n} pairs differ`);
