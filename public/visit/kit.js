// What the modules of this folder share: map to world, one merged mesh from simple shapes, people, money, words, saved progress.
import { gameNow } from '../lib/game-day.js';
import { samePlayer, visitor, withPassLock } from '../lib/visitor.js';
import { loadPerson, releaseCitizen, keepDoing } from '../npc/citizen-double.js';

import { xz } from './places.js';
export { xz };
const lin = hex => [hex >> 16 & 255, hex >> 8 & 255, hex & 255].map(v => { v /= 255; return v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; });
const G = () => globalThis.__game;

/** Collects coloured shapes and makes one mesh of them: one draw call. y is metres above `ground`, yaw turns round the vertical. */
export function shapes(THREE) {
  const P = [], N = [], C = [], U = [], v = new THREE.Vector3(), n = new THREE.Vector3(), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), NM = new THREE.Matrix3();
  let base = new THREE.Matrix4();
  const api = {
    get triangles() { return P.length / 9; },
    /** everything added from here on stands on this frame: x, y, z in the world and a yaw */
    at(x, y, z, yaw = 0) { base = new THREE.Matrix4().makeRotationY(yaw).setPosition(x, y, z); return api; },
    /** any geometry at x, y, z (its own middle), turned by rx, ry, rz. uv: [u0, v0, u1, v1] of a picture, else plain colour */
    add(geo, hex, x = 0, y = 0, z = 0, { rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1, uv = null } = {}) {
      const q = geo.index ? geo.toNonIndexed() : geo, p = q.attributes.position, m = q.attributes.normal, t = q.attributes.uv, c = lin(hex);
      M.compose(v.set(x, y, z), Q.setFromEuler(E.set(rx, ry, rz, 'YXZ')), n.set(sx, sy, sz)).premultiply(base); NM.getNormalMatrix(M);
      for (let i = 0; i < p.count; i++) {
        v.fromBufferAttribute(p, i).applyMatrix4(M); P.push(v.x, v.y, v.z); n.fromBufferAttribute(m, i).applyMatrix3(NM).normalize(); N.push(n.x, n.y, n.z); C.push(...c);
        if (uv && t) U.push(uv[0] + (uv[2] - uv[0]) * t.getX(i), uv[1] + (uv[3] - uv[1]) * t.getY(i)); else U.push(-1, -1);
      }
      if (q !== geo) q.dispose(); geo.dispose(); return api;
    },
    /** box standing on y */
    box(hex, x, y, z, w, h, d, o) { return api.add(new THREE.BoxGeometry(w, h, d), hex, x, y + h / 2, z, o); },
    /** round post, pot, drum standing on y: r0 below, r1 above */
    post(hex, x, y, z, r0, r1, h, sides = 10, o) { return api.add(new THREE.CylinderGeometry(r1, r0, h, sides), hex, x, y + h / 2, z, o); },
    /** One mesh at its own origin (close to the shapes), so that big map coordinates do not make it tremble. map: a texture for the uv shapes */
    mesh(name, { map = null, roughness = .85, shadow = true, ...more } = {}) {
      const k = P.length / 3, o = [0, 1, 2].map(a => { let lo = Infinity, hi = -Infinity; for (let i = a; i < P.length; i += 3) { lo = Math.min(lo, P[i]); hi = Math.max(hi, P[i]); } return k ? (lo + hi) / 2 : 0; });
      const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(P.map((p, i) => p - o[i % 3])), 3));
      geo.setAttribute('normal', new THREE.BufferAttribute(new Int8Array(N.map(a => Math.round(a * 127))), 3, true)); geo.setAttribute('color', new THREE.BufferAttribute(new Uint16Array(C.map(a => Math.round(a * 65535))), 3, true));
      if (map) geo.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(U), 2)); geo.computeBoundingSphere();
      const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness, metalness: 0, envMapIntensity: .6, map, ...more });
      if (map) { mat.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <map_fragment>', 'if(vMapUv.x>=-.5){vec4 tx=texture2D(map,vMapUv);diffuseColor*=tx;}'); }; mat.customProgramCacheKey = () => 'visit-map'; }
      const m = new THREE.Mesh(geo, mat); m.position.set(...o); m.name = name; m.castShadow = shadow; m.receiveShadow = true; P.length = N.length = C.length = U.length = 0; return m;
    },
  };
  return api;
}

