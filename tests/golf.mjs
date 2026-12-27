// Screen golf: the flight of the ball, the clubs, the lies, the hole, the count of a round, and the game wired to the shop's menu.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as C from '../public/interact/golf-core.js';

const open = { len: 9999, wide: 9999, green: 0, sand: [-99, 0, 0] }, full = i => C.shot(open, 0, 0, i, 1, 0, 'fairway');
// ---- flight: every longer club carries further; the driver of an average adult carries 160 to 200 m and climbs 12 to 30 m; a wedge stops soon
{ const s = C.CLUBS.map((c, i) => full(i)); for (let i = 1; i < C.PUTTER; i++) assert.ok(s[i].carry < s[i - 1].carry, C.CLUBS[i][0]);
  assert.ok(s[0].carry > 160 && s[0].carry < 200, `driver ${s[0].carry.toFixed(0)} m`); const top = Math.max(...s[0].path.map(p => p[2])); assert.ok(top > 12 && top < 30, `apex ${top.toFixed(0)} m`);
  assert.ok(s[6].carry > 50 && s[6].carry < 75 && s[6].x - s[6].carry < 10, 'sand wedge'); assert.ok(s[0].x - s[0].carry > s[5].x - s[5].carry, 'a low ball runs further than a high one');
  assert.equal(s[C.PUTTER].carry, 0); assert.ok(s[C.PUTTER].path.every(p => p[2] === 0), 'a putt stays on the ground');
  for (const q of s) assert.ok(Math.abs(q.y) < 1e-9 && q.path.every(p => p.every(Number.isFinite)), 'straight and finite'); }
// less strength, less far; to the right goes right; rough and sand take distance away
assert.ok(C.shot(open, 0, 0, 3, 0.6, 0, 'fairway').x < full(3).x * 0.75); assert.ok(C.shot(open, 0, 0, 3, 1, 0.1, 'fairway').y > 8);
assert.ok(C.shot(open, 0, 0, 3, 1, 0, 'rough').carry < full(3).carry * 0.9 && C.shot(open, 0, 0, 3, 1, 0, 'sand').carry < full(3).carry * 0.6);
// air: lift holds the ball up longer than a bare parabola would, and drag brings it down slower than it left
{ const c = C.CLUBS[0], bare = 2 * c[1] * Math.sin(c[2] / 57.2958) / C.G, f = full(0), air = f.path.findIndex((p, i) => i > 3 && p[2] === 0) / 60; assert.ok(air > bare * 1.2 && air < bare * 2.5, `in the air ${air.toFixed(1)} s, bare ${bare.toFixed(1)} s`); const a = f.path[1], b = f.path[2]; assert.ok(Math.hypot(b[0] - a[0], b[2] - a[2]) * 60 < c[1]); }
// ---- the course: 18 made up holes, par 72, lengths that fit their par, and the ground they are made of
const H = C.course(); assert.equal(H.length, 18); assert.equal(H.reduce((a, h) => a + h.par, 0), 72);
for (const h of H) { assert.ok(h.par === 3 ? h.len >= 100 && h.len <= 200 : h.par === 4 ? h.len >= 280 && h.len <= 400 : h.len >= 420 && h.len <= 520); assert.equal(C.lie(h, 0, 0), 'tee'); assert.equal(C.lie(h, h.len / 2, 0), 'fairway'); assert.equal(C.lie(h, h.len / 2, h.wide / 2 + 3), 'rough'); assert.equal(C.lie(h, h.len / 2, C.OB + 1), 'ob'); assert.equal(C.lie(h, h.len, 0), 'green'); assert.equal(C.lie(h, h.sand[0], h.sand[1]), 'sand'); assert.ok(Math.hypot(h.sand[0] - h.len, h.sand[1]) > h.green + 0.5, 'the bunker is beside the green, not on it'); }
// ---- the hole: a putt of the right strength drops, a hard one runs over, one aimed aside misses
{ const h = H[0], v = d => Math.sqrt(2 * C.GREEN_SLOW * d) / C.CLUBS[C.PUTTER][1];
  assert.ok(C.shot(h, h.len - 5, 0, C.PUTTER, v(5.5), 0).holed); const hard = C.shot(h, h.len - 5, 0, C.PUTTER, v(14), 0); assert.ok(!hard.holed && hard.x > h.len + 2, 'too fast to drop');
  const wide = C.shot(h, h.len - 5, 0, C.PUTTER, v(5.5), 0.03); assert.ok(!wide.holed && Math.abs(wide.x - h.len) < 1.5);
  const rolled = C.shot(h, h.len - 8, 0, C.PUTTER, v(3), 0); assert.ok(Math.abs(rolled.x - (h.len - 5)) < 0.15, 'the green slows the ball as its number says'); }
