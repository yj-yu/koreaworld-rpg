// 영상모의사격 (번들 밖 모듈): 앞과 양옆 세 화면에 나오는 거리에서 대항군만 골라 쏘고, 낮은 벽 뒤로 숨고, 탄창을 간다. 맞으면 조끼가 떨린다.
// 세 면 화면, 반동 있는 총, 떨리는 조끼, 장소 이름은 공개 기사를 따랐다. 거리의 모습, 사람 수, 시간, 점수는 추정(screen-scenes.js, screen-core.js).
//   openScreen({ site, name, exit, onDone }) -> boolean   onDone({ id: 'screen', pass, score, detail })는 상황 하나가 끝날 때마다 한 번
import { openStay } from '../../life/stay-room.js';
import { sayAt } from '../../npc/speech-bubble.js';
import { reservist, staff, putOn, takeOff, dressed } from './uniform.js';
import { buildScreen, SCREEN, EYE_Z, FIGURES } from './screen-build.js';
import { SCENES } from './screen-scenes.js';
import { createAim, cue, fill } from './aim.js';
import { createDrill, judge, MAG, EYE, LOW } from './screen-core.js';
import { sway, breathe } from './shoot-core.js';
import './miles-gear.js';

const { PI, min, hypot } = Math, G = () => globalThis.__game, ZONES = ['가슴', '어깨', '허벅지'];
let busy = false, turn = 0;

export async function openScreen({ site, name = '예비군 훈련장', exit = site, onDone } = {}) {
  const g = G(); if (busy || !site || g?.st?.mode !== 'walk' || g.st.stay) return false; busy = true;
  const mine = putOn(g.st), R = buildScreen(g.THREE, { scene: SCENES[turn % SCENES.length] }), H = { off: null }, off = () => { H.off?.(); H.off = null; if (mine) takeOff(g.st); };
  try {
    const s = await openStay({ kind: 'reserve', name: '영상모의사격장', site: { x: site.x, z: site.z }, at: { x: site.x, z: site.z }, room: R, hemi: 2.6, sun: .6, start: { x: SCREEN.door[0], z: SCREEN.door[1], yaw: PI }, onGone: off, ready: s => setup(s, R, H, { onDone, leave() { off(); s.close(exit); } }) });
    if (!s) { R.dispose(); off(); } return !!s;
  } catch (e) { console.warn('[reserve]', e); off(); if (!g.st.stay) R.dispose(); return false; } finally { busy = false; }
}

