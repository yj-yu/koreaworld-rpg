// Penalty kicks: the ball lies on its mark, the player looks where it is to go, holds and lets go. Into an empty goal, or past a board in the shape of a keeper. goal-rules.js
import { createCharge } from '../charge.js';
import { toLeft, wayOf } from '../kit.js';
import { KEEPER, RADIUS, goalAt, keeper, kick, markOf, slide, step } from './goal-rules.js';
import { dummy, football } from './things.js';

const NEAR = 7;    // metres from the mark
const HIT = .26;   // seconds into the kick at which the foot meets the ball (people/contact-moves.js kick_ball)
const goals = new WeakMap();

function goalsOf(item) {
  if (!goals.has(item)) goals.set(item, item.parts.filter(s => s.part === 'goal').map(goalAt));
  return goals.get(item);
}

export function create(K) {
  const row = { hits: 0 };

  function start(goal, guarded = false) {
    const [mx, mz] = goal.mark;
    const ground = K.ground(mx, mz);
    const floor = K.ground(...goal.line);
    const toGoal = Math.atan2(goal.out[0], goal.out[1]);
    const charge = createCharge();
    const arg = { t: 2, hard: .6 };
    let man = guarded ? keeper() : null;
    let ball = null;
    let went = null; // { t, power, yaw }
    let wait = 0;
    let shots = 0;
    let scored = 0;
    let fastest = 0;
    let turned = 0;
    let word = K.L('골대까지 {m}m. 화면을 돌려 겨누고, 오래 누를수록 세고 높이 갑니다', { m: goal.far });
    row.hits = 0;
    const rig = K.rig(2, [mx, ground, mz], 60, (T, THREE) => {
      football(T, THREE, 0, RADIUS);
      dummy(T, 1, KEEPER);
    });
    const tools = () => [K.hold('누르고 있다가 놓아 차기'), { id: 'keeper', icon: '🧤', label: man ? '골키퍼 판 치우기' : '골키퍼 판 세우기', key: 'Q', run: swap }];
    function swap() {
      if (went) return;
      man = man ? null : keeper();
      row.hits = 0;
      K.tools(tools());
      K.cue('kiosk_tap', .3);
    }
    function judge(what) {
      const kmh = Math.round(ball.speed * 3.6);
      if (what === 'goal') {
        scored++;
        row.hits++;
        fastest = Math.max(fastest, kmh);
        const { record, first } = K.best(man ? 'penaltyKept' : 'penalty', row.hits);
        word = K.L('⚽ 골! 시속 {v}km', { v: kmh }) + (row.hits > 1 ? '  🔥 ' + K.L('{n}개 연속', { n: row.hits }) : '') + (row.hits > 2 && record && !first ? ' ' + K.L('새 연속 기록!') : '');
        K.cue('ripple_chime', .35);
        return;
      }
      row.hits = 0;
      word = {
        saved: () => K.L('🧤 골키퍼 판에 막혔습니다'),
        post: () => K.L('골대를 맞고 나왔습니다'),
        wide: () => K.L('골대 옆으로 {m}m 벗어났습니다', { m: ball.miss.toFixed(1) }),
        high: () => K.L('골대 위로 {m}m 넘어갔습니다', { m: ball.miss.toFixed(1) }),
        short: () => K.L('공이 골대까지 가지 못했습니다'),
      }[what]();
    }
    const ok = K.begin({
      icon: '⚽', stop: '그만 차기', seat: { sit: 0, doing: 'uses_kick', arg }, tools: [K.hold('누르고 있다가 놓아 차기')],
      step(dt, o) {
        const yaw = went ? went.yaw : K.looking();
        const [fx, fz] = wayOf(yaw);
        const [lx, lz] = toLeft(yaw);
        // the standing foot beside the ball, the right one behind it
        const back = went ? .34 : .5;
        [o.x, o.y, o.z, o.yaw] = [mx - fx * back + lx * .12, ground, mz - fz * back + lz * .12, yaw];
        if (!went) {
          const power = charge.step(dt, K.held());
          K.hud.meter(charge.power);
          arg.t = 2;
          rig.put(0, mx, ground + RADIUS, mz, 0, 0);
          if (power !== null) {
            went = { t: 0, power, yaw };
            arg.hard = .3 + .7 * power;
            shots++;
            K.hud.meter(null);
          }
        } else {
          went.t += dt;
          arg.t = went.t;
          if (went.t >= HIT) {
            if (!ball) {
              ball = kick(goal, ground, yaw, went.power);
              K.cue('hit_prop', .25 + .3 * went.power, mx, mz);
            }
            if (man) slide(man, ball, goal, dt);
            const what = step(ball, goal, floor, man, dt);
            if (what) judge(what);
            turned -= dt * Math.hypot(ball.v[0], ball.v[2]) / RADIUS * .4;
            rig.put(0, ...ball.p, yaw, turned % (2 * Math.PI));
            if (ball.over) wait += dt;
            if (wait > 1.3) {
              ball = went = null;
              wait = 0;
              if (man) man = keeper();
              charge.reset();
            }
          }
        }
        if (man) rig.put(1, goal.line[0] + goal.side[0] * man.at, floor, goal.line[1] + goal.side[1] * man.at, toGoal + Math.PI);
        else rig.hide(1);
        rig.flush();
        K.hud.say(word);
      },
      end() {
        if (scored) {
          K.say('⚽ {t}번 차서 {n}골. 가장 빠른 골 시속 {v}km', { t: shots, n: scored, v: fastest });
          K.fun('⚽');
        }
        return { x: mx - goal.out[0] * .7, z: mz - goal.out[1] * .7 };
      },
      gone: () => rig.free(),
    });
    if (!ok) return;
    K.tools(tools());
    K.look(toGoal, .14);
  }

  return {
    near(x, z, items, offer) {
      for (const item of items) for (const goal of goalsOf(item)) offer(...goal.mark, NEAR, '⚽', '{m}m 페널티킥 차기', () => start(goal), { m: markOf(item.pitch) });
    },
  };
}
