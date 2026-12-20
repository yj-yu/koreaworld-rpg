// Seoul Plaza winter skating rink (서울광장 스케이트장): every winter the lawn of Seoul Plaza is covered by a public rink.
//   When: the 'plaza-rink' window in public/data/news/events.json (19 December to 8 February, the 2025 to 2026 season from the city
//   press release; the city announces the dates each year, so other years are an estimate). Open Sunday to Friday 10:00 to 21:30,
//   Saturday 10:00 to 23:00 (same release; public holidays keep Saturday hours: lib/kr-holidays.js holidayOf). ?rink=1 forces it on, ?rink=0 off.
//   Where: on the lawn (Overture park polygon, x -35 to 33, z 56 to 139). The release only says "a yellow diamond ring around the plaza
//   with two rinks and a rest area inside, facilities along the edge". Rink sizes (18 x 32 m and 10 x 12 m, one behind the other between the two pine groups), the level decks, the
//   portal spacing, cabin count and the number of skaters are estimates, not a survey.
//   The lawn slopes about 2.5 m across (game terrain), so each rink stands on its own level deck with a skirt, as temporary rinks do.
//   Drawing: 1 instanced box mesh (+1 draw call), 1 unlit mesh for lamps and the lit ice (dark hours while open), and skaters drawn
//   with the far crowd's own geometry and material (one draw call per body type, at most 4, 2 on the phone low tier), only within
//   NEAR m and inside the view. Simplification: the phone low tier has no far crowd yet (npc.js ambFrame, draw call budget), so the
//   rink stands without skaters there, like the streets around it. Decks and cabins are solid (streamer collider extra list); the rink is ticketed, so the player
//   stays outside the boards. Out of the main bundle (public/props-ext, loaded by sign-extras.js).
import { kstMD, inWindow } from './winter-festa.js';
import { holidayOf } from '../lib/kr-holidays.js';
import { styPose, STY } from '../npc/walk-style.js';

export const SPOT = { x: -1, z: 97.5, near: 600 };
export const SEASON = ['1219', '0208'];
export const MAIN = { x: -1, z: 92, hx: 9, hz: 16, n: 30 }, KIDS = { x: -1, z: 120, hx: 5, hz: 6, n: 8 };
export const WALK = 1.6, BOARD = 1.1, RING = { hx: 33, hz: 39.5, step: 4, post: 3.2 };
const lin = c => c.map(v => v ** 2.2);
const ICE = lin([.84, .9, .95]), WHITE = lin([.9, .9, .88]), YEL = lin([.96, .78, .12]), MAT = lin([.2, .22, .26]), CABIN = lin([.86, .86, .84]), DARK = lin([.16, .17, .19]);
const LAMP = lin([1, .86, .55]), ICELIT = [.5, .56, .62];

/** Open now? h = hour of day 0..24, dow = 0 Sunday .. 6 Saturday (KST), hol = a public holiday (Christmas, New Year's Day, Seollal: Saturday hours) */
export const openAt = (h, dow, hol = false) => h >= 10 && h < (dow === 6 || hol ? 23 : 21.5);
const forced = () => { try { const v = new URLSearchParams(globalThis.location?.search || '').get('rink'); return v == null ? null : v !== '0'; } catch { return null; } };
const hash = (a, b) => { let h = (Math.imul(a | 0, 374761393) + Math.imul(b | 0, 668265263)) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };

