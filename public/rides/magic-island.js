// The moving rides of Magic Island: the drop tower, the great swing, the small drop tower, the flying chairs and the turning disc.
// One mesh with a bone for each moving part (magic-island.bin, written by scripts/blender/gen_a79_magic_island.py), so all of it is one draw.
// Anyone can get on (E) with a day ticket while a ride stands still. C changes between the rider's eyes and the view from outside.
import { createVisitors, crowd } from './visitors.js';
import { createRideSound } from './ride-sound.js';
import { LENGTH, raised, stage, drop, swing, bungee, chairs, pipe, fare, opened } from './ride-motion.js';
const { hypot, sin, cos, atan2, PI, min, max, floor, ceil, abs } = Math;
const MOVE = ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'];
const UP_BY = .62, SIT = .46, EYE = .8, LIFT = { drop: 3, swing: 3, bungee: 2, chairs: 2, spin: 2 };
export const RIDES = {
  drop: { part: 'drop', name: '자이로드롭', at: [57.55, 51.2], r: 9.5 },
  swing: { part: 'disc', name: '자이로스윙', at: [-14.96, 100.91], r: 13 },
  bungee: { part: 'bungee', name: '번지드롭', at: [22.74, -18.74], r: 7.5 },
  chairs: { part: 'chairs', name: '회전그네', at: [43.74, -14.91], r: 9 },
  spin: { part: 'spin', name: '자이로스핀', at: [68.35, -11.4], r: 8.5 },
};
// Way in from the street through the hall, and the head of the long bridge behind it. Metres from the island.
export const DOORS = [[-137.4, -123.9], [-217.7, -118.7]], HEAD = [-70.6, -125.6];

const FLOOD = .12; // share of the floodlights in the glow of a bulb (estimate)
// How bright the bulbs are; the light of a lamp post, 3.5 m high, against a street lamp, and how far it reaches (estimates)
const GLOW = 3, POST = [1.5, 1.6];
// Floodlights: colour and strength for each material of the castle, and the faint light of thousands of small bulbs on the island (estimates)
const LIT = { Park_Atlas: [0xffdfb4, .08], Castle_Stone_Masonry: [0xffdfb4, .34], Royal_Blue_Spire_Roofs: [0xcfdcff, .5], Gold_Trim_Ironwork: [0xffc873, .16] };

