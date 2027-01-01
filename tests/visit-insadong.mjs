// Insadong: the pure rules of public/visit/insadong-core.js, and that every Korean word on the screen has an English one.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as C from '../public/visit/insadong-core.js';

// a slow line is thick, a fast one thin, and the ink runs out
const line = (speed, brush = C.createBrush(), len = .6) => { const q = [brush.start(.5, .1, 0)], n = 60; for (let i = 1; i <= n; i++) q.push(brush.move(.5, .1 + len * i / n, len / speed * i / n)); brush.end(); return q; };
const slow = line(.25), fast = line(2.5), mid = q => q[40].w;
assert(mid(slow) > mid(fast) * 3, `slow ${mid(slow)} fast ${mid(fast)}`);
assert(slow.every((p, i) => !i || p.wet <= slow[i - 1].wet), 'ink only goes down');
const b = C.createBrush(); for (let i = 0; i < 12; i++) line(.4, b); assert.equal(b.ink, 0); assert(C.hairs(b.ink) < .1); b.dip(); assert.equal(C.hairs(b.ink), 1);
const wait = C.createBrush(); wait.start(.5, .5, 0); let w = 0; for (let i = 1; i < 90; i++) w = wait.move(.5, .5, i / 30).w; assert(w > C.THICK && w <= C.THICK * 1.23, 'ink spreads under a waiting brush, but not without end');

// a kept sheet comes back as it was, and stays small
const back = C.unpack(C.pack([slow, fast])); assert.equal(back.length, 2); assert.equal(back[0].length, slow.length);
back[0].forEach((p, i) => { assert(Math.abs(p.x - slow[i].x) < .002 && Math.abs(p.y - slow[i].y) < .002 && Math.abs(p.w - slow[i].w) < .009, i + ''); });
assert(C.pack(Array.from({ length: 80 }, () => slow)).length < 6000); assert.deepEqual(C.unpack(''), []);
assert.equal(C.remark([]), 'empty'); assert.equal(C.remark([fast]), 'thin');
const swing = C.createBrush(), q = [swing.start(.2, .2, 0)]; for (let i = 1, t = 0; i < 80; i++) { t += i < 40 ? .06 : .004; q.push(swing.move(.2 + i * .006, .2 + i * .004, t)); } assert.equal(C.remark([q]), 'good');

// the seal: cut on the stone, the print is the other way round
const cells = C.face(), want = C.face(); for (let y = 10; y < 38; y++) for (let x = 6; x < 10; x++) want[y * C.GRID + x] = 1;
assert.equal(C.carved(cells, want).done, 0); for (let y = 0; y < 60; y++) C.cut(cells, 1 - 8 / C.GRID, (9 + y / 2) / C.GRID, .05);
let r = C.carved(cells, want); assert(r.done > .95 && r.slips < .06, JSON.stringify(r));
assert.deepEqual(C.unpackSeal(C.packSeal(cells)), cells); assert.equal(C.unpackSeal('x'), null);
assert.deepEqual(C.letters('홍길동'), ['홍', '길', '동', '인']); assert.equal(C.letters('').length, 4); assert.deepEqual(C.letters('Kim'), C.letters(''));
assert.equal(C.press(.1).word, 'faint'); assert.equal(C.press(.8).word, 'clean'); assert.equal(C.press(3).word, 'blurred');

// hotteok: too hot at first, right after a while or after some blowing, hard in the end
assert.equal(C.bite(C.HOT), 'burn'); let d = C.HOT; for (let i = 0; i < 4; i++) d = C.blow(d); assert.equal(C.bite(d), 'good');
d = C.HOT; let s = 0; while (C.bite(d) === 'burn') { d = C.cool(d, 1); s++; } assert(s > 8 && s < 40, 'waits ' + s); while (C.bite(d) === 'good') { d = C.cool(d, 1); s++; } assert(s > 45, 'goes hard after ' + s);

// words: all in the English table
const code = readFileSync(new URL('../public/visit/insadong.js', import.meta.url), 'utf8');
assert(!/[\u2014\u2013\u00b7]/.test(code)); const en = JSON.parse(readFileSync(new URL('../public/i18n/en.json', import.meta.url), 'utf8'));
const table = readFileSync(new URL('../public/visit/insadong-sheet.js', import.meta.url), 'utf8'); assert(!/[\u2014\u2013\u00b7]/.test(table));
const words = [...code.matchAll(/\b(?:L|say)\(([^;]*?)\)/g)].flatMap(m => [...m[1].matchAll(/'([^']*[가-힣][^']*)'/g)]).concat([...table.matchAll(/'([^'\n]{2,}[가-힣][^'\n]*)'/g)]).map(m => m[1]); const missing = words.filter(k => !en[k]); assert.deepEqual(missing, []);
console.log('visit insadong ok', { words: words.length, waits: s });
