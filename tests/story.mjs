// 이어지는 이야기 (public/god/story.js), 자리를 비운 사이 (public/god/lately.js), 연속 기록 (public/lib/streak.js)
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as S from '../public/god/story.js';
import * as A from '../public/god/lately.js';
import { nextStreak, alive, streakWon, GO, WARP, TOP } from '../public/lib/streak.js';
import { fill } from '../public/lib/josa-fill.js';
const J = JSON.parse(fs.readFileSync(new URL('../public/data/god/stories.json', import.meta.url)));
const en = JSON.parse(fs.readFileSync(new URL('../public/i18n/en.json', import.meta.url)));
const CI = JSON.parse(fs.readFileSync(new URL('../public/data/city-interact.json', import.meta.url)));
const day = n => new Date(Date.UTC(2026, 11, 20 + n)).toISOString().slice(0, 10);

// 글: 이야기마다 사흘, 결말 셋, 모든 글에 영어. 할 일은 게임에서 실제로 할 수 있는 것
const sold = new Set(Object.values(CI.menu).filter(Array.isArray).flat().map(r => r[2]).concat('talk', 'jeong', 'flash'));
const texts = [];
for (const [k, K] of Object.entries(J.k)) {
  assert.equal(K.s.length, 3, k); for (const f of ['end', 'e', 'p', 'm']) assert.equal(K[f].length, 3, k + f);
  for (const c of K.s) assert.ok((c.k === 'meet' || c.k === 'stay') && c.w && c.s1 && c.s2, k + ' has the person there');
  texts.push(K.t, K.h0, ...K.end, ...K.e, ...K.p, ...K.m);
  // 결말에 남는 선택: 이야기마다 하나, 고를 수마다 한 줄. 혼자 해도 같은 것을 고른다
  const p = K.pick, x = { k, i: p.i, g: [], p: {} }, q = S.choice(x, J), w = K.s[p.i].w; assert.equal(p.e.length, 3, k); assert.equal(p.m.length, 3, k); assert.ok(q.q && q.o.length === 3 && q.b.length === 3, k);
  assert.ok(p.o || ['quiz', 'dress'].includes(w), k); assert.equal(!!p.low, w === 'quiz' && !K.s[p.i].x.any, k); assert.equal(S.choice({ ...x, i: p.i ? 0 : 1 }, J), null);
  q.o.forEach((_, j) => assert.ok(p.e[q.at(j)] && p.m[q.at(j)])); assert.equal(S.echo(x, J), ''); if (p.low) { assert.equal(q.at(0), 2); assert.equal(q.at(1), 0); }
  texts.push(q.q, ...q.o, ...q.b, ...p.e, ...p.m);
  K.s.forEach((c, i) => {
    texts.push(c.t, c.a, c.r, c.h); if (c.w) texts.push(c.s1, c.s2); if (c.am) texts.push(c.am); if (i < 2) texts.push(c.y, c.n);
    for (const f of c.fx || []) assert.ok(sold.has(f), `${k} ${f}`); if ('v' in c) assert.ok(c.v > 0); assert.ok(['h', 'l', 'w'].includes(c.to));
  });
}
for (const t of [...texts, ...Object.values(A.T), ...Object.values(A.BED), ...A.THANKS.map(x => x[0])]) {
  assert.ok(en[t], 'en ' + t); assert.ok(!/[가-힣]/.test(en[t]), t);
  assert.deepEqual((en[t].match(/\{\w+\}/g) || []).sort(), (t.match(/\{\w+\}/g) || []).sort(), 'slots ' + t);
}
assert.ok(Object.keys(J.k).length >= 18);
assert.ok(J.gift[0][0] > 0 && J.gift[2][1] > J.gift[1][1], 'skipping is not punished, helping pays more');

