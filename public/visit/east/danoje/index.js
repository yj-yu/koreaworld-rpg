// The Dano ground on the Namdaecheon for eight days of early summer: masks at dusk, a swing with a bell, wrestling on sand, sweet flag water, rice cake.
import * as R from './plan.js';
import { dress, wrestler, CAST } from './masks.js';
import { createCast, createPair, pose, wrestle } from './dance.js';
import { createSite } from '../site.js';
import { startRide } from '../ride.js';
import { hold } from '../../../online/gear.js';
import { createCrowd, rows, settle } from '../crowd.js';
import { posePlayer, PLAYER } from '../people.js';
import { createShow, program, nextOf, clock } from '../when.js';
import { sound, heard } from '../sound.js';

const STILL = 0, SWING = 1, BELL = 2, MASKS = 3, PAIR = MASKS + CAST.length * PLAYER, CROWD = PAIR + 2 * PLAYER, { sin, cos, PI, hypot } = Math, TOP = 6.9;
const SPOT = { masks: [-62, -40.5, 6], sand: [-34, -49.5, 5], swing: [-10, -56, 5.5], wash: [8, -63, 2.6], cake: [17, -67, 2.6], board: [-22, -47, 1.6] };          // metres from the middle, free radius: on the terrace of the river, between its path and the road
export function create(K) {
  const { G } = K, at = K.xz(R.LAT, R.LON), show = createShow(), cast = createCast(), pair = createPair(), spot = {}, feel = { cheer: 0, hop: 0, clap: 0, film: 0 };
  let y0 = 0, season = false, act = null, told = '', beat = -1, joy = 0, swing = null, idle = 0, round = -1, fallen = false, ring = 0, release = null; const other = { a: 0, t: -9 };
  const S = createSite(K, {
    at, r: 90, seen: 320, phase: S => R.inSeason(S.day),
    *build(S, T) {
      season = R.inSeason(S.day); y0 = S.ground(...at); for (const k in SPOT) { const [x, z, r] = SPOT[k], q = S.clear(at[0] + x, at[1] + z, r, 25); spot[k] = { x: q[0] - at[0], z: q[1] - at[1], y: S.ground(...q) - y0 }; yield; } const { board: b, masks: m, sand: s, swing: w, wash: h, cake: c } = spot;
      T.box(STILL, 0x6d5238, b.x, b.y + .7, b.z, .1, 1.4, .1).box(STILL, 0x2f6f4a, b.x, b.y + 1.5, b.z, 1.4, .8, .06).box(STILL, 0xf3e6c8, b.x, b.y + 1.5, b.z + .04, 1.2, .6, .01);
      const board = () => S.block(at[0] + b.x, at[1] + b.z, .7, .05, 0, y0 + b.y + 1.9);
      if (!season) { S.crowd = createCrowd(T, CROWD, [], [0, 0, 0]); S.mesh(CROWD, at[0], y0, at[1], { reach: 60 }); S.R.put(STILL, 0, 0, 0); board(); return; }
      disc(T, m, 6.4, 0xb9a27c); disc(T, s, 4.6, 0xdcc89a); for (let i = 0; i < 20; i++) { const a = i / 20 * 2 * PI; T.box(STILL, i & 1 ? 0xb8343a : 0x2458a8, s.x + sin(a) * 4.7, s.y + .14, s.z + cos(a) * 4.7, 1.5, .28, .22, { ry: a }); } yield;
      // the frame of the swing: two leaning pairs of logs and a beam; the bell hangs ahead at the height of a good swing
      for (const u of [-1, 1]) for (const v of [-1, 1]) T.skin(STILL, [[w.x + u * 2.2, w.y, w.z + v * 1.5, .13, .13, 0x8a6a48], [w.x + u * 1.5, w.y + TOP + .1, w.z, .1]], 7, false); T.skin(STILL, [[w.x - 2, w.y + TOP, w.z, .11, .11, 0x7a5a3c], [w.x + 2, w.y + TOP, w.z, .11]], 7, false); for (const u of [-.32, .32]) T.skin(SWING, [[u, 0, 0, .022, .022, 0xc9b06a], [u, -R.ROPE, 0, .022]], 5, false); T.box(SWING, 0x8a6a48, 0, -R.ROPE, 0, .76, .05, .24);
      for (let i = 0; i < 8; i++) T.box(STILL, [0xb8343a, 0xe5c54a, 0x2458a8, 0x2f8a4a][i % 4], w.x - 1.75 + i * .5, w.y + TOP - .4, w.z, .12, .7, .01); const g = R.BELL * PI / 180, bz = w.z + sin(g) * (R.ROPE - 1.4) + .5, by = w.y + TOP - cos(g) * (R.ROPE - 1.4) + .3; T.skin(STILL, [[w.x + 1.6, w.y, bz, .07, .07, 0x8a6a48], [w.x + 1.6, by + .7, bz, .05]], 6, false).box(STILL, 0x8a6a48, w.x + .8, by + .7, bz, 1.7, .06, .06); T.skin(BELL, [[0, 0, 0, .01, .01, 0xc9992f], [0, -.12, 0, .1, .1], [0, -.4, 0, .17, .17], [0, -.42, 0, .02]], 8, false); spot.bell = { x: w.x, y: by + .68, z: bz }; yield;
      // tubs of sweet flag water under an awning, the table with rice cake
      tent(T, K.THREE, h, 0x4f7f9a); tent(T, K.THREE, c, 0xb8564a); for (let i = 0; i < 3; i++) { const x = h.x + (i - 1) * .95; T.skin(STILL, [[x, h.y + .45, h.z, .3, .3, 0x8a6a48], [x, h.y + .75, h.z, .38, .38], [x, h.y + .75, h.z, .33, .33, 0x3f5f45], [x, h.y + .7, h.z, .01, .01]], 10).box(STILL, 0x7a5a3c, x, h.y + .22, h.z, .6, .44, .5); for (let j = 0; j < 4; j++) T.box(STILL, 0x4f8a3a, x + .1 * sin(j * 2), h.y + .8, h.z + .1 * cos(j * 2), .025, .02, .55, { ry: j }); }
      T.box(STILL, 0xe9dcc0, c.x, c.y + .72, c.z, 2.4, .08, .9).box(STILL, 0x7a5a3c, c.x, c.y + .35, c.z, 2.2, .66, .7); for (let i = 0; i < 14; i++) T.skin(STILL, [[c.x - .9 + (i % 7) * .3, c.y + .77, c.z - .15 + (i / 7 | 0) * .32, .1, .1, 0x4d6b3a], [c.x - .9 + (i % 7) * .3, c.y + .81, c.z - .15 + (i / 7 | 0) * .32, .1], [c.x - .9 + (i % 7) * .3, c.y + .815, c.z - .15 + (i / 7 | 0) * .32, .01]], 8); yield;
      T.lit = .15; for (const [i, who] of CAST.entries()) { dress(T, MASKS + i * PLAYER, who); yield; } wrestler(T, PAIR, 0xc2262c); wrestler(T, PAIR + PLAYER, 0x2458a8); T.lit = 0; yield;
      const about = (p, r, n, half) => rows(n, [at[0] + p.x, at[1] + p.z], 0, { wide: 10 }).map((q, i) => { const a = (i + .5) / n * 2 * half - half + PI / 2, d = r + (q.k * 1.8) + .5 * sin(i * 7); return { ...q, x: at[0] + p.x + sin(a) * d, z: at[1] + p.z + cos(a) * d, yaw: a + PI + (q.k - .5) }; });
      S.crowd = createCrowd(T, CROWD, settle([...about(m, 7.2, 26, 2.3), ...about(s, 5.8, 18, 3.1)].sort((p, q) => p.k - q.k), S.free, S.ground, y0, 4), [at[0], y0, at[1]], { winter: false, seed: 41, lit: .12 }); yield;
      S.mesh(CROWD + S.crowd.bones, at[0], y0, at[1], { reach: 90 }); S.R.put(STILL, 0, 0, 0);
      board(); tentSolids(S, at, y0, h); tentSolids(S, at, y0, c);
      S.block(at[0] + h.x, at[1] + h.z, 1.33, .38, 0, y0 + h.y + .75);
      S.block(at[0] + c.x, at[1] + c.z, 1.2, .45, 0, y0 + c.y + .76);
    },
    step(S, dt) {
      if (!season) return; release ||= hold(carry); const day = S.day, was = show.step(dt, S.wet ? null : program(R.PLAYS, day), day, () => R.PLAY_SECONDS), { masks: m, sand: s, swing: w, bell: b } = spot, near = heard(S.P, at[0] + m.x, at[1] + m.z, 22), on = !!show.row; joy = Math.max(0, joy - dt); feel.cheer = Math.min(1, joy); feel.film = on ? .25 : .08; feel.hop = .4; feel.clap = act?.id === 'peace' ? 1 : 0;
      if (was === 'begin') told = ''; if (was === 'end') { sound('clap', near); sound('cheer', near * .6, .4); act = null; }
      if (on) { act = pose(cast, show.t); if (act.id !== told) { told = act.id; if (near > .25) K.say('🎭 ' + K.L(act.text)); sound('jing', near); } const n = Math.floor(show.t / R.BAR * 6); if (n !== beat) { beat = n; sound(n % 6 === 0 ? 'buk' : n % 2 ? 'chae' : 'janggu', near * .6); if (n % 3 === 0) sound('kkwaenggwari', near * .3); } } else S.R.hide(MASKS, CAST.length * PLAYER);
      if (on) cast.forEach((p, i) => stage(MASKS + i * PLAYER, p, m, .05)); const open = R.isOpen(day) && !S.wet, fight = open && day.h < 18; if (fight) { const f = wrestle(pair, S.t); pair.forEach((p, i) => stage(PAIR + i * PLAYER, p, s, .05)); if (f.n !== round) { round = f.n; fallen = false; } if (f.over && !fallen) { fallen = true; joy = 1.6; const l = heard(S.P, at[0] + s.x, at[1] + s.z, 18); sound('buk', l); sound('cheer', l * .7, .1); } } else S.R.hide(PAIR, 2 * PLAYER);
      S.crowd.step(S.R, dt, on ? 1 : fight ? .75 : open ? .3 : 0, feel); idle += dt; const a = swing ? swing.a : S.t - other.t < .4 ? other.a : .05 * sin(idle * 1.28); S.R.put(SWING, w.x, w.y + TOP, w.z, 0, -a); ring = Math.max(0, ring - dt * .5); S.R.put(BELL, b.x, b.y, b.z, 0, ring * .7 * sin(idle * 9));
    },
    offers,
    leave() { release?.(); release = null; show.row = null; show.key = ''; act = null; swing = null; },
  });
  const festivalOpen = () => season && R.isOpen(S.day) && !S.wet;
  const vacant = () => S.t - other.t > .4, reach = 2;
  const radius = { wash: 1.6, cake: 1.7 };
  const front = k => at[1] + spot[k].z + (k === 'wash' || k === 'cake' ? .9 : 0);
  const underTent = k => S.P.y < y0 + spot[k].y + EAVE;
  function offers(S, offer) {
    const p = S.P, o = (k, r, ...a) => offer(at[0] + spot[k].x, front(k), r, ...a);
    if (S.ride) return offer(p.x, p.z, 1, '💪', '발 구르기', push);
    o('board', 2.2, '🎏', '강릉단오제 안내 보기', times);
    if (!festivalOpen()) return;
    if (vacant()) o('swing', reach, '🎏', '그네 타기', mount);
    if (underTent('wash')) o('wash', radius.wash, '🌿', '창포물에 머리 감기', wash);
    if (underTent('cake')) o('cake', radius.cake, '🍡', '수리취떡 맛보기', taste);
    if (act?.id === 'peace' && hypot(p.x - at[0] - spot.masks.x, p.z - at[1] - spot.masks.z) < 11) offer(p.x, p.z, .9, '💃', '함께 덩실덩실', dance);
  }
  // Respect the stall or sign the player walked up to. Otherwise land
  // just in front of the available swing, or by the sign when closed.
  S.guide(() => {
    let target, here;
    offers(S, (x, z, r, icon, label, run) => {
      if (here) return;
      here = hypot(S.P.x - x, S.P.z - z) < r;
      if (here || run === mount || (!target && run === times)) target = { x, z: here ? z : z + .9, r: here ? r : 1, label };
    });
    if (target) target.label = K.L(target.label);
    return target;
  });
  function stage(b, p, o, up) { if (!p.on) return S.R.hide(b, PLAYER); p.x += o.x; p.z += o.z; p.y += o.y + up; posePlayer(S.R, b, p); }
  /** another player on the swing: it moves with them */
  function carry(w) {
    if (w.gear !== 'swing' || swing || !spot.swing) return false; const s = spot.swing, a = w.arg.lean, l = R.ROPE; if (hypot(w.at.x - at[0] - s.x, w.at.z - at[1] - s.z) > l + 2) return false;
    other.a = a; other.t = S.t; w.at.x = at[0] + s.x; w.at.y = y0 + s.y + TOP - cos(a) * l + .05; w.at.z = at[1] + s.z + sin(a) * l; w.at.yaw = 0; return true;
  }
  function mount() {
    if (S.busy || S.ride || !festivalOpen() || !vacant() || hypot(S.P.x - at[0] - spot.swing.x, S.P.z - at[1] - spot.swing.z) >= reach) return;
    const w = spot.swing; swing = R.createSwing(); const me = swing, gear = { is: 'swing', lean: me.a }; if (!startRide(S, { sit: .4, doing: 'pole', gear, free: 1.5, place(dt, o) { const e = me.step(dt); gear.lean = me.a; if (e === 'bell') { ring = 1; joy = 1.6; sound('iron', .8); sound('cheer', .5, .2); K.say(S.once('bell', 45) ? '🔔 발끝이 방울에 닿았습니다! 그네터에 환호가 터집니다' : '🔔 또 방울을 울렸습니다!'); } const l = R.ROPE; o.x = at[0] + w.x; o.y = y0 + w.y + TOP - cos(me.a) * l + .05; o.z = at[1] + w.z + sin(me.a) * l; o.yaw = 0; },
      leave(o, interrupted) { swing = null; if (interrupted) return; o.x = at[0] + w.x; o.z = at[1] + w.z + 1.2; S.P.set(o.x, S.ground(o.x, o.z), o.z); K.kept.high = Math.max(K.kept.high || 0, Math.round(me.best)); K.save(); K.say('🎏 가장 높이 오른 각도 {a}도', { a: Math.round(me.best) }); } })) { swing = null; return; } if (!K.kept.swung) { K.kept.swung = 1; K.save(); K.say('🎏 가장 높이 올라 멈추는 순간마다 발을 구르세요. 걸으면 내립니다'); }
  }
  function push() { const e = swing?.push(); if (e === 'good') sound('wire', .3); }
  const atStand = k => festivalOpen() && underTent(k) && hypot(S.P.x - at[0] - spot[k].x, S.P.z - front(k)) < radius[k];
  function wash() {
    return S.act(async live => {
      if (!G().hands?.react?.('cover_head', { seconds: 3.4 })) return;
      sound('slosh', .6); sound('slosh', .5, 1.4);
      await S.wait(3.2);
      if (live()) K.say(S.once('wash', 20) ? '🌿 창포 향이 은은합니다. 머릿결에 윤이 나고 여름 더위를 물리친다고 합니다' : '🌿 머리에서 창포 향이 납니다');
    }, () => atStand('wash'));
  }
  function taste() {
    return S.act(async live => {
      if (!G().hands?.react?.('eat', { seconds: 2.4 })) return;
      await S.wait(2.2);
      if (live()) K.say(S.once('cake', 15) ? '🍡 수레바퀴 무늬를 찍은 쑥빛 떡에서 수리취 향이 납니다' : '🍡 쫄깃합니다');
    }, () => atStand('cake'));
  }
  function dance() { G().hands?.react?.('dance', { seconds: 6 }); joy = 1.5; sound('cheer', .5); if (S.once('dance', 30)) K.say('💃 광대들과 한데 어울려 춤을 췄습니다'); }
  function times() { if (season) { const n = nextOf(R.PLAYS, S.day); if (n?.in < 8) return K.say('🎏 강릉단오제, 10시~21시. 관노가면극 다음 공연은 {m}월 {d}일 {t}', { m: n.date.m, d: n.date.d, t: clock(n.row.from) }); } const a = R.nextDano(S.day); if (a) K.say('🎏 다음 강릉단오제는 음력 5월, 단오는 {y}년 {m}월 {d}일입니다', { y: a.y, m: a.m, d: a.d }); }
  return S.expose({ programme: show, cast, spot, get currentAct() { return act; }, get swing() { return swing; } });
}
function disc(T, { x, y, z }, r, c) { T.skin(STILL, [[x, y + .03, z, r, r, c], [x, y + .05, z, r - .1], [x, y + .052, z, .02]], 24); }
// The four sloping faces share their eaves and short ridge with the walk surface.
const HW = 1.65, HD = 1.25, EAVE = 2.3, RISE = .65, RIDGE = .1, POST_X = [-1.6, 1.6], POST_Z = [-1.2, 1.2];
const POST_TOP = EAVE + RISE * (HW - POST_X[1]) / (HW - RIDGE);
function tent(T, THREE, { x, y, z }, color) {
  for (const u of POST_X) for (const v of POST_Z) T.box(STILL, 0xd9dde0, x + u, y + POST_TOP / 2, z + v, .05, POST_TOP, .05);
  const a = [-HW, 0, -HD], b = [HW, 0, -HD], c = [HW, 0, HD], d = [-HW, 0, HD], l = [-RIDGE, RISE, 0], r = [RIDGE, RISE, 0];
  const roof = new THREE.BufferGeometry();
  roof.setAttribute('position', new THREE.Float32BufferAttribute([a, l, r, a, r, b, b, r, c, c, r, l, c, l, d, d, l, a].flat(), 3));
  roof.computeVertexNormals();
  T.geo(STILL, roof, color, x, y + EAVE, z);
}
function tentSolids(S, at, ground, p) {
  const x = at[0] + p.x, z = at[1] + p.z, eave = ground + p.y + EAVE;
  for (const u of POST_X) for (const v of POST_Z) S.block(x + u, z + v, .025, .025, 0, ground + p.y + POST_TOP);
  const roof = S.block(x, z, HW, HD, 0, eave + RISE);
  roof.low = eave;
  roof.ridge = [x - RIDGE, z, x + RIDGE, z, RISE, HD, HW - RIDGE];
}
