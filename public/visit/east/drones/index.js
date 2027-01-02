// Gwangalli on a Saturday evening: people sit on the sand, a thousand lights rise from the shore and draw over the bay. Numbers: plan.js.
import * as R from './plan.js';
import { createFlight } from './flight.js';
import { createSite } from '../site.js';
import { createCrowd, rows, settle } from '../crowd.js';
import { toMidnight, createCount, mood } from '../newyear.js';
import { createShow, program, nextOf, clock } from '../when.js';
import { sound, heard } from '../sound.js';
import { speak, bubble } from '../../../street/encounters.js';

const BOARD = 0, CROWD = 1, NAME = { tree: '크리스마스트리', gift: '선물 상자', snowman: '눈사람', heart: '하트', bridge: '광안대교', whale: '고래', gull: '갈매기', sun: '해돋이', sheep: '양' }, DOW = ['일', '월', '화', '수', '목', '금', '토'];
export function create(K) {
  const { THREE, G } = K, at = K.xz(R.LAT, R.LON), show = createShow(), count = createCount(), feel = {}, voice = { x: at[0] + R.WATCH.x + 6, y: 0, z: at[1] + R.WATCH.z + 6, height: 2.6 };
  let y0 = 0, flight = null, size = 0, list = null, wave = 0, hum = 0, clap = 9, since = null, soon = null;
  const S = createSite(K, {
    at, r: 60, seen: 700,
    *build(S, T) {
      y0 = S.ground(...at); const bx = R.STAND.x, bz = R.STAND.z, by = S.ground(at[0] + bx, at[1] + bz) - y0; voice.y = y0;
      T.box(BOARD, 0x2d3f5c, bx, by + .95, bz, .9, 1.5, .07).box(BOARD, 0xf2f4f6, bx, by + 1.2, bz + .04, .74, .7, .01).box(BOARD, 0x9aa4ad, bx - .4, by + .5, bz, .05, 1, .05).box(BOARD, 0x9aa4ad, bx + .4, by + .5, bz, .05, 1, .05);
      T.lit = 1; for (let i = 0; i < 5; i++) T.box(BOARD, [0x7fd8ff, 0xffc23c, 0xff7ab8, 0x35d06a, 0xffffff][i], bx - .26 + i * .13, by + 1.2 + .12 * Math.sin(i * 1.9), bz + .05, .05, .05, .01); T.lit = 0; yield;
      const m = [at[0] + R.WATCH.x, at[1] + R.WATCH.z], places = settle([...rows(26, m, R.VIEW, { wide: 24, gap: 1.35, deep: 1.7 }).map((p, i) => ({ ...p, sit: i % 5 !== 4 })), ...rows(18, [m[0] - 12, m[1] - 11], R.VIEW, { wide: 24, gap: 1.1, deep: 1.4 })].sort((a, b) => a.k - b.k), S.free, S.ground, y0);
      S.crowd = createCrowd(T, CROWD, places, [at[0], y0, at[1]], { winter: S.day.m > 10 || S.day.m < 4, seed: 11, lit: .08 }); yield; S.mesh(CROWD + S.crowd.bones, at[0], y0, at[1], { reach: 45 }); S.R.put(BOARD, 0, 0, 0);
      S.block(at[0] + bx, at[1] + bz + .01, .45, .045, 0, y0 + by + 1.7);
    },
    step(S, dt) {
      const day = S.day, p = S.P, row = S.wet ? null : program(R.PROGRAMME, day), was = show.step(dt, row, day, () => (list ? R.seconds(list) : 1)), near = heard(p, at[0] + R.WATCH.x, at[1] + R.WATCH.z, 40);
      if (was === 'begin') begin(show.row, day); else if (was === 'end') { clap = 0; sound('clap', near); sound('cheer', near * .6, .3); list = null; if (flight) flight.points.visible = false; }
      if (since !== null && (since += dt) > 20) since = null;
      if (show.row && list && flight) { const fresh = flight.step(list, show.t, S.t); if (fresh) sound('cheer', near * .35, 3.5); if ((hum -= dt) < 0) { hum = 2.2; sound('hum', .5 * heard(p, at[0] + R.SHOW.x, at[1] + R.SHOW.z, 150)); } }
      const left = toMidnight(day, S.rate), word = count(left); if (word) { speak(voice, K.L(word), 1); sound('cheer', near * .4); } bubble(voice, dt);
      if (S.slow || !soon) soon = nextOf(R.PROGRAMME, day); const wait = soon && !soon.in ? soon.row.from - day.h : 9, here = S.wet ? 0 : show.row ? 1 : wait < 1 ? 1 - wait * .6 : clap < 60 ? .5 : day.h > 9 && day.h < 22.5 ? .16 : 0; clap += dt;
      mood(day, { left, since }, feel); if (clap < 5) feel.clap = 1; if (show.row && list && R.snap(list, show.t) === 'ok') feel.film = .35; S.crowd.step(S.R, dt, here, feel);
      if ((wave -= dt) < 0) { wave = 5 + Math.random() * 4; sound('surf', .16 * heard(p, at[0] + 60, at[1] + 60, 70)); }
    },
    offers(S, offer) {
      const p = S.P; offer(at[0] + R.STAND.x, at[1] + R.STAND.z, 2.4, '🛸', '드론쇼 시간 보기', times);
      if (show.row && list && S.far < 260) offer(p.x, p.z, .5, '📷', '드론쇼 찍기', photo);
    },
    leave() { flight = null; size = 0; list = null; show.row = null; show.key = ''; },
  });
  function begin(row, day) {
    list = R.pictures(row.id, day); const n = Math.round(R.drones(row.id) * (G().mobile?.lowSpecActive ? .6 : 1));
    if (n !== size) { if (flight) { K.drop(flight.points); S.extra.splice(S.extra.indexOf(flight.points), 1); } size = n; flight = createFlight(THREE, n, [at[0] + R.SHOW.x, 0, at[1] + R.SHOW.z], R.VIEW, { scale: row.id === 'count' || row.id === 'year' ? 1.35 : 1.1 }); S.show(flight.points); }
    if (row.id === 'year') { since = 0; K.say('🎆 새해가 밝았습니다! 드론 {n}대가 새해를 그립니다', { n: R.drones(row.id).toLocaleString() }); S.once('year', 40); } else K.say('🛸 드론 {n}대가 떠오릅니다. 바다 위 하늘을 보세요', { n: R.drones(row.id).toLocaleString() });
  }
  function times() {
    const n = nextOf(R.PROGRAMME, S.day); if (show.row) return K.say('🛸 지금 드론쇼가 진행 중입니다'); if (!n) return;
    K.say(n.row.id === 'count' ? '🛸 다음 드론쇼는 12월 31일 23:50 새해 카운트다운, 드론 3,000대입니다' : n.in ? '🛸 다음 드론쇼는 {m}월 {d}일 {w}요일 {t}입니다. 무료이고 비바람이 치면 쉽니다' : '🛸 오늘 {t}에 드론쇼가 있습니다. 무료이고 비바람이 치면 쉽니다', { m: n.date.m, d: n.date.d, w: K.L(DOW[n.date.dow]), t: clock(n.row.from) });
  }
  function photo() {
    const pictures = list;
    return S.act(async live => {
      if (!G().hands?.react?.('photo', { seconds: 1.4 })) return;
      await S.wait(.7);
      if (!live()) return;
      const r = R.snap(list, show.t), name = flight?.name || ''; globalThis.__koopSfx?.cue?.('shutter', .5);
      if (r === 'blur') K.say('드론이 아직 움직이고 있어 흐리게 나왔습니다. 그림이 멈추면 찍으세요'); else if (r === 'ok') { const k = K.kept; k.album = [...new Set([...(k.album || []), name])]; const first = S.once('photo', 25); K.say(first ? '📸 {w} 그림을 또렷하게 담았습니다' : '📸 {w}, 모은 그림 {n}장', { w: K.L(NAME[name] || name.slice(1)), n: k.album.length }); }
    }, () => show.row && list && list === pictures && S.far < 260);
  }
  return S.expose({ programme: show, get flight() { return flight; }, get pictures() { return list; } });
}