// 사람에게 맞는 이야기
const an = { home: { lat: 37.5, lon: 127, label: '집' }, work: { lat: 37.51, lon: 127, label: '일터' }, leisure: { lat: 37.52, lon: 127, label: '서울숲' } };
const P = (uuid, age, occupation, family_type = '혼자 거주') => ({ uuid, age, occupation, family_type, displayName: '김하나', anchors: an });
const f = (n, sit) => S.fits(n, S.snap(n, '이두리'), sit);
assert.equal(f(P('a', 30, '전직 바텐더, 현재 구직중'))[0], 'interview');
assert.ok(!f(P('a', 70, '무직')).includes('interview') && f(P('a', 70, '무직')).includes('walk'));
assert.equal(f(P('a', 45, '소규모 상점 경영자'))[0], 'shop');
assert.ok(f(P('a', 45, '사무 보조원', '배우자,자녀와 거주')).includes('parent') && !f(P('a', 45, '사무 보조원', '어머니와 동거')).includes('parent'));
assert.equal(f(P('a', 45, '사무 보조원'), 'st_family')[0], 'parent');
assert.deepEqual(f(P('a', 15, '학생')), []);
const all = JSON.parse(fs.readFileSync(new URL('../public/data/npc/seoul-citizens.json', import.meta.url))).citizens;
for (const n of all) assert.ok(+n.age < 19 || S.fits(n, S.snap(n, '친구')).length, 'every adult has a story ' + n.uuid);

// Play every help pattern and saved reply for the neighbourhood stories.
// Leave several calendar days between visits and restore the journal each time.
for (const [key, anchor] of [
  ['bookswap','h'], ['portrait','l'], ['supper','w'],
  ['umbrella','h'], ['scoreboard','l'], ['radio','w'], ['seedling','h'],
  ['touchline','l'], ['bottle','h'], ['echomap','l'], ['curtain','l']]) {
  const n = P('reader', 42, '사무직'), p = S.snap(n, '친구');
  assert.ok(S.fits(n, p).includes(key));
  assert.ok(!S.fits(n, { ...p, [anchor]: null }).includes(key));
  assert.ok(J.k[key].s.every(c => c.to === anchor));
  // A returning player can draw the new story without resetting the old journal.
  const std = Object.keys(J.k).filter(k => k !== key).map(k => ['other', k, day(-10), 2]);
  assert.equal(S.cast({ std }, [{ n, p }], day(0)).k, key);
  for (const c of J.k[key].s) {
    if (c.w === 'stay') assert.ok(c.k === 'stay' && c.s > 0 && c.s < 240);
    if (c.w === 'greet') assert.equal(c.x.n, 3);
  }
  for (let mask = 0; mask < 8; mask++) for (const answer of mask & 2 ? [0, 1, 2] : [null]) {
    let s = { st: { reader: { k: key, i: -1, g: [], d: day(0), p } } };
    for (let i = 0; i < 3; i++) {
      const today = day(1 + 4 * i);
      S.roll(s, today, J);
      const x = s.st.reader;
      assert.equal(x.i, i);
      if (i) assert.equal(S.view(x, J).was, J.k[key].s[i-1][mask & (1 << (i-1)) ? 'y' : 'n']);
      if (mask & (1 << i)) {
        const question = S.choice(x, J);
        assert.ok(S.hit(x, today, question ? question.at(answer) : null));
        assert.ok(!S.hit(x, today, 0));
      }
      s = JSON.parse(JSON.stringify(s));
    }
    S.roll(s, day(14), J);
    const x = s.st.reader, view = S.view(x, J);
    assert.equal(view.end, mask === 7 ? 3 : mask ? 2 : 1);
    assert.equal(view.echo, answer == null ? '' : J.k[key].pick.e[answer]);
    assert.equal(S.echo(x, J, 'm'), answer == null ? '' : J.k[key].pick.m[answer]);
    assert.equal(s.std.length, 1);
  }
}
assert.ok(!f(P('student', 22, '대학생')).includes('supper'));
assert.ok(!f(P('retired', 72, '은퇴')).includes('supper'));

for (const occupation of ['대학생', '구직 중', '은퇴', '']) {
  assert.ok(!f(P('listener', 32, occupation)).includes('radio'));
}
assert.ok(!f(P('watch', 63, '은퇴')).includes('touchline'));

// 날마다 오는 사람: 3주 동안 같은 이야기를 두 번 보지 않는다 (예전에는 5일째에 되풀이됐다)
{ const day = d => new Date(Date.UTC(2027, 0, 1 + d)).toISOString().slice(0, 10), A = all.filter(n => +n.age >= 19), kinds = new Set();
  for (let run = 0; run < 40; run++) {
    const s = {}, met = [A[run * 37 % A.length]], seen = [];
    for (let d = 0; d < 21; d++) {
      S.roll(s, day(d), J); met.push(A[(run * 101 + d * 733) % A.length]);
      const x = S.cast(s, [met[0], ...met.slice(-6).reverse()].map(n => ({ n, p: S.snap(n, '친구') })), day(d)); if (x) { seen.push(x.k); kinds.add(x.k); }
      for (const x of Object.values(s.st)) S.hit(x, day(d));
    }
    assert.ok(seen.length >= 9, 'stories keep coming ' + seen.length); assert.equal(new Set(seen).size, seen.length, 'no repeat in three weeks: ' + seen);
  }
  assert.ok(kinds.size >= 16, 'most stories turn up ' + [...kinds]);
}

