// The coach yards of the Seoul Express Bus Terminal: the Gyeongbu and Yeongdong building (bays 1 to 51) and the Honam concourse of
//   Central City (bays 1 to 39). Coaches stand at the bays, back out and pull in; people wait at the gates and board. Two halls to walk
//   into: express-terminal-hall.js. All of it is one multi-draw. Sources and estimates: scripts/express-terminal.md
import { shapes } from './shapes.js';
import { solidsOf } from '../traffic-ext/moving-solids.js';
import { toWorld, toLocal, yardLevel, YARDS, BAYS, MOVING, moves, berth, outline, touch, LEN, REAR, HALF, C, S as SN, RY } from './express-terminal-plan.js';
import { batch, squares } from './express-terminal-batch.js';
import { signs, nightAt, buildYard, farCoach, TOP, KERB_H } from './express-terminal-yard.js';
const { hypot, sin, cos, atan2, min, max, abs, random, PI, floor } = Math;
const wait = ms => new Promise(r => setTimeout(r, ms));
const rnd = (...a) => { let h = 2166136261; for (const v of a) h = Math.imul(h ^ (v * 7919 | 0), 16777619); h ^= h >>> 13; h = Math.imul(h, 0x5bd1e995); return ((h ^ h >>> 15) >>> 0) / 4294967296; };
/** Share of the bays with a coach, by hour (estimate, the same curve as terminal lots in src/traffic) */
const FULL = [.4, .4, .4, .4, .45, .6, .85, .9, .85, .7, .65, .65, .7, .65, .65, .7, .8, .9, .9, .8, .7, .6, .5, .45];
const PAINT = ['#e8eaec', '#eceded', '#dfe3e6', '#e9e2d2', '#c7ccd1', '#d9dde2', '#4a1c24', '#1d2d4a', '#25463a']; // mostly white, as coaches are; no colours of a company
const NEAR = 5, SHARP = 45, OFF = [51, 50, 49, 48, 1, 2]; // coaches drawn with the fine model, within so many metres; bays kept clear for the lane
const DWELL = [60, 130], GAP = [14, 40];

