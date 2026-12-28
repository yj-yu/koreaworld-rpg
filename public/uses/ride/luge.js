// Down a luge track of the map in a cart, and down the mountain coaster of the map in its car. The way and its heights are those of public/grounds/rides, the ride is luge-rules.js.
//   ESTIMATED: the fares, that a luge does not run in rain or snow, the cart. Hours: 10:00 to 18:00, as the luge tracks publish them (public/grounds/rides/season.js).
import { store } from '../../grounds/rides/real.js';
import { onGround } from '../../grounds/rides/luge/line.js';
import { wayOf } from '../kit.js';
import { chain, joined, measure } from './line.js';
import { createRider, trackOf } from './luge-rules.js';

const FARE = 12000;
const NEAR = 9;        // metres from the start
const WIDE = 2600;     // metres within which the pieces of a track are looked for
const LEAST = { long: 180, drop: 8 };
const [OPENS, CLOSES] = [10, 18];
const SEAT = .24;
const LIFT = 3;        // m/s up the mountain. ESTIMATED
const kmh = v => Math.round(v * 3.6);

/** A run of chutes, or of the rails of the mountain coaster, laid out for a ride: from its upper end down, or up the lift and down */
export function trackOfRun(run, env) {
  const rails = run[0].kind === 'track';
  let { points, before, behind } = joined(run);
  if (!rails && env.H(points[0].x, points[0].z) < env.H(points.at(-1).x, points.at(-1).z)) {
    points = [...points].reverse();
    [before, behind] = [behind, before];
  }
  const mid = points[points.length >> 1];
  const at = rails ? points.map(p => [p.x, p.y, p.z])
    : onGround({ x: mid.x, z: mid.z, points: [before, ...points, behind] }, env, 1.5, .1).map(f => [f.p[0] + mid.x, f.p[1], f.p[2] + mid.z]);
  const M = measure(at);
  const top = rails ? at.reduce((b, p, i) => (p[1] > at[b][1] ? i : b), 0) : 0;
  const drop = at[top][1] - at.at(-1)[1];
  const from = M.S[top];
  const way = trackOf(M, at);
  return {
    key: `luge,${Math.round(points[0].x)},${Math.round(points[0].z)}`, rails, at, M, drop, up: from, start: at[0], long: M.total - from,
    way: { total: M.total - from, slope: s => way.slope(s + from), bend: s => way.bend(s + from) },
  };
}

