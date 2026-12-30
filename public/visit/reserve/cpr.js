// 심폐소생술 실습 (번들 밖 모듈): 마네킹으로 순서를 익히고, 실제 박자와 깊이로 가슴을 눌러 앞 화면에서 바로 평가받는다.
// 앞 화면에 깊이, 속도, 횟수가 뜨고 모자라면 바로 알려 주는 방식은 2026년 3월 서초 훈련장 공개 기사를 따랐다. 규칙과 채점은 cpr-core.js.
// 누르기: Space나 화면의 큰 단추를 누르고 있으면 가슴이 들어가고, 떼면 올라온다. 실제 이수 교육을 대신하지 않는다.
//   openCpr({ site, name, exit, onDone }) -> boolean   걸어 있지 않거나 이미 방 안이면 false
//     onDone({ id: 'cpr', pass, score, detail })   평가가 나올 때마다 한 번(다시 하면 다시). 도중에 그만두거나 나가면 부르지 않는다
import { openStay } from '../../life/stay-room.js';
import { lock } from '../../life/carried.js';
import { sayAt } from '../../npc/speech-bubble.js';
import { buildCpr, drawScreen, CPR } from './hall-build.js';
import { reservist, staff, putOn, takeOff, dressed } from './uniform.js';
import { createPresser, rate, advice, result, neighbour, flipped, STEPS, SAY, SET, DEPTH } from './cpr-core.js';

const { PI, min, round } = Math, G = () => globalThis.__game;
const cue = (n, v = .4) => globalThis.__koopSfx?.cue?.(n, v), tr = s => globalThis.__i18n?.tr?.(s) ?? s;
const ME = CPR.places[CPR.mine], BEAT = 60 / 110;
let busy = false;

export async function openCpr({ site, name = '예비군 훈련장', exit = site, onDone } = {}) {
  const g = G(); if (busy || !site || g?.st?.mode !== 'walk' || g.st.stay) return false; busy = true;
  const mine = putOn(g.st), R = buildCpr(g.THREE); let hud = null; const off = () => { hud?.dispose(); hud = null; if (mine) takeOff(g.st); };
  try {
    const s = await openStay({ kind: 'reserve', name: '심폐소생술 실습실', site: { x: site.x + .5, z: site.z }, at: { x: site.x, z: site.z }, room: R, hemi: 2.8, sun: .9, start: { x: CPR.door[0], z: CPR.door[1] - .3, yaw: PI }, onGone: off, ready: s => setup(s, R, hud = createHud(), { onDone, leave() { off(); s.close(exit); } }) });
    if (!s) { R.dispose(); off(); } return !!s;
  } catch (e) { console.warn('[reserve]', e); off(); if (!g.st.stay) R.dispose(); return false; } finally { busy = false; }
}

