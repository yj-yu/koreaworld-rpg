// A ride on a roller coaster of the map, seen by who sits in the first row: up the chain, down and round along the baked way. coaster-rules.js
//   ESTIMATED: the fare for one ride. Open in the hours of the park (public/grounds/rides/season.js), not in a storm.
import { giantDigger } from '../../grounds/rides/coaster/giant-digger.js';
import { store } from '../../grounds/rides/real.js';
import { parkOpen } from '../../grounds/rides/season.js';
import { framesOf } from '../../grounds/rides/sweep.js';
import { chain, joined, measure } from './line.js';
import { runOf } from './coaster-rules.js';

const FARE = { 0: 7000, 1: 4000 };  // by type: a coaster, one for children
const NEAR = 16;      // metres from the station, over the ground
const WIDE = 900;
const EYE = 1.3;      // metres of the eyes over the rails
const WAIT = 3;       // seconds in the station
const { asin, atan2, cos, min, sin } = Math;

/** A ring of track laid out for a ride */
export function trainOf(run) {
  const { points, drive, closed, before, behind } = joined(run);
  const frames = framesOf([before, ...points, behind].map(q => ({ p: [q.x, q.y, q.z], face: q.face, bank: q.bank })));
  const at = points.map(q => [q.x, q.y, q.z]);
  const M = measure(at);
  return { type: run[0].type, closed, frames, at, M, run: runOf(at.map(p => p[1]), M.S, drive, { driven: run[0].type === 1, launch: giantDigger(run[0]) }), start: at[0], key: `coaster,${Math.round(at[0][0])},${Math.round(at[0][2])}` };
}

const AXLES = 2; // metres before and behind the rider over which a car evens out how the track lies

/** The frame at s metres along the way: its place on the rails, turned as a car of some length is */
export function frameAt({ frames, M }, s) {
  const between = (k, at) => {
    const { i, t } = M.at(at);
    const [a, b] = [frames[i][k], frames[min(frames.length - 1, i + 1)][k]];
    return a.map((q, j) => q + (b[j] - q) * t);
  };
  const turned = k => {
    const all = [-1, -.5, 0, .5, 1].map(e => between(k, s + e * AXLES));
    const v = [0, 1, 2].map(j => all.reduce((sum, q) => sum + q[j], 0));
    const l = Math.hypot(...v) || 1;
    return v.map(q => q / l);
  };
  return { p: between('p', s), along: turned('along'), up: turned('up'), right: turned('right') };
}

export function create(K) {
  const { THREE } = K;
  let trains = null;
  let known = '';
  function all(x, z) {
    const pieces = store.near(x, z, WIDE).filter(s => s.kind === 'track' && s.type < 2);
    const now = pieces.length + pieces[0]?.k;
    if (now !== known) {
      known = now;
      trains = [0, 1].flatMap(type => chain(pieces.filter(s => s.type === type))).filter(run => joined(run).closed).map(run => ({ run }));
    }
    return trains;
  }

  async function pay(train) {
    if (!parkOpen({ hour: K.hour(), day: K.day })) return K.say('🎢 놀이공원이 문을 연 시간에만 탈 수 있습니다');
    if (['storm', 'typhoon'].includes(K.G().weather?.mode)) return K.say('🎢 바람이 세게 불어 운행을 멈췄습니다');
    if (!await K.pay(FARE[train.type], () => K.onFoot())) return K.say('가진 돈이 모자랍니다');
    K.of = 'coaster';
    K.cue('card_pay', .4);
    start(train);
  }

  function start(train) {
    const from = K.G().st.pos.clone();
    const st = K.G().st;
    const arg = { lean: 0, back: .05 };
    const eye = new THREE.Vector3();
    let f = frameAt(train, 0);
    let yaw = atan2(f.along[0], f.along[2]);
    const front = yaw;
    const rig = K.rig(1, train.at[train.at.length >> 1], train.M.total, T => {
      // the nose of the car before the eyes, and the bar over the lap
      T.box(0, 0xa8372c, 0, .62, .95, 1.15, .34, .5);
      T.box(0, 0xe8e4da, 0, .8, .74, 1.1, .05, .1);
      for (const e of [-1, 1]) T.box(0, 0xa8372c, e * .6, .62, .1, .07, .5, 1.5);
      T.box(0, 0xd7b13d, 0, .92, .34, 1, .05, .05);
    });
    let top = 0;
    let screamed = false;
    const ok = K.begin({
      icon: '🎢', stop: '내리기', seat: { sit: .45, doing: 'uses_bar', arg },
      step(dt, o) {
        const t = this.t - WAIT;
        const s = t > 0 ? train.run.at(t) : 0;
        const v = t > 0 ? train.run.speed(s) : 0;
        top = Math.max(top, v);
        f = frameAt(train, s);
        const { p, along, up, right } = f;
        [o.x, o.y, o.z] = [p[0] + up[0] * .3, p[1] + up[1] * .3, p[2] + up[2] * .3];
        // upside down the heading of before holds
        if (Math.abs(along[1]) < .95 && up[1] > .1) yaw = atan2(along[0], along[2]);
        o.yaw = yaw;
        rig.put(0, ...p, atan2(along[0], along[2]), -asin(Math.max(-1, Math.min(1, along[1]))), atan2(-right[1], up[1]));
        rig.flush();
        if (v > 16 && !screamed) {
          screamed = true;
          K.cue('laugh_f', .3);
        }
        K.hud.say(t < 0 ? K.L('안전바를 내렸습니다. {n}초 뒤에 출발합니다', { n: Math.ceil(-t) }) : K.L('시속 {v}km, 높이 {h}m', { v: Math.round(v * 3.6), h: Math.round(p[1] - K.G().heightAt(p[0], p[2])) }));
        return t < train.run.time;
      },
      view(camera, target) {
        const { p, along, up, right } = f;
        // the head turns freely against the car
        const [a, b] = [K.wrap(st.camYaw + Math.PI - front), -(st.camPitch - .1)];
        eye.set(p[0] + up[0] * EYE, p[1] + up[1] * EYE, p[2] + up[2] * EYE);
        const [c, q, h] = [cos(a) * cos(b), -sin(a) * cos(b), sin(b)];
        camera.position.copy(eye);
        target.set(eye.x + (along[0] * c + right[0] * q + up[0] * h) * 10, eye.y + (along[1] * c + right[1] * q + up[1] * h) * 10, eye.z + (along[2] * c + right[2] * q + up[2] * h) * 10);
        camera.up.set(...up);
      },
      end(why) {
        K.look(yaw, .2);
        if (why === 'over') {
          K.say('🎢 {m}m를 {t}초 동안 달렸습니다. 최고 시속 {v}km', { m: Math.round(train.M.total), t: Math.round(train.run.time), v: Math.round(top * 3.6) });
          K.fun('🎢', 'leisure', 1);
        }
        return { x: from.x, z: from.z };
      },
      gone: () => rig.free(),
    });
    if (ok) K.look(front, .1);
  }

  return {
    near(x, z, items, offer) {
      for (const t of all(x, z)) {
        const { x: sx, z: sz } = t.run[0].points[1];
        if (Math.hypot(sx - x, sz - z) > NEAR) continue;
        t.train ||= trainOf(t.run);
        offer(sx, sz, NEAR, '🎢', '롤러코스터 타기 {w}원', () => pay(t.train), { w: FARE[t.train.type].toLocaleString() });
      }
    },
  };
}
