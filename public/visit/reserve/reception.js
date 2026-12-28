// 예비군 훈련장 접수 (번들 밖 모듈): 신분증을 대고, 스마트워치를 받아 차고, 단말기에서 과목을 확인한다.
// 순서는 2026년 3월 서초 훈련장 공개 기사(입소 때 신분증을 대어 등록하고 이후 스마트워치와 무인 단말기로 이어진다)를 따랐다.
// 걸리는 시간, 직원 수, 말, 방 모양은 추정이다. 저장은 하지 않는다: 합치는 쪽(day.js)이 onDone으로 받아 적는다.
//   openReception({ site, name, exit, onDone }) -> boolean   걸어 있지 않거나 이미 방 안이면 false
//     site, exit  문 앞 { x, z, yaw }.   onDone({ id: 'reception', pass, score, detail })   세 가지를 마쳤을 때 한 번. 도중에 나가면 부르지 않는다
import { openStay } from '../../life/stay-room.js';
import { sayAt } from '../../npc/speech-bubble.js';
import { buildReception, HALL } from './hall-build.js';
import { reservist, staff, putOn, takeOff, dressed } from './uniform.js';

const { PI } = Math, G = () => globalThis.__game;
const cue = (n, v = .4) => globalThis.__koopSfx?.cue?.(n, v);
const D1 = HALL.desks[1], K1 = HALL.kiosks[1];
/** 세 곳: 서는 자리와 보는 쪽, 거기서 하는 몸짓과 시간(초) */
export const STOPS = [
  { id: 'id', at: [D1.x + .05, D1.z + .82, PI], do: 'give', time: 1.8, title: '신분 확인 창구로 가세요', near: '신분증을 판독기에 대세요', button: '신분증 대기', cue: 'kiosk_tap', say: '확인됐습니다. 오른쪽에서 스마트워치를 받으세요' },
  { id: 'watch', at: [HALL.watch.x - .82, HALL.watch.z - .1, PI / 2], do: 'take', time: 1.9, title: '스마트워치를 받으러 가세요', near: '훈련 기록을 담는 시계예요. 나갈 때 돌려줘요', button: '시계 받아 차기', cue: 'suit_clink', say: '시계 차시고, 왼쪽 단말기에서 과목을 확인하세요' },
  { id: 'kiosk', at: [K1.x + .76, K1.z, -PI / 2], do: 'type', time: 1.6, title: '무인 단말기에서 과목을 확인하세요', near: '단말기에 시계를 대면 오늘 과목이 떠요', button: '시계 대기', cue: 'reward', say: '' },
];
export const line = i => `${i + 1}/3 단계`;
let busy = false;

export async function openReception({ site, name = '예비군 훈련장', exit = site, onDone } = {}) {
  const g = G(); if (busy || !site || g?.st?.mode !== 'walk' || g.st.stay) return false; busy = true;
  const mine = putOn(g.st), R = buildReception(g.THREE, { title: name });
  try {
    const s = await openStay({ kind: 'reserve', name: '예비군 접수', site, at: { x: site.x, z: site.z }, room: R, hemi: 2.7, sun: .9, start: { x: HALL.door[0], z: HALL.door[1] - .3, yaw: PI }, onGone: () => mine && takeOff(g.st), ready: s => setup(s, { exit, onDone, mine }) });
    if (!s) { R.dispose(); if (mine) takeOff(g.st); } return !!s;
  } catch (e) { console.warn('[reserve]', e); if (!g.st.stay) { R.dispose(); if (mine) takeOff(g.st); } return false; } finally { busy = false; }
}