// 사흘 내내 도운 이야기, 다 놓친 이야기, 며칠 안 들어온 이야기
const run = plan => {
  const s = {}, n = P('u1', 30, '무직'); let d = 0;
  assert.ok(S.cast(s, [{ n, p: S.snap(n, '이두리') }], day(d))); assert.equal(s.st.u1.i, -1);
  assert.equal(S.cast(s, [{ n: P('u2', 30, '무직'), p: S.snap(n, 'x') }], day(d)), null, 'one new story a day');
  assert.deepEqual(S.roll(s, day(d), J), [], 'same day keeps still');
  for (const [away, help] of plan) { d += away; assert.equal(S.roll(s, day(d), J).length, 1); if (help) { assert.ok(S.hit(s.st.u1, day(d))); assert.ok(!S.hit(s.st.u1, day(d)), 'once a day'); } }
  S.roll(s, day(++d), J); return { s, x: s.st.u1, d };
};
let r = run([[1, 1], [1, 1], [1, 1]]); assert.equal(r.x.end, 3); assert.deepEqual(r.x.g, [1, 1, 1]);
r = run([[1, 1], [1, 0], [1, 1]]); assert.equal(r.x.end, 2);
r = run([[5, 1], [9, 1], [30, 1]]); assert.equal(r.x.end, 3, 'days away do not count as missed');
r = run([[1, 0], [1, 0], [1, 0]]); assert.equal(r.x.end, 1);
{ const { s, d, x } = r, n = P('u1', 30, '무직'), p = S.snap(n, '이두리'), k = x.k;
  assert.equal(S.view(x, J).gift[1], 0);
  S.roll(s, day(d + 1), J); assert.ok(!s.st.u1);
  assert.equal(S.cast(s, [{ n, p }], day(d + 1)), null, 'rest between stories');
  assert.notEqual(S.cast(s, [{ n, p }], day(d + S.REST)).k, k, 'a different story next time'); }
// 고른 것이 결말을 바꾼다: 연습을 많이 틀리면 다 도왔어도 가장 좋은 결말은 아니고, 취향은 한 줄만 바꾼다
{ const end = (k, c) => { const s = { st: { u: { k, i: 2, d: day(0), ok: 1, g: [1, 1], p: {}, c } } }; S.roll(s, day(1), J); const v = S.view(s.st.u, J); return [v.end, v.echo]; };
  assert.equal(end('interview', 0)[0], 2); assert.equal(end('interview', 1)[0], 3); assert.equal(end('interview')[0], 3); assert.equal(end('interview')[1], '');
  for (const k of Object.keys(J.k)) { assert.equal(new Set([0, 1, 2].map(c => end(k, c)[1])).size, 3, k); if (!J.k[k].pick.low) for (const c of [0, 1, 2]) assert.equal(end(k, c)[0], 3, k); }
  assert.deepEqual([S.grade(3, 3), S.grade(2, 3), S.grade(1, 3), S.grade(1, 2), S.grade(0, 2)], [2, 1, 0, 1, 0]);
  const y = { i: 1, ok: 0 }; S.hit(y, 'd', 0); assert.equal(y.c, 0); const z = { i: 1, ok: 0 }; S.hit(z, 'd', null); assert.ok(!('c' in z)); }
// 어제 한 일에 따라 오늘 글이 달라진다
{ const mk = g => S.view({ k: 'exam', i: 1, g: [g], p: {} }, J); assert.notEqual(mk(1).was, mk(0).was); }
// 한꺼번에 둘까지, 사람마다 하나
{ const s = {}; for (let i = 0; i < 6; i++) { S.roll(s, day(i), J); S.cast(s, [0, 1, 2, 3].map(j => { const n = P('m' + j, 30, '무직'); return { n, p: S.snap(n, '이두리') }; }), day(i)); assert.ok(Object.values(s.st).filter(x => !x.end).length <= S.MAX); } }

