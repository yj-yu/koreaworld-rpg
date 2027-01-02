// Small stone towers beside Nahanjeon: visitors put stone on stone and make a wish. The hand is never quite still; F lets the stone go. Whether the
// tower stands is a matter of its middle over the stone below (core.js gives()). All stones are one instanced mesh, there only while one builds.
import './moves.js';
import { byHand } from './kit.js';
import { standFootprint } from './props.js';
import { STACK, swayAt, gives, stackReward } from './core.js';
const { sin, cos, PI, min, max } = Math, TONES = [0x8f8a80, 0xa39d91, 0x7f7b74, 0xb0a898], h = i => STACK.r[i] * STACK.flat;

export function createStones(kit, site, ll) {
  const { G, P, st } = kit, THREE = G.THREE, at = { x: 0, z: 0 }; [at.x, at.z] = kit.toXZ(...ll); let on = null, mesh = null; const TOP = .085;          // of the flat rock
  function step() {
    if (at.y != null) return; const q = kit.place(at.x, at.z, 1.5); if (!q) return; Object.assign(at, q); let best = -1; for (let i = 0; i < 12; i++) { const a = i / 12 * 2 * PI; let f = 0; for (let r = 1; r < 6; r += 1) { if (G.streamer.collider.hits?.({ x: q.x + sin(a) * r, z: q.z + cos(a) * r }, .3)) break; f = r; } if (f > best) { best = f; at.yaw = a; } }
    const a = sin(at.yaw), b = cos(at.yaw); at.prop = kit.props.add({ id: 'cairns', kind: 'cairns', redo() { if (on) return false; left?.(); kit.props.remove(this); at.y = null; }, x: q.x, y: q.y, z: q.z, yaw: at.yaw, dy: (x, z) => { const y = G.surfaceAt(q.x + x * b + z * a, q.z - x * a + z * b, q.y + 1, 2); return Number.isFinite(y) ? max(-.4, min(.4, y - q.y)) : 0; } });
  }
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), V = new THREE.Vector3(), S = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0);
  // x: along the player's right hand, seen from the front. The rock is the origin
  const world = (x, y, z = 0) => { const a = sin(at.yaw), b = cos(at.yaw); return { x: at.x + x * b + z * a, y: at.y + y, z: at.z - x * a + z * b }; };
  const level = n => { let y = TOP; for (let i = 0; i < n; i++) y += h(i) * 1.86; return y + h(n) * .93; };
  function put(i, p, tilt = 0) { const r = STACK.r[i]; Q.setFromAxisAngle(UP, i * 2.4 + at.yaw); if (tilt) Q.multiply(new THREE.Quaternion().setFromAxisAngle(V.set(1, 0, .4).normalize(), tilt)); S.set(r, h(i), r * .86); M.compose(V.set(p.x, p.y, p.z), Q, S); mesh.setMatrixAt(i, M); }
  function begin() {
    if (on || at.y == null || G.interact?.open || st.seat || st.airView || !kit.afoot() || kit.away(at) >= 9) return;
    left?.();
    const run = on = { here: kit.here(), xs: [], t: 0, lives: STACK.lives, best: 0, drop: null, fall: null, over: 0 };
    mesh = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 16, 9), new THREE.MeshStandardMaterial({ roughness: .9 }), STACK.r.length); mesh.name = 'visit-stones'; mesh.castShadow = mesh.receiveShadow = true; mesh.frustumCulled = false; for (let i = 0; i < STACK.r.length; i++) mesh.setColorAt(i, new THREE.Color(TONES[i % 4])); G.scene.add(mesh);
    const s = world(0, 0, -.55), y = G.surfaceAt(s.x, s.z, at.y + 1, 2); P.x = s.x; P.z = s.z; if (Number.isFinite(y)) P.y = y; st.yaw = at.yaw; run.doing = { do: 'stack', still: true, arg: { r: STACK.r[0] }, at: { point: world(0, level(0)) }, fresh: true };
    run.free = kit.hold(dt => { if (kit.moving() && run.age > .8) { end(); return false; } kit.turn(at.yaw, dt); return on === run; }); st.seat.doing = run.doing; run.age = 0;
    // from the front and a little above, so that the hands and the tower are both seen
    run.view = kit.view((cam, tgt) => { const tall = cam.aspect < 1, c = world(.34, .82, tall ? 1.75 : 1.35), g = world(0, tall ? .42 : .46, -.12); cam.position.set(c.x, c.y, c.z); tgt.set(g.x, g.y, g.z); if (Math.abs(cam.fov - 46) > .05) { cam.fov = 46; cam.updateProjectionMatrix(); } });
    const { seat, airView } = st;
    run.current = () => run.here() && kit.afoot() && st.seat === seat && st.airView === airView && kit.away(at) < 3;
    kit.say(byHand('🪨 돌이 가운데 왔을 때 F로 놓아요. 다섯 개를 쌓으면 소원을 빌어요', '🪨 돌이 가운데 왔을 때 단추로 놓아요. 다섯 개를 쌓으면 소원을 빌어요')); kit.loop(frame);
  }
  function press() { const r = on; if (!r || !r.current() || r.drop || r.fall || r.over || r.t < .35 || r.xs.length >= STACK.r.length) return; r.drop = { x: swayAt(r.xs.length, r.t), t: 0 }; }
  function frame(dt) {
    const r = on; if (!r) return false;
    if (!r.current()) { end(); return false; }
    r.age += dt; r.t += dt; const n = r.xs.length, lift = .10; mesh.count = STACK.r.length; for (let i = n + 1; i < mesh.count; i++) put(i, world(0, -3));
    r.xs.forEach((x, i) => put(i, world(x, level(i))));
    if (r.fall) {          // what slid off comes to rest beside the rock
      r.fall.t += dt; const k = min(1, r.fall.t / .55); r.fall.list.forEach(({ i, x, dir }) => put(i, world(x + dir * k * (.24 + .05 * i), level(i) + (h(i) * .9 - level(i)) * k * k, .10 * k), k * 2.2 * dir)); if (r.fall.t > 1.3) { r.fall = null; r.t = 0; if (r.lives <= 0) end(); } return on === r;
    }
    if (r.drop) {
      const d = r.drop; d.t += dt; const k = min(1, d.t / .16), y = level(n) + lift * (1 - k * k); put(n, world(d.x, y)); if (k === 1) {
        r.drop = null; r.t = 0; r.xs.push(d.x); kit.cue('step_land', .28, undefined, undefined, { rate: 1.9 + n * .1 }); const g = gives(r.xs); if (g == null) { r.best = max(r.best, r.xs.length); if (r.xs.length >= STACK.r.length) { r.over = 1.2; } else if (r.xs.length === STACK.wish) kit.say('🪨 다섯 개! 일어나면 소원을 빌고, 더 쌓아도 돼요'); }
        else { const list = r.xs.splice(g + 1).map((x, j, a) => ({ i: g + 1 + j, x, dir: a.at(-1) >= (g < 0 ? 0 : r.xs[g]) ? 1 : -1 })); r.fall = { t: 0, list }; r.lives--; kit.cue('step_land', .5, undefined, undefined, { rate: 1.2 }); kit.say(r.lives > 0 ? `🪨 와르르. ${r.lives}번 더 해 볼 수 있어요` : '🪨 와르르. 오늘은 여기까지예요'); }
      }
    } else if (!r.over && n < STACK.r.length) { const p = world(swayAt(n, r.t), level(n) + lift); put(n, p); r.doing.at.point = p; r.doing.arg.r = STACK.r[n]; }
    mesh.instanceMatrix.needsUpdate = true; if (r.over && (r.over -= dt) <= 0) end(); return on === r;
  }
  function end() {
    const r = on; if (!r) return;
    const n = r.current() ? r.best : 0;
    on = null; r.free?.(); r.view?.();
    const m = mesh; mesh = null; const gone = () => { m.removeFromParent(); m.geometry.dispose(); m.material.dispose(); m.dispose(); };
    // the tower stays while one is near it, without the stone in the hand
    if (n && r.xs.length) {
      m.count = r.xs.length; m.instanceMatrix.needsUpdate = true;
      let t = 0;
      const base = at.prop;
      kit.props.stack(base, r.xs.map((x, i) => {
        const radius = STACK.r[i];
        return standFootprint({ ...world(x, 0), yaw: at.yaw + i * 2.4 },
          0, 0, 2 * radius, 1.72 * radius, level(i) + h(i));
      }));
      const clear = left = () => { left = null; kit.props.stack(base, []); gone(); };
      kit.loop(dt => {
        if (left !== clear) return false;
        if (kit.away(at) <= 25 && (t += dt) <= 120) return;
        clear(); return false;
      });
    } else gone();
    if (!n) return;
    kit.fun();
    // Previously even a one-stone tower used the three-stone key. Only
    // move that timestamp when the recorded best proves it was too low.
    const old = kit.bestOf('stones');
    if (old > 0 && old < 3 && kit.has('stones:3')) {
      const { done } = kit.saved.visit;
      done['stones:1'] ??= done['stones:3'];
      delete done['stones:3'];
    }
    const tier = n >= 7 ? 7 : n >= STACK.wish ? 5 : n >= 3 ? 3 : 1;
    const [xp, won] = stackReward(n), first = kit.done('stones:' + tier, xp, won), rec = kit.best('stones', n), wish = n >= STACK.wish, tail = first ? `. +${xp} XP${won ? `, ${won.toLocaleString()}원` : ''}` : rec ? '. 새 기록!' : ''; kit.say(wish ? `🪨 돌 ${n}개를 쌓고 소원을 빌었어요${tail}` : `🪨 돌 ${n}개를 쌓았어요${tail}`);
    if (wish) { kit.cue('temple_bell', .12); setTimeout(() => r.here() && !on && !st.seat && G.hands?.react?.('wish', { seconds: 2.6 }), 500); }
  }
  let left = null;
  return {
    id: 'stones', icon: '🪨', name: '소원 돌탑 쌓기', get hint() { const b = kit.bestOf('stones'); return b ? `최고 ${b}개` : '무료'; }, at, step, start: begin, press, end,
    near(out) { if (on) { out.push({ kind: 'visit', x: P.x, z: P.z, d: -1, r: 2, low: -3, icon: '🪨', label: `돌 놓기 (${on.xs.length}/${STACK.r.length})`, run: press }); return; } if (at.y == null) return; const d = kit.away(at); if (d < 3) out.push({ kind: 'visit', x: at.x, z: at.z, d, r: 3, icon: '🪨', label: '소원 돌탑 쌓기', run: begin }); },
    info: () => ({ x: at.x, y: at.y, z: at.z, yaw: at.yaw, on: on && { n: on.xs.length, t: +on.t.toFixed(2), lives: on.lives, xs: on.xs } }), dispose() { if (on) { on.best = 0; end(); } left?.(); left = null; },
  };
}
