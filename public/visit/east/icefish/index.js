// The frozen Hwacheoncheon in January: buy a ticket, sit down at a hole, clear it, let the lure down, lift it in an even rhythm and strike.
import * as R from './plan.js';
import { createSite } from '../site.js';
import { startRide } from '../ride.js';
import { createCrowd } from '../crowd.js';
import { dateOf } from '../when.js';
import { sound, heard } from '../sound.js';
import { solidsOf } from '../../../traffic-ext/moving-solids.js';

const FIELD = 0, ROD = 1, LINE = 2, FISH = 3, BUOY = 4, CROWD = 5, { sin, cos, PI, hypot } = Math;
export function create(K) {
  const { G } = K, F = { ...R.FIELD }, at = [F.x, F.z], g = { x: 0, z: 0 }, X = u => F.x + u, Z = v => F.z + v, feel = { cheer: 0, hop: 0, clap: 0, film: 0 };
  let y0 = 0, ice = null, hole = null, seat = null, flop = 0, season = false, near = 0;
  const S = createSite(K, {
    at, r: 180, seen: 420, phase: S => R.inSeason(S.day),
    *build(S, T) {
      const lay = R.layField((x, z) => G().coverAt(x, z) === 3); season = !!lay && R.inSeason(S.day); yield; if (lay) Object.assign(F, lay);
      // the ticket booth stands on the bank, a tongue of ice leads from there to the field
      y0 = S.water(F.x, F.z); [g.x, g.z] = S.clear(X(lay ? -F.bank - 5 : 0), F.z, 1.6, 60); g.x -= F.x; g.z -= F.z; const gy = S.ground(X(g.x), Z(g.z)) - y0, long = lay ? F.bank + 3 - F.hw : 0; yield;
      T.box(FIELD, 0x2d5f8f, g.x, gy + 1.0, g.z, 1.6, 2.0, 1.4).box(FIELD, 0xf2f4f6, g.x, gy + 2.1, g.z, 2.2, .1, 2.0).box(FIELD, 0xbfe2f2, g.x + .81, gy + 1.35, g.z, .02, .7, 1.0).box(FIELD, 0xffffff, g.x + .82, gy + 1.85, g.z, .03, .26, 1.2); yield;
      if (!season) { S.crowd = createCrowd(T, CROWD, [], [0, 0, 0]); S.mesh(CROWD, F.x, y0, F.z, { reach: 45 }); S.R.put(FIELD, 0, 0, 0); return; }
      T.box(FIELD, 0xd9e8ee, 0, F.top - .2, 0, F.hw * 2, .4, F.hd * 2); if (long > 0) T.box(FIELD, 0xeaf2f5, -F.hw - long / 2, F.top - .21, 0, long, .4, 7); for (let i = 0; i < 16; i++) T.box(FIELD, i & 1 ? 0xeaf2f5 : 0xc6dbe4, F.hw * 1.7 * (((i * .618) % 1) - .5), F.top + .002, F.hd * 1.8 * (((i * .381) % 1) - .5), 5 + i % 4 * 2, .006, 3 + i % 3 * 2, { ry: i }); yield;
      for (const [x, z] of R.HOLES) T.skin(FIELD, [[x, F.top + .02, z, .19, .19, 0xf6fafc], [x, F.top + .03, z, .1, .1, 0xf6fafc], [x, F.top + .012, z, .098, .098, 0x16323c], [x, F.top + .012, z, .002]], 7); yield;
      for (let i = 0; i < 18; i++) for (const s of [-1, 1]) { const x = -F.hw + (i + .5) / 18 * F.hw * 2; T.box(FIELD, 0xe8792a, x, F.top + .45, s * (F.hd - .6), .05, .9, .05); if (i < 17) T.box(FIELD, 0xe8792a, x + F.hw / 18, F.top + .8, s * (F.hd - .6), F.hw / 9, .03, .02); }
      // strings of lamps for the night, with little paper fish
      T.lit = 1; for (let k = 0; k < 3; k++) for (let i = 0; i < 15; i++) { const x = -F.hw + 2 + i * 3.4, z = -18 + k * 14, y = 4.2 - .5 * sin(i / 14 * PI * 3) ** 2; T.skin(FIELD, [[x, y, z - .3, .02, .02, 0xffd890], [x, y, z, .07, .14, [0xff9a5a, 0xffe08a, 0x8fd0ff][i % 3]], [x, y, z + .22, .03, .05], [x, y, z + .36, .02, .1]], 5, false); } T.lit = 0; yield;
      T.skin(ROD, [[0, 0, 0, .014, .014, 0x2a5fa8], [0, .1, .12, .012], [0, .34, .5, .005, .005, 0xd9dde0]], 5, false).skin(LINE, [[0, 0, 0, .003, .003, 0xe8ecee], [0, -1, 0, .003]], 3, false);
      T.skin(FISH, [[0, 0, .17, .008, .012, 0x7d8a80], [0, 0, .1, .022, .034, 0x8f9a86], [0, 0, 0, .028, .044, 0xb9bfae], [0, 0, -.1, .014, .024, 0x9aa38f], [0, 0, -.17, .006, .045, 0x7d8a80]], 7, false); for (let i = 0; i < 5; i++) T.box(FISH, 0x4d5a56, .026, .004, .1 - i * .05, .008, .034, .014);
      T.skin(BUOY, [[0, 0, 0, .001, .001, 0xe03a2a], [0, .02, 0, .02, .02, 0xe03a2a], [0, .05, 0, .015, .015, 0xffffff], [0, .06, 0, .001]], 6); yield;
      // anglers sit at every other hole, looking into it
      const L = R.HOLES.filter((_, i) => i % 7 !== 3 && (i * 37) % 10 < 5).map(([x, z], i) => { const a = i * 2.1; return { x: X(x + sin(a) * .62), z: Z(z + cos(a) * .62), y: y0 + F.top, yaw: a + PI + .2 * sin(i * 3), k: (i * .618) % 1, sit: i % 5 !== 2 }; });
      S.crowd = createCrowd(T, CROWD, L, [F.x, y0, F.z], { seed: 13, lit: .12 }); yield; S.mesh(CROWD + S.crowd.bones, F.x, y0, F.z, { reach: 60 }); S.R.put(FIELD, 0, 0, 0); S.block(X(g.x), Z(g.z), .8, .7, 0, y0 + gy + 2);
      const reg = solidsOf(); if (reg) { ice = reg.add([{ low: -.4, top: F.top, pts: [[-F.hw, -F.hd], [F.hw, -F.hd], [F.hw, F.hd], [-F.hw, F.hd]] }, ...long > 0 ? [{ low: -.4, top: F.top, pts: [[-F.hw - long, -3.5], [-F.hw, -3.5], [-F.hw, 3.5], [-F.hw - long, 3.5]] }] : []]); reg.move(ice, F.x, y0, F.z, 0, 1); }
    },
    step(S, dt) {
      if (!season) return; const p = S.P, open = R.isOpen(S.day) && S.G().weather?.mode !== 'rain'; near = heard(p, F.x, F.z, 40); feel.cheer = Math.max(0, feel.cheer - dt); S.crowd.step(S.R, dt, open ? R.isNight(S.day) ? .5 : 1 : 0, feel);
      if (!hole) return S.R.hide(ROD, 4); const e = hole.step(dt); if (e) told(e); const [hx, hz] = seat.hole, y = F.top + .04, dive = hole.state === 'bite' ? .05 * sin(S.t * 40) : 0;
      const s = sin(seat.yaw), c = cos(seat.yaw), rx = hx - s * .5, rz = hz - c * .5, tip = .34 + .25 * hole.lift + (hole.state === 'pull' ? .3 : 0) - dive; S.R.put(ROD, rx, y + .42 + tip - .34, rz, seat.yaw, hole.state === 'bite' ? .25 : -.35 * hole.lift);
      S.R.put(LINE, hx, y + .42 + tip, hz, 0, 0, 0, Math.max(.05, .42 + tip + Math.min(.05, hole.lure))); const float = hole.state === 'wait' || hole.state === 'sink'; if (float || hole.state === 'bite') S.R.put(BUOY, hx, y - .03 - Math.abs(dive) + .06 * hole.lift, hz); else S.R.hide(BUOY);
      if (hole.state === 'pull' && hole.up >= R.PULL - 1 || hole.state === 'done') { flop += dt; S.R.put(FISH, hx, y + (hole.state === 'done' ? .32 : -.05), hz, seat.yaw + 1.2, -PI / 2 + .5 * sin(flop * 17), 0, hole.size / 34); } else S.R.hide(FISH);
    },
    offers(S, offer) {
      const p = S.P; if (S.ride) return offer(p.x, p.z, 1, ...{ skim: ['🥄', '살얼음 걷어 내기'], sink: ['🎣', '미끼가 내려가는 중'], wait: ['🎣', '낚싯대 살짝 들기'], bite: ['❗', '지금 챔질!'], pull: ['🎣', '줄 당겨 올리기'], done: ['🐟', '다시 미끼 내리기'] }[hole.state], press);
      if (!season) return offer(X(g.x + 1.4), Z(g.z), 2.4, '❄️', '산천어축제 안내 보기', about); const paid = K.kept.ticket === S.day.n;
      if (R.isOpen(S.day) && !paid) offer(X(g.x + 1.4), Z(g.z), 2.4, '🎫', '얼음낚시 표 사기 {w}원', pay, { w: R.FEE.toLocaleString() }); else offer(X(g.x + 1.4), Z(g.z), 2.2, '❄️', '산천어축제 안내 보기', about);
      if (paid && R.isOpen(S.day)) { const q = free(p); if (q) offer(X(q[0]), Z(q[1]), 1.6, '🎣', '얼음 구멍에 앉기', () => sitDown(q)); }
    },
    leave() { if (ice) solidsOf()?.remove(ice); ice = null; hole = seat = null; },
  });
  const press = () => { if (hole?.state === 'done') return hole.again(); const e = hole?.press(); if (e) told(e); };
  /** the nearest hole that nobody sits at */
  function free(p) { let best = null, bd = 1.6; for (const h of R.HOLES) { const d = hypot(X(h[0]) - p.x, Z(h[1]) - p.z); if (d < bd && !S.crowd.F.some(f => f.on && hypot(f.x - h[0], f.z - h[1]) < .9)) { bd = d; best = h; } } return best; }
  function sitDown(q) {
    const p = S.P, a = Math.atan2(X(q[0]) - p.x, Z(q[1]) - p.z), x = X(q[0]) - sin(a) * .66, z = Z(q[1]) - cos(a) * .66; hole = R.createHole(); seat = { hole: q, yaw: a };
    if (!startRide(S, { sit: .18, doing: 'rod', place(dt, o) { o.x = x; o.z = z; o.y = y0 + F.top; o.yaw = a; }, leave() { hole = seat = null; } })) { hole = seat = null; return; } if (!K.kept.told) { K.kept.told = 1; K.save(); K.say('🎣 살얼음을 걷고 미끼를 바닥까지 내린 다음, 한 박자씩 쉬며 살짝살짝 들어 주세요'); }
  }
  function told(e) {
    if (e === 'skim' || e === 'clear') sound('slosh', .5); if (e === 'jig') sound('bubble', .25); if (e === 'pull') sound('slosh', .4); if (e === 'bite') { sound('chae', .6); sound('slosh', .5, .05); }
    if (e === 'ground') K.say('미끼가 바닥에 닿았습니다. 조금씩 들었다 놓으세요'); else if (e === 'lost') K.say('놓쳤습니다! 찌가 떨리면 바로 채세요'); else if (e === 'off') K.say('줄이 느슨해져 산천어가 빠져나갔습니다'); else if (e === 'hooked') K.say('물었습니다! 쉬지 말고 당기세요');
    else if (e === 'catch') { const k = K.kept; flop = 0; feel.cheer = 1; sound('cheer', near * .6); k.fish = (k.fish || 0) + 1; k.best = Math.max(k.best || 0, hole.size); K.say(S.once('fish', 45) ? '🐟 {n}cm 산천어를 낚았습니다! 옆자리에서 박수가 나옵니다' : '🐟 {n}cm 산천어! 지금까지 {m}마리, 가장 큰 것은 {b}cm', { n: hole.size, m: k.fish, b: k.best }); }
  }
  function pay() { S.act(async () => { if (!await K.pay(R.FEE)) return K.say('가진 돈이 모자랍니다'); const k = K.kept; k.ticket = S.day.n; k.voucher = (k.voucher || 0) + R.BACK; K.save(); globalThis.__koopSfx?.cue?.('card_pay', .4); K.say('🎫 표를 샀습니다. {w}원은 화천에서 쓰는 상품권으로 돌려받았습니다', { w: R.BACK.toLocaleString() }); }); }
  function about() { const a = dateOf(R.nextFirst(S.day)), b = dateOf(a.n + 22); K.say('❄️ 얼음나라화천 산천어축제 {y}년 1월 {a}일~{b}일, 9시~18시, 밤낚시 21시까지. 얼음낚시 {w}원', { y: a.y, a: a.d, b: b.d, w: R.FEE.toLocaleString() }); }
  return S.expose({ field: F, gate: g, get hole() { return hole; }, free });
}
