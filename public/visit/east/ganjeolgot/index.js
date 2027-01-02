// Ganjeolgot: write a card, drop it into the five metre letter box; on the first of January drones, fireworks and the first sun of the mainland.
import * as R from './plan.js';
import { visitor } from '../../../lib/visitor.js';
import { createSite } from '../site.js';
import { createCrowd, rows, settle } from '../crowd.js';
import { createGlow, shells } from '../glow.js';
import { createFlight } from '../drones/flight.js';
import { seconds, STEP } from '../drones/plan.js';
import { share, mood, toMidnight, createCount } from '../newyear.js';
import { createShow, program, sunAt, newYear, clock, dayNumber } from '../when.js';
import { sound, heard } from '../sound.js';
import { speak, bubble } from '../../../street/encounters.js';

const BOX = 0, FLAP = 1, SET = 2, CROWD = 3, RED = 0xc4202a, DARK = 0x7d1219, CREAM = 0xf1ead8;
export function create(K) {
  const { THREE, G } = K, at = K.xz(R.LAT, R.LON), X = u => at[0] + u, Z = v => at[1] + v, show = createShow(), count = createCount(), feel = {}, SUNWARD = Math.atan2(Math.sin(118 * Math.PI / 180), -Math.cos(118 * Math.PI / 180));
  let y0 = 0, sun = null, flap = 0, since = null, flight = null, fire = null, list = null, popped = 0, wave = 0, finished = null, beat = 0, ny = '', shot = null;
  const voice = { x: X(R.STAGE.x), y: 0, z: Z(R.STAGE.z), height: 2.6 }, slot = () => ({ x: X(R.BOX.x) - 1.02, y: y0 + 1.32, z: Z(R.BOX.z) });
  const desk = { x: X(R.DESK.x), z: Z(R.DESK.z), r: 1.9 }, box = { x: slot().x - .7, z: slot().z, r: 2.1 };
  const pen = '소망엽서 쓰기 (무료)', drop = '엽서 넣기', view = '소망우체통 보기';
  // The visit save can be shared by several citizens. Store template
  // numbers, never the text. Keep the first receipt per mailing day.
  // A newer card cannot postpone yesterday's delivery.
  function sender() {
    const npc = G().npc, id = (typeof npc === 'function' ? npc() : npc)?.life?.n?.uuid;
    return id == null ? 'guest' : 'p:' + id;
  }
  const mail = () => K.kept.mail?.[sender()];
  const card = () => R.CARDS[mail()?.draft] ?? null;
  const due = sent => sent > 0 && R.arrived(sent, S.day.n);
  const receipt = () => mail()?.posted?.find(([day]) => due(day));
  const arrived = () => !!receipt() || due(K.kept.sent); // older saves have one anonymous receipt
  const near = p => Math.hypot(S.P.x - p.x, S.P.z - p.z) < p.r;
  const S = createSite(K, {
    at: [X(R.BOX.x), Z(R.BOX.z)], r: 60, seen: 380,
    phase: S => !!newYear(S.day),
    *build(S, T) {
      y0 = S.ground(X(R.BOX.x), Z(R.BOX.z)); voice.y = S.ground(voice.x, voice.z); sun = sunAt(R.LAT, R.LON, S.day); ny = newYear(S.day); letterbox(T); yield;
      const dy = S.ground(X(R.DESK.x), Z(R.DESK.z)) - y0, d = [R.DESK.x - R.BOX.x, dy, R.DESK.z - R.BOX.z]; T.box(SET, 0x8a6a48, d[0], dy + .78, d[2], 1.5, .05, .7); for (const u of [-.65, .65]) T.box(SET, 0x6d5238, d[0] + u, dy + .38, d[2], .07, .76, .55); for (let i = 0; i < 5; i++) T.box(SET, CREAM, d[0] - .5 + i * .24, dy + .81, d[2] + .1 * Math.sin(i * 2), .16, .012, .11, { ry: i });
      if (ny) { const h = voice.y - y0, u = R.STAGE.x - R.BOX.x, w = R.STAGE.z - R.BOX.z; T.box(SET, 0x33373d, u, h + .3, w, 4.4, .6, 7.4); for (const v of [-3.6, 3.6]) T.box(SET, 0xaeb4b9, u - 1.9, h + 2.2, w + v, .16, 3.8, .16); T.box(SET, 0xaeb4b9, u - 1.9, h + 4.1, w, .18, .22, 7.4); T.lit = 1; for (let i = 0; i < 9; i++) T.box(SET, [0xffc870, 0xff7a58, 0x7fd0ff][i % 3], u - 1.75, h + 3.9, w - 3.2 + i * .8, .14, .2, .2); T.lit = 0; } yield;
      const L = [...rows(36, [X(R.WATCH.x), Z(R.WATCH.z)], SUNWARD, { wide: 26, gap: 1.05, deep: 1.35 }), ...rows(10, [X(R.BOX.x - 7), Z(R.BOX.z - 3)], Math.PI / 2, { wide: 8 })].sort((a, b) => a.k - b.k);
      S.crowd = createCrowd(T, CROWD, settle(L, S.free, S.ground, y0, 3), [X(R.BOX.x), y0, Z(R.BOX.z)], { winter: S.day.m > 10 || S.day.m < 4, seed: 17, lit: ny ? .14 : 0 }); yield;
      S.mesh(CROWD + S.crowd.bones, X(R.BOX.x), y0, Z(R.BOX.z), { reach: 48 }); S.R.put(BOX, 0, 0, 0); S.R.put(SET, 0, 0, 0); S.block(X(R.BOX.x), Z(R.BOX.z), 1.05, 1.25, 0, y0 + 5); S.block(X(R.DESK.x), Z(R.DESK.z), .75, .35, 0, y0 + dy + .8);
      if (ny) S.block(voice.x, voice.z, 2.2, 3.7, 0, voice.y + .6);
      if (ny) { list = R.PICTURES(S.day.y + (ny === 'eve' ? 1 : 0)); flight = createFlight(THREE, R.DRONES, [X(R.SHOW.x), 0, Z(R.SHOW.z)], R.VIEW, { scale: 1.25 }); S.show(flight.points); fire = createGlow(THREE, 22 * 110, 'burst', [at[0], y0, at[1]], { size: .9, reach: 420, name: 'visit-fireworks' }); shells(fire, shot = R.fires()); fire.U.uK.value = 2; S.show(fire.points); }
    },
    step(S, dt) {
      ny = newYear(S.day); const p = S.P, day = S.day, near = heard(p, voice.x, voice.z, 40), row = ny && !S.wet ? program(R.PROGRAMME, day) : null, was = show.step(dt, row, day, r => (r.id === 'drones' ? seconds(list) : r.id === 'fire' ? 30 : 40)), id = show.row?.id;
      if (was === 'begin') { popped = 0; if (id === 'drones') { K.say('🛸 드론 {n}대가 새해 첫 새벽하늘에 그림을 그립니다', { n: R.DRONES.toLocaleString() }); S.once('drones', 30); } else if (id === 'fire') K.say('🎆 새해 불꽃쇼가 시작되었습니다'); else K.say('🎤 송년 콘서트가 시작되었습니다'); }
      if (was === 'again') popped = 0; if (since !== null && (since += dt) > 20) since = null; const left = toMidnight(day, S.rate), word = count(left); if (word) { speak(voice, K.L(word), 1); sound('cheer', near * .4); if (word === '하나!') since = 0; } bubble(voice, dt);
      if (flight) { if (id === 'drones') { if (flight.step(list, show.t, S.t)) sound('cheer', near * .4, STEP.fly - 1); } else flight.points.visible = false; }
      if (fire) { fire.points.visible = id === 'fire'; if (id === 'fire') { fire.U.uT.value = show.t; while (popped < shot.length && shot[popped][3] + shot[popped][4] < show.t) { sound('shell', heard(p, X(shot[popped][0]), Z(shot[popped][2]), 130), .25); popped++; } } }
      if (id === 'concert' && (beat -= dt) <= 0) { beat += .5; const n = Math.floor(show.t * 2) % 4; sound(n % 2 ? 'chae' : 'buk', near * .5); }
      const up = day.h > sun.rise - .3 && day.h < sun.rise + 1 ? (day.h - sun.rise) * 60 : null; mood(day, { left, since, up }, feel); if (id === 'concert') feel.clap = Math.max(feel.clap, .5); if (id === 'drones') feel.film = .5;
      S.crowd.step(S.R, dt, S.wet && !ny ? 0 : share(day, sun.rise, { night: 1 }), feel); flap = Math.max(0, flap - dt * 1.4); S.R.put(FLAP, -1.0, 1.5, 0, 0, 0, -.9 * Math.sin(Math.min(1, flap) * Math.PI));
      if ((wave -= dt) < 0) { wave = 4 + Math.random() * 4; sound('surf', .2 * heard(p, X(110), Z(10), 60)); }
    },
    offers(S, offer) {
      const draft = card(), posting = draft && !arrived();
      if (!draft) offer(desk.x, desk.z, desk.r, '✍️', pen, write);
      offer(box.x, box.z, box.r, '📮', posting ? drop : view, posting ? post : look);
      if (serving()) offer(X(R.DESK.x), Z(R.DESK.z + 3), 1.6, '🥣', '새해 떡국 받기 (무료)', soup);
    },
    leave() { flight = fire = null; list = null; },
  });
  // The lighthouse pin is closer to the box than the desk. Aim just
  // outside the solid table and keep a separate tap for every action.
  S.guide(() => {
    const action = arrived() || (finished && finished === G().st.activityTrip && !card()) ? view : card() ? drop : null;
    return action ? { x: box.x, z: box.z, r: 2, label: K.L(action) }
      : { x: desk.x, z: desk.z - .85, r: 1, label: K.L(pen) };
  });
  /** the box: a column with rounded top, the slot with its flap on the side of the land, the mark of a letter instead of the emblem of the post */
  function letterbox(T) {
    const w = R.BOX.wide / 2, d = .95; T.box(BOX, 0x9b9a94, 0, .12, 0, d * 2 + .7, .24, R.BOX.wide + .7).box(BOX, DARK, 0, .5, 0, d * 2 + .06, .56, R.BOX.wide + .06).box(BOX, RED, 0, 2.5, 0, d * 2, 3.5, R.BOX.wide);
    for (let i = 0; i < 9; i++) { const a = (i + .5) / 9 * Math.PI; T.box(BOX, RED, 0, 4.24 + Math.sin(a) * .66, -Math.cos(a) * w, d * 2, .1, w * Math.PI / 9 + .1, { rx: -Math.atan2(.66 * Math.cos(a), w * Math.sin(a)) }); } T.box(BOX, RED, 0, 4.4, 0, d * 2 - .02, .5, R.BOX.wide * .93).box(BOX, DARK, 0, 4.16, 0, d * 2 + .1, .12, R.BOX.wide + .1);
    for (const s of [-1, 1]) { T.box(BOX, CREAM, s * (d + .005), 3.1, 0, .02, .74, 1.1).box(BOX, RED, s * (d + .012), 3.22, .26, .02, .05, .66, { rx: s * -.5 }).box(BOX, RED, s * (d + .012), 3.22, -.26, .02, .05, .66, { rx: s * .5 }); T.box(BOX, 0x1b0d0e, s * (d + .004), 1.42, 0, .02, .16, .9); }
    T.box(FLAP, CREAM, -.02, -.1, 0, .03, .22, 1.0);
  }
  const serving = () => ny === 'day' && S.day.h >= 7;
  function soup() {
    return S.act(async live => {
      if (!G().hands?.react?.('spoon', { seconds: 5 })) return;
      await S.wait(4.8);
      if (!live()) return;
      S.once('soup', 30); K.say('🥣 바닷바람 속에서 먹는 떡국이라 더 뜨끈합니다');
    }, () => serving() && Math.hypot(S.P.x - X(R.DESK.x), S.P.z - Z(R.DESK.z + 3)) < 1.6);
  }
  function write() {
    if (card() || !near(desk)) return;
    return S.act(async live => {
      const current = visitor(K), k = K.kept;
      const ok = await G().hands.do('use_at', { x: desk.x, y: S.P.y + .84, z: desk.z }, { away: .62, hand: 'pinch', palm: [-.3, -.9, .1], times: 5, push: .02, hold: 2.2, reach: .5 }).catch(() => false);
      if (!ok || !live() || !current() || k !== K.kept || !K.onFoot() || !near(desk) || card()) return;
      const entry = ((k.mail ||= {})[sender()] ||= {});
      entry.draft = (k.nextCard ?? k.cards ?? 0) % R.CARDS.length;
      k.nextCard = (entry.draft + 1) % R.CARDS.length;
      K.save();
      K.say('✍️ "{w}" 라고 적었습니다. 우체통에 넣으면 진짜로 배달됩니다', { w: K.L(card()) });
    });
  }
  function post() {
    if (!card() || arrived() || !near(box)) return;
    return S.act(async live => {
      const current = visitor(K), entry = mail();
      const ok = await G().hands.do('use_at', slot(), { away: .7, reach: .5, hold: .5, touch: () => { flap = 1; sound('iron', .5); } }).catch(() => false);
      if (!ok || !live() || !current() || entry !== mail() || !K.onFoot() || !near(box) || !card() || arrived()) return;
      const posted = entry.posted ||= [];
      if (!posted.some(([day]) => day === S.day.n)) posted.push([S.day.n, entry.draft]);
      delete entry.draft;
      finished = G().st.activityTrip;
      const k = K.kept; k.cards = (k.cards || 0) + 1; K.say(S.once('post', 25) ? '📮 엽서가 떨어지는 소리가 났습니다. 사흘쯤 뒤에 도착합니다' : '📮 {n}번째 엽서를 부쳤습니다', { n: k.cards });
    });
  }
  function look() {
    if (!near(box)) return;
    const k = K.kept, entry = mail(), a = dayNumber(S.day.y, 1, 1), days = a + (S.day.y % 4 ? 365 : 366) - S.day.n;
    const letter = receipt();
    if (letter) {
      entry.posted.splice(entry.posted.indexOf(letter), 1);
      if (!entry.posted.length && entry.draft == null) delete k.mail[sender()];
      finished = G().st.activityTrip;
      K.save();
      return K.say('📬 "{w}" 엽서가 잘 도착했대요', { w: K.L(R.CARDS[letter[1]]) });
    }
    if (due(k.sent)) {
      delete k.sent; finished = G().st.activityTrip;
      K.save(); return K.say('📬 지난번에 부친 엽서가 잘 도착했다고 합니다');
    }
    K.say(newYear(S.day) === 'day' ? '📮 높이 5m 소망우체통입니다. 오늘 첫 해는 {t}에 뜹니다' : '📮 높이 5m 소망우체통입니다. 새해 첫 해까지 {d}일 남았습니다', { t: clock(sun.rise), d: days });
  }
  return S.expose({ programme: show, get card() { return card(); }, get flight() { return flight; } });
}
