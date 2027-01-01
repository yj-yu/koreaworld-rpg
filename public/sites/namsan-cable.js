// Namsan cable car (Hoehyeon-dong to Yejang-dong): two cabins that pull each other on a clock shared by everyone, and the ride in them.
// The course and stations follow OpenStreetMap way 61855801. The game's own terrain is steeper than the real hill here, so it climbs about 160 m instead of 138.
import { solidsOf } from '../traffic-ext/moving-solids.js';
import { HALL, sheet, cabin, still } from './namsan-cable-build.js';
import { RIDE, HANG, GAP, FARE, isOpen, progress, clock, parked, track, sway, left, visible, bearing, minutes } from './namsan-cable-rules.js';
const { hypot, atan2, sin, cos, min, max, PI, abs } = Math;

const A = [533.5, 1099.5], B = [819.9, 1567.4], LEN = hypot(B[0] - A[0], B[1] - A[1]), U = [(B[0] - A[0]) / LEN, (B[1] - A[1]) / LEN], YAW = atan2(U[0], U[1]);
const w = (s, l) => [A[0] + U[0] * s + U[1] * l, A[1] + U[1] * s - U[0] * l]; // s metres uphill, l metres to the left
const { W, dock, edge, tip } = HALL, TITLE = '남산케이블카';

