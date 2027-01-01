// 실내사격장 (번들 밖 모듈): 20개 사로 가운데 빈 자리에서 총을 고정틀에 놓고 25 m 종이 표적을 쏜다. 먼저 5발로 조준기를 맞추고 10발로 평가받는다.
// 자동으로 다가오는 표적, 자리마다 있는 화면, 고정틀과 투명 칸막이는 2022년과 2026년의 공개 기사를 따랐다. 거리, 발수, 점수는 추정(shoot-core.js).
//   openRange({ site, name, exit, onDone }) -> boolean   onDone({ id: 'range', pass, score, detail })는 열 발을 다 쏠 때마다 한 번
import { openStay } from '../../life/stay-room.js';
import { sayAt } from '../../npc/speech-bubble.js';
import { reservist, staff, putOn, takeOff, dressed } from './uniform.js';
import { buildRange, RANGE, laneX } from './range-build.js';
import { createAim, cue, fill } from './aim.js';
import { DIST, SIGHTERS, ROUNDS, ORDER, sway, breathe, middle, offset, judge, ring } from './shoot-core.js';
import './miles-gear.js';

const { PI, min, max, round, abs, exp, sign, hypot } = Math, G = () => globalThis.__game, CLICK = .01, ME = laneX(RANGE.mine);
let busy = false;

export async function openRange({ site, name = '예비군 훈련장', exit = site, onDone } = {}) {
  const g = G(); if (busy || !site || g?.st?.mode !== 'walk' || g.st.stay) return false; busy = true;
  const mine = putOn(g.st), R = buildRange(g.THREE), H = { off: null }, off = () => { H.off?.(); H.off = null; if (mine) takeOff(g.st); };
  try {
    const s = await openStay({ kind: 'reserve', name: '실내사격장', site: { x: site.x, z: site.z }, at: { x: site.x, z: site.z }, room: R, hemi: 3.1, sun: .9, start: { x: RANGE.door[0], z: RANGE.door[1] - .3, yaw: PI }, onGone: off, ready: s => setup(s, R, H, { onDone, leave() { off(); s.close(exit); } }) });
    if (!s) { R.dispose(); off(); } return !!s;
  } catch (e) { console.warn('[reserve]', e); off(); if (!g.st.stay) R.dispose(); return false; } finally { busy = false; }
}

