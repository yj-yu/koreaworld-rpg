// One timed lap of a running track: a line in the lane shows where one starts, three beeps, then one runs with the keys or the stick as anywhere else. lap-rules.js
import { local, world } from '../school/course-map.js';
import { LANE } from '../../grounds/pitches/sizes.js';
import { clock, createLap, laneAt, longOf, onTrack, placeAt, staggerOf } from './lap-rules.js';

const NEAR = 9;     // metres from the finish line
const COUNT = [1.2, 2.2, 3.2, 4.4]; // seconds of the three beeps and the start; the last wait is longer, as a starter does
const FALSE = .7;   // metres one may shift before the start
const GIVE_UP = 900;

export function create(K) {
  const key = track => `lap,${Math.round(track.x)},${Math.round(track.z)}`;
  const yawAt = (track, [du, dv]) => {
    const [ax, az] = world(track, du, dv);
    return Math.atan2(ax - track.x, az - track.z);
  };

  function start(track) {
    const p = K.G().st.pos;
    const lane = laneAt(track, ...local(track, p.x, p.z));
    const from = placeAt(track, lane, staggerOf(track, lane));
    const [x, z] = world(track, ...from.at);
    const yaw = yawAt(track, from.way);
    const ground = K.ground(x, z);
    const run = createLap(track, lane);
    let beeps = 0;
    let going = false;
    let since = 0;
    const rig = K.rig(1, [x, ground, z], 6, T => {
      T.box(0, 0xe8b23a, 0, .012, 0, LANE - .1, .02, .08);
      for (const e of [-1, 1]) T.box(0, 0xe8b23a, e * (LANE / 2 - .1), .012, -.25, .05, .02, .5);
    });
    rig.put(0, x, ground + .13, z, yaw);
    rig.flush();
    const ok = K.begin({
      icon: '🏃', stop: '달리기 그만하기',
      step(dt) {
        if (!K.onFoot()) return false;
        const now = K.G().st.pos;
        const [u, v] = local(track, now.x, now.z);
        if (!going) {
          since += dt;
          if (Math.hypot(now.x - x, now.z - z) > FALSE) {
            K.hud.say(K.L('출발 신호 전에 움직였어요. 노란 선에 다시 서세요'));
            if (Math.hypot(now.x - x, now.z - z) > 25) return false;
            since = beeps = 0;
            return true;
          }
          if (since < COUNT[0]) K.hud.say(K.L('{n}번 레인, 한 바퀴 {m}m. 신호가 울리면 달리세요', { n: lane, m: Math.round(run.lap) }));
          else if (beeps < 3) K.hud.say(String(3 - beeps));
          if (since >= COUNT[beeps]) {
            beeps++;
            K.cue(beeps < 4 ? 'race_beep' : 'race_go', .5);
          }
          going = beeps > 3;
          return true;
        }
        const what = run.step(dt, u, v);
        if (what === 'left') {
          K.say('🏃 레인에서 벗어나 기록이 인정되지 않습니다');
          return false;
        }
        if (what === 'finish') {
          const { best, record, first } = K.best(key(track), Math.round(run.t * 100) / 100, Math.min);
          const slots = { t: clock(run.t), m: Math.round(run.lap), v: (run.lap / run.t * 3.6).toFixed(1), b: clock(best) };
          K.say(first ? '🏁 한 바퀴 {m}m를 {t}초에 달렸습니다. 평균 시속 {v}km' : record ? '🏁 {t}초, 새 기록입니다! 평균 시속 {v}km' : '🏁 {t}초. 이 트랙 최고 기록은 {b}초입니다', slots);
          K.cue('race_fanfare', .4);
          K.fun('🏃', 'fit', .6);
          return false;
        }
        K.hud.say(run.out > .2 ? K.L('{n}번 레인으로 돌아가세요', { n: lane }) : K.L('{t}초, 남은 거리 {m}m', { t: run.t.toFixed(1), m: Math.max(0, Math.round(run.lap - run.gone)) }));
        return run.t < GIVE_UP;
      },
      gone: () => rig.free(),
    });
    if (!ok) return;
    p.set(x, ground, z);
    K.G().st.yaw = yaw;
    K.look(yaw, .2);
  }

  return {
    near(x, z, items, offer) {
      for (const { pitch } of items) {
        const [u, v] = local(pitch, x, z);
        // on the track, before or after the finish line, or on the start of the lane further out
        if (!onTrack(pitch, u, v, .4) || v < 0) continue;
        const [fx, fz] = world(pitch, pitch.straight / 2, v);
        offer(fx, fz, NEAR, '🏃', '{n}번 레인에서 한 바퀴 {m}m 재기', () => start(pitch), { n: laneAt(pitch, u, v), m: Math.round(longOf(pitch, 1)) });
      }
    },
  };
}