// ---- 누르는 동안의 화면: 깊이 막대, 분당 횟수, 몇 번째인지, 한마디, 누르기 단추 ----
const CSS = `#cpr-hud{position:fixed;z-index:44;left:50%;bottom:calc(28px + var(--mb-b,0px));transform:translateX(-50%);display:grid;grid-template-columns:auto auto auto minmax(150px,1fr);gap:10px 20px;align-items:center;width:min(620px,calc(100vw - 32px));box-sizing:border-box;padding:14px 18px;border-radius:16px;background:var(--task-bg,rgb(10 17 28 / 94%));border:1px solid var(--line-hi,rgb(255 255 255 / 22%));color:var(--task-text,#f6f9fd);font:600 15px/1.3 var(--task-font,"Pretendard Variable",system-ui,sans-serif)}
#cpr-hud[hidden]{display:none}#cpr-hud .bar{position:relative;width:18px;height:92px;border-radius:9px;background:#ffffff1f;overflow:hidden}#cpr-hud .bar u{position:absolute;left:0;right:0;background:#4fbf7a66;border-block:2px solid #6fe09a}#cpr-hud .bar i{position:absolute;left:0;right:0;top:0;height:100%;background:#f6f9fd;transform-origin:top;transform:scaleY(0)}
#cpr-hud .n{display:block;font-size:30px;line-height:1.1;font-weight:700;font-variant-numeric:tabular-nums;min-width:2.1em}#cpr-hud small{display:block;color:var(--task-soft,#bfcee1);font-size:13px;font-weight:500;white-space:nowrap}#cpr-hud p{margin:0;font-size:17px}#cpr-hud p[data-k=good]{color:#8ff0b3}
#cpr-hud button{grid-column:1/-1;min-height:56px;border:0;border-radius:12px;background:#d8473c;color:#fff;font:inherit;font-size:17px;font-weight:700;cursor:pointer;touch-action:none;user-select:none;-webkit-user-select:none}#cpr-hud button.on{background:#a92f27;transform:translateY(2px)}#cpr-hud button b{display:inline-block;width:10px;height:10px;margin-right:10px;border-radius:50%;background:#fff;opacity:.25}#cpr-hud button b.on{opacity:1}
#cpr-hud kbd{margin-left:8px;padding:2px 8px;border-radius:5px;background:#ffffff33;font:inherit;font-size:13px}body.mb-touch #cpr-hud kbd{display:none}body.mb-touch #cpr-hud button{min-height:84px}
@media(max-width:560px){#cpr-hud{grid-template-columns:auto auto auto;gap:8px 14px;padding:12px 14px}#cpr-hud p{grid-column:1/-1;order:-1;text-align:center}}@media(max-height:480px){#cpr-hud{bottom:8px;padding:8px 14px;gap:6px 16px}#cpr-hud .bar{height:56px}body.mb-touch #cpr-hud button{min-height:60px}}
body.cpr-on :is(#mb-stick,#mb-stickzone,#mb-actions){visibility:hidden}`;
function createHud() {
  const D = document, life = new AbortController(), { signal } = life; if (!D.getElementById('cpr-css')) { const s = D.createElement('style'); s.id = 'cpr-css'; s.textContent = CSS; D.head.append(s); }
  const el = D.createElement('div'); el.id = 'cpr-hud'; el.hidden = true; const top = DEPTH[0] / 7.5 * 100, tall = (DEPTH[1] - DEPTH[0]) / 7.5 * 100;
  el.innerHTML = `<div class="bar" aria-hidden="true"><i></i><u style="top:${top}%;height:${tall}%"></u></div><div><span class="n" data-a="depth">0.0</span><small></small></div><div><span class="n" data-a="rate">0</span><small></small></div><p role="status"></p><button type="button"><b></b><span></span><kbd>Space</kbd></button>`;
  const q = s => el.querySelector(s), [s1, s2] = el.querySelectorAll('small'), press = q('button'); s1.textContent = '깊이 (cm)'; s2.textContent = '분당 횟수'; press.querySelector('span').textContent = '누르기'; D.body.append(el);
  let down = false, key = false; const set = v => { down = v; press.classList.toggle('on', v || key); };
  press.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); try { press.setPointerCapture(e.pointerId); } catch {} set(true); }, { signal }); for (const k of ['pointerup', 'pointercancel', 'lostpointercapture']) press.addEventListener(k, () => set(false), { signal });
  for (const k of ['mousedown', 'touchstart', 'contextmenu', 'click']) el.addEventListener(k, e => { e.stopPropagation(); if (k === 'contextmenu') e.preventDefault(); }, { signal });
  const typed = v => e => { if (e.code !== 'Space' || el.hidden || /^(INPUT|TEXTAREA|SELECT)$/.test(D.activeElement?.tagName || '')) return; e.preventDefault(); e.stopImmediatePropagation(); key = v; press.classList.toggle('on', v || down); };
  addEventListener('keydown', typed(true), { capture: true, signal }); addEventListener('keyup', typed(false), { capture: true, signal }); addEventListener('blur', () => { key = false; set(false); }, { signal });
  const said = {}; const text = (n, k, v) => { if (said[k] !== v) { said[k] = v; n.textContent = v; } };
  return {
    get down() { return down || key; },
    show(on) { if (el.hidden === !on) return; el.hidden = !on; key = false; set(false); D.body.classList.toggle('cpr-on', on); lock('cpr', on); if (on) press.focus({ preventScroll: true }); },
    draw({ depth, bpm, n, tip, beat }) { q('i').style.transform = `scaleY(${min(1, depth / 7.5).toFixed(3)})`; text(q('[data-a=depth]'), 'd', depth.toFixed(1)); text(q('[data-a=rate]'), 'r', String(bpm)); text(q('p'), 't', `${tr(SAY[tip])} (${n}/${SET})`); q('p').dataset.k = tip; q('b').classList.toggle('on', beat); },
    dispose() { life.abort(); el.remove(); D.body.classList.remove('cpr-on'); lock('cpr', false); },
  };
}

