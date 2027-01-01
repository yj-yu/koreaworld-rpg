// The driving test on the course of a school of the map: apply on foot at the start line, call a car, drive the parts that are asked for, read the card with the marks.
//   course-map.js sees the car, exam.js counts. The player drives a car of their own; the yellow cars of the school are parked. Signals: the lamps of the map stand on red in the
//   shared mesh, here discs before them show the lamp that is on, and the line at the top says it too.
//   ESTIMATED: the fee, as the licence test offices ask for the course test of an ordinary licence (from memory).
import { coursesOf, lightOf, local, observe, world } from './course-map.js';
import { allowed, createExam } from './exam.js';
import { store } from '../../grounds/training/real.js';

const FEE = 25000;
const NEAR = 7;       // metres from the start line
const SCHOOL = 260;   // metres round it that belong to the school
const AWAY = 90;      // metres from the course at which the test is off
const LAMP = { x: -.655, step: .37, y: 3.5, z: .17 }; // public/grounds/training/beside.js signal()
const PARTS = { hill: '경사로', fast: '가속구간', signal: '신호교차로', bay: '직각주차', alarm: '돌발상황' };
const MARKS = {
  line: '차로 준수', alarm: '돌발상황에서 급정지', hill: '경사로에서 뒤로 밀림', slow: '가속구간에서 시속 20km를 넘지 못함', junction: '신호교차로에서 20초 넘게 정차',
  bay: '직각주차 검지선 접촉', brake: '직각주차에서 주차브레이크를 쓰지 않음', late: '직각주차 시간 초과', time: '전체 시간 초과', fast: '시속 20km 초과',
};
const FAILED = {
  start: '30초 안에 출발하지 못했습니다', kerb: '바퀴가 연석에 닿았습니다', hill: '경사로에서 멈추지 않고 지나갔습니다', back: '경사로에서 1m 넘게 뒤로 밀렸습니다',
  'hill time': '경사로에서 멈춘 뒤 30초 안에 넘지 못했습니다', signal: '빨간불에 정지선을 넘었습니다', missing: '하지 않은 과제가 있습니다', left: '시험을 그만두었습니다',
};
const TOLD = {
  start: '출발했습니다. 시속 20km를 넘지 마세요', stopped: '정지했습니다. 30초 안에 뒤로 밀리지 않게 출발하세요', 'hill done': '경사로 통과', 'fast done': '가속구간 통과',
  'signal done': '신호교차로 통과', checked: '확인선에 닿았습니다. 멈추고 주차브레이크(Space)를 잡으세요', braked: '주차 확인. 이제 나오세요', 'bay done': '직각주차 통과',
  alarm: '🚨 돌발! 바로 멈추세요', 'alarm done': '돌발상황 해제. 다시 출발하세요',
};
const lists = new WeakMap();

