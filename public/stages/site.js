// One yard while the player is near (public/visit/index.js: create(K) -> { near, step, dispose }). Until half an hour before a performance there is only the
//   yard with its board; then the troupe of that day and those who come to watch. One mesh carries all of it, streamers and ropes too: one draw, and one for its shadow.
//   Performers are posed POSES times a second, a third of them in each frame; the audience holds still unless somebody walks or claps.
import { createCrowd, settle } from '../visit/east/crowd.js';
import { VISITOR, poseVisitor, shadeVisitor } from '../visit/east/people.js';
import { createSite } from '../visit/east/site.js';
import { heard, sound } from '../visit/east/sound.js';
import { clock, createShow, nextOf, program } from '../visit/east/when.js';
import { shapes } from '../visit/rig.js';
import { castOf, lengthOf, sceneAt } from './acts/index.js';
import { ROPE } from './acts/feats.js';
import { ROLE, band } from './acts/players.js';
import { boardPicture } from './board.js';
import { dress, hoop, hoopStick, shade } from './dress.js';
import { FIGURE, FOREARM, HEAD, createPose, posePerformer } from './figure.js';
import { JANGDAN, createDrums } from './jangdan.js';
import { carried, stageOf, winter } from './programme.js';
import { createBands } from './ribbon.js';
import { createWelder } from './weld.js';
import { BENCH_R, BOARD, RADIUS, STILL, benches, yardParts, yardShade } from './yard.js';

const DOW = ['일', '월', '화', '수', '목', '금', '토'], PLAYS = new Set(['soe', 'jing', 'janggu', 'buk', 'sogo', 'drummer']), HALL = ['J', 'B', 'G'];
const EARLY = .5;          // hours before the start when people begin to come
const ALMOST = .62, WALKING = 7, AUDIENCE = 28, BESIDE_MANY = 18, FEW = 14, POSES = 24, FAR = 40, POSES_FAR = 8, GRID = 2, HALF = 11;
const { min, max, sin, cos, PI, abs, floor, hypot } = Math;

/** Places of the audience round the front of the yard: those on the benches first in the list of rows, others stand behind */
export function audience(n) {
  const out = [], hash = i => { const s = sin(i * 127.1 + 11.7) * 43758.5453; return s - floor(s); };
  for (const a of benches) for (const s of [-.45, .3]) out.push({ a: a + s / BENCH_R, r: BENCH_R - .02, sit: true });
  for (let i = 0; out.length < n; i++) { const g = i % 17; out.push({ a: (g / 16 - .5) * 3.5 + (hash(i) - .5) * .13, r: BENCH_R + 1 + floor(i / 17) * .95 + hash(i + 50) * .6, sit: false }); }
  return out.slice(0, n).map((p, i) => ({ ...p, k: hash(i + 9), turn: (hash(i + 31) - .5) * .5 })).sort((p, q) => p.k - q.k);
}

export const open = id => ({ create: K => createStage(K, stageOf(id)) });

