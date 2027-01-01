// node tests/kr-dongs.mjs
// 27차 비평: 서울 밖 장소판(#where)에 동, 읍, 면이 보이지 않았고 대전, 부산은 동 자리에 역 이름이 섰다.
//   public/app-ext/kr-dongs.js와 public/data/kr-dong-points.json(scripts/build-kr-dong-points.mjs)으로 11곳의 동과 시, 군, 구, 영어 로마자를 본다.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const root = new URL('../', import.meta.url);
const J = f => JSON.parse(fs.readFileSync(new URL(f, root), 'utf8'));
globalThis.atob ??= s => Buffer.from(s, 'base64').toString('binary');
const { createDongs } = await import('../public/app-ext/kr-dongs.js');
const raw = J('public/data/kr-dong-points.json'), D = createDongs(raw);
assert.ok(raw.acc >= .9, '건물 대조 90% 이상');
assert.ok(fs.statSync(new URL('public/data/kr-dong-points.json', root)).size < 200e3, '작은 자료 (서울 밖에서만 받음)');
const dict = J('public/i18n/en.json'), win = { __i18nStrict: false };
const ctx = vm.createContext({ window: win, document: { documentElement: { lang: 'en', nodeType: 0 }, baseURI: 'http://x/' }, MutationObserver: class { observe() {} disconnect() {} takeRecords() { return []; } }, URL, fetch: async () => ({ ok: true, json: async () => dict }) });
vm.runInContext(fs.readFileSync(new URL('public/i18n/i18n.js', root), 'utf8'), ctx);
await win.__i18n.enable();
const I = win.__i18n;
const P = [['Uijeongbu City Hall', 37.7381, 127.0338], ['Jeonju Station', 35.8497, 127.1615], ['Suwon Station', 37.2659, 127.0001], ['Daejeon Station', 36.3323, 127.4342],
  ['Chuncheon Station', 37.8848, 127.7168], ['Busan Station', 35.1152, 129.0422], ['Cheongju', 36.6424, 127.489], ['Gangneung Station', 37.764, 128.8996],
  ['Mokpo Station', 34.7913, 126.3868], ['Andong', 36.5684, 128.7294], ['Gyeongju Station', 35.798, 129.1394], ['Jeonju Hanok Village', 35.8151, 127.1531]];
let n = 0;
for (const [name, la, lo] of P) {
  const d = D.at(la, lo);
  assert.ok(d, name);
  assert.match(d.dong, /[동읍면리가]$/, name);
  assert.doesNotMatch(d.place, /역|공항|터미널/, `${name}: 역, 시설 이름은 동 자리에 오지 않는다`);
  assert.match(d.place, /[시군구], /, name);
  const en = I.tr(d.place);
  assert.doesNotMatch(en.replace(/\s\([^)]*\)$/, ''), /[가-힣]/, `${name}: 영어 화면에 한글은 괄호 안에만 (${en})`);
  assert.match(en, /-(dong|eup|myeon|ri|ga)\b/, `${name}: ${en}`);
  assert.doesNotMatch(en, /Bldg/, `${name}: 행정동은 건물 동이 아니다`);
  n++;
  console.log(`${name.padEnd(22)} ${d.place}  |  ${en}`);
}
assert.equal(D.at(37.5665, 126.978), null, '서울은 seoul-dongs.json이 맡는다');
assert.equal(D.at(37.24, 131.86), null, '대표점에서 먼 곳은 동을 모른다');
// main.js: 서울 밖에서만 받고, 동이 없을 때도 시, 군, 구만 (역 이름 없이)
const main = fs.readFileSync(new URL('src/main.js', root), 'utf8');
assert.match(main, /if \(kr && !krDongP\) krDongP = import/);
assert.match(main, /filter\(t => \/\[시군구\]\$\/\.test\(t\)\)/);
console.log(`OK: ${n} places outside Seoul show a dong, si/gun/gu, romanised in English`);
