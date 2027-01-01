// Korean archery at the drill ground of the fortress. F draws the bow, F again lets go; the view is the aim. Gravity, the wind that
// turns slowly and arms that tire decide the rest (core.js). The range is shorter than the 145 m of the sport, as for visitors.
import { RECOVER } from './moves.js';
import { byHand } from './kit.js';
import { visitor } from '../../lib/visitor.js';
import { BOW, flight, lift, power, tremble, points, why, windAt, archeryReward } from './core.js';
const { sin, cos, PI, hypot, min, max, abs, atan2 } = Math, LEAN = .262, MIN_DRAW = .25;
const KEY = () => ['KeyF', 'KeyE'].some(k => globalThis.__game.keys.has(k)), WORD = { short: '짧았어요. 끝까지 당겨요', left: '왼쪽으로 빗나갔어요', right: '오른쪽으로 빗나갔어요', high: '조금 높았어요', low: '조금 낮았어요' };

export function createArchery(kit, site, ll) {
  const { G, P, st } = kit, THREE = G.THREE, at = { x: 0, z: 0 }, put = [], LIFT = lift(); [at.x, at.z] = kit.toXZ(ll[0], ll[1]); let on = null, bow = null, sticks = null, hud = null, tries = 0;
  // a line of 30 m without anything in the way
  function lay() {
    const c = G.streamer?.collider, near = [[0, 0], [8, 0], [-8, 0], [0, 8], [0, -8], [14, 10], [-14, 10], [14, -10], [-14, -10]]; let best = null, bs = 0; if (!c) return;
    for (const [ox, oz] of near) { const q = kit.place(at.x + ox, at.z + oz, 1.2, 4); if (!q) continue; for (let i = 0; i < 24; i++) {
      const a = i / 24 * 2 * PI; let ok = 1, dy = 0; for (let r = 2; r <= BOW.range + 3 && ok; r += 1.5) { const x = q.x + sin(a) * r, z = q.z + cos(a) * r; if (c.hits?.({ x, z }, .8) || G.coverAt?.(x, z) === 3 || c.kindAt?.(x, z, true) === 1) ok = 0; const y = G.surfaceAt(x, z, q.y + 3, 2.8); if (y > q.y + .9) ok = 0; dy = y - q.y; }
      const score = ok ? 10 - abs(dy) * 3 - hypot(ox, oz) * .12 : 0; if (score > bs) { bs = score; best = { ...q, yaw: a }; }
    } } return best;
  }
  function step() {
    const again = () => { if (on) return false; for (const p of put) kit.props.remove(p); put.length = 0; at.y = null; tries = 0; }; if (at.y != null || tries > 20) return; tries++; const q = lay(); if (!q) return; Object.assign(at, q); const f = [sin(at.yaw), cos(at.yaw)], r = [-f[1], f[0]], b = at.board = { x: at.x + f[0] * BOW.range, z: at.z + f[1] * BOW.range }; b.y = G.surfaceAt(b.x, b.z, at.y + 3, 2.8);
    put.push(kit.props.add({ redo: again, id: 'bow-board-' + site.id, kind: 'target', ...b, yaw: at.yaw + PI, board: BOW.board })); put.push(kit.props.add({ redo: again, id: 'bow-line-' + site.id, kind: 'line', x: at.x, y: at.y, z: at.z, yaw: at.yaw })); const s = { x: at.x + r[0] * -2.4 - f[0] * 1, z: at.z + r[1] * -2.4 - f[1] * 1 };
    put.push(kit.props.add({ redo: again, id: 'bow-sign-' + site.id, kind: 'board', x: s.x, y: G.surfaceAt(s.x, s.z, at.y + 2, 2.8), z: s.z, yaw: at.yaw + PI, text: ['국궁 체험', '화살 열 발 2,000원'] }));
  }
  // the bow in the hand (one mesh), and one box for the string, the arrows and their feathers (instances)
  function tools() {
    const N = 40, K = 7, pos = [], ix = [], line = i => { const u = i / N * 2 - 1, a = abs(u); return [u * .60, .02 - .16 * a * a + (a > .72 ? (a - .72) ** 1.4 * .85 : 0)]; };          // the game's three.js has no tube
    for (let i = 0; i <= N; i++) { const [y, z] = line(i), a = line(max(0, i - 1)), b = line(min(N, i + 1)), l = hypot(b[0] - a[0], b[1] - a[1]), ny = -(b[1] - a[1]) / l, nz = (b[0] - a[0]) / l, w = .013 - .006 * abs(i / N * 2 - 1); for (let j = 0; j < K; j++) { const t = j / K * 2 * PI; pos.push(cos(t) * w * 1.25, y + ny * sin(t) * w, z + nz * sin(t) * w); if (i < N) { const p = i * K + j, q = i * K + (j + 1) % K; ix.push(p, p + K, q, q, p + K, q + K); } } }
    const tube = new THREE.BufferGeometry(); tube.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); tube.setIndex(ix); tube.computeVertexNormals();
    bow = new THREE.Mesh(tube, new THREE.MeshStandardMaterial({ color: 0x5b3a1c, roughness: .5 })); bow.name = 'visit-bow'; bow.frustumCulled = false; G.scene.add(bow);
    sticks = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial({ roughness: .6 }), 40); sticks.frustumCulled = false; sticks.name = 'visit-arrows'; sticks.count = 0; G.scene.add(sticks); for (let i = 0; i < 40; i++) sticks.setColorAt(i, new THREE.Color(i < 2 ? 0xe9e2cf : i % 2 ? 0xc93a2c : 0xc9a874));
  }
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), V = new THREE.Vector3(), S = new THREE.Vector3(), Z = new THREE.Vector3(0, 0, 1), A = new THREE.Vector3(), B = new THREE.Vector3(), W = new THREE.Vector3();
  let n = 0; const rod = (a, b, w) => { V.subVectors(b, a); const l = V.length() || .001; Q.setFromUnitVectors(Z, V.multiplyScalar(1 / l)); S.set(w, w, l); M.compose(W.addVectors(a, b).multiplyScalar(.5), Q, S); sticks.setMatrixAt(n++, M); };
  const shaft = (tip, dir) => { A.copy(tip).addScaledVector(dir, -.80); rod(A, tip, .009); B.copy(A).addScaledVector(dir, .13); rod(A, B, .034); };
  let bones = null, who = null; function hand(side) { const p = G.getPerson?.(); if (!p) return null; const body = kit.body() || p; if (who !== body) { who = body; bones = {}; body.traverse(o => { if (/^Wrist\.?[LR]$/.test(o.name)) bones[o.name.at(-1)] ||= o; }); } const b = bones[side]; return b ? b.getWorldPosition(new THREE.Vector3()) : null; }

  // The sign reaches five metres. The activity menu also works a little
  // farther out. Keep the same visitor and distance until the wallet opens.
  let closed = false, pending;
  function offer(reach) {
    const here = visitor({ G: () => G });
    const ready = () => !closed && !on && at.y != null && here() && kit.afoot() &&
      !st.seat && !st.airView && !G.interact?.open && kit.away(at) < reach;
    return async () => {
      if (pending?.() || !ready()) return;
      pending = ready;
      try {
        await kit.pay(BOW.price, () => pending === ready && ready(), () => begin(here));
      } finally {
        if (pending === ready) pending = null;
      }
    };
  }
  function begin(here) {
    tools();
    const run = on = { left: BOW.arrows, total: 0, hits: 0, state: 'rest', t: 0, k: 0, stuck: [], fly: null, wait: 0, hot: 0, aim: { yaw: 0, pitch: 0 } }; P.x = at.x; P.z = at.z; P.y = at.y; st.yaw = at.yaw; st.camYaw = at.yaw + PI; st.camPitch = 0;
    hud = document.createElement('div'); hud.id = 'visit-bow'; hud.innerHTML = '<i></i><p><span class="w"></span><b class="n"></b></p>'; document.body.append(hud); run.doing = { do: 'draw_bow', side: 'R', still: true, arg: { k: 0, up: 0, tired: 0 }, fresh: true };
    run.here = here;
    run.current = () => !closed && here() && st.seat === run.seat && st.airView === run.camera && kit.afoot();
    run.free = kit.hold(() => {
      if (on !== run) return false;
      if (!run.current() || (kit.moving() && run.state === 'rest' && run.t > .6)) { end(); return false; }
      st.yaw = PI + st.camYaw;
      return true;
    });
    run.seat = st.seat;
    run.seat.doing = run.doing;
    run.view = kit.view((cam, tgt) => { const y = st.camYaw, p = st.camPitch, k = run.k, tall = cam.aspect < 1, side = tall ? .30 : .42, back = tall ? 2.3 - .5 * k : 1.25 - .45 * k, f = [-sin(y) * cos(p), -sin(p), -cos(y) * cos(p)], r = [cos(y), 0, -sin(y)]; cam.position.set(P.x + r[0] * side - f[0] * back, P.y + 1.62 + .10, P.z + r[2] * side - f[2] * back); const D = 30; tgt.set(P.x + f[0] * D, P.y + 1.55 + f[1] * D, P.z + f[2] * D); const fov = 46 - 16 * k; if (abs(cam.fov - fov) > .05) { cam.fov = fov; cam.updateProjectionMatrix(); } });
    run.camera = st.airView;
    kit.say(byHand('🏹 F로 시위를 당기고, 한 번 더 누르면 쏴요. 화면을 움직여 겨눠요', '🏹 단추로 시위를 당기고, 한 번 더 누르면 쏴요. 화면을 밀어 겨눠요')); run.stop = kit.loop(frame); wind();
  }
  function wind() { if (!hud || !on) return; const w = windAt(performance.now()), a = abs(w[0]); hud.querySelector('.w').textContent = `${a < .4 ? '🍃 바람 잔잔' : w[0] > 0 ? '바람 ➡️' : '바람 ⬅️'}${a < .4 ? '' : ' ' + a.toFixed(1) + ' m/s'}`; hud.querySelector('.n').textContent = `${on.left}발 남음, ${on.total}점`; }
  function press() { const r = on; if (!r || r.down || !r.current()) return; r.down = KEY();          // a key held down draws once and does not shoot by itself
    if (r.state === 'rest' && r.left > 0 && !r.fly) {
      // A short miss can leave time to start another shot. Return to
      // the string by the earliest possible release of that arrow.
      const follow = r.doing.arg.release;
      if (follow) follow.rate = max(1, (RECOVER - follow.t) / MIN_DRAW);
      r.state = 'draw'; r.t = 0; kit.cue('home_door', .06, undefined, undefined, { rate: 1.8 });
    } else if (r.state === 'draw' && r.t > MIN_DRAW) loose(r);
  }
  function loose(r) {
    const w = windAt(performance.now()), sh = tremble(r.t), T = r.t * 7, yaw = atan2(sin(PI + st.camYaw - at.yaw), cos(PI + st.camYaw - at.yaw)) + sh * sin(T * 1.3), pitch = -st.camPitch + LIFT + sh * sin(T); r.state = 'rest'; const pw = power(r.t); r.t = 0; r.left--;
    // Let the string go at once. The drawing hand continues past the
    // cheek and comes down separately, even if another draw starts.
    r.doing.arg.release = { pull: r.k, t: 0, rate: 1 };
    // x of the flight is to the right as the archer sees it; the board looks back at the archer
    const path = [], hit = flight({ yaw: -yaw, pitch, power: pw, wind: w, path }), dy = at.board.y - at.y, v = hit.short ? 0 : hit.y + 1.55 - dy, u = hit.x, pts = hit.short ? 0 : points(u, v); r.fly = { path, i: 0, t: 0, hit, u, v, pts, w }; kit.cue('suit_air', .25, undefined, undefined, { rate: 2.2 }); wind();
  }
  const world = (p, o) => { const f = [sin(at.yaw), cos(at.yaw)], r = [-f[1], f[0]]; return o.set(at.x + r[0] * p[0] + f[0] * p[2], at.y + 1.55 + p[1], at.z + r[1] * p[0] + f[1] * p[2]); };
  function land(r) {
    // One paid round can have ten arrows. The first landing completes a shot,
    // even if the arrow falls short. Drawing or leaving in flight earns nothing.
    if (!r.last) G.life?.act?.('fun');
    const f = r.fly, d = new THREE.Vector3(), tip = new THREE.Vector3(), a = new THREE.Vector3(); r.fly = null; const e = f.path.at(-1), b = f.path[max(0, f.path.length - 6)]; world(e, tip); world(b, a); d.subVectors(tip, a).normalize(); if (f.pts) tip.addScaledVector(d, .10); else if (!f.hit.short) { tip.addScaledVector(d, 1.5); tip.y = at.board.y + .12; } r.stuck.push([tip, d]); r.total += f.pts; r.last = f;
    const pan = [at.board.x, at.board.z]; if (f.pts) { r.hits++; kit.cue('step_land', .5, ...pan, { rate: 1.3 }); kit.say(f.pts === 5 ? '🎯 관중! 한가운데예요 +5점' : f.pts === 3 ? '🎯 관중! 붉은 원에 맞았어요 +3점' : `🎯 과녁에 맞았어요 +1점. ${WORD[why(f.hit, f.u, f.v)]}`); if (f.pts >= 3) kit.cue('ripple_chime', .35); } else kit.say(`💨 빗나갔어요. ${WORD[why(f.hit, f.u, f.v)] || ''}`); wind(); if (!r.left) r.wait = 2.4;
  }
  function frame(dt) {
    const r = on; if (!r) return false;
    if (!r.current()) { end(); return false; }
    r.t += dt; r.hot += dt; if (r.down && !KEY()) r.down = false; if (r.hot > .5) { r.hot = 0; wind(); } const drawing = r.state === 'draw'; r.k += ((drawing ? power(r.t) : 0) - r.k) * min(1, dt * (drawing ? 9 : 22)); const arg = r.doing.arg; arg.k = r.k;
    const follow = arg.release;
    if (follow && (follow.t += dt * follow.rate) >= RECOVER) arg.release = null;
    arg.up = -st.camPitch; arg.tired = drawing ? min(1, max(0, (r.t - 2.6) / 4)) : 0; if (drawing) { const s = tremble(r.t); st.camYaw += s * cos(r.t * 5) * dt * 3; st.camPitch += s * sin(r.t * 6.3) * dt * 3; if (r.t > 9) loose(r); }
    const off = atan2(sin(PI + st.camYaw - at.yaw), cos(PI + st.camYaw - at.yaw)); if (abs(off) > .5) st.camYaw -= (abs(off) - .5) * (off > 0 ? 1 : -1); st.camPitch = min(.35, max(-.45, st.camPitch));
    n = 0; const Lh = hand('L'), Rh = hand('R'), y = st.camYaw, p = st.camPitch, f = new THREE.Vector3(-sin(y) * cos(p), -sin(p), -cos(y) * cos(p));
    if (Lh && Rh) { const g = Lh.clone().addScaledVector(f, .085); bow.position.copy(g); bow.lookAt(g.clone().add(f)); bow.updateMatrixWorld(); const up = new THREE.Vector3(0, .6, .01).applyMatrix4(bow.matrixWorld), dn = new THREE.Vector3(0, -.6, .01).applyMatrix4(bow.matrixWorld), mid = up.clone().add(dn).multiplyScalar(.5), drawn = !r.fly && r.k > .04, nock = drawn ? Rh.clone().addScaledVector(f, .09) : mid; const pull = nock.clone().sub(mid), nk = drawn ? mid.clone().addScaledVector(f, min(0, pull.dot(f))) : mid; rod(up, nk, .004); rod(nk, dn, .004); if (r.left > 0 && !r.fly) shaft(nk.clone().addScaledVector(f, .80), f); }
    if (r.fly) { const q = r.fly; q.t += dt; const i = min(q.path.length - 1, Math.floor(q.t * 240)); const a = new THREE.Vector3(), b = new THREE.Vector3(); world(q.path[i], a); world(q.path[max(0, i - 4)], b); const d = a.clone().sub(b); if (d.lengthSq() < 1e-6) d.copy(f); shaft(a, d.normalize()); if (i >= q.path.length - 1) land(r); }
    for (const [tip, d] of r.stuck) shaft(tip, d); sticks.count = n; sticks.instanceMatrix.needsUpdate = true; if (r.wait > 0 && (r.wait -= dt) <= 0) end(); return on === r;
  }
  function end() {
    const r = on; if (!r) return;
    const scored = r.last && r.current();
    on = null;
    r.stop?.(); r.free?.(); r.view?.(); hud?.remove(); hud = null;
    for (const m of [bow, sticks]) if (m) { m.removeFromParent(); m.geometry.dispose(); m.material.dispose(); m.dispose?.(); }
    bow = sticks = null;
    if (!scored) return;
    const [xp, won] = archeryReward(r.total), first = kit.done('bow:' + site.id, xp, won), rec = kit.best('bow:' + site.id, r.total); const shot = BOW.arrows - r.left; kit.say(rec ? `🏹 새 기록 ${r.total}점! ${shot}발 가운데 ${r.hits}발 명중${first ? `. +${xp} XP` : ''}` : `🏹 ${r.total}점, ${shot}발 가운데 ${r.hits}발 명중`); kit.cue('reward', .4); if (r.total >= 18) setTimeout(() => {
      if (!closed && !on && !st.seat && r.here()) G.hands?.react?.('cheer', { seconds: 1.8 });
    }, 400);
  }
  return {
    id: 'archery', icon: '🏹', name: '국궁 체험', hint: `화살 ${BOW.arrows}발 ${BOW.price.toLocaleString()}원`, at, step, start: () => offer(9)(), press, end,
    near(out) {
      if (closed) return;
      if (on) {
        const run = on;
        out.push({ kind: 'visit', x: P.x, z: P.z, d: -1, r: 2, low: -3, icon: '🏹', label: on.state === 'draw' ? '쏘기' : on.fly || !on.left ? '화살 보기' : '시위 당기기', run: () => { if (on === run) press(); } });
        return;
      }
      if (at.y == null) return;
      const d = kit.away(at);
      if (d < 5) out.push({ kind: 'visit', x: at.x, z: at.z, d, r: 5, icon: '🏹', label: '국궁 쏘기 2,000원', run: offer(5) });
    },
    info: () => ({ on: !!on, y: at.y, yaw: at.yaw, left: on?.left, total: on?.total, state: on?.state, last: on?.last && { u: +on.last.u.toFixed(2), v: +on.last.v.toFixed(2), pts: on.last.pts, w: on.last.w.map(x => +x.toFixed(1)) } }), dispose() { closed = true; end(); },
  };
}
