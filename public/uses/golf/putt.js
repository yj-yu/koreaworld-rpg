// Putting on a green of the map to the pin that stands there: the ball lies where the player stands, rolls over the slope of the ground, and is played on from where it stops.
// green-rules.js. Free: it is the practice of somebody who walks by, no round is played.
import { createCharge } from '../charge.js';
import { club, hold, stance } from './club.js';
import { BALL, SPEED, inside, putt, rolls, slopeAt, step } from './green-rules.js';

const LEAST = 1.2;  // metres from the hole to begin with
const SWING = .5;   // seconds
const LIFT = .075;  // metres the green lies over the ground (public/grounds/drape.js)

export function create(K) {
  const high = (x, z) => K.G().heightAt(x, z);

  function start(green) {
    const hole = [green.x + green.pin[0], green.z + green.pin[1]];
    const p = K.G().st.pos;
    const ball = { x: p.x, z: p.z };
    const first = Math.hypot(hole[0] - ball.x, hole[1] - ball.z);
    const charge = createCharge(1.5);
    const arg = { a: 0, full: 0 };
    let strokes = 0;
    let moving = null;
    let swing = null;   // { t, power, yaw }
    let rest = 0;
    let sunk = false;
    const rig = K.rig(2, [ball.x, high(ball.x, ball.z), ball.z], 45, (T, THREE) => {
      T.geo(0, new THREE.SphereGeometry(BALL * 1.35, 12, 9), 0xf6f6f2, 0, 0, 0); // drawn a third larger than it is: it is seen from behind the player
      club(T, THREE, 1, 'putter');
    });
    /** What the green does between the ball and the hole: metres, centimetres up, percent across */
    function read() {
      const [dx, dz] = [hole[0] - ball.x, hole[1] - ball.z];
      const d = Math.hypot(dx, dz) || 1;
      let [up, side] = [0, 0];
      for (let i = 0; i < 4; i++) {
        const s = slopeAt(high, ball.x + dx * (i + .5) / 4, ball.z + dz * (i + .5) / 4);
        up += (s[0] * dx + s[1] * dz) / d / 4;
        side += (s[0] * -dz + s[1] * dx) / d / 4; // above 0: the ground rises to the right
      }
      const cm = Math.round(up * d * 100);
      const pct = Math.round(Math.abs(side) * 1000) / 10;
      return K.L('홀까지 {m}m', { m: d.toFixed(1) }) + '  ' + (Math.abs(cm) < 2 ? K.L('평평함') : K.L(cm > 0 ? '오르막 {c}cm' : '내리막 {c}cm', { c: Math.abs(cm) })) + (pct < .3 ? '' : '  ' + K.L(side > 0 ? '왼쪽으로 휨 {p}%' : '오른쪽으로 휨 {p}%', { p: pct }));
    }
    let word = read();
    /** The power that would just reach the hole on level ground */
    const mark = () => Math.min(1, Math.sqrt(Math.hypot(hole[0] - ball.x, hole[1] - ball.z) / rolls(SPEED)));
    let line = mark();
    const ok = K.begin({
      icon: '⛳', stop: '퍼팅 그만하기', seat: { sit: 0, doing: 'uses_club', arg }, tools: [K.hold('누르고 있다가 놓아 치기')],
      step(dt, o) {
        const yaw = swing ? swing.yaw : K.looking();
        const from = moving ? moving.from : ball;
        const at = stance(from.x, from.z, yaw);
        const ground = high(at.x, at.z);
        [o.x, o.y, o.z, o.yaw] = [at.x, ground, at.z, at.yaw];
        if (sunk) {
          rest += dt;
          return rest < 1.6;
        }
        if (!swing) {
          const power = charge.step(dt, K.held());
          K.hud.meter(charge.power, line);
          arg.a = -.55 * charge.power;
          if (power !== null) {
            swing = { t: 0, power, yaw, a: arg.a };
            strokes++;
            K.hud.meter(null);
          }
        } else {
          swing.t += dt;
          const u = Math.min(1, swing.t / SWING);
          arg.a = swing.a + (.45 - swing.a) * u;
          if (!moving && arg.a >= 0) {
            moving = Object.assign(putt(ball.x, ball.z, yaw, swing.power), { from: { ...ball } });
            K.cue('kiosk_tap', .3, ball.x, ball.z);
          }
          if (moving) {
            const state = step(moving, hole, high, dt);
            [ball.x, ball.z] = [moving.x, moving.z];
            if (state === 'in') {
              sunk = true;
              K.cue('ripple_chime', .4);
              const { record, first: none } = K.best('putt', Math.round(first * 10) / 10);
              K.say(strokes === 1 ? (record && !none ? '⛳ {m}m를 한 번에 넣었습니다. 가장 긴 기록입니다!' : '⛳ {m}m를 한 번에 넣었습니다!') : '⛳ {n}번 만에 넣었습니다', { m: first.toFixed(1), n: strokes });
              K.fun('⛳');
            }
            if (state === 'still') {
              rest += dt;
              if (!inside(green.P, ball.x - green.x, ball.z - green.z)) {
                K.say('⛳ 공이 그린 밖으로 나갔습니다');
                return false;
              }
              if (rest > .5) {
                rest = 0;
                swing = moving = null;
                charge.reset();
                word = read();
                line = mark();
                const to = Math.atan2(hole[0] - ball.x, hole[1] - ball.z);
                K.look(to);
              }
            }
          }
        }
        const y = sunk ? high(...hole) + LIFT - .06 : high(ball.x, ball.z) + LIFT + BALL;
        rig.put(0, ball.x, y, ball.z);
        hold(rig, 1, at, ground, arg.a);
        rig.flush();
        K.hud.say(strokes ? K.L('{n}타', { n: strokes }) + '  ' + word : word);
      },
      end: (why, o) => o && { x: o.x, z: o.z },
      gone: () => rig.free(),
    });
    if (ok) K.look(Math.atan2(hole[0] - ball.x, hole[1] - ball.z), .22);
  }

  return {
    near(x, z, items, offer) {
      for (const green of items) {
        const d = Math.hypot(green.x + green.pin[0] - x, green.z + green.pin[1] - z);
        if (d > LEAST && inside(green.P, x - green.x, z - green.z)) offer(x, z, 1, '⛳', '여기서 퍼팅하기, 홀까지 {m}m', () => start(green), { m: Math.round(d) });
      }
    },
  };
}
