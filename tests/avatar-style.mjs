// 아바타 코디 평가, 다듬기, 생성기 시험 (브라우저 없이)
import fs from 'node:fs';
import * as THREE from 'three';
import assert from 'node:assert/strict';
globalThis.__koopLib = { THREE };
const { critique, improve, generate } = await import('../public/avatar/avatar-style.js');
const J = p => JSON.parse(fs.readFileSync(new URL('../' + p, import.meta.url)));
const AM = J('public/data/avatar-meta.json'), MF = J('public/avatar-assets/manifest.json'), UI = J('public/data/world-static.json').avatarUi;
const parts = new Map(MF.parts.map(p => [p.id, p]));
const list = (b, s) => MF.parts.filter(p => p.body === b && p.slot === s);
const ctx = {
  S: AM.style, part: id => parts.get(id), list, hairTargets: new Set(UI.hairTargets), hairStyles: UI.hairStyles,
  orig: () => null, origHair: () => '#2b211c', defSkin: '#f7d3bd', swatch: UI.swatch,
  nFace: UI.faces.length, nBrow: UI.brows.length, nMouth: UI.mouths.length, nCheek: UI.cheeks.length,
};
// avatar.js normalize와 같은 범위 맞춤만 흉내 낸다
const norm = p => ({ ...p, colors: { ...(p.colors || {}) }, acc: Object.fromEntries(Object.entries(p.acc || {}).filter(([, v]) => v?.[0])) });
const T = AM.style.txt;

// 1) 나쁜 코디: 코스튬 섞임, 색 충돌, 입 없음, 모자 위 모자, 소품 과다
const bad = norm({ body: 'm', head: 'm-king-head', top: 'm-king-top', legs: 'm-beach-legs', feet: 'm-casual2-feet', colors: { top: '#c0392b', bottom: '#2f7d5b', shoes: '#1a5fb4', hair: '#f0dca0', skin: '#f6d7bd' }, face: 3, brow: 0, mouth: 0, cheek: 0,
  acc: { hat: ['beanie', '#e9a23b'], glasses: ['sun', '#1d1d1d'], mask: ['mask', '#f4f4f2'], ear: ['phones', '#8e5ab5'], back: ['backpack', '#2f7d5b'] } });
const r = critique(bad, ctx);
assert.ok(r.score < 60, 'bad look should score low: ' + r.score);
for (const k of ['mixCostume', 'noMouth', 'hatOnHat', 'tooMany']) assert.ok(r.notes.some(n => n.msg === T[k]), 'missing note ' + k);
for (const n of r.notes) assert.equal(typeof n.msg, 'string', 'every note has text');
const im = improve(bad, ctx, norm, 8), r2 = critique(im.p, ctx);
assert.ok(r2.score > r.score + 25, `improve raises score ${r.score} -> ${r2.score}`);
assert.ok(im.fixed.length >= 3);

// 2) 단정한 정장 한 벌은 높은 점수
const suit = norm({ body: 'm', head: 'm-suit-head', top: 'm-suit-top', legs: 'm-suit-legs', feet: 'm-suit-feet', colors: { top: '#2b2f36', bottom: '#1f2430', shoes: '#1d1d1d', hair: '#1d1b1a', skin: '#f1c9a5' }, face: 1, brow: 0, mouth: 1, cheek: 1, acc: {} });
assert.ok(critique(suit, ctx).score >= 90);

// 3) 생성기: 최종 점수는 후보 최고점 이상, 평균보다 높다
let sum = 0;
for (let i = 0; i < 40; i++) {
  const g = generate(ctx, norm);
  assert.ok(g.final >= g.best && g.best >= g.avg, JSON.stringify(g));
  for (const s of ['head', 'top', 'legs', 'feet']) assert.ok(parts.has(g.p[s]), 'part exists ' + s);
  sum += g.final;
}
assert.ok(sum / 40 >= 85, 'generated looks average ' + sum / 40);
// 4) 모든 평가 문구에 영어가 있다
const en = J('public/i18n/en.json');
for (const v of Object.values(T)) assert.ok(en[v], 'en.json missing: ' + v);
console.log('avatar-style ok', r.score, '->', r2.score, 'gen avg', (sum / 40).toFixed(1));

const { seoulLooks } = await import('../public/avatar/avatar-style.js');
for (const body of ['m', 'f']) {
  const looks = seoulLooks(body);
  assert.equal(new Set(looks.map(l => l.parts.top)).size, 4);
  for (const look of looks) {
    for (const [slot, id] of Object.entries(look.parts)) {
      assert.equal(parts.get(id)?.slot, slot);
      assert.equal(parts.get(id).body, body);
    }
    assert.deepEqual(Object.keys(look.colors), ['top', 'bottom', 'shoes']);
    assert.equal(parts.get(look.parts.feet).outfit, parts.get(look.parts.legs).outfit);
  }
}

const { collection, trimFor } = await import('../public/avatar/collection.js');
assert.equal(collection.length, 10);
assert.equal(new Set(collection.map(p => p.label[0])).size, 10);
for (const p of collection) {
  for (const slot of ['head', 'top', 'legs', 'feet']) {
    const part = parts.get(p[slot]);
    assert.equal(part?.slot, slot);
    assert.equal(part.body, p.body);
  }
  if (UI.lockLegs.includes(p.body + '-' + parts.get(p.legs).outfit))
    assert.equal(parts.get(p.feet).outfit, parts.get(p.legs).outfit);
  assert.equal(trimFor(p.top, p.trim), p.trim);
}
assert.equal(trimFor('m-suit-top', 'varsity'), '');
// the pictures of the wardrobe panel (scripts/people/thumbs.mjs): every sheet its style sheet names is there and light
const css = fs.readFileSync(new URL('../public/avatar/avatar-style.css', import.meta.url), 'utf8'), sheets = [...new Set([...css.matchAll(/url\(["']?([^"')]+\.webp)/g)].map(m => m[1]))];
assert.ok(sheets.length >= 3, sheets.join());
for (const f of sheets) { const b = fs.readFileSync(new URL('../public/avatar/' + f, import.meta.url)); assert.equal(b.toString('ascii', 8, 12), 'WEBP'); assert.ok(b.length < 64000, f + ' ' + b.length); }