async function setup(s, R, H, { onDone, leave }) {
  const put = (id, dress, x, z, yaw) => { const [wx, wz] = s.at(x, z); return s.crew.add({ id, dress, x: wx, z: wz, y: s.y, yaw }); };
  const lead = put('reserve-range-lead', staff, ME + 1.9, RANGE.stand + 1.55, PI + .5), desk = put('reserve-range-desk', staff, -12.1, 17.1, PI);
  const others = [5, 7, 8, 11, 12, 14, 16].map((i, n) => { const [x, z] = s.at(laneX(i), RANGE.stand), m = put(`reserve-range-${i}`, reservist, laneX(i), RANGE.stand, PI); m.hold = { x, z, y: s.y, yaw: PI, v: 0 }; return { i, m, t: 2 + n * 1.3, n: 0, kick: 0, z: RANGE.far, way: 0, arg: { low: 0, pitch: 0, kick: 0 } }; });
  const say = text => sayAt(text, () => (s.over || lead.gone ? null : { x: lead.x, y: s.y + 1.95, z: lead.z }), G().toast, 'info', lead.id);
  let A = null, phase = 'free', step = 0, shots = [], zero = null, set = [0, 0], air = { air: 1 }, calm = 0, gap = 0, paper = RANGE.far, want = RANGE.far, last = null, hello = false, wait = 0;
  s.dist = 3.4; s.focus(1.55);

  const label = () => phase === 'sight' ? fill('영점 {n}/{t}', { n: shots.length, t: SIGHTERS }) : fill('기록 {n}/{t}', { n: shots.length, t: ROUNDS });
  function begin() {
    if (A) return; const [x, z] = s.at(ME, RANGE.stand - .05); shots = []; zero = offset(Date.now() / 1000 | 0); set = [0, 0]; step = 0; phase = 'order'; paper = want = RANGE.far; R.paint([], '준비'); s.offer(null);
    A = createAim({ scene: s.scene, wide: .34, high: .2, steady: (t, dt) => { calm += ((breathe(air, dt, A?.still) || 0) - calm) * min(1, dt * 5); return sway(t, calm); }, close: 17 }); Object.assign(A.eye, { x, y: s.y + RANGE.eye, z }); A.turn(.03, -.05); A.fire = fire; A.quit = stand; H.off = drop;
    s.pose = () => ({ x: ME, z: RANGE.stand, y: 0, yaw: PI, doing: { do: 'rifle_aim', still: true, arg: { low: 0, pitch: 0, kick: 0 } } }); say('빈 사로로 오세요. 구령에 맞춰 진행합니다');
  }
  function drop() { A?.close(); A = null; }
  function stand() { drop(); s.pose = () => { s.pose = null; return { x: ME, z: RANGE.stand + .5, y: 0, yaw: PI }; }; phase = 'free'; want = paper = RANGE.far; R.target(RANGE.mine, paper); }
  function start(p) { phase = p; shots = []; gap = .4; want = RANGE.far; R.paint([], p === 'sight' ? '영점' : '기록'); A.say(''); A.shown = true; say(p === 'sight' ? '영점사격 다섯 발, 준비된 사수부터 사격' : '기록사격 열 발, 준비된 사수부터 사격'); }
  function fire() {
    if (gap > 0 || paper !== RANGE.far) return false; const d = A.dir(), k = (RANGE.stand - .05 - RANGE.far) / -d.z, a = Math.random() * 2 * PI, r = .006 * Math.random();
    shots.push({ x: d.x * k + zero.x + set[0] * CLICK + r * Math.cos(a), y: d.y * k + zero.y + set[1] * CLICK + r * Math.sin(a) }); gap = .55; cue('miles_shot', .6, { rate: .82 }); const p = ring(shots.at(-1).x, shots.at(-1).y);
    R.paint(shots, phase === 'sight' ? `${shots.length}발` : `${p}점`); if (shots.length >= (phase === 'sight' ? SIGHTERS : ROUNDS)) { A.armed = false; phase = phase === 'sight' ? 'see' : 'end'; wait = 1; } return true;
  }
  // moving the sights: one click shifts the group by a centimetre on the paper
  const error = () => { const m = middle(shots); return { x: m.x + (set[0] - done[0]) * CLICK, y: m.y + (set[1] - done[1]) * CLICK }; }; let done = [0, 0];
  function adjust() {
    A.tap.step = (x, y) => { set[0] += x; set[1] += y; cue('switch', .3); adjust(); }; const e = error(), h = round(abs(e.x) * 100), v = round(abs(e.y) * 100), off = [h ? fill(e.x > 0 ? '오른쪽 {n} cm' : '왼쪽 {n} cm', { n: h }) : '', v ? fill(e.y > 0 ? '위 {n} cm' : '아래 {n} cm', { n: v }) : ''].filter(Boolean).join(', ');
    if (!off) return A.say('조준기가 맞았어요', '이제 열 발로 평가받아요', '기록사격 시작', () => { A.tap.step = null; done = set.slice(); start('record'); });
    A.say(fill('탄착이 {o}에 모였어요', { o: off }), A.touch ? '조준기를 맞춘 뒤 기록사격을 시작해요' : '화살표 키로 조준기를 옮기거나 조교에게 맡기세요', '조교에게 맡기기', () => { set[0] -= round(e.x / CLICK); set[1] -= round(e.y / CLICK); cue('latch', .3); adjust(); });
  }
  function finish() { last = judge(shots); cue(last.pass ? 'race_fanfare' : 'race_beep', .35); const { score, pass, ...detail } = last; onDone?.({ id: 'range', pass, score, detail });
    A.say(fill(pass ? '합격이에요. {n}점' : '아쉬워요. {n}점, 60점부터 합격이에요', { n: score }), fill('표적 안 {a}발, 탄착군 {b} cm', { a: detail.on, b: (detail.group * 100).toFixed(1) }), '탄창을 빼고 총 고정하기', () => { cue('latch', .4); stand(); }); }

  s.tick = dt => {
    dt = min(dt, .1); if (!hello) { hello = true; say('11번 사로가 비어 있습니다'); }
    lead.act(phase === 'free' ? 'talk_hand' : 'hips'); desk.act('polite');
    for (const o of others) { // the others shoot in their own time; after ten rounds their paper comes and goes
      o.kick *= exp(-dt * 14); o.arg.kick = o.kick; o.m.act('rifle_aim', { arg: o.arg }); if (o.way) { o.z += o.way * 6 * dt; if (o.z > RANGE.close) { o.z = RANGE.close; if ((o.t -= dt) < 0) o.way = -1; } else if (o.z < RANGE.far) { o.z = RANGE.far; o.way = 0; o.t = 4; } R.target(o.i, o.z); continue; }
      if ((o.t -= dt) < 0) { o.t = 1.6 + Math.random() * 2.6; o.kick = 1; if (++o.n % 10 === 0) { o.way = 1; o.t = 3; } const d = hypot(laneX(o.i) - s.lx, RANGE.stand - s.lz); cue('miles_shot', .3 / (1 + d * .12), { rate: .78 + Math.random() * .08 }); }
    }
    if (paper !== want) { const d = want - paper; paper = abs(d) < 8 * dt ? want : paper + sign(d) * 8 * dt; R.target(RANGE.mine, paper); }
    if (A) {
      gap -= dt; A.step(dt); const live = phase === 'sight' || phase === 'record'; A.armed = live && paper === RANGE.far;
      if (phase === 'order') { const [t, l, b] = ORDER[step] ? [ORDER[step][1], '', ORDER[step][2]] : []; if (t) A.say(t, l, b, () => { cue(['door_close', 'switch', 'latch'][step], .4); if (++step >= ORDER.length) { done = [0, 0]; start('sight'); } }); }
      else if (phase === 'see' || phase === 'end') { if ((wait -= dt) < 0) { want = RANGE.close; if (paper === want) { A.aim(false); A.turn(0, -.02); if (phase === 'see') { phase = 'set'; adjust(); } else { phase = 'over'; finish(); } } } }
      A.show(live ? { left: label(), right: `${(phase === 'sight' ? SIGHTERS : ROUNDS) - shots.length}`, small: fill('남은 탄, 표적까지 {d} m', { d: DIST }), note: A.touch ? '화면을 밀어 조준하고, 돋보기로 숨을 참고, 오른쪽 단추로 쏘세요' : '오른쪽 클릭이나 F로 조준, Shift로 숨 참기, 클릭이나 Space로 쏘기' } : {});
      return;
    }
    if (s.near(...RANGE.door, 1.4)) return s.offer({ title: '실내사격장', button: '밖으로 나가기', run: leave });
    if (hypot(s.lx - ME, s.lz - RANGE.stand) < 1.3) return s.offer({ title: last?.pass ? '실내사격을 마쳤어요' : '11번 사로', line: '다섯 발로 조준기를 맞추고 열 발로 평가받아요', button: last ? '다시 하기' : '사격 준비', run: begin });
    s.offer({ title: last?.pass ? '실내사격을 마쳤어요' : '빈 11번 사로로 가세요', line: last?.pass ? '문으로 나가 다음 과목으로 가세요' : '가운데 바로 오른쪽이에요' });
  };
  s.job = { begin, stand, leave, get phase() { return phase; }, get shots() { return shots; }, get aim() { return A; }, get last() { return last; }, set, get zero() { return zero; } };
  await dressed(); for (const q = performance.now(); performance.now() - q < 3000 && !s.crew.list.every(m => m.ready);) await new Promise(ok => setTimeout(ok, 50));
}