/** Layout only (no THREE): boxes [x, y0, z, yaw, sx, sy, sz, rgb], bulbs [x, y, z, sx, sy, sz, rgb, yaw], colliders, rinks [{x, z, hx, hz, y}] */
export function layout(ground) {
  const boxes = [], bulbs = [], colls = [], rinks = [];
  for (const R of [MAIN, KIDS]) {
    const dx = R.hx + WALK, dz = R.hz + WALK;
    const ys = [[-dx, -dz], [dx, -dz], [-dx, dz], [dx, dz], [0, 0]].map(([a, b]) => ground(R.x + a, R.z + b));
    if (ys.some(v => !Number.isFinite(v))) continue;
    const top = Math.max(...ys) + .12, low = Math.min(...ys) - .1, ice = top + .03;
    // level deck with its skirt, rubber mat walkway, the ice sheet
    boxes.push([R.x, low, R.z, 0, dx * 2, top - low, dz * 2, MAT]);
    for (const s of [-1, 1]) {
      boxes.push([R.x + s * (dx + .03), low, R.z, 0, .06, top - low + .02, dz * 2 + .12, WHITE]);
      boxes.push([R.x, low, R.z + s * (dz + .03), 0, dx * 2 + .12, top - low + .02, .06, WHITE]);
    }
    boxes.push([R.x, top, R.z, 0, R.hx * 2, .03, R.hz * 2, ICE]);
    // boards around the ice: white panels with a yellow cap, a gate gap on the east side (the high side, where the deck meets the ground)
    const gate = 2.4;
    for (const s of [-1, 1]) {
      boxes.push([R.x, top, R.z + s * (R.hz + .05), 0, R.hx * 2 + .2, BOARD, .1, WHITE]);
      boxes.push([R.x, top + BOARD, R.z + s * (R.hz + .05), 0, R.hx * 2 + .2, .06, .14, YEL]);
    }
    boxes.push([R.x - R.hx - .05, top, R.z, 0, .1, BOARD, R.hz * 2, WHITE], [R.x - R.hx - .05, top + BOARD, R.z, 0, .14, .06, R.hz * 2, YEL]);
    for (const s of [-1, 1]) {
      const len = R.hz - gate / 2, zc = R.z + s * (gate / 2 + len / 2);
      boxes.push([R.x + R.hx + .05, top, zc, 0, .1, BOARD, len, WHITE], [R.x + R.hx + .05, top + BOARD, zc, 0, .14, .06, len, YEL]);
    }
    // handrail on the outer edge of the walkway and steps down to the lawn at the gate
    for (const s of [-1, 1]) boxes.push([R.x, top + 1, R.z + s * (dz - .05), 0, dx * 2, .05, .05, DARK]);
    boxes.push([R.x - dx + .05, top + 1, R.z, 0, .05, .05, dz * 2, DARK]);
    const gy = ground(R.x + dx + .9, R.z);
    if (Number.isFinite(gy)) for (let i = 0, n = Math.max(1, Math.ceil((top - gy) / .17)); i < n; i++) boxes.push([R.x + dx + .15 + i * .3, gy - .05, R.z, 0, .3, (top - gy) * (1 - i / n) + .05, gate + .6, MAT]);
    // floodlight masts at the four deck corners, and the lit ice (shown with the lamps)
    for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
      boxes.push([R.x + a * (dx - .2), top, R.z + b * (dz - .2), 0, .12, 6.5, .12, DARK]);
      bulbs.push([R.x + a * (dx - .5), top + 6.4, R.z + b * (dz - .5), .5, .16, .5, LAMP]);
    }
    bulbs.push([R.x, ice + .012, R.z, R.hx * 2, .004, R.hz * 2, ICELIT]);
    colls.push(box(R.x, R.z, dx + .06, dz + .06, top + BOARD));
    rinks.push({ x: R.x, z: R.z, hx: R.hx, hz: R.hz, y: ice, n: R.n });
  }
  // the yellow diamond ring: portal frames along the four edges of a rhombus around the lawn, open at the four corners
  const C = [[SPOT.x, SPOT.z - RING.hz], [SPOT.x + RING.hx, SPOT.z], [SPOT.x, SPOT.z + RING.hz], [SPOT.x - RING.hx, SPOT.z]];
  let cab = 0;
  for (let e = 0; e < 4; e++) {
    const [ax, az] = C[e], [bx, bz] = C[(e + 1) % 4], L = Math.hypot(bx - ax, bz - az), ux = (bx - ax) / L, uz = (bz - az) / L, yaw = Math.atan2(-uz, ux);
    const n = Math.floor((L - 10) / RING.step);
    let prev = null;
    for (let i = 0; i <= n; i++) {
      const s = 5 + i * RING.step, x = ax + ux * s, z = az + uz * s, y = ground(x, z);
      if (!Number.isFinite(y)) { prev = null; continue; }
      boxes.push([x, y, z, yaw, .14, RING.post, .14, YEL]);
      if (prev) {
        const mx = (x + prev[0]) / 2, mz = (z + prev[1]) / 2, my = Math.max(y, prev[2]) + RING.post;
        boxes.push([mx, my, mz, yaw, RING.step + .14, .14, .14, YEL]);
        for (let k = 0; k < 6; k++) { const t = (k + .5) / 6; bulbs.push([prev[0] + (x - prev[0]) * t, my - .08, prev[1] + (z - prev[1]) * t, .07, .07, .07, LAMP]); }
      }
      prev = [x, z, y];
    }
    // cabins under the ring (ticket and rental, lockers, snack bar, rest room, toilets, first aid: the release lists them, places estimated)
    for (const f of [.3, .5, .7]) {
      const s = L * f, mx = ax + ux * s, mz = az + uz * s, inx = SPOT.x - mx, inz = SPOT.z - mz, il = Math.hypot(inx, inz) || 1, x = mx - inx / il * 2.6, z = mz - inz / il * 2.6; // just outside the ring, facing in
      const hw = 3, hd = 1.3, cs = Math.cos(yaw), sn = Math.sin(yaw);
      const ys = [[-hw, -hd], [hw, -hd], [-hw, hd], [hw, hd]].map(([a, b]) => ground(x + a * cs + b * sn, z - a * sn + b * cs));
      if (ys.some(v => !Number.isFinite(v)) || Math.max(...ys) - Math.min(...ys) > .45) continue;
      const y0 = Math.min(...ys);
      const p = [[-hw, -hd], [hw, -hd], [hw, hd], [-hw, hd]].flatMap(([a, b]) => [x + a * cs + b * sn, z - a * sn + b * cs]), cc = poly(p, y0 + 2.7);
      if (colls.some(d => cc.x1 > d.x0 - .8 && cc.x0 < d.x1 + .8 && cc.z1 > d.z0 - .8 && cc.z0 < d.z1 + .8)) continue;
      boxes.push([x, y0, z, yaw, hw * 2, 2.6, hd * 2, CABIN], [x, y0 + 2.6, z, yaw, hw * 2 + .3, .12, hd * 2 + .3, YEL], [x, y0 + .9, z, yaw, hw * 2 - .8, 1.1, hd * 2 + .04, DARK]);
      bulbs.push([x, y0 + 1.45, z, hw * 2 - 1, .9, hd * 2 + .06, [.55, .45, .3], yaw]);
      colls.push(cc); cab++;
    }
  }
  return { boxes, bulbs, colls, rinks, cabins: cab };
}
function poly(p, top) {
  const xs = [p[0], p[2], p[4], p[6]], zs = [p[1], p[3], p[5], p[7]];
  return { pts: new Float32Array(p), x0: Math.min(...xs), z0: Math.min(...zs), x1: Math.max(...xs), z1: Math.max(...zs), top, rink: 1 };
}
const box = (cx, cz, hx, hz, top) => poly([cx - hx, cz - hz, cx + hx, cz - hz, cx + hx, cz + hz, cx - hx, cz + hz], top);