async function setup(s, R, hud, { onDone, leave }) {
  const put = (id, dress, x, z, yaw) => { const [wx, wz] = s.at(x, z); return s.crew.add({ id, dress, x: wx, z: wz, y: s.y, yaw }); };
  const go = (m, x, z, o = {}) => { const [wx, wz] = s.at(x, z); return m.go(wx, wz, { near: .1, speed: 1.3, ...o }); };
  const lead = put('reserve-cpr-lead', staff, ...CPR.lead), helper = put('reserve-cpr-help', staff, CPR.aed.x - .75, CPR.aed.z + .1, 0);
  const others = CPR.places.map((p, i) => i === CPR.mine || i === 5 ? null : { i, m: put(`reserve-cpr-${i}`, reservist, p.x, p.z, PI) }).filter(Boolean); for (const { i, m } of others) { const p = CPR.places[i], [x, z] = s.at(p.x, p.z); m.hold = { x, z, y: s.y, yaw: PI, v: 0 }; }
  const say = (m, text) => sayAt(text, () => (s.over || m.gone ? null : { x: m.x, y: s.y + 1.95, z: m.z }), G().toast, 'info', m.id);
  const cells = CPR.places.map(() => ({ depth: 0, peak: 0, bpm: 0, n: 0 })), seed = Date.now() / 1000 | 0;
  let clock = seed % 500, phase = 'free', t = 0, P = createPresser(), all = [], wrong = 0, set = 0, last = null, tip = '', note = '', painted = 0, mark = 0, hello = false;
  const next = p => { phase = p; t = 0; note = ''; };
  s.dist = 3.6; s.focus(1.55);

  function kneel() {
    all = []; wrong = 0; set = 0; last = null; R.unit.visible = R.pads.visible = false; next('react'); const st = G().st; st.camYaw = .62; st.camPitch = .36; // 오른쪽 어깨 뒤에서 마네킹과 앞 화면을 함께 본다
    s.pose = () => { const k = min(1.3, P.depth / 5.5), hands = phase === 'press'; return { x: ME.x, z: ME.z, y: 0, yaw: PI, doing: hands ? { do: 'compress', still: true, off: true, arg: { p: [0, CPR.chest, CPR.reach], k } } : { do: 'by_fallen', still: true, off: true } }; };
  }
  function stand() { s.pose = null; hud.show(false); s.pose = () => { s.pose = null; return { x: ME.x + .1, z: ME.z + .55, y: 0, yaw: PI }; }; R.unit.visible = R.pads.visible = false; next('free'); }
  function press() { P = createPresser(); tip = ''; mark = 0; next('press'); hud.show(true); say(lead, set ? '바로 이어서 가슴압박 30회' : '가슴 중앙을 약 5센티미터, 박자에 맞춰 30회'); }
  const after = { react: 'call', call: 'breath', breath: 'press', pads: 'clear', clear: 'shock' };
  function pick(right) {
    const p = phase; if (!right) { wrong++; cue('race_beep', .2); note = STEPS[p][3]; t = 0; return; }
    cue('kiosk_tap', .4); if (p === 'pads') { R.pads.visible = true; cue('switch', .4); } if (p === 'call') { say(helper, '네, 119에 신고하고 충격기를 가져오겠습니다'); }
    after[p] === 'press' ? press() : next(after[p]);
  }
  function finish() {
    hud.show(false); last = result(all, wrong); next('result'); cue(last.pass ? 'race_fanfare' : 'race_beep', .35); say(lead, last.pass ? '잘하셨습니다. 합격입니다' : '한 번 더 해 보면 좋아집니다');
    const { score, pass, ...detail } = last; onDone?.({ id: 'cpr', pass, score, detail });
  }
  const ask = p => { const [title, good, bad] = STEPS[p], swap = flipped(p, seed), a = { button: good, run: () => pick(true) }, b = { button: bad, run: () => pick(false) }, [e, q] = swap ? [b, a] : [a, b]; s.offer({ title, line: note, button: e.button, run: e.run, alt: q }); };

  s.tick = dt => {
    clock += dt; t += dt; if (!hello) { hello = true; say(lead, '빈 매트에 앉아 주세요. 바로 시작하겠습니다'); }
    // 옆 사람들과 조교
    for (const { i, m } of others) { const q = neighbour(i, clock); m.act('compress', { arg: { p: m.local(...at(i)), k: q.on ? q.k : 0 } }); R.press(i, q.k * q.depth); Object.assign(cells[i], { depth: q.k * q.depth, peak: q.depth, bpm: q.bpm, n: q.n }); }
    if (go(lead, CPR.lead[0], CPR.lead[1], { face: CPR.lead[2] })) phase === 'free' || phase === 'result' ? lead.act('talk_hand') : lead.act('hips');
    const fetch = phase === 'pads' || phase === 'clear' || phase === 'shock'; if (go(helper, fetch ? ME.x + .95 : CPR.aed.x - .75, fetch ? ME.z - 1.45 : CPR.aed.z + .1, { speed: 1.9, face: fetch ? -.7 : 0 })) fetch ? helper.act('polite') : helper.act(phase === 'call' ? 'call' : 'polite'); else helper.act(null);
    const me = cells[CPR.mine];
    if (phase === 'press') {
      const c = P.step(dt, hud.down); if (c) { all.push(c); tip = advice(P.list); if (c.depth >= DEPTH[0] - .25) cue('switch', .3); }
      const b = P.time / BEAT, on = b % 1 < .3; if ((b | 0) !== mark) { mark = b | 0; cue('race_beep', .09); }
      R.press(CPR.mine, P.depth); const bpm = P.idle > 1.5 ? 0 : rate(P.list), still = P.list.length && P.idle > 1.6; Object.assign(me, { depth: P.depth, peak: P.list.at(-1)?.depth || 0, bpm, n: P.list.length }); hud.draw({ depth: hud.down ? P.depth : P.list.at(-1)?.depth || 0, bpm, n: P.list.length, tip: still ? 'slow' : tip, beat: on });
      if (P.list.length >= SET && P.depth < .5) { set++; if (set > 1) finish(); else { hud.show(false); next('pads'); R.unit.visible = true; say(helper, '자동심장충격기 가져왔습니다'); } }
      else if (t > 75) { hud.show(false); stand(); G().toast?.('가슴압박을 멈춰서 실습을 끝냈어요', 'info'); } // 자리를 비운 사람이 갇히지 않게
    } else R.press(CPR.mine, 0);
    if ((painted -= dt) <= 0) { painted = .1; drawScreen(R.canvas, cells, phase === 'press' ? set + 1 : 0); R.refresh(); }
    s.focus(phase === 'free' ? 1.55 : .75); s.dist = phase === 'free' ? 3.6 : 2.7;

    if (phase === 'press') return s.offer(null);
    if (STEPS[phase]) return ask(phase);
    if (phase === 'shock') return s.offer({ title: '충격이 필요하대요. 모두 떨어졌는지 보고 버튼을 누르세요', line: '충격 뒤에는 바로 가슴압박을 이어 가요', button: '충격 버튼 누르기', run: () => { cue('ripple_chime', .4); press(); } });
    if (phase === 'result') { const r = last; return s.offer({ title: tr(r.pass ? '합격이에요. {n}점' : '아쉬워요. {n}점, 70점부터 합격이에요').replace('{n}', r.score), line: tr('깊이 {a}% 알맞음, 속도 {b}% 알맞음, 평균 {c} cm, 분당 {d}회').replace('{a}', r.deep).replace('{b}', r.pace).replace('{c}', r.depth.toFixed(1)).replace('{d}', r.rate), button: r.pass ? '일어나기' : '다시 하기', run: r.pass ? stand : kneel, alt: r.pass ? { button: '다시 하기', run: kneel } : { button: '일어나기', run: stand } }); }
    if (s.near(CPR.door[0], CPR.door[1], 1.3)) return s.offer({ title: '심폐소생술 실습실', button: '밖으로 나가기', run: leave });
    if (s.near(ME.x, ME.z, 1.2)) return s.offer({ title: last?.pass ? '실습을 마쳤어요' : '빈 자리예요', line: '두 번에 나눠 30회씩 누르고 바로 평가받아요', button: last ? '다시 하기' : '실습 시작', run: kneel });
    s.offer({ title: last?.pass ? '실습을 마쳤어요' : '초록 매트의 빈 자리로 가세요', line: last?.pass ? '문으로 나가 다음 과목으로 가세요' : '앞줄에 마네킹이 비어 있어요' });
  };
  const at = i => { const p = CPR.places[i], [x, z] = s.at(p.x, p.z - CPR.reach); return [x, s.y + CPR.chest, z]; };
  s.job = { get phase() { return phase; }, get last() { return last; }, get presser() { return P; }, kneel, pick, stand, leave, press };
  await dressed();
  for (let q = performance.now(); performance.now() - q < 3000 && !s.crew.list.every(m => m.ready);) await new Promise(ok => setTimeout(ok, 50));
}
