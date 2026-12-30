// The swing of a playground: sit down, push with the legs at each turning point, get off when it is slow. swing-rules.js
//   The swing that is drawn there hangs still in the shared mesh. While somebody sits on it that seat is left out of it (play.mine, public/grounds/playgrounds/theme.js) and moves here.
import { world } from '../school/course-map.js';
import { wayOf } from '../kit.js';
import { CHAIN, TOP, createSwing, riseOf } from './swing-rules.js';

const SIDE = -1;     // the seat for children is on the other side, if there is one
const LEFT = 1;      // of the bits of play.riding, the seats on which the children of the game swing
const U = .82;       // metres from the middle of the frame to the middle of a seat
const SEAT = .42;
const LIFT = .07;    // of the ground of a playground over the terrain
const DEG = 180 / Math.PI;

export function create(K) {
  function start(play, piece) {
    const s = createSwing();
    const [x, z] = world(piece, SIDE * U, 0);
    const foot = K.G().heightAt(piece.x, piece.z) + LIFT;
    const [fx, fz] = wayOf(piece.yaw);
    const arg = { a: 0, pump: 0 };
    let pump = 0;
    let was = false;
    let told = 0;
    const rig = K.rig(1, [x, foot, z], 4, T => {
      for (const e of [-.23, .23]) T.box(0, 0x8f9599, e, -CHAIN / 2, 0, .018, CHAIN, .018);
      T.box(0, 0x1f2224, 0, -CHAIN, 0, .48, .035, .17);
    });
    const push = () => {
      const what = s.push();
      if (what === 'good') {
        pump = 1;
        K.cue('suit_air', .12);
      }
    };
    play.mine = { [piece.i]: LEFT };
    const ok = K.begin({
      icon: '🧍', stop: '그네에서 내리기', seat: { sit: SEAT, doing: 'uses_chains', arg },
      tools: [{ id: 'push', icon: '💪', label: '발 구르기', key: 'Space', run: push }],
      step(dt, o) {
        const down = K.held();
        if (down && !was) push();
        was = down;
        s.step(dt);
        pump = Math.max(0, pump - dt * 1.4);
        arg.a = s.a;
        arg.pump = Math.max(pump, Math.max(0, Math.min(1, s.v * .35)));
        const [out, up] = [Math.sin(s.a) * CHAIN, TOP - Math.cos(s.a) * CHAIN];
        [o.x, o.y, o.z, o.yaw] = [x + fx * out, foot + up - SEAT, z + fz * out, piece.yaw];
        rig.put(0, x, foot + TOP, z, piece.yaw, -s.a);
        rig.flush();
        K.follow(piece.yaw, dt, .6);
        const deg = Math.round(s.best * DEG);
        if (deg > told) told = deg;
        K.hud.say(s.pushes ? K.L('가장 높이 {d}도, {c}cm', { d: told, c: Math.round(riseOf(s.best) * 100) }) : K.L('앞뒤로 가장 높이 올라 멈추는 순간마다 발을 구르세요'));
      },
      end() {
        if (s.pushes > 2) {
          const { record, first } = K.best('swing', told);
          K.say(record && !first ? '🎈 그네로 {d}도까지 올랐습니다. 새 기록입니다!' : '🎈 그네로 {d}도까지 올랐습니다', { d: told });
          K.fun('🎈');
        }
        return { x: x + fx * .75, z: z + fz * .75 };
      },
      gone() {
        rig.free();
        play.mine = null;
      },
    });
    if (ok) K.look(piece.yaw, .18);
  }

  return {
    near(x, z, items, offer) {
      for (const play of items) {
        for (const [i, p] of play.pieces.entries()) {
          if (p.name !== 'swings' || play.riding?.[i] & LEFT) continue;
          const [px, pz] = world(play, p.u, p.v);
          const piece = { i, x: px, z: pz, yaw: play.yaw + p.q * Math.PI / 2 };
          offer(...world(piece, SIDE * U, 0), 1.9, '🎈', '그네 타기', () => start(play, piece));
        }
      }
    },
  };
}
