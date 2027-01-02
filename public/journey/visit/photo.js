// A passer-by takes the picture. They walk up, the view goes to their eyes, the player poses in front of the sight, and the print
// is shown for a moment. Nothing is stored or sent.
import { L, byHand } from './kit.js';
import { visibleHanbok } from './hanbok.js';
import { visitor } from '../../lib/visitor.js';
const { sin, cos, PI, atan2 } = Math, POSES = [['v_sign', '브이'], ['big_heart', '하트'], ['cheer', '만세'], ['wave', '손 흔들기']], D = document;

export function createPhoto(kit, site, ll) {
  const { G, P, st } = kit, at = { x: 0, z: 0 }, b = ll[2] * PI / 180, f = [sin(b), -cos(b)]; [at.x, at.z] = kit.toXZ(ll[0], ll[1]); let on = null;
  const inHanbok = () => !!visibleHanbok(st);
  function step() { if (at.y == null) { const q = kit.place(at.x, at.z, .8); if (q) { Object.assign(at, q); const yaw = atan2(-f[0], -f[1]), s = { x: q.x - cos(b) * 1.9 - f[0] * 1.9, z: q.z - sin(b) * 1.9 - f[1] * 1.9 }, dx = q.x - s.x, dz = q.z - s.z; s.y = G.surfaceAt(s.x, s.z, q.y + 2, 2.8); s.mark = [dx * cos(yaw) - dz * sin(yaw), q.y - s.y, dx * sin(yaw) + dz * cos(yaw)]; at.prop = kit.props.add({ id: 'photo-' + site.id, kind: 'photo', redo() { if (on) return false; kit.props.remove(this); at.y = null; }, ...s, yaw, text: ['사진 명소', site.name], back: '#23465f', ink: '#f7f3e8' }); } } }
  async function begin() {
    if (on) return;
    const here = visitor({ G: () => G });
    const ready = () => here() && kit.afoot() && !st.seat && !st.airView && kit.away(at) < 9;
    if (!ready()) return;
    const run = on = { pose: 0, t: 0, phase: 'call' }, yaw = atan2(-f[0], -f[1]); G.hands?.react?.('wave', { seconds: 1.4 }); kit.say('📷 지나가는 사람에게 사진을 부탁해요');
    const q = kit.place(P.x - f[0] * 8 + cos(b) * 3, P.z - f[1] * 8 + sin(b) * 3, .4, 8) || { x: P.x - f[0] * 6, y: P.y, z: P.z - f[1] * 6 }, A = await kit.person({ ...q, yaw: atan2(P.x - q.x, P.z - q.z) });
    if (on !== run || !ready()) { if (on === run) on = null; if (A) kit.send(A); return; }
    if (!A) { on = null; kit.say('지금은 부탁할 사람이 없어요'); return; }
    run.A = A; const goal = { x: P.x - f[0] * 3.1, z: P.z - f[1] * 3.1, v: 1.5, near: .3 }; A.to = goal; kit.speak(A, inHanbok() ? '한복 예쁘네요! 찍어 드릴게요' : '네, 찍어 드릴게요!', 3); const say = s => kit.speak(A, s, 1.6);
    run.free = kit.hold(dt => { if (kit.moving() && run.t > .8) { stop(); return false; } kit.turn(yaw, dt); return on === run; }); let eye = 0;
    const aim = () => { run.phase = 'pose'; run.t = 0; A.face = 1; A.to = null; A.x = goal.x; A.z = goal.z; kit.act(A, 'photo', { seconds: 1e9, key: 'shot' }); pose(); kit.say(byHand('📷 F로 자세를 바꿔요. 곧 찍어요', '📷 단추로 자세를 바꿔요. 곧 찍어요')); A.o.visible = false; run.view = kit.view((cam, tgt, dt) => { eye = Math.min(1, eye + (dt || .016) / .5); const y = P.y + 1.42, w = Math.min(1, Math.max(0, (cam.aspect - .6) / 1.1)), s0 = .15 + .60 * w, s1 = .15 + .40 * w; cam.position.set(P.x - f[0] * 3.0 + cos(b) * s0, y + .1, P.z - f[1] * 3.0 + sin(b) * s0); tgt.set(P.x + f[0] * 9 + cos(b) * s1, y + .35, P.z + f[1] * 9 + sin(b) * s1);          // beside the person on a wide screen, behind them on an upright phone
      if (Math.abs(cam.fov - 52) > .05) { cam.fov = 52; cam.updateProjectionMatrix(); } }); };
    // The camera runs on its own frame loop. Leave the new visitor or seat alone.
    const seat = st.seat;
    let count = 3, view = st.airView;
    const owns = run.owns = () => on === run && here() && kit.afoot() && kit.away(at) < 9 && st.seat === seat && st.airView === view;
    kit.loop(dt => {
      if (on !== run) return false;
      if (!owns()) { stop(); return false; }
      run.t += dt;
      if (run.phase === 'call' && (kit.away(A, goal) < .5 || run.t > 9)) { aim(); view = st.airView; }
      else if (run.phase === 'pose' && run.t > 2.6 + (3 - count) * .8) {
        if (count) { flashText(['하나', '둘', '셋'][3 - count]); count--; }
        else {
          run.phase = 'shot'; run.t = 0; run.hanbok = inHanbok();
          kit.cue('shutter', .7); print(run);
        }
      } else if (run.phase === 'shot' && run.t > 1.6) {
        kit.fun();
        const first = kit.done('photo:' + site.id, 25, 500), key = 'photo-hanbok:' + site.id;
        // The first hanbok photo can be on a later trip. Only the ordinary photo earns repeat XP.
        const firstHanbok = run.hanbok && !kit.has(key) && kit.done(key, 20, 0);
        kit.say(`📸 ${site.name} 기념사진을 찍었어요${first ? ' +25 XP, 500원' : ''}`);
        if (firstHanbok) setTimeout(() => here() && kit.say('👘 한복 입고 찍은 첫 사진! +20 XP'), 3200);
        run.print = null; // Let the finished print stay until tapped or timed out.
        A.o.visible = true; stop(); say('잘 나왔어요. 좋은 여행 하세요!');
        setTimeout(() => here() && G.hands?.react?.('bow', { seconds: 1.6 }), 300);
      }
    });
  }
  function pose() { const r = on; if (st.seat) st.seat.doing = { do: POSES[r.pose % POSES.length][0], side: 'R', still: true, fresh: true }; }
  function next() { if (on?.phase !== 'pose' || !on.owns()) return; on.pose++; on.t = Math.min(on.t, 1.4); pose(); }
  function flashText(s) { let e = D.getElementById('visit-count'); if (!e) { e = D.createElement('div'); e.id = 'visit-count'; D.body.append(e); } e.textContent = L(s); e.getAnimations?.().forEach(a => a.cancel()); e.animate?.([{ opacity: 0, transform: 'translate(-50%,-50%) scale(1.5)' }, { opacity: 1, transform: 'translate(-50%,-50%) scale(1)', offset: .3 }, { opacity: 0, transform: 'translate(-50%,-50%) scale(.95)' }], { duration: 780, fill: 'forwards' }); }
  const print = run => requestAnimationFrame(() => { if (!run.owns()) return; try {          // straight after the frame was drawn
    const src = G.renderer.domElement, c = D.createElement('canvas'), tall = src.height > src.width, h = tall ? src.width * .96 * 4 / 3 : src.height * .86, w = tall ? src.width * .96 : Math.min(src.width * .96, h * 4 / 3), k = 420 / w; c.width = 420; c.height = h * k | 0; c.getContext('2d').drawImage(src, (src.width - w) / 2, (src.height - h) / 2, w, h, 0, 0, c.width, c.height); D.querySelector('.visit-print')?.remove();
    const e = D.createElement('figure'); e.className = 'visit-print'; e.append(c); const t = D.createElement('figcaption'); t.textContent = site.name; e.append(t); e.onclick = () => e.remove(); D.body.append(e); run.print = e; setTimeout(() => e.remove(), 7000);
  } catch {} });
  function stop() { const r = on; if (!r) return; on = null; r.print?.remove(); r.free?.(); r.view?.(); if (r.A) { const A = r.A; if (A.o) A.o.visible = true; kit.stopAct(A); setTimeout(() => A.d && kit.send(A), 2600); } }
  return {
    id: 'photo', icon: '📷', name: '기념사진 부탁하기', hint: '무료', at, step, start: begin, next,
    near(out) { if (on) { if (on.phase === 'pose') out.push({ kind: 'visit', x: P.x, z: P.z, d: -1, r: 2, low: -2, icon: '✌️', label: '자세 바꾸기', run: next }); return; } if (at.y == null) return; const d = kit.away(at); if (d < 3.2) out.push({ kind: 'visit', x: at.x, z: at.z, d, r: 3.2, icon: '📷', label: '기념사진 부탁하기', run: begin }); },
    info: () => on && { phase: on.phase, t: +on.t.toFixed(1), pose: on.pose }, dispose: stop,
  };
}