// 연속: 하루 빠져도 이어지고 이틀이면 끊긴다. 보너스는 정해진 데서 멈춘다
assert.equal(nextStreak(day(0), 4, day(1)), 5); assert.equal(nextStreak(day(0), 4, day(2)), 5); assert.equal(nextStreak(day(0), 4, day(3)), 1); assert.equal(nextStreak('', 0, day(0)), 1); assert.equal(nextStreak(day(0), 4, day(0)), 4);
assert.equal(alive(day(0), 4, day(2)), 4); assert.equal(alive(day(0), 4, day(3)), 0);
assert.equal(streakWon(1), 0); assert.ok(streakWon(3) > streakWon(2)); assert.equal(streakWon(TOP), streakWon(99)); assert.ok(GO > WARP);

// 어젯밤, 그사이, 도운 사람 소식: 같은 날에는 늘 같다
const n = { ...P('z', 40, '사무 보조원'), plan: [[0, 8, 'home_rest', 'home'], [9, 18, 'work_focus', 'work'], [18.5, 19.5, 'park_leisure', 'leisure'], [20, 24, 'home_rest', 'home']] }, at = Date.parse('2026-12-10T10:00:00+09:00');
assert.equal(A.night(n, { sit: 'st_work', now: at }).k, 'walk'); assert.equal(A.night(n, { sit: 'st_work', now: at }).bed, 'st_work'); assert.equal(A.night({ ...n, plan: [[9, 20.5, 'work_focus', 'work']] }, { now: at }).v.t, '20:30');
assert.equal(A.night(n, { now: Date.parse('2026-11-25T10:00:00+09:00') }).k, 'pay'); assert.equal(A.since(n, 12).k, 'nWork'); assert.equal(A.since(n, 23).k, 'nHome');
const o = { day: day(3), sit: () => 'lonely', need: new Set(['lonely']) }; assert.equal(A.helped([], o), null);
const kinds = new Set(); for (let i = 0; i < 60; i++) { const h = A.helped(['p' + i], o); assert.deepEqual(h, A.helped(['p' + i], o)); kinds.add(h.k); } assert.ok(kinds.has('thanks') && kinds.has('bad'));
for (let i = 0; i < 20; i++) assert.notEqual(A.helped(['p' + i], { ...o, told: () => true }).k, 'thanks'); // 같은 도움에 두 번 고맙다고(돈을) 보내지 않는다
assert.equal(fill('{f}랑 {n}를', { f: '김하늘', n: '이두리' }), '김하늘이랑 이두리를');
// 카드 (story-card.js): 단추에는 동네 이름만, 행정구역이 아닌 이름은 그대로. 머리에는 며칠째인지와 빠진 날이 보인다
{ const C = await import('../public/god/story-card.js');
  for (const [a, b] of [['서울특별시 강남구 논현2동', '논현2동'], ['경기도 성남시 분당구 정자동', '정자동'], ['서울 강남구', '강남구'], ['세종특별자치시 한솔동', '한솔동'], ['여의도 한강공원', '여의도 한강공원'], ['서울숲', '서울숲'], ['집 앞 골목', '집 앞 골목'], ['', '']]) assert.equal(C.near(a), b, a);
  assert.equal(C.dist(3), '10 m'); assert.equal(C.dist(424), '420 m'); assert.equal(C.dist(996), '1.0 km'); assert.equal(C.dist(2340), '2.3 km');
  const h = C.head({ i: 'walk', name: '<b>', at: 3, of: 3, g: [1, 0] }); assert.ok(h.includes('&lt;b&gt;') && h.includes('3/3'));
  assert.deepEqual([...h.matchAll(/<i class="(\w*)">/g)].map(m => m[1]), ['y', 'n', 'now']);
  // 이야기마다 제 선 그림이 있고 카드에 그림 글자가 섞이지 않는다
  for (const k of Object.keys(J.k)) assert.ok(C.ICON[k], 'icon ' + k); assert.equal(new Set(Object.values(C.ICON)).size, Object.keys(C.ICON).length);
  assert.equal(C.bare('🌅 어젯밤 김하나 씨'), '어젯밤 김하나 씨'); assert.equal(C.bare('3명'), '3명');
  assert.doesNotMatch(C.line('🌅 어젯밤', 'sleep') + C.soft('푹 잤대요', 'sleep') + C.meta('420 m', '+60 XP', 'done'), /\p{Extended_Pictographic}/u);
  assert.ok(!C.head({ i: 'sleep', name: '김하나' }).includes('sc-d')); }
console.log('[PASS] stories, news while away, streaks, en keys');