export async function createIsland({ THREE, scene, assetUrl }) {
  const g = () => globalThis.__game, tr = (s, o = {}) => globalThis.__i18n?.tr?.(s.replace(/\{(\w+)\}/g, (m, k) => o[k] ?? m)) ?? s.replace(/\{(\w+)\}/g, (m, k) => o[k] ?? m);
  const say = (s, o) => g()?.toast?.(tr(s, o));
  const buf = await fetch(assetUrl('rides/magic-island.bin')).then(r => { if (!r.ok) throw new Error('rides ' + r.status); return r.arrayBuffer(); });
  const bytes = new Uint8Array(buf), cut = bytes.indexOf(10) + 1, head = JSON.parse(new TextDecoder().decode(bytes.subarray(0, cut))), { n, parts } = head;
  const o = g().manifest.origin, X = (head.origin.lon - o.lon) * o.kx, Z = (o.lat - head.origin.lat) * o.kz, Y = head.level;
  const by = Object.fromEntries(parts.map((p, i) => [p.name, { ...p, i }]));

  // ---- the mesh ----
  const geo = new THREE.BufferGeometry(), raw = new Int16Array(buf, cut, n * 4), pos = new Float32Array(n * 3), bone = new Uint8Array(n * 4), weight = new Uint8Array(n * 4);
  for (let i = 0; i < n; i++) { for (let k = 0; k < 3; k++) pos[3 * i + k] = raw[4 * i + k] / 100; weight[4 * i] = 255; }
  for (const { verts: [a, b], i } of Object.values(by)) for (let v = a; v < b; v++) bone[4 * v] = i;
  // the top end of each chain belongs to the tent
  for (let v = by.chairs.verts[0]; v < by.chairs.verts[1]; v++) if (pos[3 * v + 1] > by.chairs.hang - .1) bone[4 * v] = by.tent.i;
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('normal', new THREE.BufferAttribute(new Int8Array(buf, cut + n * 8, n * 4), 4, true));
  geo.setAttribute('color', new THREE.BufferAttribute(new Uint8Array(buf, cut + n * 12, n * 4), 4, true));
  geo.setAttribute('skinIndex', new THREE.BufferAttribute(bone, 4)); geo.setAttribute('skinWeight', new THREE.BufferAttribute(weight, 4, true));
  geo.setIndex(new THREE.BufferAttribute(new Uint16Array(buf, cut + n * 16, head.i), 1));
  // After dark the bulbs (alpha 0 in the file) glow and floodlights show the rides in their own colours: a small map holds one point for each colour.
  const color = geo.attributes.color.array, uv = new Float32Array(n * 2), tones = new Map(), of = i => (color[4 * i] << 16 | color[4 * i + 1] << 8 | color[4 * i + 2]) * 2 + (color[4 * i + 3] ? 0 : 1);
  for (let i = 0; i < n; i++) if (!tones.has(of(i))) tones.set(of(i), tones.size);
  const glow = new Uint8Array(tones.size * 4); for (const [c, i] of tones) glow.set(c % 2 ? [255, 170, 72, 255] : [c >> 17, c >> 9 & 255, c >> 1 & 255].map(v => Math.round(v * FLOOD)).concat(255), i * 4);
  for (let i = 0; i < n; i++) { uv[2 * i] = (tones.get(of(i)) + .5) / tones.size; uv[2 * i + 1] = .5; color[4 * i + 3] = 255; }
  geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); const night = new THREE.DataTexture(glow, tones.size, 1); night.needsUpdate = true;
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .62, metalness: .05, emissive: 0xffffff, emissiveMap: night, emissiveIntensity: 0 }), mesh = new THREE.SkinnedMesh(geo, mat);
  const bones = parts.map(() => { const b = new THREE.Object3D(); b.isBone = true; b.matrixAutoUpdate = b.matrixWorldAutoUpdate = false; return b; });
  mesh.name = 'magic-island-rides'; mesh.position.set(X, Y, Z); mesh.updateMatrixWorld(true); mesh.matrixAutoUpdate = false; mesh.castShadow = mesh.receiveShadow = true;
  // bones hold places on the island, and every part is drawn round its own middle
  mesh.bindMode = 'detached'; mesh.bind(new THREE.Skeleton(bones, parts.map(() => new THREE.Matrix4())), new THREE.Matrix4());
  geo.boundingSphere = mesh.boundingSphere = new THREE.Sphere(new THREE.Vector3(30, 32, 40), 105); mesh.computeBoundingSphere = () => {};
  mesh.visible = false; scene.add(mesh);

  // ---- motion ----
  const Q = new THREE.Quaternion(), Q2 = new THREE.Quaternion(), V = new THREE.Vector3(), U = new THREE.Vector3(), S = new THREE.Vector3(1, 1, 1), UP = new THREE.Vector3(0, 1, 0), M = new THREE.Matrix4();
  const own = {}; // runs started by the player's own power: { kind: seconds at the start }
  const clock = () => Date.now() / 1000, hour = () => { const h = g()?.clockH; return (typeof h === 'function' ? h() : h) ?? 14; };
  const now = kind => { if (own[kind] != null) { const t = clock() - own[kind], L = LENGTH[kind]; if (t < L) return t < 0 ? { on: false, t: 0, left: -t, own: true } : { on: true, t, left: L - t, own: true }; delete own[kind]; } return opened(hour()) ? stage(kind, clock()) : { on: false, t: 0, left: Infinity, shut: true }; };
  const put = (name, y = 0, x = 0, z = 0) => { const p = by[name], [a, b, c] = p.at; V.set(a + x, b + y, c + z); bones[p.i].matrixWorld.compose(V, Q, S); };
  const track = by.spin.path, axis = new THREE.Vector3(by.swing.axis[0], 0, by.swing.axis[1]);
  function pose() {
    let s = drop(now('drop').t); Q.setFromAxisAngle(UP, s.turn); put('drop', s.y);
    s = swing(now('swing').t); Q.setFromAxisAngle(axis, s.a); put('swing'); Q.multiply(Q2.setFromAxisAngle(UP, s.turn)); put('disc');
    Q.identity(); put('bungee', bungee(now('bungee').t).y);
    s = chairs(now('chairs').t); Q.setFromAxisAngle(UP, s.turn); put('tent'); S.set(s.out, s.drop, s.out); put('chairs', by.chairs.hang * (1 - s.drop)); S.set(1, 1, 1);
    s = pipe(now('spin').t); const f = (s.u + 1) / 2 * (track.length - 1), i = min(track.length - 2, floor(f)), k = f - i, a = track[i], b = track[i + 1];
    U.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize(); { const h = hypot(U.x, U.z); V.set(-U.y * U.x / h, h, -U.y * U.z / h); } Q.setFromUnitVectors(UP, V).multiply(Q2.setFromAxisAngle(UP, s.turn));
    const c = by.spin.at; put('spin', a[1] + (b[1] - a[1]) * k - c[1], a[0] + (b[0] - a[0]) * k - c[0], a[2] + (b[2] - a[2]) * k - c[2]);
    for (const [kind, { part }] of Object.entries(RIDES)) { const b = by[part + '-bars']; if (b) bones[b.i].matrixWorld.copy(bones[by[part].i].matrixWorld).multiply(M.makeTranslation(0, UP_BY * raised(now(kind)), 0)); }
    mesh.skeleton.bones.forEach(q => q.matrix.copy(q.matrixWorld));
  }
  /** Seat i of a ride in the world: its place (V), and its turning (Q), facing outwards */
  function seatAt(kind, i) {
    const p = by[RIDES[kind].part], [r, y, count] = p.seats, a = 2 * PI * i / count;
    M.copy(bones[p.i].matrixWorld); V.set(sin(a) * r, y, cos(a) * r).applyMatrix4(M); V.x += X; V.y += Y; V.z += Z; M.decompose(U, Q, S); S.set(1, 1, 1); Q.multiply(Q2.setFromAxisAngle(UP, a));
    if (kind === 'chairs') Q.multiply(Q2.setFromAxisAngle(U.set(1, 0, 0), -chairs(now(kind).t).lean));
    return a;
  }

  // ---- the visitors ----
  let crew = null; const people = () => { const G = g(); return typeof G?.npc === 'function' ? G.npc() : G?.npc; };
  function visitors(dt, P) {
    const G = g(), N = people(); if (!N) return;
    const free = !G.home?.room && !N.guestOnly && (!N.guests?.length || N.guests === crew?.list); // somebody else's guests are on stage
    crew ||= createVisitors({ X, Y, Z, walk: head.walk, phone: !!G.coarse || matchMedia?.('(pointer: coarse)').matches, hour, mine: () => ride,
      parts: Object.fromEntries(Object.entries(RIDES).map(([k, r]) => [k, by[r.part]])), seat: (kind, i) => { seatAt(kind, i); return { p: V, q: Q }; } });
    if (api.people && free && crew.update(dt, P, clock())) N.guests = crew.list; else if (N.guests === crew.list) N.guests = [];
  }

  // ---- light after dark ----
  // The lamp posts and shop windows of the model light the ground and the people through the list of lit fronts that street-glow.js and city-lights.js read.
  const posts = head.lamps.map(([x, z, y]) => [X + x, Z + z, Y + y + 2.9, '', 0, 0, 0, 1, ...POST, true]).concat(head.shops.map(([x, z, y, a, b]) => [X + x, Z + z, Y + y + 2.9, '', 0, a, b, 1, 1.6, 1.3, true]));
  const stand = {}; let looked = 0;
  function flood(lit) {
    const look = --looked < 0; if (look) looked = 90;
    for (const name of ['lm-near-magic-castle', 'lm-near-magic-island']) {
      if (look && !stand[name]?.parent) stand[name] = scene.getObjectByName(name);
      for (const o of stand[name]?.children || []) {
        const m = o.material, f = LIT[m?.name]; if (!f || !m.emissive) continue;
        if (!m.userData.flood) { m.userData.flood = true; m.emissive.set(f[0]); m.emissiveMap = m.map; m.needsUpdate = true; }
        m.emissiveIntensity = f[1] * lit * lit;
      }
    }
  }
  function light(close) {
    const l = g()?.streetlights, lit = l?.glow || 0; mat.emissiveIntensity = opened(hour()) || ride ? GLOW * lit * lit : 0; flood(close && opened(hour()) ? lit : 0);
    if (close && lit > .01 !== !!l?.areaFronts?.has('magic-island') && l) { if (lit > .01) (l.areaFronts ||= new Map()).set('magic-island', posts); else l.areaFronts.delete('magic-island'); }
    if (!close) l?.areaFronts?.delete('magic-island');
  }

  // ---- what is heard ----
  const sound = createRideSound({ url: assetUrl, X, Y, Z, at: Object.fromEntries(Object.entries(RIDES).map(([k, r]) => [k, r.at])), now, crowd: () => crowd(hour()), riders: k => crew?.aboard(k, clock()) ?? 0, mine: () => ride?.kind ?? null, room: () => !!g()?.home?.room });
  const ear = new THREE.Vector3();
  function hear(dt) { const G = g(), c = G?.camera; if (!c) return; const e = c.matrixWorld.elements; ear.setFromMatrixPosition(c.matrixWorld); sound.update(dt, ear, [e[0], e[2]], ride?.inside); }

  // ---- the ticket ----
  const day = () => new Date(Date.now() + 9 * 36e5).toISOString().slice(0, 10), KEY = 'seoulworld-rpg:rides-pass';
  let pass = null; try { pass = localStorage.getItem(KEY); } catch {}
  const has = () => pass === day(), price = () => { const N = g()?.npc, l = (typeof N === 'function' ? N() : N)?.life?.n; return fare(+(l?.age ?? 30), hour()); };
  const keep = () => { pass = day(); try { localStorage.setItem(KEY, pass); } catch {} };
  async function buy() {
    if (has()) return; const n = price(), q = await g()?.ensureQuests?.().catch(() => null);
    if (q?.addWon && ((q.stats?.().won ?? 0) < n || q.addWon(-n) === false)) say('지갑에 {n}원이 없어서, 오늘은 신의 권능으로 그냥 들어왔어요.', { n: n.toLocaleString() });
    else say('종합이용권을 {n}원에 샀어요. 오늘 하루 모든 놀이기구를 탈 수 있어요.', { n: n.toLocaleString() });
    keep();
  }

  // ---- riding ----
  let ride = null, told = 0;
  const look = new THREE.Vector3(), eye = new THREE.Vector3(), face = new THREE.Vector3();
  function leave(note) {
    const r = ride; if (!r) return; ride = null; const G = g(), st = G.st, who = G.getPerson?.();
    if (st.seat === r.ctl) st.seat = null; if (st.airView === r.view) st.airView = null; if (who) who.visible = st.mode !== 'drive'; st.camPitch = max(-.6, min(.5, st.camPitch)); if (r.dist) st.camDist = r.dist;
    if (st.mode === 'walk') { st.pos.set(...r.from); st.vy = 0; st.onGround = true; st.yaw = r.back; }
    if (note) say(note);
  }
  async function board(kind) {
    const G = g(), st = G.st; if (ride || st.seat || st.mode !== 'walk') return; if (!has()) await buy(); if (ride || st.seat || st.mode !== 'walk') return;
    let s = now(kind); if (s.shut) { own[kind] = clock() + 5; s = now(kind); } if (s.on) return say('운행 중이에요. {n}초 뒤에 탈 수 있어요.', { n: ceil(s.left) });
    const p = by[RIDES[kind].part], c = p.seats[2], [ax, az] = RIDES[kind].at; pose();
    // the nearest seat that nobody waits for
    let i = 0, best = 1e9; for (let k = 0; k < c; k++) { if (crew?.shown && crew.taken(kind, k, clock())) continue; seatAt(kind, k); const d = hypot(V.x - st.pos.x, V.z - st.pos.z); if (d < best) { best = d; i = k; } }
    const r = ride = { kind, i, inside: true, went: false, from: [st.pos.x, st.pos.y, st.pos.z], back: atan2(st.pos.x - X - ax, st.pos.z - Z - az), yaw: null, dist: st.camDist };
    r.view = { model: null, inside: true, act: () => true, step() {}, next() { r.inside = r.view.inside = !r.inside; st.camDist = r.inside ? r.dist : max(r.dist, 7); }, dispose: () => leave(), apply(cam, tgt) {
      if (ride !== r || !r.inside) return; const a = st.camYaw - r.yaw, cp = cos(st.camPitch);
      eye.set(0, EYE, .12).applyQuaternion(r.q).add(r.p); look.set(-sin(a) * cp, -sin(st.camPitch), -cos(a) * cp).applyQuaternion(r.q);
      cam.position.copy(eye); tgt.copy(eye).addScaledVector(look, 10); cam.up.set(0, 1, 0).applyQuaternion(r.q);
    } };
    r.q = new THREE.Quaternion(); r.p = new THREE.Vector3(); st.camPitch = .12;
    r.ctl = () => {
      if (ride !== r) return false; if (st.mode !== 'walk') { leave(); return false; }
      const s = now(kind); if (s.on) r.went = true;
      if (!s.on && (r.went || MOVE.some(k => G.keys.has(k)))) { leave(r.went ? '도착했어요. 한 번 더 탈까요?' : null); if (r.went) dispatchEvent(new CustomEvent('koop:act', { detail: { fx: 'fun', icon: '🎢' } })); return false; }
      step(st); return true;
    };
    r.ctl.focusY = 1.15; r.ctl.doing = { sit: SIT }; st.seat = r.ctl; st.airView = r.view; step(st); st.camYaw = r.yaw + PI;
    say(told++ ? '{n}초 뒤에 출발해요.' : '{n}초 뒤에 출발해요. C 키로 밖에서 볼 수 있고, 출발 전에 움직이면 내려요.', { n: max(1, ceil(s.left)) });
  }
  function step(st) {
    const r = ride, G = g(); pose(); seatAt(r.kind, r.i); r.q.copy(Q); r.p.copy(V);
    face.set(0, 0, 1).applyQuaternion(Q); const yaw = abs(face.y) > .97 ? r.yaw : atan2(face.x, face.z);
    if (r.yaw != null && r.inside) st.camYaw += atan2(sin(yaw - r.yaw), cos(yaw - r.yaw)); r.yaw = yaw; // looking about is kept while the seat turns
    U.set(0, -SIT, 0).applyQuaternion(Q); st.pos.copy(V).add(U); st.yaw = yaw; st.vy = 0; st.onGround = true; G.velVec?.set(0, 0, 0);
    const who = G.getPerson?.(), av = typeof G.avatar === 'function' ? G.avatar() : G.avatar; if (who) { who.position.copy(st.pos); who.quaternion.copy(Q); who.visible = !r.inside; } av?.sit?.(SIT);
  }

  // ---- what the E key offers ----
  function go(to, note) { const G = g(), st = G.st, x = X + to[0], z = Z + to[1], y = G.surfaceAt?.(x, z, to[2] ?? Y + 10, 1.5); st.pos.set(x, Number.isFinite(y) ? y : Y + 10, z); st.vy = 0; st.onGround = true; if (note) say(note); }
  function near(x, z, out) {
    const G = g(), st = G?.st; if (!mesh.visible || ride || st.mode !== 'walk' || st.seat) return; const a = x - X, b = z - Z, y = st.pos.y - Y;
    const ticket = l => (has() ? tr(l) : tr(l) + ' (' + tr('종합이용권 {n}원', { n: price().toLocaleString() }) + ')');
    for (const [kind, R] of Object.entries(RIDES)) {
      const d = hypot(a - R.at[0], b - R.at[1]); if (d > R.r || y > LIFT[kind] + 1 || y < -1) continue; const s = now(kind);
      out.push({ kind: 'ride', x: X + R.at[0], z: Z + R.at[1], d: d / 4, r: R.r, icon: '🎢', name: tr(R.name), label: s.shut ? tr('{r} 권능으로 한 번 돌리기', { r: tr(R.name) }) : s.on ? tr('{r} {n}초 뒤 탑승', { r: tr(R.name), n: ceil(s.left / 5) * 5 }) : ticket(tr('{r} 타기', { r: tr(R.name) })), run: () => board(kind) });
    }
    for (const p of DOORS) { const d = hypot(a - p[0], b - p[1]); if (d < 7 && y < 7) out.push({ kind: 'gate', x: X + p[0], z: Z + p[1], d, r: 7, icon: '🎡', name: tr('롯데월드 어드벤처'), label: ticket('매직아일랜드로 들어가기'), run: async () => { await buy(); go([...HEAD, Y + 9.6], '실내를 지나 매직아일랜드로 가는 다리에 나왔어요.'); st.yaw = .42; st.camYaw = .42 + PI; } }); }
    { const d = hypot(a - HEAD[0], b - HEAD[1]); if (d < 4 && y > 7) out.push({ kind: 'gate', x: X + HEAD[0], z: Z + HEAD[1], d, r: 4, icon: '🚪', name: tr('롯데월드 어드벤처'), label: tr('거리로 나가기'), run: () => { go([DOORS[0][0] + 1, DOORS[0][1] + 3, Y + 4.4]); st.yaw = .3; st.camYaw = .3 + PI; } }); }
  }
  let wired = false;
  const api = {
    people: true, get crew() { return crew; }, mesh, sound, now, board, leave, seatAt, pose, buy, near, get ride() { return ride; }, X, Y, Z,
    update(dt, P, tod, close) {
      if (!wired && g()?.interact?.register) { wired = true; g().interact.register({ near }); }
      mesh.visible = !!close; light(close); if (close && !ride) pose(); if (close && P) visitors(dt, P); hear(dt);
      if (ride && g().st.seat !== ride.ctl) leave();
    },
    dispose() { leave(); sound.dispose(); const N = people(); if (N && N.guests === crew?.list) N.guests = []; scene.remove(mesh); geo.dispose(); mat.dispose(); night.dispose(); light(false); mesh.skeleton.dispose(); },
  };
  return api;
}
