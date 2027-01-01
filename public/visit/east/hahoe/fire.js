// The fire play on the river below Buyongdae: ropes with burning bags, bundles thrown from the cliff at the call, lamps in egg shells, a boat.
import * as R from './plan.js';
import { visitor } from '../../../lib/visitor.js';
import { createSite } from '../site.js';
import { createCrowd, rows, settle } from '../crowd.js';
import { createGlow, rgb } from '../glow.js';
import { createShow, program, nextOf, clock } from '../when.js';
import { posePlayer, PLAYER } from '../people.js';
import { dress } from './masks.js';
import { sound, heard } from '../sound.js';

const LINES = 0, BOAT = 1, CROWD = 2 + 3 * PLAYER, SPARKS = 4, EGGS = 46, FALL = 380, { sin, cos, PI, max, min } = Math;
export function createFire(K) {
  const { THREE, G } = K, O = R.RIVER, show = createShow(), feel = { cheer: 0, hop: 0, clap: 0, film: 0 }, folk = Array.from({ length: 3 }, (_, i) => ({ i, x: 0, y: 0, z: 0, yaw: 0, arms: [[-.6, .1], [-.7, -.1]], legs: [-1.4, -1.4], dip: 0, nod: [0, 0, 0] }));
  let y0 = 0, water = 0, top = 0, foot = 0, F = null, thrown = -1, called = 0, song = 0;
  const S = createSite(K, {
    at: O.beach, r: 230, seen: 520, phase: () => ropesUp(),
    *build(S, T) {
      y0 = S.ground(...O.beach); water = S.water(...O.water) - y0; foot = S.ground(...O.rope) - y0;
      // the edge of the cliff in the terrain of the game: the highest ground near the place on the map
      let c = O.cliff; for (let i = 0; i < 40; i++) { const x = O.cliff[0] + (i % 5 - 2) * 12, z = O.cliff[1] - (i / 5 | 0) * 9; if (K.G().heightAt(x, z) > K.G().heightAt(...c) + .5) c = [x, z]; } top = max(foot + 12, K.G().heightAt(...c) - y0 + 2.5); yield;
      if (!ropesUp()) { S.crowd = createCrowd(T, CROWD, [], [0, 0, 0]); T.box(LINES, 0x5a4330, 0, .5, 0, .08, 1, .08).box(LINES, 0xe9dfc6, 0, 1.05, .03, .9, .5, .03); S.mesh(CROWD, O.beach[0], y0, O.beach[1], { reach: 4 }); S.R.put(LINES, 0, 0, 0); return; }
      const n = R.ROPES * R.BAGS * SPARKS, a = [], b = []; F = createGlow(THREE, n + EGGS + FALL, 'rain', [O.beach[0], y0, O.beach[1]], { size: .24, reach: 320, name: 'visit-julbul' }); const HOT = rgb(0xffb45a, 1.5), RED = rgb(0xff4a12, 1.1);
      for (let j = 0; j < R.ROPES; j++) {
        const dx = (j - (R.ROPES - 1) / 2) * O.gap; a[0] = O.rope[0] - O.beach[0] + dx * .7; a[1] = foot + 5.5; a[2] = O.rope[1] - O.beach[1]; b[0] = c[0] - O.beach[0] + dx * 1.6; b[1] = top; b[2] = c[1] - O.beach[1]; const sag = min(9, (top - foot) * .18);
        const pts = Array.from({ length: 21 }, (_, i) => R.rope(a, b, i / 20, sag)); for (let i = 0; i < 20; i++) T.skin(LINES, [[...pts[i], .025, .025, 0x5a4a34], [...pts[i + 1], .025]], 3, false); T.skin(LINES, [[a[0], foot, a[2], .1, .1, 0x5a4330], [a[0], foot + 5.6, a[2], .07]], 5);
        for (let i = 0; i < R.BAGS; i++) { const u = .03 + .94 * (i + .5) / R.BAGS, p = R.rope(a, b, u, sag); for (let q = 0; q < SPARKS; q++) spark((j * R.BAGS + i) * SPARKS + q, p, 3 + 2.6 * ((i * .37 + q * .29) % 1), .5, 1.1, u * .98, HOT, RED); } yield;
      }
      for (let i = 0; i < EGGS; i++) spark(n + i, [O.water[0] - O.beach[0] - 40 + (i * 37 % 80), water + .12, O.water[1] - O.beach[1] - 18 + (i * 23 % 40)], 60, 0, 0, 0, rgb(0xffd08a, 1.6), rgb(0xffd08a, 1.6));
      for (let i = 0; i < FALL; i++) spark(n + EGGS + i, [b[0] - 26 + (i % 5) * 13 + 3 * sin(i * 7), top - 1, b[2] + 3], 4.5, 1.5 + (i % 7) * .5, 6 + (i % 4), 1.5, HOT, RED); F.touch(); S.show(F.points); yield;
      boat(T); for (const f of folk) dress(T, 2 + f.i * PLAYER, ['yangban', 'seonbi', 'bearer'][f.i]); yield;
      const look = Math.atan2(O.water[0] - O.beach[0], O.water[1] - O.beach[1] - 30), L = rows(56, O.beach, look, { wide: 40, gap: 1.2, deep: 1.7 }).map((p, i) => ({ ...p, sit: i % 6 !== 5 })).sort((p, q) => p.k - q.k); S.crowd = createCrowd(T, CROWD, settle(L, S.free, S.ground, y0, 3), [O.beach[0], y0, O.beach[1]], { winter: S.day.m > 9, seed: 23, lit: .1 });
      S.mesh(CROWD + S.crowd.bones, O.beach[0], y0, O.beach[1], { reach: 240 }); S.R.put(LINES, 0, 0, 0);
    },
    step(S, dt) {
      if (!F) return; const p = S.P, day = S.day, row = S.wet ? null : program(R.FIRES, day), was = show.step(dt, row, day, () => R.FIRE_SECONDS), near = heard(p, ...O.beach, 60), t = show.t, on = !!show.row;
      if (was === 'begin') { called = 0; thrown = -1; K.say('🔥 하회선유줄불놀이가 시작되었습니다. 밧줄의 숯봉지에 불이 옮겨 붙습니다'); sound('jing', near); }
      F.points.visible = on; F.U.uT.value = S.t; F.U.uK.value = on ? R.lit(t) : 0;
      // the bundles: every half minute somebody calls, or the player does
      if (on && thrown < 0 && t > 40 && t % 32 < dt) call(false); if (thrown >= 0) { thrown += dt; F.U.uFall.value = thrown / 9; if (thrown > 9) { thrown = -1; F.U.uFall.value = -1; } }
      feel.cheer = thrown >= 0 && thrown < 3 ? 1 - thrown / 3 : 0; feel.film = on ? .3 : 0; S.crowd.step(S.R, dt, on ? 1 : 0, feel);
      const drift = 26 * sin(S.t * .045), bx = O.water[0] - O.beach[0] + drift, bz = O.water[1] - O.beach[1] + 8; if (on) { S.R.put(BOAT, bx, water + .02 * sin(S.t), bz, PI / 2, .015 * sin(S.t * .9)); for (const f of folk) { f.x = bx - 1.6 + f.i * 1.5; f.y = water + .3 - .74; f.z = bz; f.yaw = f.i ? -PI / 2 : PI / 2; f.nod[1] = .3 * sin(S.t * .4 + f.i); f.arms[1][0] = f.i === 1 ? -1.2 - .3 * max(0, sin(S.t * .5)) : -.7; posePlayer(S.R, 2 + f.i * PLAYER, f); } } else S.R.hide(BOAT, 1 + 3 * PLAYER);
      if (on && (song -= dt) < 0) { song = 1.1; sound(['wire', 'bubble', 'wire', 'jing'][Math.floor(S.t) % 4], near * .16); }
    },
    offers(S, offer) {
      if (!show.row) return offer(...O.beach, 3, '🔥', '줄불놀이 날짜 보기', dates);
      const p = S.P, live = () => show.row && !S.wet && thrown < 0 && show.t > 12 && Math.hypot(p.x - O.beach[0], p.z - O.beach[1]) < 60;
      if (!live()) return;
      const current = visitor(K), turn = show.turn, day = S.day.n;
      offer(p.x, p.z, .5, '🔥', '"낙화야!" 외치기', () => {
        if (!current() || !K.onFoot() || !live() || turn !== show.turn || day !== S.day.n) return;
        call(true); G().hands?.react?.('cheer', { seconds: 1.6 });
      });
    },
    leave() { F = null; show.row = null; show.key = ''; },
  });
  /** ropes and crowd are there on the day itself, from the afternoon on */
  const ropesUp = () => { const n = nextOf(R.FIRES, S.day); return !!show.row || !!program(R.FIRES, S.day) || (n?.in === 0 && n.row.from - S.day.h < 6); };
  function spark(i, p, life, v, g, order, c0, c1) { F.from.set(p, i * 3); F.to.set([life, v, g], i * 3); F.col.set(c0, i * 3); F.col2.set(c1, i * 3); F.seed.set([(i * .618034) % 1, (i * .7548) % 1, (i * .5698) % 1, order], i * 4); }
  function boat(T) { const W = 0x7a5a3a; T.skin(BOAT, [[0, .1, -4.2, .3, .05, W], [0, .08, -2.6, .75, .14, W], [0, .06, 0, .9, .16, W], [0, .08, 2.6, .75, .14, W], [0, .16, 4.4, .25, .05, W]], 8, false); for (const s of [-1, 1]) T.box(BOAT, 0x6a4c30, s * .82, .3, 0, .06, .3, 5.4); T.lit = 1; for (const z of [-3.6, 3.8]) T.box(BOAT, 0xffc27a, 0, 1.0, z, .24, .32, .24); T.lit = 0; for (const z of [-3.6, 3.8]) T.box(BOAT, W, 0, .5, z, .04, .9, .04); }
  function call(mine) {
    thrown = 0; const near = heard(S.P, ...O.beach, 60); sound('cheer', mine ? .7 : near * .6); sound('shell', near * .25, .9); if (!mine) return; called++; const first = called === 1 && S.once('nakhwa', 40); K.say(first ? '🔥 "낙화야!" 절벽 위에서 불붙은 솔가지 더미가 떨어집니다' : '🔥 다시 한번 "낙화야!" 불의 폭포가 쏟아집니다');
  }
  function dates() { const n = nextOf(R.FIRES, S.day); if (n) K.say(S.day.y === 2026 && n.date.y === 2026 ? '🔥 다음 줄불놀이는 {m}월 {d}일 {t}입니다. 관람료 {w}원' : '🔥 지금은 줄불놀이 철이 아닙니다. 2026년에는 5월부터 10월까지 열 번 열렸고 관람료는 {w}원이었습니다', { m: n.date.m, d: n.date.d, t: clock(n.row.from), w: R.FIRE_FEE.toLocaleString() }); }
  return S.expose({ programme: show, get thrown() { return thrown; } });
}