export async function create(K) {
  const { THREE, g } = K, P = g.st.pos, pic = signs(THREE, K.low ? .5 : .7);
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, map: pic.map, emissiveMap: pic.glow, emissive: new THREE.Color('#ffffff'), emissiveIntensity: 0, roughness: .8 });
  const built = YARDS.map(y => buildYard(THREE, y.id, pic.cell)), geos = built.map(b => squares(THREE, b.S.geometry(), 48)), low = farCoach(THREE), hull = shapes(THREE).box(0, .35, 0, 2.5, 3.1, 11.9, '#ffffff').geometry(); // hull: casts a coach's shadow
  let fine = null; for (let i = 0; i < 20 && !fine && !K.closed; i++) { g.scene.traverse(m => { if (m.name === 'traffic-coach-far') fine = m.geometry; }); if (!fine) await wait(250); }
  if (K.closed) { [...geos, low, hull, mat, pic.map, pic.glow].forEach(q => q.dispose()); return {}; }
  if (fine) { const q = new THREE.BufferGeometry(); for (const k of ['position', 'normal', 'color']) q.setAttribute(k, new THREE.BufferAttribute(Float32Array.from({ length: fine.attributes[k].count * 3 }, (_, i) => fine.attributes[k].getComponent(i / 3 | 0, i % 3)), 3)); q.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(fine.attributes.position.count * 2), 2)); const c = q.attributes.color.array; for (let i = 0; i < c.length; i += 3) { if (c[i + 2] < 0) c[i + 2] = c[i]; } /* wheels are marked by a blue below zero for the traffic shader */ q.setIndex(fine.index ? [...fine.index.array] : [...Array(fine.attributes.position.count).keys()]); fine = q; }

  // ---- everything in one draw. Coaches have no picture: one spot of the sheet that is plain white, and faintly lit by the lamps at night
  for (const q of [low, fine]) if (q) { const a = q.attributes.uv.array, [u0, v0, u1, v1] = pic.cell.dim; for (let i = 0; i < a.length; i += 2) { a[i] = (u0 + u1) / 2; a[i + 1] = (v0 + v1) / 2; } }
  const all = [...geos, low, ...(fine ? [fine] : []), hull], LOW = geos.reduce((n, q) => n + q.userData.cells.length, 0), FINE = fine ? LOW + 1 : LOW, HULL_S = FINE + 1, one = new THREE.Matrix4(); let made = LOW;
  const draw = batch(THREE, all, YARDS.reduce((n, y) => n + BAYS[y.id].length, LOW), mat, nightAt, { [FINE]: HULL_S, [LOW]: HULL_S }), { mesh } = draw; mesh.name = 'place-express-terminal'; mesh.castShadow = mesh.receiveShadow = true; mesh.userData.place = K.site.id;
  for (let k = 0; k < LOW; k++) { draw.shape(k, k); draw.set(k, one); draw.show(k, true); } all.forEach(q => q.dispose()); K.add(mesh);

  // ---- what stops a walker
  for (const b of built) K.solid(b.walls);
  const reg = solidsOf(K.coll()), bodies = [], body = parts => { const b = reg.add(parts); bodies.push(b); return b; };
  if (reg) built.forEach((b, k) => { const y = YARDS[k], mu = (y.x0 + y.x1) / 2, mv = (y.z0 + y.z1) / 2, [x, z] = toWorld(mu, mv); reg.move(body(b.floors.map(p => ({ ...p, pts: p.pts.map(([s, a]) => [s + mv, a - mu]), ...(p.rise ? { rise: [p.rise[0] - mu, p.rise[1], p.rise[2] - mu, p.rise[3]] } : {}) }))), x, 0, z, C, -SN); });
  const HULL = [{ low: .2, top: 3.55, pts: [[-HALF, -REAR], [HALF, -REAR], [HALF, LEN - REAR], [-HALF, LEN - REAR]] }];

  // ---- coaches
  const M = new THREE.Matrix4(), up = new THREE.Vector3(0, 1, 0), coaches = [], hourNow = () => floor(((K.hour() % 24) + 24) % 24), awake = () => { const h = K.hour() % 24; return h >= 5.5 || h < .8; };
  const yards = YARDS.map(y => {
    const moving = MOVING[y.id], still = new Set(), list = BAYS[y.id].map(b => { const i = made++, q = { b, y, i, on: false, moving: moving.includes(b.n), p: null, fine: false }; draw.shape(i, LOW); return q; });
    for (const n of moving) { const q = list[n - 1]; q.way = moves(y.id, q.b); const track = [...q.way.inn, ...q.way.out]; for (const c of list) if (c !== q) { const s = berth(c.b), o = outline([s.u, s.v, s.yaw]); if (track.some(t => touch(outline(t, .1), o))) still.add(c.b.n); } }
    for (const q of list) q.free = still.has(q.b.n) || (y.id === 'gyeongbu' && OFF.includes(q.b.n)); coaches.push(...list); return { y, list, moving: moving.map(n => list[n - 1]), run: null, rest: 3 + random() * 8 };
  });
  const paint = q => draw.tint(q.i, PAINT[random() * PAINT.length | 0]);
  function pose(q, u, v, yaw) {
    const [x, z] = toWorld(u, v), h = yaw + RY, nose = u + sin(yaw) * 6, tail = u - sin(yaw) * 2, y0 = yardLevel(q.y, nose), y1 = yardLevel(q.y, tail), a = LEN / 2 - REAR; q.p = [u, v, yaw]; q.x = x + sin(h) * a; q.z = z + cos(h) * a;
    M.makeRotationFromEuler(new THREE.Euler(-atan2(y0 - y1, 8), h, 0, 'YXZ')).setPosition(q.x, yardLevel(q.y, u + sin(yaw) * a) + TOP, q.z); draw.set(q.i, M);
    if (reg) { q.body ||= body(HULL); reg.move(q.body, x, yardLevel(q.y, u), z, sin(h), cos(h)); }
  }
  function show(q, on) { if (q.on === on) return; q.on = on; draw.show(q.i, on); if (!on && q.body) { reg.remove(q.body); bodies.splice(bodies.indexOf(q.body), 1); q.body = null; } }
  const park = q => { const s = berth(q.b); pose(q, s.u, s.v, s.yaw); show(q, true); };
  function fill(h, all) { for (const q of coaches) { if (q.moving || q.free) continue; const on = rnd(q.b.n, q.y.id === 'honam' ? 7 : 3, h >> 1) < FULL[h]; if (on === q.on) continue; const s = berth(q.b), [x, z] = toWorld(s.u, s.v); if (!all && hypot(x - P.x, z - P.z) < 130) continue; if (on) { paint(q); park(q); } else show(q, false); } }
  for (const q of coaches) paint(q); for (const Y of yards) for (const q of Y.moving) { if (awake() && random() < .75) { park(q); q.t = random() * DWELL[1]; q.wait = DWELL[0] + random() * (DWELL[1] - DWELL[0]); } else { q.t = 0; q.wait = GAP[0] + random() * GAP[1]; } }
  let hour = hourNow(); fill(hour, true);

  const sees = (x, z) => { const c = g.camera, d = new THREE.Vector3(); c.getWorldDirection(d); const dx = x - c.position.x, dz = z - c.position.z, l = hypot(dx, dz); return l < 260 && (dx * d.x + dz * d.z) / l > .55; };
  function drive(Y, dt) {
    const r = Y.run; if (!r) {
      if ((Y.rest -= dt) > 0) return; const ready = Y.moving.filter(q => q.t > q.wait && (q.on || awake())).sort((a, b) => b.t - a.t)[0]; if (!ready) return;
      const q = ready, way = q.on ? q.way.out : q.way.inn, [x, z] = toWorld(way[0][0], way[0][1]); if (!q.on && (q.t += 0) < q.wait + 90 && sees(x, z)) return; // it comes round the corner while nobody looks
      if (q.on && q.boarding) return; Y.run = { q, way, k: 0, v: 0, out: q.on }; if (!q.on) paint(q); return;
    }
    const { q, way } = r, n = way.length - 1, i = min(n, floor(r.k)), back = way[i][3]; let left = 0; for (let j = i; j < n && way[j][3] === back && left < 24; j++) left += .5; if (r.out && !back) left = 24;
    const bend = abs(way[min(n, i + 4)][2] - way[i][2]); let goal = min(back ? 1.5 : bend > .12 ? 3.2 : 6.5, .35 + left * .42);
    { const [u, v] = toLocal(P.x, P.z), [cu, cv, yaw] = way[i], f = (u - cu) * sin(yaw) + (v - cv) * cos(yaw), s = abs((u - cu) * cos(yaw) - (v - cv) * sin(yaw)); if (s < HALF + 1.1 && (back ? f < 2 && f > -REAR - 6 : f > 2 && f < LEN - REAR + 8) && g.st.mode === 'walk') goal = 0; }
    r.v += max(-6 * dt, min(1.1 * dt, goal - r.v)); if (goal === 0 && r.v < .05) r.v = 0;
    const a = way[i], b = way[min(n, i + 1)], L = max(.05, hypot(a[0] - b[0], a[1] - b[1])); r.k += r.v * dt / L;
    if (r.k >= n) { Y.run = null; Y.rest = 5 + random() * 10; q.t = 0; if (r.out) { show(q, false); q.wait = GAP[0] + random() * (GAP[1] - GAP[0]); } else { q.wait = DWELL[0] + random() * (DWELL[1] - DWELL[0]); park(q); } return; }
    const t = r.k - floor(r.k), c = way[floor(r.k)], e = way[min(n, floor(r.k) + 1)]; pose(q, c[0] + (e[0] - c[0]) * t, c[1] + (e[1] - c[1]) * t, c[2] + atan2(sin(e[2] - c[2]), cos(e[2] - c[2])) * t); show(q, true);
  }
  let lod = 0;
  function sharpen() { const cam = g.camera, e = cam.matrixWorld.elements, ahead = (q, d) => (q.x - cam.position.x) * -e[8] + (q.z - cam.position.z) * -e[10] > (d < 11 ? -9 : 0); /* not behind the camera */ const near = coaches.filter(q => q.on).map(q => { const d = hypot(q.x - P.x, q.z - P.z); return [d + (ahead(q, d) ? 0 : 1e3), q]; }).sort((a, b) => a[0] - b[0]); near.forEach(([d, q], i) => { const f = i < (K.low ? 2 : NEAR) && d < SHARP; if (f !== q.fine) { q.fine = f; draw.shape(q.i, f ? FINE : LOW); } }); }

  // ---- people at the gates where coaches leave: they wait, walk to the door and are gone with the coach
  const folk = [], place = (q, u, v, face) => { [q.x, q.z] = toWorld(u, v); q.u = u; q.v = v; q.y = yardLevel(q.bay.y, u) + (inYard(q) ? TOP : KERB_H); q.yaw = q.face = face + RY; };
  const inYard = q => { const d = berth(q.bay.b).d; return (q.u - q.bay.b.u) * d[0] + (q.v - q.bay.b.v) * d[1] < 0; };
  const local = (b, f, r) => { const d = berth(b).d, right = [-d[1], d[0]]; return [b.u + d[0] * f + right[0] * r, b.v + d[1] * f + right[1] * r]; }; // f: beyond the platform edge, r: to the right of the coach
  for (const Y of yards) for (const bay of Y.moving) for (let i = 0; i < (K.low ? 2 : 4); i++) { const s = K.site.id + Y.y.id + bay.b.n + '-' + i, q = { id: s, uid: s, bay, i, mode: 'stand', p: random(), smile: .1, gest: 'none', h: 0, age: 19 + (rnd(bay.b.n, i) * 52 | 0), sex: rnd(i, bay.b.n) < .5 ? '남자' : '여자', state: 'wait' }; home(q); folk.push(q); }
  function home(q) { place(q, ...local(q.bay.b, 2.1 + q.i * .85, 1.5), berth(q.bay.b).yaw + PI); q.state = 'wait'; q.mode = 'stand'; }
  function walk(q, to, dt) { const du = to[0] - q.u, dv = to[1] - q.v, d = hypot(du, dv), s = 1.15 * dt; if (d <= s) { place(q, to[0], to[1], q.yaw - RY); return true; } q.mode = 'walk'; place(q, q.u + du / d * s, q.v + dv / d * s, atan2(du, dv)); return false; }
  function people(dt) {
    for (const Y of yards) for (const c of Y.moving) {
      const mine = folk.filter(q => q.bay === c), stands = c.on && Y.run?.q !== c, go = stands && c.t > c.wait - 34; c.boarding = false;
      for (const q of mine) {
        if (q.state === 'wait' && go && c.t > c.wait - 34 + q.i * 4) { q.state = 'go'; q.leg = 0; q.hidden = false; }
        if (q.state === 'go') { c.boarding = true; if (walk(q, local(c.b, [.7, -1.9][q.leg], 1.75), dt)) { if (++q.leg > 1) { q.state = 'gone'; q.back = 12 + q.i * 7 + random() * 6; } } }
        else if (q.state === 'gone') { if (c.on && !Y.run && c.t < c.wait) q.back = max(q.back, 0); if (!(c.on && c.t > c.wait - 40)) q.back -= dt; if (q.back <= 0) { q.state = 'come'; place(q, ...local(c.b, 9.4, 1.5), 0); } }
        else if (q.state === 'come' && walk(q, local(c.b, 2.1 + q.i * .85, 1.5), dt)) home(q);
      }
    }
  }
  let mine = false; const seen = []; const leave = () => { const c = K.coll(); if (c?.outdoorVisitors === seen) delete c.outdoorVisitors; mine = false; };

  // ---- doors
  let hall = null, busy = false;
  const enter = (id, door) => async () => { if (busy) return; busy = true; try { const m = await import('./express-terminal-hall.js'); hall = await m.enter(K, id, door, api); } finally { busy = false; } };
  const door = (id, k, u, v, label, icon = '🚪') => { const [x, z] = toWorld(u, v); return { x, z, r: 2.6, icon, label, id, k, ok: () => K.onFoot() && !busy, run: enter(id, k) }; }, doors = [];
  for (const y of YARDS) for (const b of BAYS[y.id]) if (b.to !== 'north') doors.push(door(y.id, b.n, y.id === 'honam' ? -119 : 88.7, b.v, y.id === 'honam' ? '호남선 대합실로 들어가기' : '경부 영동선 대합실로 들어가기'));
  doors.push(door('gyeongbu', 'street', 36.8, 24.5, '고속버스터미널로 들어가기'), door('honam', 'street', -107, -79.6, '센트럴시티터미널로 들어가기'));

  let slow = 0;
  const api = {
    yards, pic, coaches, folk, doors, mesh, triangles: built.map(b => b.S.triangles), get hall() { return hall; },
    /** what stands on the boards of a hall: seconds until the coach of a bay leaves */
    leaves: (id, n) => { const q = yards.find(Y => Y.y.id === id)?.moving.find(c => c.b.n === n); return q?.on ? max(0, q.wait - q.t) : null; },
    near(x, z, out) { if (g.st.home?.active) return; let best = null, m = 9; for (const q of doors) { const d = hypot(q.x - x, q.z - z); if (d < m) { m = d; best = q; } } if (best) K.prompt(out, best); },
    tick(dt) {
      if (g.st.home?.active) { if (mine) leave(); }
      mat.emissiveIntensity = K.dark() * 1.15;
      for (const Y of yards) { for (const q of Y.moving) if (Y.run?.q !== q) q.t += dt; drive(Y, dt); }
      people(dt);
      if ((slow -= dt) < 0) { slow = .5; const h = hourNow(); if (h !== hour) { hour = h; fill(h, false); } sharpen(); seen.length = 0; for (const q of folk) if (q.state !== 'gone' && hypot(q.x - P.x, q.z - P.z) < 90) seen.push(q); }
      const c = K.coll(), want = seen.length && !g.st.home?.active; if (want && !mine && c && !c.outdoorVisitors) { c.outdoorVisitors = seen; mine = true; } else if (!want && mine) leave();
    },
    // 기본 텍스처는 K가 정리한다. 같은 그림을 복제한 발광 텍스처도 해제한다.
    dispose() { leave(); hall?.exit?.(true, true); pic.glow.dispose(); if (reg) for (const b of bodies.splice(0)) reg.remove(b); },
  };
  return api;
}