export function create(K) {
  function courseAt(bar) {
    if (lists.has(bar)) return lists.get(bar);
    if (bar.size < .45) return null; // a line of the speed section
    const course = coursesOf(store.near(bar.x, bar.z, SCHOOL)).find(c => c.start === bar);
    if (course) lists.set(bar, course); // else a neighbouring tile may still be on its way
    return course;
  }

  async function apply(course) {
    if (!await K.pay(FEE, () => K.onFoot())) return K.say('가진 돈이 모자랍니다');
    K.of = 'school';
    K.cue('card_pay', .4);
    start(course);
  }

  function start(course) {
    const G = K.G();
    const has = { hill: !!course.hill, fast: true, signal: course.cores.length > 0, bay: course.bays.length > 0 };
    const time = allowed(course);
    const exam = createExam({ has, time, alarmAt: 20 + Math.random() * 40 });
    const signals = course.signals.slice(0, 16).map(s => {
      const arm = course.arms.reduce((a, b) => (Math.hypot(a.x - s.x, a.z - s.z) < Math.hypot(b.x - s.x, b.z - s.z) ? a : b));
      const core = course.cores.reduce((a, b) => (Math.hypot(a.x - arm.x, a.z - arm.z) < Math.hypot(b.x - arm.x, b.z - arm.z) ? a : b));
      return { s, arm, core, y: G.heightAt(s.x, s.z) };
    });
    let phase = 'car';   // 'car': go and get one, 'line': up to the start line, 'on'
    let ready = 0;
    let told = '';
    let toldFor = 0;
    let quiet = 0;
    const rig = signals.length ? K.rig(signals.length * 3, [course.middle[0], G.heightAt(...course.middle), course.middle[1]], course.loop / 2, (T, THREE) => {
      signals.forEach((_, i) => [0xff3020, 0xffb020, 0x30e070].forEach((colour, k) => {
        T.lit = 1;
        // the lamp that is on, and dark glass before the red one of the map
        T.geo(i * 3 + k, new THREE.CircleGeometry(.155, 12), colour, LAMP.x + LAMP.step * [0, 1, 3][k], LAMP.y, LAMP.z);
        T.lit = 0;
        if (k) T.geo(i * 3 + k, new THREE.CircleGeometry(.155, 12), 0x3a1210, LAMP.x, LAMP.y, LAMP.z - .005);
      }));
    }) : null;
    const seconds = () => performance.now() / 1000;
    function lamps() {
      const now = seconds();
      signals.forEach(({ s, arm, core, y }, i) => {
        const on = ['red', 'amber', 'green'].indexOf(lightOf(core, arm, now));
        for (let k = 0; k < 3; k++) {
          if (k === on) rig.put(i * 3 + k, s.x, y, s.z, s.yaw);
          else rig.hide(i * 3 + k);
        }
      });
      rig?.flush();
    }
    const list = () => Object.entries({ ...has, alarm: true }).filter(([, v]) => v).map(([k]) => (exam.done[k] ? '✅ ' : '▫️ ') + K.L(PARTS[k])).join('  ');

    const carOf = () => {
      const { car } = G.st;
      const spec = G.fleet?.specs?.[car.id] || {};
      return { x: car.pos.x, z: car.pos.z, yaw: car.yaw, long: spec.length || 4.6, wide: spec.body || spec.width || 1.8 };
    };
    function result(why) {
      const failed = exam.failed || (exam.state === 'over' ? '' : why);
      const passed = exam.passed;
      const rows = [
        ...exam.marks.reduce((all, m) => {
          const old = all.find(q => q.what === m.what);
          if (old) old.n++;
          else all.push({ ...m, n: 1 });
          return all;
        }, []).map(m => [K.L(MARKS[m.what]) + (m.n > 1 ? ' x' + m.n : ''), '-' + m.points * m.n]),
        [K.L('점수'), K.L('{n}점', { n: Math.max(0, exam.score) })],
      ];
      if (failed) rows.unshift([K.L('실격'), K.L(FAILED[failed] || FAILED.left)]);
      if (passed) {
        const { record, first } = K.best('school', exam.score);
        if (record || first) rows.push([K.L('내 최고 점수'), K.L('{n}점', { n: exam.score })]);
        K.reward(first ? 60 : 10);
        K.cue('race_fanfare', .4);
      } else K.cue('step_land', .4);
      K.hud.card(K.L(passed ? '기능시험 합격' : '기능시험 불합격'), rows, K.L('100점에서 깎아 80점 이상이면 합격합니다(도로교통법 시행규칙 별표 24). 방향지시등, 비상등, 와이퍼, 기어, 안전띠는 게임의 차에 없어 채점하지 않습니다. 이 시험은 놀이이며 면허와 관계없습니다.'), K.L('닫기'));
    }

    const ok = K.begin({
      icon: '🚗', stop: '시험 그만두기', tools: [{ id: 'quit', icon: '✖', label: '시험 그만두기', key: 'Esc', run: () => K.stop() }],
      step(dt) {
        lamps();
        const { st } = G;
        const at = st.mode === 'drive' ? st.car.pos : st.pos;
        const [u, v] = local(course.start, at.x, at.z);
        if (u < -AWAY || u > course.a + AWAY || v > AWAY || v < -course.b - AWAY) return false;
        if (st.mode !== 'drive') {
          if (phase === 'on') {
            K.hud.say(K.L('차에서 내리면 시험이 끝납니다'));
            quiet += dt;
            return quiet < 3;
          }
          phase = 'car';
          K.hud.say(K.byHand('R 키로 차를 부르고, 타서 출발선 뒤에 세우세요', '차 단추로 차를 부르고, 타서 출발선 뒤에 세우세요'));
          return true;
        }
        if (G.fleet?.isAircraft || G.fleet?.isBoat) return false;
        quiet = 0;
        const car = carOf();
        const seen = observe(course, car);
        const speed = st.car.speed || 0;
        if (phase !== 'on') {
          phase = 'line';
          const good = seen.start !== null && seen.start <= 0 && seen.start > -6 && !seen.off && Math.abs(speed) < .15;
          ready = good ? ready + dt : 0;
          K.hud.say(good ? K.L('잠시 후 출발 신호가 울립니다') : seen.start !== null && seen.start > 0 ? K.L('출발선을 넘었습니다. 뒤로 {m}m', { m: Math.ceil(seen.start) }) : K.L('출발선 뒤 6m 안에, 오른쪽 차로에 똑바로 세우세요'));
          if (ready > 2) {
            phase = 'on';
            K.cue('race_go', .5);
          }
          return true;
        }
        const light = seen.stop ? lightOf(seen.stop.core, seen.stop.arm, seconds()) : 'green';
        const what = exam.step(dt, seen, speed, { hand: K.held(), light });
        if (what && what !== 'over') {
          told = TOLD[what] ? K.L(TOLD[what]) : `-${exam.marks.at(-1).points}  ` + K.L(MARKS[what]);
          toldFor = what === 'alarm' ? 6 : 3.5;
          K.cue(what === 'alarm' ? 'race_beep' : TOLD[what] ? 'kiosk_tap' : 'step_land', .5);
        }
        toldFor -= dt;
        const lampNow = seen.stop && seen.stop.past < 0 && seen.stop.past > -30 ? { red: '🔴 ', amber: '🟡 ', green: '🟢 ' }[light] : '';
        const guide = exam.state === 'ready' ? K.L('출발! 30초 안에 출발선을 지나세요') : !has.hill || exam.done.hill || seen.hill === null || exam.now === 'hill' ? '' : K.L('경사로의 흰 두 선 사이에서 멈추세요');
        K.hud.say(`${lampNow}${K.L('{n}점', { n: Math.max(0, exam.score) })}  ${Math.round(Math.abs(speed) * 3.6)}km/h  ${Math.floor(exam.t)}/${time}s  ${toldFor > 0 ? told : guide || list()}`);
        return exam.state !== 'over';
      },
      end(why) {
        if (phase === 'on') result(why === 'over' ? '' : 'left');
        else if (why !== 'gone') K.say('🚗 시험을 보지 않고 나왔습니다');
      },
      gone: () => rig?.free(),
    });
    if (ok) K.say('🚗 과제: {list}', { list: Object.entries({ ...has, alarm: true }).filter(([, v]) => v).map(([k]) => K.L(PARTS[k])).join(', ') });
  }

  return {
    near(x, z, items, offer) {
      for (const bar of items) {
        const course = courseAt(bar);
        if (course) offer(...world(course.start, 0, 1.5), NEAR, '🚗', '운전면허 기능시험 보기 {w}원', () => apply(course), { w: FEE.toLocaleString() });
      }
    },
  };
}