async function setup(s, R, H, { onDone, leave }) {
  const put = (id, dress, x, z, yaw) => { const [wx, wz] = s.at(x, z); return s.crew.add({ id, dress, x: wx, z: wz, y: s.y, yaw }); };
  const lead = put('reserve-screen-lead', staff, ...SCREEN.desk, PI), waits = [[-1.1, 4.6], [-2, 4.75], [.2, 4.5]].map(([x, z], i) => put(`reserve-screen-${i}`, reservist, x, z, PI + (i - 1) * .2));
  const say = text => sayAt(text, () => (s.over || lead.gone ? null : { x: lead.x, y: s.y + 1.95, z: lead.z }), G().toast, 'info', lead.id), P = R.people, slots = new Map();
  let A = null, D = null, phase = 'free', count = 0, cover = false, low = 0, last = null, hello = false, calm = 0, gap = 0, air = { air: 1 }, wait = 0, flash = 0;
  const place = () => SCENES[turn % SCENES.length]; s.dist = 3; s.focus(1.5);

  function begin() {
    if (A) return; const [x, z] = s.at(0, EYE_Z); s.offer(null); phase = 'ready'; count = 3.2; D = createDrill(place(), Date.now() | 0); cover = false; low = 0; slots.clear();
    A = createAim({ scene: s.scene, wide: 2, high: .42, steady: (t, dt) => { calm += ((breathe(air, dt, A?.still) || 0) - calm) * min(1, dt * 5); const q = sway(t, calm); return [q[0] * .8, q[1] * .8]; }, close: 26 }); Object.assign(A.eye, { x, y: s.y + EYE, z });
    A.fire = fire; A.quit = stand; A.shown = true; A.tap.cover = yes => { cover = yes && phase === 'run'; }; A.tap.reload = reload; H.off = drop;
    s.pose = () => ({ x: 0, z: EYE_Z + .1, y: 0, yaw: PI + (A?.turned[0] || 0), doing: { do: 'rifle_aim', still: true, arg: { low, pitch: A?.turned[1] || 0, kick: 0 } } }); say('대항군만 쏘세요. 민간인을 잘 구별하세요');
  }
  const drop = () => { A?.close(); A = null; };
  function stand() { drop(); D = null; phase = 'free'; P.hideAll(); P.flush(); s.pose = () => { s.pose = null; return { x: 0, z: EYE_Z + .6, y: 0, yaw: PI }; }; }
  function reload() { if (phase === 'run' && D.reload()) cue('latch', .45, { rate: .85 }); }
  function fire() {
    if (phase !== 'run' || gap > 0 || low > .3) return false; if (!D.mag) { if (!D.change) { cue('switch', .35); if (D.mags) A.hit(fill('탄창이 비었어요'), 1); } return false; }
    const d = A.dir(), e = { x: 0, y: A.eye.y - s.y, z: EYE_Z }, r = D.shoot(e, d); if (!r) return false; gap = .22; cue('miles_shot', .6, { rate: .8 });
    if (r === 'foe') A.hit(fill('명중'), .7); else if (r === 'civilian') { A.hit(fill('민간인이에요'), 1.6); cue('race_beep', .35); } return true;
  }
  function said(q) {
    if (q === 'loaded') return cue('latch', .5); const [what, p, zone] = q, d = hypot(p.x, p.z - EYE_Z); cue('miles_shot', .5 / (1 + d * .05), { rate: .7 }); flash = .07; P.flash(p);
    if (what === 'hit') { A.pulse(); A.hit(fill('{o}에 맞았어요. 숨으세요', { o: fill(ZONES[zone]) }), 1.3); cue('miles_near', .5); }
  }
  // everybody on the screens keeps one drawn figure from coming out to going away
  function figures(dt) {
    const live = new Set(D.people.map(p => p.id)); for (const [id, i] of slots) if (!live.has(id)) { P.pose(i, null); slots.delete(id); }
    const used = new Set(slots.values()); for (const p of D.people) {
      let i = slots.get(p.id); if (i == null) { const [a, n] = p.foe ? [0, FIGURES.foes] : [FIGURES.foes, FIGURES.others]; for (let k = 0; k < n && i == null; k++) { const j = a + (k + p.id) % n; if (!used.has(j)) i = j; } if (i == null) continue; used.add(i); slots.set(p.id, i); }
      P.pose(i, { ...p, out: p.out / 1.6, scared: D.shots > 0 });
    }
    if (flash > 0 && (flash -= dt) <= 0) P.flash(null); P.flush();
  }
  function finish() {
    phase = 'over'; last = judge(D); A.armed = false; A.aim(false); A.turn(0, 0); turn++; cue(last.pass ? 'race_fanfare' : 'race_beep', .35); const { score, pass, ...detail } = last; detail.scene = SCENES[(turn - 1) % SCENES.length].id; onDone?.({ id: 'screen', pass, score, detail });
    A.say(fill(pass ? '합격이에요. {n}점' : '아쉬워요. {n}점, 60점부터 합격이에요', { n: score }), fill('대항군 {a}/{b}명 제압, 맞은 횟수 {c}, 잘못 쏜 민간인 {d}명', { a: detail.down, b: detail.foes, c: detail.hits, d: detail.wrong }), '총 내려놓기', () => { stand(); R.show(place()); });
  }

  s.tick = dt => {
    dt = min(dt, .1); if (!hello) { hello = true; say('조끼와 헬멧을 갖추고 가운데 자리에 서세요'); }
    lead.act(phase === 'free' ? 'talk_hand' : 'polite'); waits.forEach((m, i) => m.act(['hips', 'polite', 'arms_crossed'][i]));
    if (A) {
      gap -= dt; low += ((cover ? 1 : 0) - low) * min(1, dt * 9); A.eye.y = s.y + EYE + (LOW - EYE) * low; A.step(dt);
      if (phase === 'ready') { figures(dt); A.say(fill('{n}초 뒤 시작해요', { n: Math.ceil(count) }), '총을 든 대항군만 쏘고, 손이 빈 사람은 쏘지 마세요'); if ((count -= dt) <= 0) { phase = 'run'; A.say(''); } }
      else if (phase === 'run') { D.step(dt, low > .6); for (const q of D.said) said(q); figures(dt); if (D.over || D.empty() && (wait += dt) > 1.5) { wait = 0; finish(); } }
      A.armed = phase === 'run'; A.shown = phase !== 'over' && low < .3;
      A.show(phase === 'run' ? { left: fill('제압 {a}, 맞은 횟수 {b}', { a: D.down, b: D.hits }), right: D.change ? '...' : `${D.mag}`, small: fill('남은 탄창 {n}', { n: D.mags }), note: A.touch ? '화면을 밀어 조준하고, 아래 화살표를 누르는 동안 숨어요' : D.mag || D.change ? '클릭이나 Space로 쏘기, C를 누르는 동안 숨기, R로 탄창 갈기' : D.mags ? 'R을 눌러 탄창을 가세요' : '' } : {});
      return;
    }
    if (s.near(...SCREEN.door, 1)) return s.offer({ title: '영상모의사격장', button: '밖으로 나가기', run: leave });
    if (hypot(s.lx, s.lz - EYE_Z) < 1.5) return s.offer({ title: place().name, line: last?.pass ? '합격했어요. 다른 상황도 해 볼 수 있어요' : '대항군 열네 명, 탄창 세 개', button: last ? '다시 하기' : '시작하기', run: begin, alt: { button: '다른 상황', run() { turn++; R.show(place()); cue('kiosk_tap', .3); } } });
    s.offer({ title: last?.pass ? '영상모의사격을 마쳤어요' : '화면 앞 노란 네모로 가세요', line: last?.pass ? '문으로 나가 다음 과목으로 가세요' : '' });
  };
  s.job = { begin, stand, leave, get phase() { return phase; }, get drill() { return D; }, get aim() { return A; }, get last() { return last; } };
  await dressed(); for (const q = performance.now(); performance.now() - q < 3000 && !s.crew.list.every(m => m.ready);) await new Promise(ok => setTimeout(ok, 50));
}
