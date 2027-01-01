// What the visit activities share: free ground, the frame loop, people, money, the camera and what is written down.
import { loadPerson, releaseCitizen } from '../../npc/citizen-double.js';
import { pickCitizenArchetype } from '../../npc/core.js';
import { speak, bubble } from '../../street/encounters.js';
import { visitor } from '../../lib/visitor.js';
import { createProps } from './props.js';

const { sin, cos, atan2, hypot, min, max, PI, abs, random } = Math;
/** Words for the keyboard, and others for a phone */
export const byHand = (keys, touch) => document.body?.classList.contains('mb-touch') ? touch : keys;
export const L = s => globalThis.__i18n?.tr?.(s) ?? s;
const MOVE = ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'];

export function createKit({ G, toast, toXZ, reward, saved, save }) {
  const st = G.st, P = st.pos, loops = new Set(), people = new Set(); let raf = 0, tf = 0;
  let closed = false, paying = null;
  const coll = () => G.streamer?.collider;
  const props = createProps(G.THREE, G.scene, (x, z) => G.surfaceAt(x, z, G.heightAt(x, z) + 2, 2.8), coll);
  const kit = {
    G, st, P, toXZ, props, people, saved, say: s => toast?.(s), cue: (n, g = .4, x, z, o) => globalThis.__koopSfx?.cue?.(n, g, x, z, o),
    ground: (x, z, y = P.y) => G.surfaceAt(x, z, y + 1, 2), water: (x, z) => G.coverAt?.(x, z) === 3 && !(G.surfaceAt(x, z, P.y + 2, 2.8) > G.heightAt(x, z) + .3),
    moving: () => MOVE.some(k => G.keys.has(k)), afoot: () => st.mode === 'walk' && !st.bike && !st.home?.active && !G.traffic?.riding && !G.interact?.inside && !st.metro,
    away: (a, b = P) => hypot(a.x - b.x, a.z - b.z),
    /** Free ground at or near a point: no road, no water, no building, no step. wide: metres free around it */
    place(x, z, wide = .7, far = 26) {
      const c = coll(); if (!c || !Number.isFinite(G.heightAt(x, z))) return null; let best = null, bs = 1e9;
      for (let r = 0; r <= far; r += r < 6 ? 1.5 : 2.5) { const n = r ? 14 : 1; for (let i = 0; i < n; i++) {
        const a = i / n * 2 * PI + r, X = x + sin(a) * r, Z = z + cos(a) * r, y = G.surfaceAt(X, Z, 1e4, 2.8); if (G.coverAt?.(X, Z) === 3 || c.kindAt?.(X, Z, true) === 1 || c.hits?.({ x: X, z: Z }, wide) || Number.isFinite(c.roofAt?.(X, Z, 1e4)) && c.roofAt(X, Z, 1e4) > y + .4) continue;
        let step = 0; for (let k = 0; k < 6; k++) step = max(step, abs(G.surfaceAt(X + sin(k) * wide, Z + cos(k) * wide, y + 2, 2.8) - y)); const s = r + step * 14 + max(0, y - G.heightAt(X, Z) - .5) * 3;          // rather the ground than the top of a gate
         if (step < .7 && s < bs) { bs = s; best = { x: X, y, z: Z }; }
      } if (best && bs < r) break; }
      return best;
    },
    /** Near a point, a place that looks out along the bearing b (rad): no wood around it, low ground or the sea in front */
    lookout(x, z, b, far = 260) {
      if (!Number.isFinite(G.heightAt(x, z))) return null; const wood = (X, Z) => G.coverAt?.(X, Z) === 1; let best = null, bs = 1e9;
      for (let r = 0; r <= far; r += r < 40 ? 10 : 20) for (let i = 0, n = r ? 16 : 1; i < n; i++) {
        const a = i / n * 2 * PI, X = x + sin(a) * r, Z = z + cos(a) * r; if (G.coverAt?.(X, Z) === 3 || wood(X, Z)) continue; const y = G.heightAt(X, Z) + 1.5; let s = r * .05, up = 0;
        for (const [q, w] of [[7, 0], [7, 1.6], [7, 3.2], [7, 4.8]]) if (wood(X + sin(b + w) * q, Z - cos(b + w) * q)) s += 4;
        for (let f = 8; f < 2600; f *= 1.45) { const u = X + sin(b) * f, v = Z - cos(b) * f, g = G.heightAt(u, v); if (Number.isFinite(g)) up = max(up, (g + (wood(u, v) ? 7 : 0) - y) / f); }
        s += up * 260; if (s < bs) { bs = s; best = { x: X, z: Z, up }; }
      }
      return best;
    },
    loop(f) { loops.add(f); if (!raf) { tf = 0; raf = requestAnimationFrame(frame); } return () => loops.delete(f); },
    async pay(price, valid, receive) {
      if (closed || !Number.isSafeInteger(price) || price <= 0 || paying?.()) return false;
      const here = kit.here(), current = () => here() && (!valid || valid());
      if (!current()) return false;
      paying = current;
      try {
        let q;
        try { q = await G.ensureQuests?.(); } catch { return false; }
        if (paying !== current || !current()) return false;
        const balance = q?.stats?.()?.won;
        if (!Number.isFinite(balance) || !q.addWon) return false;
        if (balance < price || q.addWon(-price) === false) { kit.say('돈이 모자라요'); return false; }
        kit.cue('card_pay', .4); receive?.(); return true;
      } finally {
        if (paying === current) paying = null;
      }
    },
    here() {
      const same = visitor({ G: () => G });
      return () => !closed && same();
    },
    // One play can earn several entries (an outfit bonus or the last stamp).
    // Apply fun at the action itself, once per play even on a repeat.
    fun() { if (!closed) G.life?.act?.('fun'); },
    /** Notes something done. First time: the full reward; again: a small one */
    done(key, xp, won) { const S = book(), first = !S.done[key]; if (first) { S.done[key] = Date.now(); save?.(); } if (xp || won) reward?.(first ? xp : Math.ceil(xp / 5), first ? won : 0); return first; },
    has: key => !!book().done[key], best(key, v) { const S = book(); if (!(v > (S.best[key] || 0))) return false; S.best[key] = v; save?.(); return true; }, bestOf: key => book().best[key] || 0, give: (xp, won) => reward?.(xp, won),
    /** Keeps the player on the spot until the function answers false. focusY as for a bench */
    hold(f) { G.hands?.stop?.(); const seat = dt => { if (st.mode !== 'walk' || f(dt) === false) { if (st.seat === seat) st.seat = null; return false; } const p = G.getPerson?.(); if (p) { p.position.copy(P); p.position.y -= st.sink || 0; p.rotation.set(0, st.yaw, 0); } return true; }; seat.visit = true; st.seat = seat; return () => { if (st.seat === seat) st.seat = null; }; },
    /** The picture is taken from elsewhere for a while: f(camera, target, dt) moves both */
    view(f) { if (st.airView) return () => {}; const v = { model: null, apply: f, act: () => false, next() {}, step() {}, dispose() {} }; st.airView = v; return () => { if (st.airView === v) st.airView = null; }; },
    /** The body that is seen: an older one may still hang beside it */
    body() { let b = null; G.getPerson?.()?.traverse(o => { if (o.userData.look && o.name === 'seoul-quaternius-avatar') b = o; }); return b; },
    turn(yaw, dt, rate = 6) { st.yaw += atan2(sin(yaw - st.yaw), cos(yaw - st.yaw)) * min(1, dt * rate); },
    async person(p, o = {}) {
      const N = typeof G.npc === 'function' ? G.npc() : G.npc, list = N?.citizens || [], used = new Set([...people].map(a => a.npc?.uuid)); let n = null;
      for (let i = 0; i < 60 && list.length; i++) { const q = list[random() * list.length | 0]; if (+q?.age >= 20 && !used.has(q.uuid) && (!o.ok || o.ok(q))) { n = q; break; } }
      n ||= { uuid: 'visit-' + (random() * 1e6 | 0), age: 24 + random() * 30 | 0, sex: random() < .5 ? '여자' : '남자' };
      const A = { o: new G.THREE.Group(), pose: { gesture: 'none', yaw: 0 }, npc: n, x: p.x, y: p.y, z: p.z, yaw: p.yaw ?? random() * 6, v: 0, to: null, face: null }; A.o.name = 'visit-person'; people.add(A);
      await loadPerson(A, look => { let arch; try { arch = pickCitizenArchetype(n); } catch { arch = `kr-${+n.age >= 34 ? 'office' : 'youth'}-${n.sex === '여자' ? 'f' : 'm'}`; } return { profile: look.archAvatar(n, arch, {}), opts: { id: n.uuid, age: +n.age, job: arch.split('-')[1] } }; }, G);
      if (!A.d || A.closed) { kit.leave(A); return null; } A.o.position.set(A.x, A.y, A.z); G.scene.add(A.o); kit.loop(walk); return A;
    },
    act: (A, name, o) => A.d?.acts?.start(name, { side: 'R', ...o }), stopAct: (A, name) => A.d?.acts?.stop(name), bubble, speak: (A, s, t = 3.5) => speak(A, L(s), t),
    /** Sends somebody off; they are gone once out of sight or far enough */
    send(A) { const a = random() * 6.28; A.face = null; A.bye = 1; A.to = { x: A.x + sin(a) * 60, z: A.z + cos(a) * 60, v: 1.35 }; }, leave(A) { people.delete(A); A.el?.remove(); A.el = null; releaseCitizen(A); },
    dispose() { closed = true; cancelAnimationFrame(raf); raf = 0; loops.clear(); for (const A of [...people]) kit.leave(A); props.dispose(); },
  };
  function book() { const S = saved.visit; if (!S || typeof S !== 'object' || Array.isArray(S)) return saved.visit = { done: {}, best: {} }; S.done ||= {}; S.best ||= {}; return S; }
  function frame(t) { raf = loops.size ? requestAnimationFrame(frame) : 0; const dt = tf ? min(.1, max(0, (t - tf) / 1000)) : .016; tf = t; for (const f of [...loops]) { try { if (f(dt) === false) loops.delete(f); } catch (e) { loops.delete(f); console.warn('[visit]', e); } } }
  // the few people of an activity: straight ways only, around the walls
  function walk(dt) {
    for (const A of [...people]) {
      if (!A.d) continue; let v = 0, yaw = A.yaw; if (A.to) { const dx = A.to.x - A.x, dz = A.to.z - A.z, d = hypot(dx, dz); if (d < (A.to.near || .25)) { A.to.done?.(); A.to = null; } else { v = A.to.v || 1.3; yaw = atan2(dx, dz); } } else if (A.face) { const f = A.face === 1 ? P : A.face; yaw = f.yaw ?? atan2(f.x - A.x, f.z - A.z); }
      A.yaw += atan2(sin(yaw - A.yaw), cos(yaw - A.yaw)) * min(1, dt * 7); A.v += max(-9 * dt, min(5 * dt, v - A.v)); if (!v && A.v < .05) A.v = 0;
      if (A.v) { A.x += sin(A.yaw) * A.v * dt; A.z += cos(A.yaw) * A.v * dt; const q = { x: A.x, y: A.y, z: A.z }; coll()?.push?.(q, .3, A.y + .5); A.x = q.x; A.z = q.z; const d = hypot(A.x - P.x, A.z - P.z); if (d < .6 && d > .001) { A.x = P.x + (A.x - P.x) / d * .6; A.z = P.z + (A.z - P.z) / d * .6; } }
      const y = G.surfaceAt(A.x, A.z, A.y + .6, 1.2); if (Number.isFinite(y)) A.y += (y - A.y) * min(1, dt * 12); A.o.position.set(A.x, A.y, A.z); A.o.rotation.y = A.yaw; A.pose.yaw = A.yaw; A.d.step(dt, A.v, undefined, A.pose); bubble(A, dt);
      const d = hypot(A.x - P.x, A.z - P.z), yw = st.camYaw; if (A.bye && (d > 45 || d > 14 && sin(yw) * (A.x - P.x) + cos(yw) * (A.z - P.z) > 0) || d > 140) kit.leave(A);
    }
    return people.size > 0;
  }
  return kit;
}