// ---- the count
{ const r = C.round(), h = r.hole; assert.equal(r.lie, 'tee'); assert.ok(Math.abs(r.line) < 1e-9 && r.left === h.len);
  const ob = r.play(0, 1, 0.45); assert.equal(ob.what, 'ob'); assert.equal(r.strokes, 2); assert.equal(r.x, 0, 'played again from the same spot');
  for (let i = 0; i < 20 && r.i === 0; i++) r.play(6, 0.2, 1.4); assert.equal(r.card[0], h.par * 2, 'given up at double par'); assert.equal(r.i, 1); assert.equal(r.strokes, 0); }
{ const r = C.round(); r.x = r.hole.len - 3; const a = r.play(C.PUTTER, Math.sqrt(2 * C.GREEN_SLOW * 2.6) / 7, r.line + 0.05); assert.equal(a.what, 'concede'); assert.equal(r.card[0], 2, 'the conceded putt is counted'); }
// a careful player (straight at the pin, the club for the distance) goes round near par; a careless one does not
function play(err) { const r = C.round(); let n = 0; while (!r.done && n++ < 500) { const club = C.pick(r.left, r.lie), p = club === C.PUTTER ? Math.sqrt(2 * C.GREEN_SLOW * (r.left + 0.4)) / 7 : r.left / C.reachOf(club); r.play(club, Math.min(1, p * (1 + err * ((n % 3) - 1))), r.line + err * (n % 2 ? 1 : -1)); } return r; }
{ const good = play(0.01), bad = play(0.12); assert.ok(good.done && good.card.length === 18 && bad.done); assert.ok(good.total >= 60 && good.total <= 80, `careful: ${good.total}`); assert.ok(bad.total > good.total + 8, `careless: ${bad.total}`); assert.ok(bad.card.every((s, i) => s >= 1 && s <= H[i].par * 2)); assert.equal(good.over, good.total - 72); assert.equal(good.play(0, 1, 0), null); }
assert.equal(C.pick(3, 'green'), C.PUTTER); assert.equal(C.pick(400, 'tee'), 0); assert.equal(C.pick(400, 'fairway'), 1); assert.equal(C.pick(60, 'fairway'), 6); assert.ok(C.reachOf(C.pick(140, 'fairway')) >= 140);
assert.equal(C.nameOf(1, 3), '홀인원'); assert.equal(C.nameOf(3, 4), '버디'); assert.equal(C.nameOf(4, 4), '파'); assert.equal(C.nameOf(5, 4), '보기'); assert.equal(C.nameOf(8, 4), '더블 파');
// the same round twice is the same
assert.deepEqual(play(0.05).card, play(0.05).card);

// ---- wired
const J = JSON.parse(fs.readFileSync(new URL('../public/data/city-interact.json', import.meta.url), 'utf8')), src = fs.readFileSync(new URL('../public/interact/city-interact.js', import.meta.url), 'utf8'), en = JSON.parse(fs.readFileSync(new URL('../public/i18n/en.json', import.meta.url), 'utf8'));
assert.deepEqual(J.menu.golf[0].slice(1), [30000, 'golf']); assert.ok(J.t.golf.includes('{n}') && J.t.golfStop.includes('{h}'));
assert.ok(/fx === 'golf'\) return golfGame\(\)/.test(src) && /import\('\.\/golf-game\.js'\)/.test(src) && !/^import .*golf/m.test(src), 'loaded on demand');
for (const c of C.CLUBS) assert.ok(en[c[0]], c[0]); for (const k of ['홀인원', '이글', '버디', '파', '보기', '더블 보기', '트리플 보기', '더블 파', '앨버트로스']) assert.ok(en[k], k);
assert.ok(fs.readFileSync(new URL('../public/ui/things-to-do.js', import.meta.url), 'utf8').includes("['스크린골프',"));
console.log('golf ok');
