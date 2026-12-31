// The mask play in the yard of the hall: six scenes and the dance of all, a small band, calls in time with it, alms for the old woman.
import * as R from './plan.js';
import { visitor } from '../../../lib/visitor.js';
import { dress, CAST, WHO } from './masks.js';
import { createCast, pose } from './dance.js';
import { createSite } from '../site.js';
import { createCrowd, settle } from '../crowd.js';
import { posePlayer, PLAYER } from '../people.js';
import { createShow, program, nextOf, clock } from '../when.js';
import { sound, heard } from '../sound.js';

const YARD = 0, FIRST = 1, CROWD = FIRST + CAST.length * PLAYER, DOW = ['일', '월', '화', '수', '목', '금', '토'];
export function createPlay(K) {
  const at = [R.YARD.x, R.YARD.z], { G } = K, show = createShow(), cast = createCast(), feel = { cheer: 0, hop: 0, clap: 0, film: 0 };
  let y0 = 0, scene = null, told = '', part = -1, calls = 0, good = 0, laugh = 0, given = '', soon = null;
  const S = createSite(K, {
    at, r: 45, seen: 190,
    *build(S, T) {
      y0 = S.ground(...at); T.skin(YARD, [[0, .03, 0, R.YARD.r, R.YARD.r, 0xb9a27c], [0, .05, 0, R.YARD.r - .1, R.YARD.r - .1, 0xc6b08a], [0, .051, 0, .02, .02, 0xc6b08a]], 28); for (let i = 0; i < 4; i++) T.box(YARD, 0x9a7a4e, -5.05, .07, -2.0 + i * 1.6, 1.3, .03, 1.5);
      for (let i = 0; i < 26; i++) { const a = (i / 25 - .5) * 4.4 + Math.PI / 2; T.box(YARD, 0x8a6a48, Math.sin(a) * 7.0, .34, Math.cos(a) * 7.0, 1.3, .06, .34, { ry: a }); } yield;
      for (const [i, who] of CAST.entries()) { dress(T, FIRST + i * PLAYER, who); yield; }
      const L = []; for (let i = 0; i < 40; i++) { const r = i < 24 ? 6.95 : 8.1, m = i < 24 ? 24 : 16, a = ((i < 24 ? i : i - 24) + .5) / m * 4.4 - 2.2 + Math.PI / 2; const j = Math.sin(i * 12.9) * .5, b = a + j * .11, q = r + Math.abs(Math.sin(i * 7.7)) * .9; L.push({ x: at[0] + Math.sin(b) * q, z: at[1] + Math.cos(b) * q, yaw: b + Math.PI + j * 1.1, k: (i * .618) % 1, sit: false }); }
      S.crowd = createCrowd(T, CROWD, settle(L.sort((a, b) => a.k - b.k), S.free, S.ground, y0), [at[0], y0, at[1]], { winter: S.day.m > 10 || S.day.m < 4, seed: 31 }); yield; S.mesh(CROWD + S.crowd.bones, at[0], y0, at[1], { reach: 14 }); S.R.put(YARD, 0, 0, 0);
    },
    step(S, dt) {
      const day = S.day, row = program([R.PLAY], day), was = show.step(dt, row, day, () => R.PLAY_SECONDS), near = heard(S.P, ...at, 22), t = show.t, on = !!show.row; if (was === 'begin') { calls = good = 0; told = ''; } if (was === 'end') { sound('clap', near); sound('cheer', near * .6, .4); }
      if (!on) { S.R.hide(FIRST, CAST.length * PLAYER); feel.cheer = feel.clap = feel.film = 0; if (S.slow || !soon) soon = nextOf([R.PLAY], day); const n = soon; S.crowd.step(S.R, dt, n && !n.in && n.row.from - day.h < .5 ? .6 : 0, feel); return; }
      scene = pose(cast, t); cast.forEach((p, i) => { const b = FIRST + i * PLAYER; if (!p.on) return S.R.hide(b, PLAYER); p.y += .05; posePlayer(S.R, b, p); }); if (scene.id !== told) { told = scene.id; if (near > .25) K.say('🎭 ' + K.L(scene.text)); sound('jing', near); if (told !== 'mudong') sound('cheer', near * .4, .3); }
      const n = Math.floor(t / R.SMALL); if (n !== part) { part = n; if (scene.id !== 'jung' || n % 2) for (const v of R.BEATS[n % 9]) sound(v, near * (v === 'kkwaenggwari' ? .35 : .6)); if (n % 36 === 0) sound('jing', near * .5); }
      laugh = Math.max(0, laugh - dt); const s = scene.t; feel.clap = scene.id === 'together' ? 1 : s < 2.5 ? .8 : 0; feel.film = .22; feel.cheer = laugh > 0 ? laugh / 2 : scene.id === 'jung' && s > 13 && s < 15 ? .5 : 0; feel.hop = .4; S.crowd.step(S.R, dt, 1, feel);
    },
    offers(S, offer) { choices(offer); },
    leave() { show.row = null; show.key = ''; scene = null; },
  });
  const nearYard = () => Math.hypot(S.P.x - at[0], S.P.z - at[1]) < 10;
  const now = () => S.day.n + ':' + show.turn;
  function choices(offer) {
    if (!show.row) return offer(at[0], at[1] + 5, 7, '🎭', '탈놀이 시간 보기', times);
    if (!nearYard() || !scene) return;
    const p = S.P, current = visitor(K), key = now(), part = scene.id;
    const here = () => current() && S.on && K.onFoot() && nearYard() && show.row && key === now() && scene?.id === part;
    if (part === 'together') offer(p.x, p.z, .9, '💃', '함께 덩실덩실', () => { if (here()) dance(); });
    offer(p.x, p.z, 1, '📣', '"얼쑤!" 추임새 넣기', () => { if (here()) shout(); });
    if (part === 'halmi' && scene.t > 17 && given !== key) {
      const h = cast[WHO.halmi];
      const close = () => here() && given !== key && Math.hypot(p.x - at[0] - h.x, p.z - at[1] - h.z) < 3.4;
      offer(at[0] + h.x, at[1] + h.z, 3.4, '🪙', '할미 쪽박에 {w}원 넣기', () => alms(close, key), { w: R.ALMS.toLocaleString() });
    }
  }
  S.direct?.(offer => {
    choices((x, z, r, ...action) => { if (Math.hypot(S.P.x - x, S.P.z - z) < r) offer(...action); });
  });
  S.guide?.(() => ({
    x: at[0], z: at[1] + 5, r: 5,
    label: K.L(!show.row ? '탈놀이 시간 보기' : scene?.id === 'together' ? '함께 덩실덩실' : '"얼쑤!" 추임새 넣기'),
  }));
  function shout() { const r = R.call(show.t); calls++; if (r.good) good++; G().hands?.react?.(r.good ? 'clap' : 'cheer', { seconds: .9 }); laugh = r.good ? 2 : .6; sound('cheer', r.good ? .5 : .2); if (r.good) sound('kkwaenggwari', .4, .05); if (calls === 1) K.say(r.good ? '📣 장단에 딱 맞았습니다! 광대가 어깨를 들썩입니다' : '📣 장구 소리에 맞춰 외쳐 보세요'); else if (good === 6 && r.good) { S.once('call', 35); K.say('📣 추임새 여섯 번이 장단에 맞았습니다. 귀명창 소리를 듣겠어요'); } }
  function dance() { G().hands?.react?.('dance', { seconds: 6 }); laugh = 2; sound('cheer', .5); if (S.once('dance', 30)) K.say('💃 광대들과 한데 어울려 춤을 췄습니다'); }
  function alms(close, key) {
    return S.act(async live => {
      const valid = () => live() && close();
      if (!valid()) return;
      if (!await K.pay(R.ALMS, valid)) { if (valid()) K.say('가진 돈이 모자랍니다'); return; }
      if (!valid()) return;
      given = key; G().hands?.react?.('give', { seconds: 1.4 });
      const current = visitor(K); await S.wait(.7);
      if (!live() || !current()) return;
      sound('chae', .5); laugh = 2; K.say('🪙 할미가 쪽박을 흔들며 덩실 춤을 춥니다'); S.once('alms', 10);
    });
  }
  function times() { const n = nextOf([R.PLAY], S.day); if (n) K.say(n.in ? '🎭 하회별신굿탈놀이 상설공연, 다음은 {m}월 {d}일 {w}요일 {t}입니다. 무료' : '🎭 하회별신굿탈놀이 상설공연이 오늘 {t}에 있습니다. 무료', { m: n.date.m, d: n.date.d, w: K.L(DOW[n.date.dow]), t: clock(n.row.from) }); }
  return S.expose({ programme: show, cast, get scene() { return scene; }, get score() { return { calls, good }; } });
}