export function createStage(K, stage) {
  const { G } = K, show = createShow(), drums = createDrums(sound), scene = {}, feel = { cheer: 0, hop: .4, clap: 0, film: 0 };
  const field = new Float32Array((2 * HALF + 1) ** 2), home = [];
  // those who carry each other are posed in the same frame
  const PAIRS = [['hand1', 'kid1', 'hand2', 'hand3', 'kid2'], ['lion1', 'lion2']], thirds = [[], [], []], q = {};
  let tail = {};
  let due = 0, turn = 0, long = 0, now = null, soon = null, calm = 0, people = 0, moved = 0, part = 0, pulse = 1, shown = false, staying = false, built = 'quiet', ropeX = 9, ropeSag = 0;
  const seconds = () => long;
  let [ax, az] = stage.at, y0 = 0, acts = null, first = 0, hoops = 0, crowdAt = 0, ribbons = null, point = null, told = '', share = 0, laugh = 0, calls = 0, good = 0, wasWet = false;
  const spun = [0, 1].map(() => ({ who: '', up: 0, tilt: 0, turn: 0 }));
  const C = {
    ids: [], cast: {}, rope: { x: 0, sag: .04 }, wish: '', only: '', beats: 0,
    plays: who => PLAYS.has(ROLE[who]),
    streamers(k, kind, only = '') { C.wish = kind; C.beats = k; C.only = only; },
    hoop(i, who, up, tilt, t) { const h = spun[i]; h.who = who; h.up = up; h.tilt = tilt; h.turn = t * 15; },
  };

  /** The most level free ground within a few steps of the place on the map: terrain comes in finer than the table knows */
  function* choose(S) {
    let best = Infinity;
    const [x0, z0] = stage.at;
    for (let i = 0; i < 19; i++) {
      const r = i ? i < 7 ? 4 : 7.5 : 0, a = i * PI / (i < 7 ? 3 : 6), x = x0 + sin(a) * r, z = z0 + cos(a) * r, y = G().heightAt(x, z);
      let rough = r * .03, shut = 0;
      for (let k = 0; k < 16; k++) { const b = k * PI / 8, q = k % 2 ? 5 : 9, u = x + sin(b) * q, v = z + cos(b) * q; if (!S.free(u, v)) shut++; rough += abs(G().heightAt(u, v) - y) / 8; }
      if (rough + shut * .4 < best) { best = rough + shut * .4; ax = x; az = z; }
      yield;
    }
  }
  /** height of the ground above the middle of the yard, x and z in metres from it */
  function level(x, z) {
    const u = max(0, min(2 * HALF - .001, x / GRID + HALF)), v = max(0, min(2 * HALF - .001, z / GRID + HALF)), i = floor(u), j = floor(v), f = u - i, g = v - j, w = 2 * HALF + 1, a = j * w + i;
    return (field[a] * (1 - f) + field[a + 1] * f) * (1 - g) + (field[a + w] * (1 - f) + field[a + w + 1] * f) * g;
  }
  const coming = day => stage.rows.find(r => r.on(day) && r.from > day.h && r.from - day.h < ALMOST);
  const rowFor = S => show.row || (S.wet ? null : program(stage.rows, S.day) || coming(S.day));

  const S = createSite(K, {
    at: stage.at, r: 40, seen: 170, // the yard is not cleared before the last of the audience has gone
    phase: () => (staying ? built : rowFor(S)?.id || 'quiet'),
    *build(S) {
      const { THREE } = K, W = createWelder(THREE, shapes), row = rowFor(S), w = 2 * HALF + 1;
      yield* choose(S);
      y0 = S.ground(ax, az); point = new THREE.Vector3();
      for (let i = 0; i < field.length; i++) { field[i] = S.ground(ax + (i % w - HALF) * GRID, az + (floor(i / w) - HALF) * GRID) - y0; if (i % 60 === 59) yield; }
      acts = row?.acts || null; built = row?.id || 'quiet'; long = acts ? lengthOf(acts) : 0;
      const roped = stage.id === 'anseong' || !!acts?.includes('eoreum'), dark = (row?.from ?? 0) >= 18;
      for (const part of yardParts(THREE, level, roped)) { W.add(part); yield; }
      W.add(T => yardShade(T, level, roped), true);
      yield;
      first = STILL + 1; C.ids = acts ? castOf(acts) : []; C.cast = {}; home.length = 0;
      for (const [i, id] of C.ids.entries()) {
        const b = first + i * FIGURE;
        C.cast[id] = createPose();
        if (ROLE[id] === 'child') C.cast[id].size = .74;
        for (const part of dress(b, ROLE[id])) { W.add(T => { T.lit = dark ? .3 : 0; part(T); }); yield; }
        W.add(T => shade(T, b, ROLE[id]), true);
        yield;
      }
      share3();
      tail = Object.fromEntries(C.ids.filter(id => ROLE[id] === 'sogo').map((id, i) => [id, i]));
      hoops = first + C.ids.length * FIGURE;
      if (acts?.includes('beona')) W.add(T => { for (let i = 0; i < 2; i++) { hoopStick(T, hoops + i); hoop(T, hoops + 2 + i); } });
      yield;
      ribbons = createBands(hoops + 4, C.ids.filter(id => ROLE[id] === 'sogo').length, !!acts?.includes('yeoldubal'), roped);
      ribbons.shapes(W);
      crowdAt = hoops + 4 + ribbons.bones;
      const low = G().mobile?.lowSpecActive || G().env?.quality === 'low', seats = [];
      if (acts) for (const p of audience(low ? FEW : C.ids.length > 15 ? BESIDE_MANY : AUDIENCE)) { seats.push(...settle([{ ...p, x: ax + sin(p.a) * p.r, z: az + cos(p.a) * p.r, yaw: p.a + PI + p.turn }], S.free, S.ground, y0, 3)); yield; }
      // one at a time, else they are the longest frame of all
      const F = [];
      for (let i = 0; i < seats.length; i++) {
        const g = W.add(T => createCrowd(T, crowdAt + i * VISITOR, [seats[i]], [ax, y0, az], { winter: S.day.m > 10 || S.day.m < 4, seed: stage.id.length * 7 + i, lit: dark ? .2 : 0, bench: .45 }));
        W.add(T => shadeVisitor(T, crowdAt + i * VISITOR, g.F[0]), true);
        F.push(g.F[0]);
        yield;
      }
      people = F.length;
      S.crowd = { F, bones: people * VISITOR };
      for (const f of F) home.push({ x: f.x, y: f.y, z: f.z, yaw: f.yaw, in: 0 });
      yield* W.join();
      yield;
      const map = boardPicture(THREE, stage, carried(stage, S.day.y), winter(S.day));
      yield;
      S.mesh(crowdAt + S.crowd.bones, ax, y0, az, { reach: 16, shapes: W, map, partial: true });
      yield;
      W.split(S.R.mesh); S.shadow = W.shadow;
      S.R.put(STILL, 0, 0, 0); S.R.touch(STILL);
      ropeX = 9; if (roped) rope();
      S.block(ax + BOARD[0], az + BOARD[1], .95, .12, Math.atan2(BOARD[0], BOARD[1]), y0 + level(...BOARD) + 2.2);
      share = show.row ? 1 : 0; calm = 3; shown = false; due = 0; now = soon = null;
      if (share) for (const h of home) h.in = 1;
    },
    step(S, dt) {
      const day = S.day, near = heard(S.P, ax, az, 26);
      // the lists of days are asked twice a second
      if (S.slow) { now = program(stage.rows, day) || null; soon = coming(day) || null; }
      if (S.wet && !wasWet && show.row) { show.row = null; if (near > .2) K.say(stage.rain === 'hall' ? '🌧️ 비가 와서 공연을 공연장 안에서 이어 갑니다' : '🌧️ 비가 와서 공연을 멈춥니다'); }
      wasWet = S.wet;
      const ready = acts && now && acts === now.acts, was = show.step(dt, S.wet || !(ready || show.row) ? null : now, day, seconds);
      if (was === 'begin' || was === 'again') told = '';
      if (was === 'end') { sound('clap', near); sound('cheer', near * .6, .4); C.wish = ''; }
      laugh = max(0, laugh - dt);
      due = min(3, due + dt * 3 * (S.far > FAR ? POSES_FAR : POSES));
      if (show.row && acts) play(S, near); else rest(S, near);
      if (people) watch(S, dt);
      while (due >= 1) due--;
    },
    offers(S, offer) {
      const p = S.P;
      offer(ax + BOARD[0], az + BOARD[1], 3, '🪘', '공연 시간 보기', times);
      if (!show.row || hypot(p.x - ax, p.z - az) > RADIUS + 7) return;
      if (scene.name === 'together') offer(p.x, p.z, .9, '💃', '함께 덩실덩실', dance);
      offer(p.x, p.z, 1, '📣', '"얼쑤!" 추임새 넣기', shout);
    },
    leave() { drums.stop(); ribbons = null; acts = null; people = 0; staying = false; show.row = null; show.key = ''; told = ''; },
  });

  /** the cast in three parts that take about the same time */
  function share3() {
    const load = [0, 0, 0], left = new Set(C.ids);
    for (const t of thirds) t.length = 0;
    for (const id of C.ids) {
      if (!left.has(id)) continue;
      const together = (PAIRS.find(p => p.includes(id)) || [id]).filter(i => left.has(i)), t = load.indexOf(min(...load));
      for (const i of together) { left.delete(i); thirds[t].push(C.ids.indexOf(i)); load[t] += ROLE[i] === 'sogo' ? 3 : 1; }
    }
  }
  function play(S, near) {
    sceneAt(acts, show.t, scene);
    if (told !== scene.name) { told = scene.name; if (near > .3) K.say('🪘 {act}', { act: K.L(scene.act.text) }); if (scene.i) { sound('cheer', near * .4, .2); sound('clap', near * .6); laugh = .9; } }
    drums.step(scene.act, scene.rhythm, scene.s, near);
    shown = true;
    for (let n = floor(due); n > 0; n--) { if (!turn) compose(); write(S.R, thirds[turn]); turn = (turn + 1) % 3; }
  }
  /** where everybody is at this moment of the show; write() then hands it to the mesh in three frames */
  function compose() {
    sceneAt(acts, show.t, q);
    for (let i = 0; i < C.ids.length; i++) C.cast[C.ids[i]].on = false;
    C.wish = ''; C.rope.x = 0; C.rope.sag = .04;
    spun[0].who = spun[1].who = '';
    q.act.pose(C, q.t, q.k, q.rhythm, q.s);
    if (!q.act.own) band(C, q.rhythm, q.s, q.k);
    const j = JANGDAN[q.rhythm];
    pulse = j.beats.length / (j.small * j.n);
  }
  function write(R, some) {
    for (let n = 0; n < some.length; n++) {
      const i = some[n], id = C.ids[i], p = C.cast[id], b = first + i * FIGURE, mark = tail[id];
      if (p.on) { p.y += level(p.x, p.z) + (hypot(p.x, p.z) < RADIUS ? .05 : 0); posePerformer(R, b, p); R.touch(b, FIGURE); } else if (R.bones[b * 16 + 15]) { R.hide(b, FIGURE); R.touch(b, FIGURE); }
      if (mark !== undefined) {
        if (p.on && (!C.only || C.only === id) && (C.wish !== 'long' || id === 'sogo1')) {
          R.point(b + HEAD, 0, .375, 0, point);
          ribbons.streamer(R, mark, point.x, point.y, point.z, C.wish || 'both', C.beats, pulse, level(p.x, p.z));
        } else ribbons.hide(R, mark);
      }
      if (id === 'hand1' || id === 'hand2') spin(R, id === 'hand1' ? 0 : 1, b, id);
      if (id === 'walker') rope();
    }
  }
  /** the stick stands upright in the hand, the hoop is on its tip or in the air */
  function spin(R, i, b, id) {
    const h = spun[i], a = hoops + i, c = hoops + 2 + i;
    if (h.who === id) {
      R.point(b + FOREARM[1], 0, -.27, 0, point);
      R.put(a, point.x, point.y, point.z);
      R.put(c, point.x, point.y + .8 + h.up, point.z, h.turn, h.tilt, h.tilt * .6);
    } else if (R.bones[a * 16 + 15]) { R.hide(a); R.hide(c); } else return;
    R.touch(a); R.touch(c);
  }
  /** nobody plays: the yard is empty; when rain has driven the troupe into the hall one hears it through the wall */
  function rest(S, near) {
    if (shown) { shown = false; turn = 0; const n = ribbons.spans - first; S.R.hide(first, n); S.R.touch(first, n); }
    if (S.wet && now && stage.rain === 'hall') { drums.step('hall', 'samchae', S.t, near * .22, HALL); } else drums.stop();
  }
  function rope() {
    const { x, sag } = C.rope, y = ROPE.high, z = ROPE.z, h = ROPE.half, f = ROPE.foot, w = max(-h + .05, min(h - .05, x)), R = S.R;
    if (x === ropeX && sag === ropeSag) return;
    if (ropeX === 9) { ribbons.straight(R, 2, -h, y, z, -f, level(-f, z) + .2, z); ribbons.straight(R, 3, h, y, z, f, level(f, z) + .2, z); }
    ropeX = x; ropeSag = sag;
    ribbons.straight(R, 0, -h, y, z, w, y - sag, z); ribbons.straight(R, 1, w, y - sag, z, h, y, z);
  }
  /** People come on foot from outside, one after the other, and leave in the same way */
  function watch(S, dt) {
    const F = S.crowd.F, wanted = show.row ? 1 : soon && soon.acts === acts && !S.wet ? .85 * max(0, min(1, 1 - (soon.from - S.day.h - .08) / EARLY)) : 0;
    if (share !== wanted) share += max(-dt / 14, min(dt / 9, wanted - share));
    let moving = false;
    for (let i = 0; i < people; i++) {
      const h = home[i], go = i < share * people - .5 ? 1 : 0;
      if (h.in === go) continue;
      h.in = go ? min(1, h.in + dt / WALKING) : max(0, h.in - dt / WALKING);
      moving = true;
    }
    staying = moving || share > 0;
    const at = show.row ? scene.t : 99, busy = show.row && (scene.name === 'together' || at < 2.2 && scene.i > 0);
    // after the last hand has sunk everybody is written once more, then they hold still
    if (moving || busy || laugh > 0) calm = 3; else if (calm <= 0) return;
    moved += dt;
    feel.clap = busy ? 1 : 0; feel.film = show.row ? .22 : .06;
    feel.cheer = laugh > 0 ? min(1, laugh / 2) : 0;
    for (let n = floor(due); n > 0; n--) {
      for (let i = part; i < people; i += 3) {
        const f = F[i], h = home[i], away = (1 - h.in) * 9.5, k = 1 + away / (hypot(h.x, h.z) || 1), b = f.b;
        f.x = h.x * k; f.z = h.z * k;
        f.y = away ? level(f.x, f.z) + .03 * abs(sin(S.t * 6 + i)) : h.y;
        f.yaw = away && i >= share * people - .5 ? Math.atan2(h.x, h.z) : h.yaw;
        if (h.in > 0) poseVisitor(S.R, b, f, moved, feel); else if (S.R.bones[b * 16 + 15]) S.R.hide(b, VISITOR); else continue;
        S.R.touch(b, VISITOR);
      }
      part = (part + 1) % 3;
      if (!part) calm--;
    }
  }

  function shout() {
    const j = JANGDAN[scene.rhythm], beat = j.small * j.n / j.beats.length, near = abs((scene.k + .5) % 1 - .5) * beat, right = near < .15;
    calls++; if (right) good++;
    G().hands?.react?.(right ? 'clap' : 'cheer', { seconds: .9 });
    laugh = right ? 2 : .6;
    sound('cheer', right ? .5 : .2);
    if (calls === 1) K.say(right ? '📣 장단에 딱 맞았습니다! 광대가 어깨를 들썩입니다' : '📣 장구 소리에 맞춰 외쳐 보세요');
    else if (good === 6 && right) { S.once('call', 35); K.say('📣 추임새 여섯 번이 장단에 맞았습니다. 귀명창 소리를 듣겠어요'); }
  }
  function dance() { G().hands?.react?.('dance', { seconds: 6 }); laugh = 2; sound('cheer', .5); if (S.once('dance', 30)) K.say('💃 광대들과 한데 어울려 춤을 췄습니다'); }
  function times() {
    const n = nextOf(stage.rows, S.day);
    if (!n) return;
    const words = { name: K.L(stage.name), m: n.date.m, d: n.date.d, w: K.L(DOW[n.date.dow]), t: clock(n.row.from), f: stage.fee ? K.L('관람료 {w}원', { w: stage.fee.toLocaleString() }) : K.L('무료') };
    if (carried(stage, n.date.y)) return K.say('🪘 {name}: 다음 공연은 {m}월 {d}일 {w}요일 {t}로 추정합니다 (지난 일정 기준). {f}', words);
    K.say(n.in ? '🪘 {name}: 다음 공연은 {m}월 {d}일 {w}요일 {t}입니다. {f}' : '🪘 {name}: 오늘 {t}에 공연이 있습니다. {f}', words);
  }
  return S.expose({ programme: show, stage, scene, C, get ribbons() { return ribbons; }, get score() { return { calls, good }; }, get share() { return share; }, get middle() { return [ax, az]; } });
}