export function create(K) {
  const env = { H: (x, z) => K.G().heightAt(x, z) };
  let tracks = null;
  let known = '';

  /** The tracks whose pieces have come. Laid out anew when another piece is there: the store brings whole tiles */
  function all(x, z) {
    const pieces = store.near(x, z, WIDE).filter(s => s.kind === 'chute' || (s.kind === 'track' && s.type === 2));
    const now = pieces.length + pieces[0]?.k;
    if (now !== known) {
      known = now;
      tracks = ['chute', 'track'].flatMap(kind => chain(pieces.filter(s => s.kind === kind))).map(run => ({ run, until: 0 }));
    }
    return tracks;
  }
  /** Laid out only when somebody stands at one of its ends: far ground is known roughly */
  function here(t, x, z) {
    const ends = [t.run[0].points[1], t.run.at(-1).points.at(-2)];
    if (!ends.some(p => Math.hypot(p.x - x, p.z - z) < NEAR + 6)) return null;
    if (performance.now() > t.until) { // the ground may still be getting finer
      t.until = performance.now() + 4000;
      const track = trackOfRun(t.run, env);
      t.track = track.long > LEAST.long && track.drop > LEAST.drop ? track : null;
    }
    return t.track;
  }

  const open = track => {
    const h = K.hour();
    return h >= OPENS && h < CLOSES && (track.rails || !K.wet);
  };

  async function pay(track) {
    if (!open(track)) return K.say(K.wet && !track.rails ? '🛷 비나 눈이 오면 트랙이 미끄러워 루지를 쉽니다' : '🛷 10시부터 18시까지 탈 수 있습니다');
    if (!await K.pay(FARE, () => K.onFoot())) return K.say('가진 돈이 모자랍니다');
    K.of = 'luge';
    K.cue('card_pay', .4);
    start(track);
  }

  function start(track) {
    const { at, M, rails } = track;
    const r = createRider(track.way, { rails });
    const arg = { lean: 0, back: .25 };
    let lifted = 0;
    let going = 0;
    let bank = 0;
    let yaw = 0;
    const p = [0, 0, 0];
    /** Place on the way: where, its yaw and its slope */
    function place(s) {
      const { i, t } = M.at(s);
      const [a, b] = [at[i], at[Math.min(at.length - 1, i + 1)]];
      for (let k = 0; k < 3; k++) p[k] = a[k] + (b[k] - a[k]) * t;
      return [Math.atan2(b[0] - a[0], b[2] - a[2]), Math.atan2(b[1] - a[1], Math.hypot(b[0] - a[0], b[2] - a[2]))];
    }
    const [first] = place(track.up ? 0 : .5);
    yaw = first;
    const middle = at[at.length >> 1];
    const rig = K.rig(1, middle, M.total, T => {
      const red = 0xa8372c;
      T.box(0, red, 0, .22, -.05, .5, .14, 1.15);
      T.box(0, 0x5c211b, 0, .31, -.42, .42, .16, .3);
      T.box(0, 0xb4babd, 0, .45, .5, .035, .4, .035, { rx: -.2 });
      T.box(0, 0x23272a, 0, .63, .46, .4, .035, .035);
      for (const [a, b] of rails ? [[-.24, .4], [.24, .4], [-.24, -.4], [.24, -.4]] : [[0, .5], [-.27, -.42], [.27, -.42]]) T.box(0, 0x202326, a, .13, b, .09, .25, .25);
    });
    const ok = K.begin({
      icon: '🛷', stop: '내리기', seat: { sit: SEAT, doing: 'uses_bar', arg },
      tools: [{ id: 'main', icon: '✋', label: '브레이크', key: 'Space' }],
      step(dt, o) {
        const [side, ahead] = K.lean();
        const brake = K.held() || ahead < 0 ? 1 : 0;
        let s = track.up + r.s;
        if (lifted < track.up) {
          lifted = Math.min(track.up, lifted + LIFT * dt);
          s = lifted;
          K.hud.say(K.L('리프트가 정상까지 끌어 올립니다. {m}m 남음', { m: Math.round(track.up - lifted) }));
        } else if ((going += dt) > 1) {
          const what = r.step(dt, side, brake);
          s = track.up + r.s;
          if (what === 'kerb') K.cue('hit_prop', .35);
          const line = K.L('시속 {v}km, {t}초, 남은 거리 {m}m', { v: kmh(r.v), t: r.t.toFixed(1), m: Math.round(r.s < track.long ? track.long - r.s : 0) });
          K.hud.say(r.t < 4 ? K.L(rails ? '브레이크로 속도를 줄일 수 있습니다' : K.touch ? '스틱을 좌우로 기울여 돌고, 굽은 길 앞에서는 브레이크를 누르세요' : 'A와 D로 돌고, 굽은 길 앞에서는 Space로 브레이크를 잡으세요') : line);
        } else K.hud.say(K.L('준비'));
        const [to, rise] = place(s);
        yaw += K.wrap(to - yaw) * Math.min(1, dt * 9);
        bank += ((rails ? 0 : side * .22) - bank) * Math.min(1, dt * 6);
        const steer = yaw - bank * .6;
        const [fx, fz] = wayOf(yaw);
        // to the right of the way is -x of the figure
        const [x, z] = [p[0] - fz * r.lat, p[2] + fx * r.lat];
        [o.x, o.y, o.z, o.yaw] = [x, p[1] + .1, z, steer];
        arg.lean = -bank;
        rig.put(0, x, p[1], z, steer, -rise, 0);
        rig.flush();
        K.follow(yaw, dt, 2.6);
        return !r.done;
      },
      end(why, o) {
        if (r.done) {
          const { best, record, first } = K.best(track.key, Math.round(r.t * 10) / 10, Math.min);
          const slots = { m: Math.round(track.long), t: r.t.toFixed(1), v: kmh(r.top), b: best.toFixed(1) };
          K.say(first ? '🛷 {m}m를 {t}초에 내려왔습니다. 최고 시속 {v}km' : record ? '🛷 {t}초, 이 트랙 새 기록입니다! 최고 시속 {v}km' : '🛷 {t}초, 최고 시속 {v}km. 이 트랙 최고 기록은 {b}초입니다', slots);
          K.cue('reward', .3);
          K.fun('🛷', 'leisure', 1);
        }
        if (!o) return null;
        const [fx, fz] = wayOf(yaw);
        return { x: o.x - fz * 2.6, z: o.z + fx * 2.6 }; // beside the track
      },
      gone: () => rig.free(),
    });
    if (ok) K.look(first, .3);
  }

  return {
    near(x, z, items, offer) {
      for (const t of all(x, z)) {
        const track = here(t, x, z);
        if (track) offer(track.start[0], track.start[2], NEAR, '🛷', track.rails ? '마운틴 코스터 타기 {w}원, {m}m' : '루지 타기 {w}원, {m}m', () => pay(track), { w: FARE.toLocaleString(), m: Math.round(track.long) });
      }
    },
  };
}