export function makeKit({ THREE, scene, place }) {
  const made = [], people = new Set(), visit = new AbortController();
  const K = {
    THREE, scene, place, G, xz, signal: visit.signal, shapes: () => shapes(THREE), keepDoing,
    L: (s, slots) => { let t = globalThis.__i18n?.tr?.(s) ?? s; for (const k in slots || {}) t = t.replaceAll('{' + k + '}', slots[k]); return t; },
    // Holding a direction several seconds after launch is no longer a
    // button press. Let an activity identify its next input or result.
    say: (s, slots, reply) => !visit.signal.aborted && G().toast?.(K.L(s, slots), reply === 'read' ? reply : reply === true),
    /** adds to the world and gives it back in clear() */
    show(o) { scene.add(o); made.push(o); return o; },
    drop(o) { o.removeFromParent(); o.traverse?.(q => { q.geometry?.dispose(); for (const m of [q.material].flat()) { m?.map?.dispose(); m?.dispose?.(); } }); const i = made.indexOf(o); if (i >= 0) made.splice(i, 1); },
    /** height of the ground or paving to stand on */
    ground: (x, z, y) => G().surfaceAt(x, z, (y ?? G().heightAt(x, z)) + .6, 1.2),
    hour: () => G().clockH?.() ?? 12,
    kst: () => new Date(gameNow() + 9 * 36e5),
    onFoot: () => { const { st, traffic, interact } = G(); return st.mode === 'walk' && !st.metro && !st.seat && !st.home?.active && !traffic?.riding && !interact?.inside; },
    /** False means nothing taken. An optional decline handler gets
     * the shortfall, or null if payment itself was unavailable. */
    async pay(won, valid, decline, issue, pass) {
      if (visit.signal.aborted) return false;
      const current = visitor(K);
      const q = await G().ensureQuests?.().catch(() => null);
      if (!current()) return false;
      if (pass && q?.payPass) {
        let started = false;
        const settle = () => {
          started = true;
          if (!current()) return false;
          const result = q.payPass(won, pass, valid);
          if (result !== true) { decline?.(result); return false; }
          pass.bindWallet(q);
          issue?.();
          return true;
        };
        try { return await withPassLock(settle); }
        catch (error) {
          // A private context may expose locks but deny the request.
          // Do not retry a checkout that has already started.
          if (started) throw error;
          decline?.(null);
          return false;
        }
      }
      const balance = q?.addWon && q.stats?.()?.won;
      if (Number.isFinite(balance) && Number.isFinite(won) && won >= 0) {
        if (balance < won) { decline?.(won - balance); return false; }
        // A boarding check can park a rental. Only run it for a payable fare.
        if (valid && !valid()) return false;
        // Do not yield to a save or citizen switch between debit and delivery.
        if (q.addWon(-won, { requireSave: won > 0 }) !== false) { issue?.(); return true; }
      }
      decline?.(null);
      return false;
    },
    // Fun belongs to the current player, even on a practice run or a repeat with no XP.
    fun() { if (!visit.signal.aborted) G()?.life?.act?.('fun'); },
    async reward(xp, won = 0) {
      const current = visitor(K);
      if (!current()) return;
      const owns = samePlayer(K), q = await G().ensureQuests?.().catch(() => null);
      if (!owns() || !q?.addXp || q.addXp(xp, won) === false) return;
      if (current()) globalThis.__koopSfx?.cue?.('reward', .4);
    },
    /** progress of the current body, kept in the god save under `visit`. Change it, then call K.save() */
    get kept() { const s = (globalThis.__god ||= { s: {}, sv() {} }).s; s.visit ||= {}; return s.visit[place.id] ||= {}; },
    save: () => globalThis.__god?.sv?.(),
    /** A person who stands or walks here: outfit as gear.outfit of people/wardrobe.js, or plain clothes. Returns A: { o: Group, d, step(dt, speed), leave() } */
    async person({ id, age = 30, body = 'f', outfit = null, x, z, yaw = 0, y }, slot) {
      if (visit.signal.aborted) return null;
      const A = { o: new THREE.Group(), pose: { gesture: 'none', yaw }, npc: { uuid: id, age }, x, z, y: y ?? K.ground(x, z), yaw };
      A.o.name = 'visit-person'; people.add(A);
      // 인물 관리자를 기다리는 동안에도 취소할 수 있게 한다.
      A.leave = () => { people.delete(A); releaseCitizen(A); };
      if (slot) slot.leave = A.leave; // 지역이 열려 있어도 가게만 벗어나면 취소한다.
      await loadPerson(A, look => ({ profile: look.archAvatar({ uuid: id, age }, `kr-${age > 59 ? 'senior' : age > 29 ? 'office' : 'youth'}-${body}`, {}), opts: { id, age, ...(outfit && { gear: { outfit } }) } }), G());
      if (!A.d || !people.has(A)) { A.leave(); return null; }
      A.step = (dt, speed = 0) => { A.o.position.set(A.x, A.y, A.z); A.o.rotation.y = A.yaw; A.pose.yaw = A.yaw; A.d.step(dt, speed, undefined, A.pose); };
      scene.add(A.o); A.step(0); return A;
    },
    clear() {
      visit.abort();
      for (const A of people) A.leave();
      for (const o of [...made]) K.drop(o);
    },
  };
  return K;
}