/** One skater's place at time t (s) on a rink: an anticlockwise loop (seen from above) on a lane of the rounded sheet.
 *  Returns [x, z, heading (rad, three.js yaw), stride phase]. Speeds, lanes and the slow share are estimates. */
export function skaterAt(R, i, t) {
  const r = hash(i, 11), slow = hash(i, 5) < .22, lane = slow ? .84 + .07 * hash(i, 7) : .3 + .5 * hash(i, 7);
  const v = slow ? .5 + .5 * r : 1.6 + 2 * r, a = R.hx * lane, b = R.hz * lane;
  // mean circumference of the lane ellipse (Ramanujan), constant angular rate is close enough for a 1:2 sheet
  const P = Math.PI * (3 * (a + b) - Math.sqrt((3 * a + b) * (a + 3 * b)));
  const th = hash(i, 3) * 6.2832 - t * v / P * 6.2832, wob = Math.min(.25, a * .03) * Math.sin(t * .7 + i);
  const x = R.x + (a + wob) * Math.cos(th), z = R.z + (b + wob) * Math.sin(th);
  const tx = a * Math.sin(th), tz = -b * Math.cos(th);
  return [x, z, Math.atan2(tx, tz), t * (slow ? .7 : .42 + .07 * v) + r];
}

export function createPlazaRink({ THREE: T0 }, scene, heightAt) {
  let D = null, built = null, dead = 0, lit = -1, timer = 0, raf = 0, checkAt = 0, skAt = 0;
  const G = () => globalThis.__game;
  const ground = (x, z) => { const s = G()?.surfaceAt; const v = s ? s(x, z, heightAt(x, z) + 1.5) : heightAt(x, z); return Number.isFinite(v) ? v : heightAt(x, z); };
  fetch(new URL('../data/news/events.json', import.meta.url)).then(r => r.json()).then(j => { D = (j?.fest || []).find(f => f.id === 'plaza-rink') || null; }, () => {});
  const now = () => G()?.news?.now?.() ?? Date.now();
  const on = () => { const f = forced(); return f != null ? f : inWindow(kstMD(now()), D?.d || SEASON); };
  const open = () => { const g = G(), h = ((g?.hour ?? 12) % 24 + 24) % 24, dow = g?.weekday ?? new Date(now() + 9 * 36e5).getUTCDay(); return openAt(h, dow, !!holidayOf(now())); };
  const glow = () => G()?.streamer?.mats?.shop?.emissiveIntensity ?? 0;
  const coll = () => G()?.streamer?.collider;
  function dropSkaters() {
    if (!built?.sk) return;
    for (const s of built.sk) { s.m.removeFromParent(); s.m.geometry.dispose(); s.m.dispose?.(); }
    built.sk = null;
  }
  function clear() {
    if (!built) return;
    dropSkaters();
    for (const m of built.meshes) { m.removeFromParent(); m.geometry.dispose(); m.material.dispose(); }
    const ex = coll()?.extra; if (ex) for (const c of built.colls) { const i = ex.indexOf(c); if (i >= 0) ex.splice(i, 1); }
    built = null; lit = -1;
  }
  function build() {
    const THREE = G()?.THREE || T0;
    const L = layout(ground);
    if (!L.rinks.length) return;
    const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), V = new THREE.Vector3(), S = new THREE.Vector3(), C = new THREE.Color();
    const bm = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1).translate(0, .5, 0), new THREE.MeshLambertMaterial({ color: 0xffffff }), L.boxes.length);
    L.boxes.forEach(([x, y, z, yaw, sx, sy, sz, rgb], i) => { bm.setMatrixAt(i, M4.compose(V.set(x, y, z), Q.setFromEuler(E.set(0, yaw, 0)), S.set(sx, sy, sz))); bm.setColorAt(i, C.setRGB(...rgb)); });
    const lm = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial({ color: 0xffffff }), L.bulbs.length);
    L.bulbs.forEach(([x, y, z, sx, sy, sz, rgb, yaw = 0], i) => { lm.setMatrixAt(i, M4.compose(V.set(x, y, z), Q.setFromEuler(E.set(0, yaw, 0)), S.set(sx, sy, sz))); lm.setColorAt(i, C.setRGB(...rgb)); });
    bm.name = 'plaza-rink'; lm.name = 'plaza-rink-lights';
    bm.castShadow = bm.receiveShadow = true; lm.visible = false;
    for (const m of [bm, lm]) { m.computeBoundingSphere(); scene.add(m); }
    if (L.colls.length) coll()?.addExtra(L.colls);
    const probes = L.rinks.map(r => [r.x + r.hx + WALK, r.z, ground(r.x + r.hx + WALK, r.z)]);
    built = { meshes: [bm, lm], colls: L.colls, lm, rinks: L.rinks, cabins: L.cabins, probes, sk: null, THREE };
  }
  // skaters: the far crowd's body meshes (same geometry and material, so the same clothes, seasons and shadows), moved here on loops
  function makeSkaters() {
    const THREE = built.THREE, src = [];
    scene.traverse(o => { if (o.isInstancedMesh && o.name === 'ambient-crowd' && o.count > 0 && o.geometry.attributes.aLk && o.instanceColor) src.push(o); });
    if (!src.length) return;
    const low = G()?.mobile?.lowSpecActive, pick = src.sort((a, b) => b.count - a.count).slice(0, low ? 2 : 4);
    const total = built.rinks.reduce((n, r) => n + r.n, 0) * (low ? .5 : 1) | 0, per = Math.ceil(total / pick.length);
    const sk = [];
    let id = 0;
    for (const o of pick) {
      const g0 = o.geometry, g = new THREE.BufferGeometry();
      for (const n in g0.attributes) if (!g0.attributes[n].isInstancedBufferAttribute) g.setAttribute(n, g0.attributes[n]);
      g.setIndex(g0.index); g.setDrawRange(g0.drawRange.start, g0.drawRange.count);
      const m = new THREE.InstancedMesh(g, o.material, per), IA = m.instanceMatrix.constructor;
      const an = new IA(new Float32Array(per * 3), 3), fa = new IA(new Float32Array(per * 4), 4), am = new IA(new Float32Array(per).fill(1), 1), la = new IA(new Float32Array(per * 3), 3);
      an.setUsage(THREE.DynamicDrawUsage);
      g.setAttribute('aAnim', an); g.setAttribute('aFade', fa); g.setAttribute('aAmb', am); g.setAttribute('aLk', la);
      // looks: the clothes of people walking nearby right now (their skin, hair, trousers and top colour)
      const kind = g0.attributes.aAnim.array[2], sl = g0.attributes.aLk.array, sc = o.instanceColor.array, col = new THREE.Color(), who = [];
      for (let i = 0; i < per; i++) {
        const j = (hash(id + i, 17) * o.count) | 0;
        la.array.set([sl[j * 3], sl[j * 3 + 1], sl[j * 3 + 2]], i * 3); m.setColorAt(i, col.setRGB(sc[j * 3], sc[j * 3 + 1], sc[j * 3 + 2]));
        an.array[i * 3 + 2] = kind;
        const h = hash(id + i, 23), sty = h < .2 ? STY.behind : h < .4 ? STY.pocket : STY.plain;
        an.array[i * 3 + 1] = 1 + .38 * styPose(0, sty, sty, 0);
        who.push(id + i);
      }
      id += per;
      Object.assign(m, { name: 'plaza-rink-skaters', castShadow: true, receiveShadow: true, frustumCulled: true, customDepthMaterial: o.customDepthMaterial });
      m.boundingSphere = new THREE.Sphere(new THREE.Vector3(SPOT.x, built.rinks[0].y + 1, SPOT.z), 34);
      scene.add(m); sk.push({ m, an, who });
    }
    built.sk = sk; built.M4 = new THREE.Matrix4(); built.Q = new THREE.Quaternion(); built.V = new THREE.Vector3(); built.S = new THREE.Vector3(1, 1, 1); built.UP = new THREE.Vector3(0, 1, 0);
  }
  function frame() {
    raf = 0;
    if (dead || !built?.sk) return;
    const t = (G()?.clock?.elapsedTime ?? performance.now() / 1000), { M4, Q, V, S, UP, rinks } = built, nMain = rinks[0].n, all = nMain + (rinks[1]?.n || 0);
    for (const s of built.sk) {
      s.who.forEach((id, i) => {
        const k = id % all, R = k < nMain || !rinks[1] ? rinks[0] : rinks[1], [x, z, yaw, ph] = skaterAt(R, id, t);
        s.m.setMatrixAt(i, M4.compose(V.set(x, R.y, z), Q.setFromAxisAngle(UP, yaw), S));
        s.an.array[i * 3] = ph - Math.floor(ph);
      });
      s.m.instanceMatrix.needsUpdate = true; s.an.needsUpdate = true;
    }
    raf = requestAnimationFrame(frame);
  }
  const api = {
    get built() { return built; },
    update(px, pz) {
      if (dead) return;
      const t = performance.now(), near = Math.hypot(px - SPOT.x, pz - SPOT.z) < SPOT.near;
      if (t >= checkAt) {
        checkAt = t + 5000;
        const want = near && on();
        if (want && built && built.probes.some(([x, z, y]) => Math.abs(ground(x, z) - y) > .3)) clear(); // the plaza model or near terrain arrived after the build
        if (want && !built) { try { build(); } catch (e) { checkAt = t + 60000; console.warn('[plaza-rink] build failed', e?.message || e); } } else if (!want && built) clear();
      }
      if (!built) return;
      const op = open(), l = op && glow() > .3 ? 1 : 0;
      if (l !== lit) { built.lm.visible = !!l; lit = l; }
      if (op && !built.sk && t >= skAt) { skAt = t + 5000; try { makeSkaters(); } catch (e) { skAt = t + 60000; console.warn('[plaza-rink] skaters failed', e?.message || e); } }
      else if (!op && built.sk) dropSkaters();
      if (built.sk && !raf) raf = requestAnimationFrame(frame);
      scene.userData.plazaRink = { open: op, lit: !!l, skaters: built.sk ? built.sk.reduce((n, s) => n + s.who.length, 0) : 0, cabins: built.cabins };
    },
    dispose() { dead = 1; clearInterval(timer); cancelAnimationFrame(raf); clear(); },
  };
  timer = setInterval(() => { const p = G()?.st?.pos; if (p) api.update(p.x, p.z); }, 500);
  return api;
}
