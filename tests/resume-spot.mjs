// 26차 비평: 새로 고른 사람이 일과 자리로 옮기는 18 ~ 45초 동안 이어하기(cont.v1)와 이전 인물(past.v1)에 남지 않았다.
// 옮기는 중에는 가는 자리를 적고, 깃들자마자 적고, 두 사람을 번갈아 바꿔도 각자의 자리, 시계, 지갑, 욕구가 돌아오는지 본다.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { resumeSpot, resumeRecord } from '../public/npc/resume-spot.js';
import { switchTo } from '../public/god/body.js';

const toLL = (x, z) => [String(37.5 + z / 111e3), String(127 + x / 88.4e3)];
const A = { uuid: 'census:1', displayName: '김가람', districtShort: '마포구', age: 44, occupation: '조리사', anchors: { home: { lat: 37.556, lon: 126.91, label: '마포구 망원동' } }, rel: [] };
const B = { uuid: 'census:2', displayName: '이보라', districtShort: '노원구', age: 31, occupation: '간호사', anchors: { home: { lat: 37.654, lon: 127.06, label: '노원구 상계동' } }, rel: [] };

// 1) 자리: 옮기는 중이면 가는 자리, 아니면 발밑. 가는 자리를 모르는 옮김, 함께하기, 사람 없음은 적지 않는다
assert.deepEqual(resumeSpot({ n: A, moving: { lat: 37.6, lon: 127.1 } }, { x: 0, z: 0 }, toLL), { lat: 37.6, lon: 127.1, moving: true });
assert.equal(resumeSpot({ n: A, moving: true }, { x: 0, z: 0 }, toLL), null, 'moving without a destination keeps the last record');
assert.equal(resumeSpot({ n: A, online: true }, { x: 0, z: 0 }, toLL), null);
assert.equal(resumeSpot({ n: null }, { x: 0, z: 0 }, toLL), null);
assert.equal(resumeSpot({ n: A }, { x: NaN, z: 0 }, toLL), null);
const here = resumeSpot({ n: A }, { x: 884, z: 1110 }, toLL);
assert.ok(Math.abs(here.lat - 37.51) < 1e-9 && Math.abs(here.lon - 127.01) < 1e-9 && here.moving === false);

// 2) 이어하기 한 칸: 옮기는 중에는 앞 자리 동네 이름(gu)을 쓰지 않는다
const r1 = resumeRecord({ n: B, cell: '3_4', moving: { lat: 37.654321, lon: 127.061234 } }, { x: 0, z: 0 }, { toLL, gu: '마포구', h: 8.25, now: 5 });
assert.deepEqual(r1, { u: B.uuid, cell: '3_4', nm: '이보라', pl: '노원구', h: 8.25, t: 5, lat: 37.654321, lon: 127.061234 });
const r2 = resumeRecord({ n: B, cell: '3_4', moving: false }, { x: 0, z: 0 }, { toLL, gu: '도봉구', h: 8.5, now: 6 });
assert.equal(r2.pl, '도봉구'); assert.equal(r2.lat, 37.5);

// 3) npc-ui는 깃들자마자 적고, 옮기는 동안 moving에 가는 자리를 둔다
const ui = fs.readFileSync(new URL('../public/npc/npc-ui.js', import.meta.url), 'utf8');
const at = ui.indexOf('깃들자마자 이 사람을 적는다'), move = ui.indexOf('await (sp ? placeAt(');
assert.ok(at > 0 && move > at, 'the new person is saved before the move starts');
assert.match(ui.slice(at, move), /life\.moving = sp \? \{ lat: \+sp\.lat, lon: \+sp\.lon \}/);
assert.match(ui.slice(at, move), /saveCont\(\);[^\n]*keepLife\(\)/);
assert.ok(!/life\.moving \|\| !p/.test(ui), 'the moving guard no longer drops the whole record');
assert.match(ui, /if \(need && !G\(\)\?\.life\) try \{ const lv = ldJ\(LIFE_KEY/, 'needs are kept before the life module loads');

// 4) 두 사람을 세 번 번갈아: index.html의 이어하기 조건(cont.u === body cur)이 늘 맞고, 몸마다 지갑과 욕구가 돌아온다
class Mem { constructor() { this.m = new Map(); } getItem(k) { return this.m.has(k) ? this.m.get(k) : null; } setItem(k, v) { this.m.set(k, String(v)); } removeItem(k) { this.m.delete(k); } }
const ls = new Mem(), ev = new EventTarget(), J = k => JSON.parse(ls.getItem(k));
const CONT = 'seoulworld-rpg.cont.v1', LIFE = 'seoulworld-rpg.life.v1', QK = 'seoulworld.quests.v1', BODY = 'seoulworld-rpg.body.v1';
const saved = Object.fromEntries(['localStorage', 'dispatchEvent'].map(k => [k, Object.getOwnPropertyDescriptor(globalThis, k)]));
Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: ls });
Object.defineProperty(globalThis, 'dispatchEvent', { configurable: true, value: ev.dispatchEvent.bind(ev) });
try {
  const ctx = { lifeKey: 'seoulworld-rpg.npc.life', contKey: CONT, find: () => null, toXZ: (la, lo) => [lo, la] };
  const last = {};
  const play = (n, i) => {
    switchTo(n.uuid, n, ctx);
    // 깃든 즉시 (옮기기 전): 가는 자리와 시계
    const go = last[n.uuid]?.at || { lat: n.anchors.home.lat, lon: n.anchors.home.lon };
    ls.setItem(CONT, JSON.stringify(resumeRecord({ n, cell: '0_0', moving: go }, null, { toLL, h: last[n.uuid]?.h ?? 9 + i, now: 100 + i })));
    assert.equal(J(CONT).u, J(BODY).cur, 'Continue is offered for the person who owns the body');
    const back = last[n.uuid];
    if (back) {
      assert.ok(Math.hypot((J(CONT).lat - back.at.lat) * 111e3, (J(CONT).lon - back.at.lon) * 88.4e3) < 5, 'place within 5 m');
      assert.ok(Math.abs(J(CONT).h - back.h) * 60 < 1, 'clock within a minute');
      assert.equal(J(QK).won, back.won, 'same wallet');
      assert.deepEqual(J(LIFE).n, back.needs, 'same needs');
    }
    // 이 사람으로 산 몫: 돈을 쓰고 욕구가 바뀌고 조금 걸었다
    const q = J(QK); q.won -= 1000 * (i + 1); ls.setItem(QK, JSON.stringify(q));
    const needs = { hun: 40 + i, ene: 60 - i, fun: 50, soc: 30 + i, hyg: 70 };
    ls.setItem(LIFE, JSON.stringify({ ...J(LIFE), n: needs }));
    const at = { lat: go.lat + 1e-4 * (i + 1), lon: go.lon };
    last[n.uuid] = { at, h: 9.5 + i / 10, won: q.won, needs };
  };
  for (let i = 0; i < 6; i++) play(i % 2 ? B : A, i);
  console.log('resume-spot: alternate 3x ok');
} finally {
  for (const [k, d] of Object.entries(saved)) if (d) Object.defineProperty(globalThis, k, d); else delete globalThis[k];
}
console.log('resume-spot: ok');
