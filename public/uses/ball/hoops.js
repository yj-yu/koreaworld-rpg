// Shooting at a basket: one takes a ball anywhere before it, looks to the ring, holds, lets go. What counts is where the feet stand on the lines of the court. hoop-rules.js
import { courtsOf } from '../../grounds/pitches/parts.js';
import { isHalf } from '../../grounds/pitches/marks/courts.js';
import { createCharge } from '../charge.js';
import { toLeft, wayOf } from '../kit.js';
import { RADIUS, RING, WORTH, aimed, hoopOf, lineAt, needed, placeFrom, shoot, step } from './hoop-rules.js';
import { inHands } from '../moves.js';
import { basketball } from './things.js';

const NEAR = 11;       // metres from the ring within which a ball lies ready
const GO = .34;        // seconds into the throw at which the ball leaves the hands (moves.js)
const ASIDE = .06;      // metres to the left: people stand with their weight on one leg
const KEEP = 120;      // seconds a series lives while one walks to another place
const LINE = { free: '자유투 라인', two: '2점 자리', three: '3점 라인 밖' };
const lists = new WeakMap();

/** The baskets of a pitch, made once */
export function hoopsOf({ pitch }) {
  if (!lists.has(pitch)) lists.set(pitch, courtsOf(pitch).flatMap(c => (isHalf(c.kind, c.long, c.wide) ? [1] : [1, -1]).map(way => hoopOf(pitch, c, way))));
  return lists.get(pitch);
}

export function create(K) {
  const row = { hits: 0, points: 0, at: -1e9 };
  const now = () => performance.now() / 1000;

  function start(hoop) {
    const p = K.G().st.pos;
    const place = [p.x, p.z];
    const ground = K.ground(...place);
    const ringY = K.ground(...hoop.foot) + RING.high;
    const line = lineAt(hoop, ...place);
    const { far } = placeFrom(hoop, ...place);
    const need = needed(far);
    const charge = createCharge(1.5);
    const arg = { two: true, t: 0 };
    let ball = null;
    let thrown = null; // { t, power, yaw }
    let done = 0;
    let threw = 0;
    let made = 0;
    let turned = 0;
    if (now() - row.at > KEEP) Object.assign(row, { hits: 0, points: 0 });
    let word = K.L('{where}, 링까지 {m}m. 화면을 돌려 겨누세요', { where: K.L(LINE[line]), m: far.toFixed(1) });
    const show = () => K.hud.say(word + (row.hits > 1 ? '  🔥 ' + K.L('{n}개 연속', { n: row.hits }) : ''));
    const toRing = Math.atan2(hoop.ring[0] - place[0], hoop.ring[1] - place[1]);
    const rig = K.rig(1, [p.x, ground, p.z], 30, (T, THREE) => basketball(T, THREE, 0, RADIUS));
    /** Place of the ball while it is held, t seconds into the throw */
    const held = (yaw, t) => {
      const [fx, fz] = wayOf(yaw);
      const [lx, lz] = toLeft(yaw);
      const [up, ahead] = inHands(t);
      return [place[0] + fx * ahead + lx * ASIDE, ground + up, place[1] + fz * ahead + lz * ASIDE];
    };
    function judge() {
      row.at = now();
      if (ball.in) {
        made++;
        row.hits++;
        row.points += WORTH[line];
        const { record, first } = K.best('hoops', row.hits);
        const clean = !ball.rim && !ball.glass;
        word = K.L(clean ? '깨끗하게 들어갔습니다! +{n}점' : ball.glass ? '백보드를 맞고 들어갔습니다! +{n}점' : '링을 맞고 들어갔습니다! +{n}점', { n: WORTH[line] });
        if (row.hits >= 3 && record && !first) word += ' ' + K.L('새 연속 기록!');
        K.cue('ripple_chime', .35);
      } else {
        row.hits = 0;
        word = K.L(thrown.power < need - .02 ? '짧았어요' : thrown.power > need + .02 ? '길었어요' : ball.rim ? '링을 돌고 나왔어요' : '방향이 빗나갔어요');
      }
    }
    const ok = K.begin({
      icon: '🏀', stop: '그만 던지기', seat: { sit: 0, doing: 'uses_throw', arg },
      tools: [K.hold('누르고 있다가 놓아 던지기')],
      step(dt, o) {
        const yaw = thrown ? thrown.yaw : aimed(hoop, ...place, K.looking());
        [o.x, o.y, o.z, o.yaw] = [place[0], ground, place[1], yaw];
        if (!thrown) {
          const power = charge.step(dt, K.held());
          K.hud.meter(charge.power, need);
          arg.t = Math.min(.2, charge.power * .22);
          rig.put(0, ...held(yaw, arg.t), yaw);
          if (power !== null) {
            thrown = { t: .2, power, yaw };
            threw++;
            K.hud.meter(null);
          }
        } else {
          thrown.t += dt;
          arg.t = Math.min(1.2, thrown.t);
          if (thrown.t < GO) rig.put(0, ...held(yaw, arg.t), yaw);
          else {
            if (!ball) {
              const [x, , z] = held(yaw, GO);
              ball = shoot(hoop, x, ground, z, yaw, thrown.power);
            }
            const was = ball.in;
            const what = step(ball, hoop, ringY, ground, dt);
            if (what === 'rim' || what === 'board') K.cue('hit_prop', .3, ball.p[0], ball.p[2]);
            if (what === 'floor') K.cue('step_land', .35, ball.p[0], ball.p[2]);
            if (ball.in && !was) {
              K.cue('suit_air', .25, ball.p[0], ball.p[2]);
              judge();
            }
            turned -= dt * 9 * Math.min(1, Math.hypot(ball.v[0], ball.v[2]) / 4);
            rig.put(0, ...ball.p, yaw, turned);
            // the ball is thrown back once it has come down
            if (ball.bounces >= (ball.in ? 1 : 2) || ball.t > 5) done += dt;
            if (done > .5) {
              if (!ball.in) judge();
              ball = thrown = null;
              done = 0;
              charge.reset();
            }
          }
        }
        show();
        rig.flush();
      },
      end() {
        if (made) {
          K.say('🏀 {t}번 던져 {n}번 넣었습니다. 모두 {p}점, 가장 긴 연속 {b}개', { t: threw, n: made, p: row.points, b: K.kept.hoops });
          K.fun('🏀');
        }
      },
      gone: () => rig.free(),
    });
    if (ok) K.look(toRing, .12);
  }

  return {
    near(x, z, items, offer) {
      let best = null;
      let far = NEAR;
      for (const item of items) {
        for (const hoop of hoopsOf(item)) {
          const at = placeFrom(hoop, x, z);
          if (at.far < far && at.far > .9 && at.along > hoop.basket * .7) [best, far] = [hoop, at.far];
        }
      }
      if (best) offer(x, z, 1, '🏀', '농구공 던지기', () => start(best));
    },
  };
}