async function setup(s, { exit, onDone, mine }) {
  const put = (id, dress, [x, z, yaw]) => { const [wx, wz] = s.at(x, z); return s.crew.add({ id, dress, x: wx, z: wz, y: s.y, yaw }); };
  const go = (m, x, z, o = {}) => { const [wx, wz] = s.at(x, z); return m.go(wx, wz, { near: .12, speed: 1.25, ...o }); };
  const clerks = HALL.desks.map((d, i) => put(`reserve-clerk-${i}`, staff, [d.x - .45, d.z - .78, 0])), watchman = put('reserve-watch', staff, [HALL.watch.x + .85, HALL.watch.z - .1, -PI / 2]), guide = put('reserve-guide', staff, [-6.9, 1.75, PI / 2]);
  const seated = [0, 2, 5, 7].map((k, i) => { const q = HALL.seats[k], m = put(`reserve-sit-${i}`, reservist, q), [x, z] = s.at(q[0], q[1]); m.hold = { x, z, y: s.y, yaw: q[2], v: 0 }; m.n.pose.sit = true; m.n.pose.st = { seatHeight: .46 }; return m; });
  // 다른 훈련생 셋: 창구, 시계, 단말기를 차례로 돌고 나갔다가 다른 사람이 들어온다. 플레이어의 자리는 쓰지 않는다
  let serial = 0; const fresh = (w, at) => { w.m = put(`reserve-in-${w.i}-${serial++}`, reservist, at); w.k = 0; w.t = 0; };
  const round = i => [[HALL.desks[i ? 2 : 0].x + .05, HALL.desks[0].z + .82, PI, 'give', 5 + i], [HALL.watch.x - .82, HALL.watch.z + (i ? 1.05 : -1.1), PI / 2, 'take', 4], [HALL.kiosks[i ? 2 : 0].x + .76, HALL.kiosks[i ? 2 : 0].z, -PI / 2, 'type', 6 + i], [i ? .5 : -.5, HALL.door[1] - .1, 0, null, .2]];
  const movers = [0, 1].map(i => { const w = { i, stops: round(i) }; fresh(w, i ? [.9, 3.2, PI] : [w.stops[0][0], w.stops[0][1], PI]); return w; });
  function crowd(dt) {
    for (const w of movers) {
      if (w.gap > 0) { if ((w.gap -= dt) <= 0) fresh(w, [w.i ? .5 : -.5, HALL.door[1], PI]); continue; }
      const [x, z, yaw, what, time] = w.stops[w.k]; if (!go(w.m, x, z, { face: yaw })) { w.m.act(null); continue; }
      if (what) w.m.act(what, what === 'type' ? { arg: { height: 1.3 } } : {}); if ((w.t += dt) < time) continue;
      w.t = 0; w.m.act(null); if (++w.k >= w.stops.length) { w.m.remove(); w.gap = 5 + w.i * 4; }
    }
  }
  s.dist = 3.4; s.focus(1.6); let step = 0, act = null, told = false; const head = m => () => (s.over || m.gone ? null : { x: m.x, y: s.y + 1.95, z: m.z });
  const speak = (m, text) => sayAt(text, head(m), G().toast, 'info', m.id);
  function start(q) { act = { q, t: 0, on: false }; }
  function done() {
    cue(act.q.cue); if (act.q.say) speak(act.q.id === 'id' ? clerks[1] : watchman, act.q.say); act = null; s.pose = null;
    if (++step === STOPS.length) onDone?.({ id: 'reception', pass: true, score: 100, detail: { watch: true } });
  }
  const leave = () => { if (mine) takeOff(G().st); s.close(exit); };
  s.tick = dt => {
    crowd(dt); if (!told) { told = true; speak(guide, '어서 오세요. 신분증부터 확인하겠습니다'); }
    clerks.forEach((m, i) => (i === 1 && act?.on && act.q.id === 'id' ? m.act('take') : m.act('type', { arg: { height: 1.08 } }))); if (act?.on && act.q.id === 'watch') watchman.act('give'); else watchman.act('counter', { arg: { height: .98 } });
    seated.forEach((m, i) => m.act(['phone', 'hands_lap', 'hands_lap', 'phone'][i]));
    if (act) {
      act.t += dt; const [x, z, yaw] = act.q.at;
      if (!act.on) { if (s.walk(x, z, { yaw }) || act.t > 4) { act.on = true; act.t = 0; s.pose = () => ({ x, z, y: 0, yaw, doing: { do: act?.q.do, still: true, arg: act?.q.do === 'type' ? { height: 1.3 } : null } }); } }
      else if (act.t > act.q.time) done();
      return s.offer(null);
    }
    const q = STOPS[step];
    if (q && s.near(q.at[0], q.at[1], 1.15)) return s.offer({ title: q.near, line: line(step), button: q.button, run: () => start(q) });
    if (s.near(HALL.door[0], HALL.door[1], 1.3)) return s.offer({ title: q ? '접수가 아직 끝나지 않았어요' : '접수를 마쳤어요', line: q ? line(step) : '이제 원하는 과목으로 가세요', button: '밖으로 나가기', run: leave });
    s.offer(q ? { title: q.title, line: line(step) } : { title: '접수를 마쳤어요', line: '문으로 나가 원하는 과목부터 시작하세요' });
  };
  s.job = { get step() { return step; }, get act() { return act; }, start, leave };
  await dressed();
  for (let t = performance.now(); performance.now() - t < 3000 && !s.crew.list.every(m => m.ready);) await new Promise(ok => setTimeout(ok, 50));
}
