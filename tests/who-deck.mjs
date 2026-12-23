// 시작 화면의 시민 묶음 (public/who, public/npc/who-deck.js): 인구 자료와 맞는지, 시작 순간이 말이 되는지, 이전 인물이 그 자리로 돌아오는지
import assert from 'node:assert/strict';
import fs from 'node:fs';
import zlib from 'node:zlib';
import { execFileSync } from 'node:child_process';

const store = new Map();
globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)) };
globalThis.fetch = async url => ({ ok: true, json: async () => JSON.parse(fs.readFileSync(url, 'utf8')) });
const { nextPack, moment, outings, past, remember, resume, faceUrl } = await import('../public/npc/who-deck.js');
const { restoreCensus } = await import('../public/npc/census-return.js');

console.log(execFileSync(process.execPath, ['scripts/build-who-deck.mjs', '--check'], { encoding: 'utf8' }).trim());

const { packs } = JSON.parse(fs.readFileSync('public/who/list.json')), all = [];
for (let i = 0; i < packs; i++) all.push(await nextPack());
const people = all.flat(), ids = new Set(people.map(p => p.u));
assert.equal(ids.size, people.length, 'one round shows everybody once');
assert.ok(people.length >= 2000 && new Set(people.map(p => p.p.split(' ')[0])).size === 17, 'every province is on the cards');
for (const pack of all) for (const at of [0, 6]) assert.match(pack[at].p, /^서울 /, 'the person nobody chose lives in the most detailed city');
for (const p of people) {
  assert.ok(p.a >= 20 && p.nm && p.o && p.p, p.u);
  assert.doesNotMatch(p.oe + p.pe, /[가-힣]/, p.u + ' has no English');
  assert.ok(fs.statSync(new URL(faceUrl(p.u))).size < 9000, p.u + ' face is too large for the first screen');
}
for (const t of ['2026-12-23T03:00Z', '2026-12-25T03:00Z', '2027-05-15T03:00Z'].map(Date.parse)) for (const p of people) {
  const list = outings(p, t), m = moment(p, t); assert.ok(list.length, p.u + ' has nothing to do by day');
  assert.ok(m.h >= 5 && m.h < 23 && m.lat > 33 && m.lat < 38.7 && m.lon > 124.5 && m.lon < 131, `${p.u} ${m.h} ${m.lat} ${m.lon}`);
  assert.ok(list.some(r => m.h >= r.from && m.h <= r.to && r.lat === m.lat && r.act === m.act), 'the moment belongs to the day');
}
// 고른 사람이 게임에서도 같은 사람이다
const load = async k => { const b = zlib.gunzipSync(fs.readFileSync(`public/population-v1/${k}.bin`)); return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength); };
for (const p of people.filter(p => p.c).filter((_, i) => i % 97 === 0)) {
  const n = await restoreCensus(p.u, moment(p), Date.now(), undefined, load);
  assert.deepEqual([n?.uuid, n?.displayName, n?.age, +(n?.sex === '여자')], [p.u, p.nm, p.a, p.s]);
}

// 이전 인물: 떠난 자리와 시각으로 돌아오고, 이어하기 칸이 더 새로우면 그 자리를 쓴다
const row = (u, t) => ({ u, nm: '가', a: 30, s: 1, o: '회계사', oe: 'Accountant', p: '서울', cell: '0_0', lat: 37.5, lon: 127, h: 9.5, t });
for (let i = 1; i <= 14; i++) remember({ ...row('census:' + i, i * 1000), deck: 1 });
assert.deepEqual([past().length, past()[0].u, past().at(-1).u], [12, 'census:14', 'census:3']);
remember({ u: 'census:5', img: 'data:image/webp;base64,AA' });
assert.deepEqual([past().find(p => p.u === 'census:5').img, past()[0].u], ['data:image/webp;base64,AA', 'census:14'], 'a photo does not change the order');
remember({ u: 'census:99', img: 'x' }); assert.ok(!past().some(p => p.u === 'census:99'), 'a photo alone is nobody');
store.set('seoulworld-rpg.cont.v1', JSON.stringify({ u: 'census:7', cell: '0_0', nm: '가', pl: '종로구', h: 18.25, t: 99000, lat: 37.6, lon: 127.1 }));
const back = resume(past()[0]);
assert.deepEqual([back.u, back.h, back.lat, back.cont, back.cell, back.pl, past()[0].oe], ['census:7', 18.25, 37.6, 1, '0_0', '종로구', 'Accountant']);
store.set('seoulworld-rpg.past.v1', '{broken'); store.delete('seoulworld-rpg.cont.v1'); assert.deepEqual(past(), []);
console.log(`[PASS] ${people.length} citizens on the start screen, their moments and past lives`);