export async function create(kit) {
  const { THREE: T, st, g } = kit, G = () => globalThis.__game, pause = () => new Promise(r => requestAnimationFrame(r)), H = kit.ground;
  // both halls as seen from the line: at(t, l) counts from the back wall
  const low = { id: 'low', low: true, dir: 1, side: 1, gap: [.6, 2.9], at: (t, l) => w(5 + t, l) }, up = { id: 'up', dir: -1, side: -1, gap: [3.7, 6.3], at: (t, l) => w(536.6 - t, l) };
  const high = (o, a, b) => { let y = -Infinity; for (let t = a; t <= b; t += 1.5) for (const l of [-W, -W / 2, 0, W / 2, W]) y = max(y, H(...o.at(t, l))); return y; };
  low.g = max(H(...low.at(9.5, 0)), H(...low.at(9.5, 4))); low.y = high(low, 3, 15) + 4.9; up.y = high(up, 0, 9) + 1.1; // over the shrubs of the slope
 
  { const run = 11.4; low.stair = { a: [2.9, W + 1.05], b: [2.9 + run, W + 1.05], c: [0, .95], d: [1.75, W + 1.05, 2.3, 2.1] }; low.foot = H(...low.at(2.9 + run + .3, W + 1.05)) + .02; }
  { let run = 3; for (let i = 0; i < 4; i++) { up.foot = H(...up.at(5, -W - .1 - run - .2)) + .02; run = min(4.6, max(1.2, (up.y - up.foot) * 1.9)); } up.stair = { a: [5, -W + .1], b: [5, -W - .1 - run], c: [1.2, 0], d: null }; }
  const S0 = 5 + dock, S1 = 536.6 - dock, ridge = (a, b) => { let y = -Infinity; for (let s = a; s <= b; s += 4) y = max(y, H(...w(s, 0))); return y; };
  const P1 = [hypot(680.8 - A[0], 1329.8 - A[1]), ridge(262, 314) + 18.5], P2 = [hypot(746.5 - A[0], 1432.2 - A[1]), ridge(380, 414) + 20.5]; // pylon places are real, heights keep the cabins over the trees
  const sup = [[6, low.y + HANG], [5 + tip - .5, low.y + HANG], P1, P2, [536.6 - tip + .5, up.y + HANG], [535.6, up.y + HANG]];

  const { s, C } = sheet(kit.Shape, T); await pause();
  for (const _ of still(s, C, { w, yaw: YAW, ground: H, ends: [low, up], sup, pylons: [P1, P2] })) await pause();
  let tris = s.triangles; const mesh = s.mesh({ roughness: .78 }); mesh.name = 'namsan-cable'; mesh.updateMatrix(); await pause();
  cabin(s, C); tris += s.triangles * 2; const geo = s.geometry(), cars = new T.InstancedMesh(geo, mesh.material, 2); cars.name = 'namsan-cable-cabins';
  cars.instanceMatrix.setUsage(T.DynamicDrawUsage); cars.castShadow = cars.receiveShadow = true; cars.matrixAutoUpdate = false;
  { const c = w((S0 + S1) / 2, 0); cars.boundingSphere = new T.Sphere(new T.Vector3(c[0], (low.y + up.y) / 2, c[1]), 300); }
  kit.scene.add(mesh, cars); const dark = kit.glow(mesh.material, 1.15);

  // solids: floors one can stand on, walls, rails and the two flights of stairs
  const box = (o, t, l, dt, dl, y0, y1, roof) => { const [x, z] = o.at(t, l); return { x, z, w: dl, d: dt, yaw: YAW, y0, y1, roof }; }, solids = [], ramps = solidsOf(kit.coll), flights = [];
  for (const o of [low, up]) {
    const y = o.y, h = y + 3;
    solids.push(box(o, edge / 2, 0, edge, W * 2, y - .5, y, true), box(o, (edge + tip) / 2, 0, tip - edge, 3.3, y - .4, y, true), box(o, .05, 0, .3, W * 2, y, h));
    for (const l of [-W, W]) for (const [a, b] of Math.sign(l) === o.side ? [[0, o.gap[0]], [o.gap[1], tip]] : [[0, tip]]) solids.push(box(o, (a + b) / 2, l, b - a, .25, y - .5, h));
    for (const l of [-1, 1]) solids.push(box(o, edge - .1, l * (W + 1.4) / 2, .12, W - 1.6, y - .5, y + 1.1), box(o, (edge + tip) / 2, l * 1.6, tip - edge, .1, y - .4, y + 1.1));
    solids.push(box(o, tip - .1, 0, .1, 3.2, y - .4, y + 1.1));
    for (const l of [-W + .3, W - .3]) for (const t of [edge - .5, tip - .7]) { const p = o.at(t, l); solids.push(box(o, t, l, .5, .5, H(...p) - 1, y - .5)); }
    // the walk takes low plain solids for walls; this registry has ramps that can be climbed from the ground. The ramp goes on a little under the ground
    const { a, b, c, d } = o.stair, [ax, az] = o.at(...a), [bx, bz] = o.at(...b), run = hypot(bx - ax, bz - az), half = hypot(...c), fall = (o.y - o.foot) / run, end = run + .8;
    const r = ramps?.add([{ low: o.foot - o.y - 2, top: 0, rise: [0, 0, end, -fall * end], pts: [[-half, 0], [half, 0], [half, end], [-half, end]] }], 'site', 'namsan-cable-stairs');
    if (r) { ramps.move(r, ax, o.y, az, (bx - ax) / run, (bz - az) / run); flights.push(r); }
    if (d) solids.push(box(o, d[0], d[1], d[2], d[3], y - .3, y, true), box(o, d[0] - d[2] / 2, d[1], .1, d[3], y, y + 1.1), box(o, d[0], d[1] + d[3] / 2, d[2], .1, y, y + 1.1));
  }
  solids.push(box(low, 4.4, .6, 8, 10.2, low.g - 2, low.y - .5));
  const free = kit.solid(solids);

  // moments of the ride when the cabin nods: start, the two pylons, arrival (up and down)
  const when = k => { let a = 0, b = RIDE; for (let i = 0; i < 24; i++) { const m = (a + b) / 2; progress(m) < k ? a = m : b = m; } return a; }, frac = p => (p[0] - S0) / (S1 - S0);
  const nods = [[1.5, when(frac(P1)), when(frac(P2)), RIDE - 3], [1.5, when(1 - frac(P2)), when(1 - frac(P1)), RIDE - 3]];
  const now = {}, pose = [0, 1].map(() => ({ x: 0, y: 0, z: 0, a: 0, k: 0 })), M = new T.Matrix4(), Q = new T.Quaternion(), E = new T.Euler(0, YAW, 0, 'YXZ'), V = new T.Vector3(), ONE = new T.Vector3(1, 1, 1);
  const storm = () => { const x = g.weather?.(); return [x?.mode, x?.flash]; }, opened = () => { const [m, f] = storm(); return isOpen(kit.hour(), m, f > 0); };
  let open = opened(), held = !open, wait = 0, me = null, queue = false, stamp = 0;
  function run() {
    clock(Date.now(), now); held = parked(now, open, held);
    if (held && now.moving) { now.up = now.rising ? 1 : 0; now.t = 0; }
    for (let i = 0; i < 2; i++) {
      const p = pose[i], k = i ? 1 - now.up : now.up, d = S0 + (S1 - S0) * k, l = i ? -GAP : GAP;
      p.k = k; p.x = A[0] + U[0] * d + U[1] * l; p.z = A[1] + U[1] * d - U[0] * l; p.y = track(sup, d);
      p.a = now.t > 0 ? sway(now.t, nods[now.rising === i ? 0 : 1]) : 0; E.x = p.a; E.z = now.t > 0 ? .006 * sin(now.t * .7 + i) * min(1, now.t / 12, (RIDE - now.t) / 10) : 0; p.r = E.z;
      cars.setMatrixAt(i, M.compose(V.set(p.x, p.y, p.z), Q.setFromEuler(E), ONE));
    }
    cars.instanceMatrix.needsUpdate = true; stamp = performance.now();
  }
  run();
  const here = o => o.low ? now.rising : 1 - now.rising; // the cabin that stands at this end between two rides
  const day = () => Math.floor((Date.now() + 324e5) / 864e5), rides = () => left(kit.note('ride'), day()), give = n => kit.note('ride', { n: rides() + n, day: day() });
  const snowing = () => g.weather?.()?.mode === 'snow', tod = () => g.env?.tod;

  /** a point of the cabin (l left, z along, h over the floor) in the world */
  const inside = (p, l, z, h, out) => { const y = h - HANG, a = p.a, zz = z * cos(a) + y * sin(a), ll = l - y * p.r; out.x = p.x + U[0] * zz + U[1] * ll; out.z = p.z + U[1] * zz - U[0] * ll; out.y = p.y + y * cos(a) - z * sin(a); return out; };
  const eye = new T.Vector3(), keys = (a, b) => g.keys?.has(a) || g.keys?.has(b) ? 1 : 0, look = o => { me.look = { ...o, t: 0 }; };
  // first person inside: the same hook the airliner cabin uses (src/main.js updateCamera). roof and inside keep rain and snow out
  const view = { model: null, roof: true, get inside() { const m = g.weather?.()?.mode; return m === 'rain' || m === 'snow'; }, next() {}, act: () => false, step() {}, dispose() {},
    apply(cam, tgt) { if (!me) return; cam.position.copy(eye); const c = cos(st.camPitch); tgt.set(eye.x - sin(st.camYaw) * c, eye.y - sin(st.camPitch), eye.z - cos(st.camYaw) * c); } };

  function board(o) {
    const cab = here(o), trip = now.trip, pitch = st.camPitch, r = rides(); kit.note('ride', { n: r - 1, day: day() });
    const sgn = cab ? -1 : 1, from = [sgn * 1, 9.6]; let off = 0; const spot = { x: 0, y: 0, z: 0 };
    me = { cab, o, l: 0, z: 0, t: 0, trip, waved: false }; look({ yaw: YAW, pitch: .1 }); st.airView = view; kit.sfx('door');
    const goal = o.low ? up : low, face = () => atan2(-sin(st.camYaw), -cos(st.camYaw));
    kit.ride({ eye: 1.6, at(t, dt) {
      run(); const p = pose[cab], who = g.getPerson?.(); if (who) who.visible = false; me.t = t;
      if (me.look) { const a = min(1, dt * 2.6), d = me.look.yaw - st.camYaw; st.camYaw += atan2(sin(d), cos(d)) * a; st.camPitch += (me.look.pitch - st.camPitch) * a; if ((me.look.t += dt) > 1.6) me.look = null; }
      if (!off && now.trip !== trip) { off = .001; kit.sfx('door'); } else if (!off && held && !me.gone) { me.back = true; off = .001; } // arrived, or stopped before the start
      if (now.moving && !held && !me.gone) { me.gone = true; kit.sfx('chime'); kit.toast(o.low ? '출발해요. 남산 위까지 3분이에요' : '출발해요. 회현동까지 3분이에요'); }
      if (off) { // over the island to the platform
        const q = me.back ? o : goal, k = min(1, (off += dt) / 3.4), e = q === up ? [5, -3.6] : [3.4, 3.4], c = q.at(dock, sgn * GAP), m = q.at(9, sgn * .2), z = q.at(...e), f = min(1, k * 2), h = max(0, k * 2 - 1);
        spot.x = (c[0] + (m[0] - c[0]) * f) + (z[0] - m[0]) * h; spot.z = (c[1] + (m[1] - c[1]) * f) + (z[1] - m[1]) * h; spot.y = q.y; eye.set(spot.x, q.y + 1.6, spot.z); spot.yaw = face();
        return k < 1 ? spot : null;
      }
      const step = min(dt, .1) * 1.3, f = keys('KeyW', 'ArrowUp') - keys('KeyS', 'ArrowDown'), q = keys('KeyD', 'ArrowRight') - keys('KeyA', 'ArrowLeft');
      if (f || q) { me.look = null; const a = st.camYaw, dx = -sin(a) * f + cos(a) * q, dz = -cos(a) * f - sin(a) * q, n = hypot(dx, dz) || 1; me.z = min(1.85, max(-1.85, me.z + (dx * U[0] + dz * U[1]) / n * step)); me.l = min(.8, max(-.8, me.l + (dx * U[1] - dz * U[0]) / n * step)); }
      const e = min(1, t / 1.8); // walks in from the platform
      if (e < 1) { const c = o.at(from[1], sgn * .6), d = o.at(dock, sgn * GAP), i = min(1, e * 1.6), j = max(0, e * 1.6 - .6); const x = c[0] + (d[0] - c[0]) * (i * .4 + j * .6), z = c[1] + (d[1] - c[1]) * (i * .4 + j * .6); spot.x = x; spot.z = z; spot.y = p.y - HANG; eye.set(x, spot.y + 1.6, z); }
      else { inside(p, me.l, me.z, 0, spot); inside(p, me.l, me.z, 1.6, eye); }
      spot.yaw = face(); return spot;
    }, done(ok) {
      const m = me; me = null; if (st.airView === view) st.airView = null; st.camPitch = max(.12, pitch); const who = g.getPerson?.(); if (who) who.visible = st.mode !== 'drive';
      if (ok && m.back) { give(1); kit.toast('지금은 운행을 멈췄어요. 표는 그대로 있어요'); } else if (ok) arrived(goal);
    } });
  }
  async function arrived(o) {
    kit.act('sight', '🚡'); const t = tod(), n = kit.note('count', (kit.note('count') || 0) + 1);
    kit.toast(o === up ? '남산에 올라왔어요. 문을 나가 성벽 옆 계단을 오르면 팔각정이에요' : '회현동에 내렸어요. 계단을 내려가면 소파로예요');
    if (await kit.once('first', 40)) return;
    if (t === 'sunset' && await kit.once('sunset', 40)) return kit.toast('노을 속을 지나왔어요. 오늘 서울에서 제일 예쁜 3분이었어요');
    if (t === 'night' && await kit.once('night', 30)) return kit.toast('불 켜진 서울을 내려다봤어요');
    if (snowing() && await kit.once('snow', 30)) return kit.toast('눈 오는 남산을 케이블카로 건넜어요');
    if (n === 10 && await kit.once('ten', 60)) kit.toast('열 번째 탑승이에요. 이제 남산 단골이에요');
  }

  function line(o) { // stands at the gate until the doors open. Walking away leaves the line
    const p = o.at(9, 0), q = o.at(dock + 8, 0), yaw = kit.face(...p, ...q); queue = true; let told = false;
    kit.ride({ leave: true, at(t) {
      if (t > .4 && open && !held && !now.moving && now.left > 4) return null;
      if (!told && t > .3) { told = true; const [m, s] = minutes(max(0, now.left)); if (!open) return kit.toast('운행이 끝났어요. 표는 오늘까지 쓸 수 있어요'), null; if (now.moving || held) kit.toast('케이블카가 {m}분 {s}초 뒤에 들어와요. 움직이면 줄에서 나와요', { m, s }); }
      return { x: p[0], y: o.y, z: p[1], yaw };
    }, done(ok) { queue = false; if (ok && open && !held && !now.moving && rides() > 0) board(o); } });
  }
  const go = (o, lift) => { if (lift) { const p = o.at(8, 0); kit.sfx('lift'); st.pos.set(p[0], o.y, p[1]); } setTimeout(() => line(o), lift ? 500 : 0); return true; };
  function shop(o, below) {
    const n = rides(), [m, sec] = minutes(now.left), wind = storm()[0] === 'wind';
    if (!open) return kit.menu('🚡 ' + kit.tr(TITLE), wind ? '바람이 세서 잠시 운행을 멈췄어요. 바람이 잦아들면 다시 다녀요.' : storm()[1] ? '번개가 쳐서 잠시 운행을 멈췄어요.' : '운행은 오전 10시부터 밤 11시까지예요. 케이블카가 승강장에서 쉬고 있어요.', [
      ['걸어가는 길 묻기', null, () => { kit.toast(o === low ? '남산공원 계단으로 25분쯤 걸으면 정상이에요. 성곽을 따라가세요' : '성벽 옆 계단으로 20분쯤 내려가면 회현동이에요'); return true; }]]);
    const rows = [];
    if (n > 0) rows.push([below ? '승강장으로 올라가 타기' : '다음 케이블카 타기', kit.fill('표 {n}장', { n }), () => go(o, below)]);
    else {
      const buy = (won, k, say) => async () => { if (!await kit.pay(won, say)) return false; give(k); kit.sfx('pay'); return go(o, below); };
      if (o === low) rows.push(['왕복 표 사서 타기', FARE.both, buy(FARE.both, 2, '케이블카 왕복 표를 샀어요')]);
      rows.push(['편도 표 사서 타기', FARE.one, buy(FARE.one, 1, '케이블카 편도 표를 샀어요')]);
    }
    if (below) rows.push(['승강장 구경하기', null, () => { const p = o.at(7, 0); kit.sfx('lift'); st.pos.set(p[0], o.y, p[1]); return true; }]);
    const t = tod(), tip = t === 'sunset' ? '지금 타면 노을이 보여요.' : t === 'night' ? '지금 타면 서울 야경이 보여요.' : '해 질 무렵에 타면 가장 예뻐요.';
    return kit.menu('🚡 ' + kit.tr(TITLE), [now.moving ? kit.fill('다음 케이블카가 {m}분 {s}초 뒤에 도착해요.', { m, s: sec }) : kit.fill('케이블카가 들어와 있어요. {s}초 뒤에 출발해요.', { s: sec }), kit.tr(tip)], rows);
  }

  const passing = () => me && now.t > 0 && abs(now.up - .5) < .07;
  function wave() {
    if (!passing()) return false; const p = pose[1 - me.cab], dx = p.x - eye.x, dz = p.z - eye.z; me.waved = true;
    look({ yaw: atan2(dx, dz) + PI, pitch: .05 }); kit.act('greet', '👋'); kit.toast('손을 흔들었어요. 맞은편 창가에서도 손을 흔들어 줘요'); kit.once('wave', 15); return true;
  }
  function window_() {
    const list = visible(pose[me.cab].k), dusk = tod() === 'night';
    const rows = list.map(v => { const [x, z] = kit.xz(v.lat, v.lon), b = bearing(x - st.pos.x, z - st.pos.z);
      return [(kit.done('view-' + v.id) ? '✓ ' : '') + kit.tr(v.name), kit.fill('{dir} {km}km', { dir: kit.tr(b.dir), km: b.km }), () => {
        if (!me) return true; const dx = x - eye.x, dz = z - eye.z, d = hypot(dx, dz), y = v.id === 'tower' ? up.y + 90 : v.id === 'bukhan' ? 700 : v.id === 'inwang' ? 280 : H(x, z) + 12;
        // steps up to the window on that side, so that no frame is in the way
        const side = dx * U[1] - dz * U[0], along = dx * U[0] + dz * U[1]; me.l = .75 * Math.sign(side) * min(1, abs(side) / d * 2.5); me.z = 1.7 * along / d;
        look({ yaw: atan2(dx, dz) + PI, pitch: max(-1, min(.9, atan2(eye.y - y, d))) }); kit.toast(dusk && v.night || v.say); seen(v); return true; }]; });
    return kit.menu('🪟 ' + kit.tr('창밖 보기'), rows.length ? '보고 싶은 곳을 고르면 그쪽 창가로 가요. 걸어서 자리를 옮길 수도 있어요.' : '아직 나무와 지붕만 보여요. 조금 더 올라가면 서울이 펼쳐져요.', rows);
  }
  async function seen(v) { if (!await kit.once('view-' + v.id, 10)) return; const n = kit.note('views', (kit.note('views') || 0) + 1); if (n === 8 && await kit.once('views-all', 60)) kit.toast('창밖 풍경 여덟 곳을 다 찾았어요. 서울 지도가 머리에 그려져요'); }

  return {
    triangles: tris, stations: { low, up }, now, pose, line, get me() { return me; }, get open() { return open; },
    keep: () => !!me,
    near(x, z, out) {
      if (me) { const hi = passing() && !me.waved; if (me.gone) kit.point(out, x, z, { x, z, icon: hi ? '👋' : '🪟', label: hi ? '맞은편 케이블카에 손 흔들기' : '창밖 보기', low: -1, run: () => hi ? wave() : window_() }); return; }
      if (queue) return;
      for (const o of [low, up]) { const p = o.at(8, 0); kit.point(out, x, z, { x: p[0], z: p[1], icon: '🚡', label: '남산케이블카 타기', r: 3.6, y: o.y, run: () => shop(o, false) }); }
      const p = low.at(9.8, .2); kit.point(out, x, z, { x: p[0], z: p[1], icon: '🎫', label: '남산케이블카 매표소', r: 3.2, y: H(p[0], p[1]), run: () => shop(low, true) });
    },
    step(dt) { if ((wait -= dt) <= 0) { wait = .5; open = opened(); } if (!me || performance.now() - stamp > 30) run(); },
    dispose() { dark(); free(); for (const r of flights) ramps.remove(r); cars.removeFromParent(); geo.dispose(); cars.dispose(); s.dispose(); },
  };
}
