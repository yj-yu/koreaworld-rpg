// The plazas round COEX: the square under the corner screen of the Artium, the crossed hands on the east side, the north gate square.
//   Real: the square before the Artium with its wrapped corner screen, seating steps, planters and exits 5 and 6 of Samseong station (OpenStreetMap,
//   and the models samseong-plaza, samseong-artium, coex-north-plaza that already stand here); the sculpture of crossed wrists at COEX east
//   (OpenStreetMap node "artwork_type=sculpture", 37.51228, 127.06071; 8.3 m wide and 5.3 m high in the press of April 2016), where visitors
//   stand below and dance; public random-play dance rounds in the evening; winter lights before the north gate.
//   Estimates (추정): shape and place of the dance floor, steps, benches, planters, hoops and tree, hours and prices of the stalls, how many people come.
//   Own work: the form of the hands, every picture, every tune and the show on the screen. No performer, brand or existing work is named or copied.
//   Shapes: coex-plaza-build.js. Beat and lanes: coex-plaza-rhythm.js. Cost: two draws at each of the three places.
import { materials, square, hands, north, waveShow, waveOff, SQ, HD, NO } from './coex-plaza-build.js';
import { rhythm, chart, voice, SONGS } from './coex-plaza-rhythm.js';
import { loadPerson, releaseCitizen, keepDoing } from '../npc/citizen-double.js';
import { pickCitizenArchetype } from '../npc/core.js';
import { speak, bubble } from '../street/encounters.js';
const { hypot, sin, cos, atan2, min, max, abs, PI, floor, random } = Math, D = document;
const SHOW = 44, REST = 130, OPEN = [11, 22], PARTY = [17, 23]; // seconds of the screen show and between two, hours of the stalls and of the dance round
const wait = ms => new Promise(r => setTimeout(r, ms)), soft = x => { x = max(0, min(1, x)); return x * x * (3 - 2 * x); };

export async function create(K) {
  const g = K.g, st = g.st, mat = materials(K.THREE), snd = voice(K), { solidsOf } = await import('../traffic-ext/moving-solids.js');
  const Z = { square: { at: SQ, r: 240, make: square, probe: [[8, 14], [-14, 4], [9, 40], [-9, -25]] }, hands: { at: HD, r: 200, make: hands, probe: [[0, 0], [5, 8], [-9, 4]] }, north: { at: NO, r: 210, make: north, probe: [[0, 0], [-4, -8.4], [8, -9]] } };
  let act = null, clock = 0, tHalf = 9, dead = false, show = null, idle = 25, lastDark = -1, selfie = 0, shops = null, crowdOf = '', energy = .3, litT = 0, treeT = 0, leadT = 2, half = false; // half: the screen moves at half the frame rate
  const folk = [], DOOR = { x: 7288, z: 6241 }; let folkZone = '', lead0 = ''; // DOOR: porch of the library, starfield-library.js
  const dist = z => hypot(z.at.x - st.pos.x, z.at.z - st.pos.z), hour = () => (K.hour() % 24 + 24) % 24, between = ([a, b]) => { const h = hour(); return h >= a && h < b; };
  const sample = z => z.probe.map(([a, b]) => g.heightAt(z.at.x + a, z.at.z + b));

  // ---- the three places come and go with the distance
  async function open(z) {
    z.busy = 1; const h = sample(z); await wait(900); if (dead || !sample(z).every((v, i) => Number.isFinite(v) && abs(v - h[i]) < .02)) { z.busy = 0; return; }
    let G = null; try { G = await z.make(K, mat); } catch (e) { console.warn('[coex-plaza]', e); z.bad = 1; } z.busy = 0; if (!G || dead) { G?.still?.geometry.dispose(); G?.glow?.geometry.dispose(); return; }
    z.G = G; z.h = sample(z); K.add(G.still); K.add(G.glow); K.solid(G.solids);
    if (G.parts.length) { const S = solidsOf(); z.solid = S.add(G.parts.map(p => ({ ...p, pts: p.pts.map(([x, y]) => [x - z.at.x, y - z.at.z]), top: p.top, low: p.low })), 'coex-plaza'); S.move(z.solid, z.at.x, 0, z.at.z, 0, 1); }
    if (st.mode === 'walk' && !st.seat) for (const p of G.parts) if (hypot(p.pts[0][0] - st.pos.x, p.pts[0][1] - st.pos.z) < 9) { const y = K.ground(st.pos.x, st.pos.z, st.pos.y + .8); if (y > st.pos.y && y < st.pos.y + 2.2) st.pos.y = y; break; }
    lastDark = -1; shops = null; crowdOf = null; if (z.make === square) waveOff(G);
  }
  function close(z) {
    const G = z.G; if (!G) return; z.G = null; if (act?.z === z) act.stop(); if (z.solid) { solidsOf()?.remove(z.solid); z.solid = null; } K.unsolid(G.solids); if (G.shopSolids) K.unsolid(G.shopSolids);
    K.drop(G.still); K.drop(G.glow); if (z.make === square) show = null; crowdOf = null;
  }
  /** The crowd's ways were laid before the stage and the steps stood here. Loops over the open paving (net._pzc) that now run through them are led round
      on the road side, and the band beside a pavement, up to 10 m wide on open ground, ends before them. Both belong to a net that is made anew with every visit */
  function lead(z) {
    const G = z.G, turn = z.make === square ? -.25 : -.38, R = z.make === square ? 10.7 : 7.2, all = [...G.solids, ...(G.shopSolids || [])];
    const inside = (x, y) => { for (const { pts: L, x0, x1, z0, z1 } of all) { if (x < x0 || x > x1 || y < z0 || y > z1) continue; let on = false; for (let i = 0, j = L.length - 2; i < L.length; j = i, i += 2) if (L[i + 1] > y !== L[j + 1] > y && x < (L[j] - L[i]) * (y - L[i + 1]) / (L[j + 1] - L[i + 1]) + L[i]) on = !on; if (on) return true; } return false; }, X = z.at.x, Y = z.at.z;
    for (const net of g.npc?.walkNets || []) { for (const c of net?.chs || []) {
      if (c.coexSeen === G || c._wr === undefined || c.plaza || !c.u) continue; c.coexSeen = G; const p = c.p; let r = c._wr, l = c._wl;
      for (let i = 0; i + 3 < p.length; i += 2) { const dx = p[i + 2] - p[i], dz = p[i + 3] - p[i + 1], L = hypot(dx, dz) || 1, nx = -dz / L, nz = dx / L; for (let s = 0; s < L; s += .8) { const x = p[i] + dx * s / L, y = p[i + 1] + dz * s / L; if (hypot(x - X, y - Y) > 55) continue; for (let w = .6; w < r + .5; w += .4) if (inside(x + nx * w, y + nz * w)) r = max(.4, w - .8); for (let w = .6; w < l + .5; w += .4) if (inside(x - nx * w, y - nz * w)) l = max(.4, w - .8); } }
      c._wr = min(c._wr, r); c._wl = min(c._wl, l);
    } if (z.make !== north) for (const c of net?._pzc || []) {
      if (c.coexSeen === G) continue; c.coexSeen = G; const p = c.p, n = p.length; if (min(hypot(p[0] - X, p[1] - Y), hypot(p[n - 2] - X, p[n - 1] - Y)) > 60) continue;
      let hit = false; for (let i = 0; i + 3 < n && !hit; i += 2) { const k = Math.ceil(hypot(p[i + 2] - p[i], p[i + 3] - p[i + 1]) / .6); for (let j = 0; j <= k && !hit; j++) hit = inside(p[i] + (p[i + 2] - p[i]) * j / k, p[i + 1] + (p[i + 3] - p[i + 1]) * j / k); } if (!hit) continue;
      const ang = (x, y) => { const a = atan2(y - Y, x - X) - turn; return max(-1.5, min(1.2, atan2(sin(a), cos(a)))); }, a0 = ang(p[0], p[1]), a1 = c.hp1 ? ang(p[n - 2], p[n - 1]) : a0 < 0 ? .9 : -.9, L = [], m = max(1, Math.ceil(abs(a1 - a0) / .3)), far = (x, y) => hypot(x - X, y - Y) >= R;
      if (far(p[0], p[1])) L.push(p[0], p[1]); for (let i = 0; i <= m; i++) { const a = turn + a0 + (a1 - a0) * i / m; L.push(X + cos(a) * R, Y + sin(a) * R); } if (c.hp1 && far(p[n - 2], p[n - 1])) L.push(p[n - 2], p[n - 1]);
      const u = [0]; for (let i = 2; i < L.length; i += 2) u.push(u.at(-1) + hypot(L[i] - L[i - 2], L[i + 1] - L[i - 1])); c.p = Float32Array.from(L); c.u = u; c.l = u.at(-1); c.x = (L[0] + L.at(-2)) / 2; c.z = (L[1] + L.at(-1)) / 2; c._wr = c._wl = .8;
    } }
  }
  function stalls(on) {
    const G = Z.square.G; if (!G || shops === on || on === false && shops && dist(Z.square) < 45) return; shops = on;
    G.still.geometry.setDrawRange(0, on ? Infinity : G.dayTris * 3); G.glow.geometry.setDrawRange(0, on ? Infinity : G.dayLights * 3); if (on) K.solid(G.shopSolids); else K.unsolid(G.shopSolids);
  }

  // ---- people who stay: seats, watchers, sellers. Drawn by the street crowd
  let list = null;
  function crowd(name) {
    const c = K.coll(); if (!c || c.outdoorVisitors && c.outdoorVisitors !== list) return; const h = hour(), key = name && Z[name].G ? name + (shops ? 1 : 0) + (h >= 17 && h < 23 ? 'e' : h >= 9 && h < 23 ? 'd' : 'n') : ''; if (key === crowdOf) return; crowdOf = key;
    if (!key) { if (c.outdoorVisitors === list) delete c.outdoorVisitors; list = null; return; }
    const G = Z[name].G, out = [], night = key.endsWith('n'), eve = key.endsWith('e'), full = K.low ? 8 : 15; let n = 0; const add = q => { if (out.length < full) { const i = n++; out.push({ id: `coex-${name}-${i}`, uid: `coex-${name}-${i}-w`, age: 19 + (i * 13 % 34), sex: i * 7 % 5 < 3 ? '여자' : '남자', mode: 'stand', p: i * .37 % 1, smile: .4, ...q }); } };
    const sit = (s, o) => { s.taken = 1; add({ x: s.x, y: s.y, z: s.z, yaw: s.yaw, mode: 'sit', seatHeight: s.h, ...o }); }; for (const s of [...(G.seats || []), ...(G.bench || [])]) s.taken = 0;
    if (name === 'square') {
      if (shops) { const T = G.truck, C = G.cart; add({ x: T.sx, y: T.y + .35, z: T.sz, yaw: T.yaw, duty: true, task: 'prep', age: 52 }); add({ x: C.sx, y: K.ground(C.sx, C.sz), z: C.sz, yaw: C.yaw, duty: true, task: 'serve', age: 61, sex: '여자' }); const s = side(T, 1.5, -1.05); add({ ...s, yaw: T.yaw + PI, age: 24 }); }
      if (!night) { const at = [1.35, -.9, 2.2, -1.75, 1.75], m = eve ? 5 : 2; for (let i = 0; i < m; i++) { const a = at[i], x = SQ.x + cos(a) * 6.95, z = SQ.z + sin(a) * 6.95; add({ x, z, y: K.ground(x, z, G.top), yaw: atan2(-cos(a), -sin(a)), an: i % 3 === 0 ? -1 : 0, smile: .7 }); } const S = G.seats, pick = eve ? [3, 4, 12, 17, 19, 25] : [4, 17, 18]; for (const i of pick) if (S[i]) sit(S[i], { an: i % 4 === 0 ? -1 : 0 }); for (const i of eve ? [2, 3] : [6]) if (G.bench[i]) sit(G.bench[i], { an: -1 }); }
    } else if (name === 'hands') { if (!night) { const S = G.seats; for (const i of [5, 6, 20, 33]) if (S[i]) sit(S[i], { an: i % 2 ? -1 : 0 }); for (const [a, b, an] of [[-2.8, 5.6, -1], [2.2, 6.2, 0], [3.0, 6.0, 0]]) { const s = local(G.spot, a, b); add({ ...s, yaw: G.spot.yaw + PI + (a > 0 ? (a < 2.6 ? .5 : -.5) : .3), an, smile: .7 }); } } }
    else if (!night) { for (const i of [0, 1, 4, 7]) sit(G.seats[i], { an: i === 4 ? -1 : 0 }); for (const [x, z, an] of [[7082.6, 5857.2, -1], [7073.9, 5860.4, 0], [7090.6, 5858.0, 0]]) add({ x, z, y: K.ground(x, z), yaw: atan2(NO.x - x, NO.z - z), an }); }
    list = c.outdoorVisitors = out;
  }
  const local = (s, a, b) => { const x = s.x + a * cos(s.yaw) + b * sin(s.yaw), z = s.z - a * sin(s.yaw) + b * cos(s.yaw); return { x, z, y: K.ground(x, z) }; }, side = (T, b, a) => { const x = T.cx + sin(T.yaw) * b * .6 + cos(T.yaw) * a, z = T.cz + cos(T.yaw) * b * .6 - sin(T.yaw) * a; return { x, z, y: K.ground(x, z) }; };
  const merry = n => { if (list) for (let i = 0; i < n; i++) { const a = list[floor(random() * list.length)]?.lk; if (a && !a.duty) a.lauW = .6; } };

  // ---- two persons of our own: dancers on the floor, friends with a phone at the hands
  async function call(zone, spots) {
    folkZone = zone; const out = new Set((g.npc?.active || []).map(a => a.npc?.uuid)), all = (g.npc?.citizens || []).filter(n => +n.age >= 18 && +n.age <= 31 && !out.has(n.uuid));
    for (const s of spots) { const n = all[floor(random() * all.length)]; if (!n) return; const A = { o: new K.THREE.Group(), npc: n, ...s, pose: { gesture: 'none', yaw: s.yaw } }; A.o.name = 'place-coex-folk'; A.o.userData.place = 'coex-plaza'; folk.push(A);
      loadPerson(A, look => { const arch = pickCitizenArchetype(n); return { profile: look.archAvatar(n, arch, {}), opts: { id: n.uuid, age: +n.age, job: arch.split('-')[1] } }; }, g).then(() => { if (!A.d || A.closed || dead) return; A.o.position.set(A.x, A.y, A.z); A.o.rotation.y = A.yaw; g.scene.add(A.o); mood(A, A.does); }); }
  }
  const mood = (A, name) => { A.does = name; if (A.d) keepDoing(A, name || null, name ? { seconds: 1e9 } : {}); }, all = name => { for (const A of folk) mood(A, name); }, say = (i, t, s = 3) => { const A = folk[i]; if (A?.d) speak(A, K.tr(t), s); };
  function dismiss() { for (const A of folk) { A.el?.remove(); A.el = null; releaseCitizen(A); } folk.length = 0; folkZone = ''; }
  function stepFolk(dt) { for (const A of folk) if (A.d) { A.d.step(dt, 0, undefined, A.pose); if (A.el) bubble(A, dt); } }

  // ---- things to do. One at a time: { z, stop(), tick(dt) }
  const begin = (z, o) => { act?.stop(); act = { z, ...o }; const mine = act, end = o.stop; mine.stop = () => { if (act !== mine) return; act = null; end?.(); }; return mine; };
  /** Holds a pose that changes from beat to beat. moves: list of gesture names, changed in place */
  function stage(at, z, moves, arg, tick, off) { const p = { ...at }; let pose = null; const a = begin(z, { stop() { pose?.stop(); off?.(); }, tick: dt => tick(dt, p) }); pose = K.hold(p, { doing: moves, arg, onStop: () => a.stop() }); return a; }
  const set = (m, ...n) => { m.length = 0; m.push(...n); };
  const grade = r => (r.fine + r.good * .8) / r.total;

  function dance() {
    const z = Z.square, G = z.G, eve = between(PARTY), y = G.top, base = FRONT, moves = ['bounce'], arg = { kind: 1, v: -1, lead: 0, k: .7 }, order = ['neon', 'snow', 'last'].sort(() => random() - .5).slice(0, 2); let R = null, i = 0, back = 0, turn = 0, beat = 0, sum = 0, best = 0, next = 0, hop = 0;
    const me = stage({ x: SQ.x, y, z: SQ.z, yaw: base }, z, moves, arg, (dt, p) => {
      R?.tick(); hop = max(0, hop - dt * 4.2); p.y = y + sin(hop * PI) * .09 * (hop > 0); const w = base + turn; p.yaw += atan2(sin(w - p.yaw), cos(w - p.yaw)) * min(1, dt * 9); if (back && (back -= dt) <= 0) { back = 0; set(moves, 'bounce'); }
      if (next && (next -= dt) <= 0) { next = 0; play(); }
    }, () => { R?.stop(); if (eve) all('dance'); });
    const play = () => {
      const song = SONGS[order[i]]; all('dance'); if (i) K.say('다음 곡! {s}', { s: K.tr(song.name) });
      R = rhythm(K, { song, sound: snd, notes: chart(song, 7, null, 1 + floor(random() * 9999)),
        onBeat(n) { beat = n; if (R?.combo >= 6) snd.claps(eve ? 7 : 3, .16); arg.k = n % 2 ? 1 : .55; },
        onHit(d, fine, r) { hop = 1; back = .95; arg.lead ^= 1; if (d === 0) { set(moves, 'dance'); turn = -.8; } else if (d === 3) { set(moves, 'wave'); turn = .8; } else if (d === 1) { set(moves, 'leap', 'grab'); turn = 0; } else { set(moves, 'cheer'); turn += r.combo % 8 ? 0 : PI; }
          if (r.combo === 6) { say(0, '오, 잘한다!'); merry(3); } else if (r.combo === 14) { say(1, '완전 우리 팀인데요?'); all('cheer'); merry(5); setTimeout(() => act === me && all('dance'), 2200); } else if (r.combo === 22) { all('clap'); snd.applause(1.4); merry(6); } },
        onMiss(r) { if (r.miss === 4) say(1, '괜찮아요, 박자만 타요!'); },
        onEnd(r) { sum += grade(r); best = max(best, r.best); if (++i < order.length) { next = 1.4; set(moves, 'clap'); return; } finish(); } });
    };
    const finish = () => { R = null; const q = sum / order.length; all('clap'); snd.applause(3); merry(8); set(moves, q > .5 ? 'cheer' : 'bow'); back = 0; say(0, q > .75 ? '와, 오늘 주인공이다!' : '재밌었어요! 또 와요!', 5); K.reward('dance', q > .3 ? 45 : 20, { fx: 'leisure', icon: '💃' }).then(r => K.say(q > .75 ? '동그라미 한가운데를 차지했어요! 최고 {n}연속' : '한 판 신나게 췄어요. 최고 {n}연속', { n: best })); setTimeout(() => { if (act === me) me.stop(); }, 3600); };
    if (!folk.length) call('square', pair()); st.camYaw = FRONT; st.camPitch = -.02; st.camDist = max(5.5, min(7, st.camDist)); if (!show) show = { t: 0, n: 0 }; say(0, '여기 들어와요!'); snd.claps(5); play(); return me;
  }
  const FRONT = 1.256, pair = () => [2.35, -1.7].map(a => ({ x: SQ.x + cos(a) * 1.9, z: SQ.z + sin(a) * 1.9, y: Z.square.G.top, yaw: FRONT + (a > 0 ? .12 : -.12) })); // all face the road, the big screen behind them

  function gallop() {
    const z = Z.hands, s = z.G.spot, moves = ['grab'], arg = { kind: 1, v: -1, lead: 0, k: .8 }; let R = null, hop = 0, t = 0, lasso = 0, sway = 0;
    const me = stage({ x: s.x, y: s.y, z: s.z, yaw: s.yaw }, z, moves, arg, (dt, p) => {
      t += dt; R?.tick(); hop = max(0, hop - dt * 5); p.y = s.y + sin(hop * PI) * .11; arg.k = .62 + .38 * cos(t * 2 * PI * 2.2); lasso = max(0, lasso - dt); const w = s.yaw + sway + (lasso ? .25 * sin(t * 7) : 0); p.yaw += (w - p.yaw) * min(1, dt * 10);
    }, () => { R?.stop(); all('photo'); });
    st.camYaw = s.yaw + .42; st.camPitch = .08; if (st.camDist < 5.5) st.camDist = 6;
    R = rhythm(K, { song: SONGS.gallop, sound: snd, lanes: [0, 2, 3], notes: chart(SONGS.gallop, 9, [0, 3, 0, 3, 0, 3, 2, 2]),
      onBeat() { if (R?.combo >= 8) snd.claps(4, .14); },
      onHit(d, fine, r) { hop = 1; if (d === 2) { lasso = .8; set(moves, 'leap', 'wave'); sway = 0; arg.lead ^= 1; } else { arg.lead = d ? 1 : 0; sway = d ? .22 : -.22; set(moves, 'leap', 'grab'); } if (r.combo === 8) { say(0, '하하, 진짜 말 타는 것 같아요!'); merry(3); } if (r.combo === 20) { say(1, '이건 꼭 올려야 돼!'); merry(4); } },
      onMiss() { set(moves, 'grab'); sway = 0; },
      onEnd(r) { R = null; const q = grade(r); set(moves, 'cheer'); all('clap'); snd.applause(2.4); merry(6); setTimeout(() => act === me && snap(), 500); K.reward('horse', q > .3 ? 40 : 20, { fx: 'leisure', icon: '🐎' }).then(() => K.toast(q > .8 ? '두 손 아래에서 말 한 마리 제대로 몰았어요!' : q > .3 ? '달그닥달그닥, 다들 웃으며 찍어 줬어요' : '말이 자꾸 딴 데로 가네요. 그래도 찍혔어요!')); setTimeout(() => { if (act === me) me.stop(); }, 3400); } });
    if (!folk.length) call('hands', friends()); say(0, '찍을게요, 준비!'); return me;
  }
  const friends = () => { const s = Z.hands.G.spot; return [[-.7, 3.4], [.75, 3.7]].map(([a, b]) => { const p = local(s, a, b); return { ...p, yaw: atan2(s.x - p.x, s.z - p.z), does: 'photo' }; }); };
  /** What a friend's phone saw: the middle of the picture on screen for a moment. Not kept */
  const snap = () => { requestAnimationFrame(() => requestAnimationFrame(() => { try { const s = g.renderer.domElement, w = min(s.width, s.height * .8), h = w * 1.2 > s.height ? s.height : w * 1.2, c = D.createElement('canvas'), k = 300 / h; c.width = w * k | 0; c.height = 300; const x = c.getContext('2d'); x.drawImage(s, (s.width - w) / 2, (s.height - h) / 2, w, h, 0, 0, c.width, c.height); const p = x.getImageData(0, 0, c.width, c.height).data; let lit = 0; for (let i = 0; i < p.length; i += 4004) lit = max(lit, p[i]); K.cue('shutter', .5); if (lit < 8 || dead) return; c.setAttribute('aria-hidden', 'true'); c.style.cssText = 'position:fixed;right:22px;top:24%;z-index:6;max-height:38vh;border:8px solid #fff;border-bottom-width:28px;border-radius:3px;box-shadow:0 8px 28px rgba(0,0,0,.45);transform:rotate(3deg);pointer-events:none'; D.body.append(c); selfie = c; setTimeout(() => c.remove(), 4800); } catch {} })); };

  function rest(s, z, watch) {
    let t = 0, paid = 0; const a = begin(z, { stop() { pose.stop(); }, tick(dt) { t += dt; if (!watch || paid) return; if (show && show.t > 3) paid = t > 16 ? 1 : 0; if (paid) { merry(3); K.reward('wave', 25, { fx: 'leisure', icon: '🌊' }).then(() => K.toast('물결이 화면 밖으로 넘어오는 줄 알았어요')); } } });
    if (watch) { if (!show || show.t > SHOW - 18) show = { t: 0, n: 0 }; }
    const pose = K.hold({ x: s.x, y: s.y, z: s.z, yaw: s.yaw }, { seat: s.h, doing: watch ? undefined : 'hands_lap', focusY: 1.2, onStop: () => a.stop() });
    st.camYaw = s.yaw + PI + (watch ? -.12 : 0); if (watch) { st.camPitch = -.16; st.camDist = min(st.camDist, 3.2); } return a;
  }
  function stove() { const h = Z.square.G.heater, a0 = atan2(st.pos.x - h.x, st.pos.z - h.z), x = h.x + sin(a0) * .85, zz = h.z + cos(a0) * .85; let t = 0, paid = 0; const a = begin(Z.square, { stop() { pose.stop(); }, tick(dt) { t += dt; if (!paid && t > 6) { paid = 1; K.reward('stove', 20, { fx: 'shelter', icon: '🔥' }).then(() => K.toast('손끝이 녹았어요')); } } }); const pose = K.hold({ x, z: zz, y: K.ground(x, zz), yaw: a0 + PI }, { doing: 'warm', onStop: () => a.stop() }); return a; }

  let buying = false; const alive = () => !dead && !K.closed && K.onFoot();
  async function eat(kind) {
    if (buying) return; buying = true; const G = Z.square.G;
    try {
      if (kind === 'fish') {
        const i = await K.ask('겨울 붕어빵', '갓 뒤집은 판에서 김이 올라와요. 뭐로 드릴까요?', ['팥 3개 2,000원', '슈크림 3개 2,000원', '핫초코 3,000원']); if (i < 0 || !alive() || !Z.square.G || !await K.pay(i === 2 ? 3000 : 2000)) return;
        const T = G.truck; K.cue('sizzle', .3, T.x, T.z); const ok = await g.hands?.do?.('take', { x: T.cx, y: T.y + 1.12, z: T.cz }, { hand: 'cup', away: .55, hold: .35 }); if (!alive()) return;
        g.hands?.react?.(i === 2 ? 'sip' : 'snack', { seconds: i === 2 ? 3.4 : 4.4, arg: i === 2 ? { need: 'cup' } : null }); await wait(2600); if (dead) return; K.toast(['앗 뜨거! 꼬리까지 팥이 꽉 찼어요', '겉은 바삭, 속은 크림이 주르륵', '두 손으로 감싸니 손부터 녹아요'][i]); await K.reward('fish', 25, { fx: 'eat', icon: i === 2 ? '☕' : '🐟' });
      } else {
        const C = G.cart; if (!await K.pay(1500)) return; await g.hands?.do?.('pick_up', { x: C.px, y: C.py, z: C.pz }, { hand: 'pinch', away: .6, hold: .4 }); if (!alive()) return; g.hands?.react?.('snack', { seconds: 4.4 }); await wait(4500); if (!alive()) return;
        g.hands?.react?.('sip', { seconds: 3.2 }); K.toast('종이컵 국물 한 모금, 속까지 뜨끈해요'); await K.reward('broth', 20, { fx: 'eat', icon: '🍢' });
      }
    } finally { buying = false; }
  }

  function pedal(b) {
    const z = Z.north, arg = { angle: 0, saddle: .92 }; let v = 0, foot = -1, paid = 0, told = 0; const el = D.createElement('div'); el.className = 'cxr'; el.translate = false; el.style.width = '220px'; el.innerHTML = '<div class="h"><span></span><b></b></div><div class="l" style="height:62px"><button data-s="←"></button><button data-s="→"></button></div>'; const [txt, pc] = el.querySelectorAll('.h>*'); txt.textContent = K.tr('왼발 오른발 번갈아!');
    const push = i => { if (i === foot) return; foot = i; v = min(11, v + 1.5); snd.tone(180 + energy * 420, .035, .09, 'square'); btn[i].classList.add('on'); setTimeout(() => btn[i].classList.remove('on'), 90); }, btn = [...el.querySelectorAll('button')]; btn.forEach((q, i) => q.addEventListener('pointerdown', e => { e.preventDefault(); push(i); }));
    const key = e => { const i = ['ArrowLeft', 'ArrowRight'].indexOf(e.code); if (i < 0) return; e.preventDefault(); e.stopImmediatePropagation(); if (e.type === 'keydown' && !e.repeat) push(i); }; addEventListener('keydown', key, true); addEventListener('keyup', key, true); rhythmCss(); D.body.append(el);
    if (litT > 0) { litT = 0; energy = .3; } const a = begin(z, { stop() { pose.stop(); removeEventListener('keydown', key, true); removeEventListener('keyup', key, true); el.remove(); }, tick(dt) {
      v = max(0, v - dt * (1.6 + v * .32)); arg.angle += v * dt; if (paid) return; energy = max(.05, min(1, energy + (v * .024 - .022) * dt)); const p = floor(energy * 100); if (p !== told) { if (floor(p / 25) > floor(told / 25) && told) { snd.tone(520 + p * 4, .09, .4); merry(1); } told = p; pc.textContent = p + '%'; }
      if (energy >= 1) { paid = 1; litT = 90; [0, 1, 2, 3, 4].forEach(i => setTimeout(() => snd.tone([523, 659, 784, 988, 1319][i], .09, .7), i * 120)); snd.applause(2); merry(5); K.reward('pedal', 35, { fx: 'leisure', icon: '🎄' }).then(() => K.toast('꼭대기 별까지 불이 들어왔어요!')); st.camPitch = max(-.12, st.camPitch - .2); setTimeout(() => a.stop(), 3500); } } });
    const pose = K.hold({ ...b }, { doing: 'cycle', arg, focusY: 1.5, onStop: () => a.stop() }); st.camYaw = b.yaw + PI - .55; st.camPitch = .02; st.camDist = max(st.camDist, 6); return a;
  }
  const rhythmCss = () => { if (!D.getElementById('cxr-css')) rhythm(K, { song: SONGS.neon, notes: [[9, 0]] }).stop(); };

  // ---- E
  const Q = {
    dance: { r: 4.6, icon: '💃', label: '', run: dance, x: SQ.x, z: SQ.z }, horse: { r: 1.5, icon: '🐎', label: '두 손 아래에서 말춤 추기', run: gallop, x: HD.x, z: HD.z },
    truck: { r: 1.9, icon: '🐟', label: '붕어빵 사 먹기', run: () => eat('fish') }, cart: { r: 1.7, icon: '🍢', label: '어묵 하나 1,500원', run: () => eat('broth') }, stove: { r: 1.6, icon: '🔥', label: '난로 쬐기', run: stove },
    seat: { r: 1.5, icon: '🪑', label: '', run: () => rest(Q.seat.at, Q.seat.of, Q.seat.watch) }, pedal: { r: 1.5, icon: '🚲', label: '페달 밟아 트리 밝히기', run: () => pedal(Q.pedal.at) }, quit: { r: 9, icon: '⏹️', label: '그만하기', run: () => act?.stop() },
  };
  const seatNear = (arr, z, watch, out) => { let b = null, bd = 1.5; for (const s of arr) if (!s.taken) { const d = hypot(s.x - st.pos.x, s.z - st.pos.z) + abs(s.y - st.pos.y) * .6; if (d < bd) { bd = d; b = s; } } if (!b) return; const q = Q.seat; q.at = b; q.of = z; q.watch = watch; q.x = b.x; q.z = b.z; q.label = watch ? '앉아서 큰 화면 보기' : '계단에 앉기'; if (z === Z.north) q.label = '벤치에 앉기'; K.prompt(out, q); };
  function near(x, z, out) {
    if (act) { Q.quit.x = st.pos.x; Q.quit.z = st.pos.z; K.prompt(out, Q.quit); return; } if (!K.onFoot() || buying) return;
    let G = Z.square.G; if (G && dist(Z.square) < 45) { Q.dance.label = between(PARTY) ? '랜덤 댄스에 끼기' : '스피커 켜고 춤추기'; K.prompt(out, Q.dance); if (shops) { Q.truck.x = G.truck.x; Q.truck.z = G.truck.z; Q.cart.x = G.cart.x; Q.cart.z = G.cart.z; K.prompt(out, Q.truck); K.prompt(out, Q.cart); } Q.stove.x = G.heater.x; Q.stove.z = G.heater.z; K.prompt(out, Q.stove); if (hypot(x - SQ.x, z - SQ.z) > 5.2) { seatNear(G.bench, Z.square, true, out); seatNear(G.seats, Z.square, false, out); } }
    G = Z.hands.G; if (G && dist(Z.hands) < 40) { K.prompt(out, Q.horse); seatNear(G.seats, Z.hands, false, out); }
    G = Z.north.G; if (G && dist(Z.north) < 30) { for (const b of G.bikes) if (hypot(b.x - x, b.z - z) < 1.6) { Q.pedal.at = b; Q.pedal.x = b.x; Q.pedal.z = b.z; K.prompt(out, Q.pedal); break; } seatNear(G.seats, Z.north, false, out); }
  }

  // ---- every frame
  const screen = () => { const o = g.scene.getObjectByName('lm-near-samseong-artium'); let m = null; o?.traverse(q => { if (!m && q.isMesh) m = q; }); return m ? (screenOf = o) : null; }; let screenOf = null;
  function tick(dt) {
    clock += dt; act?.tick?.(dt); if (folk.length) stepFolk(dt);
    if ((tHalf += dt) > .5) {
      tHalf = 0; let name = '', nd = 95;
      // one place at a time is drawn: the nearest, kept until another is clearly nearer. Buildings stand between them
      for (const k in Z) if (!lead0 || dist(Z[k]) < dist(Z[lead0]) - 15) lead0 = k; const porch = hypot(st.pos.x - DOOR.x, st.pos.z - DOOR.z) < 90;
      for (const k in Z) { const z = Z[k], d = dist(z); if (!z.G && !z.busy && !z.bad && d < z.r) open(z); else if (z.G && d > z.r + 60) close(z); else if (z.G) { z.G.still.visible = z.G.glow.visible = k === lead0 && d < (porch ? 150 : z.r + 20); if (!act && d < 120 && clock > (z.next || 0)) { z.next = clock + 3; if (sample(z).some((v, i) => abs(v - z.h[i]) > .2)) { close(z); continue; } } if (d < nd) { nd = d; name = k; } } }
      stalls(between(OPEN)); if (name && (leadT += 1) % 4 === 0) lead(Z[name]); crowd(name); const party = between(PARTY), want = name === 'square' && nd < 34 && party ? 'square' : name === 'hands' && nd < 30 && hour() >= 9 && hour() < 23 ? 'hands' : '';
      if (folkZone && want !== folkZone && (nd > 40 || folkZone !== name) && !act) dismiss(); if (want && !folkZone && !act) call(want, want === 'square' ? pair().map(s => ({ ...s, does: 'dance' })) : friends());
      if (folkZone && !act && nd < 14 && random() < .06) say(random() < .5 ? 0 : 1, folkZone === 'square' ? '들어와서 같이 춰요!' : '저기 손 밑에 서 봐요!');
      const k = g.env?.tod === 'night' ? 1 : K.dark(); if (abs(k - lastDark) > .03) { lastDark = k; mat.still.emissiveIntensity = k * .6; for (const n in Z) Z[n].G?.night(k); treeT = 9; }
    }
    const N = Z.north.G; if (N && dist(Z.north) < 150) { if (litT > 0) litT -= dt; else if (act?.z !== Z.north) energy += (.3 - energy) * min(1, dt * .25); if ((treeT += dt) > .11) { treeT = 0; N.light(litT > 0 ? 1 : energy, lastDark, clock); } }
    const S = Z.square.G; if (!S) return;
    if (!show) { if (dist(Z.square) < 110 && (idle -= dt) <= 0) show = { t: 0, n: 0 }; }
    else { const o = screenOf?.parent ? screenOf : screen(); show.t += dt; if (show.t >= SHOW || !o) { if (show.t >= SHOW) { waveOff(S); idle = REST; show = null; } } else if (S.glow.visible) { const t = show.t; if (half = !half) waveShow(S, o.matrixWorld, t, soft((t - 3) / 9) * soft((SHOW - t) / 7), soft(t / 1.6) * soft((SHOW - t) / 1.6)); if (t > 1.2 + show.n * 15) { show.n++; if (dist(Z.square) < 60) snd.surf(.16, 6); } } }
  }
  return {
    near, tick, Z, get act() { return act; }, get folk() { return folk; }, get show() { return show; }, set show(v) { show = v; },
    dispose() { dead = true; act?.stop(); dismiss(); for (const k in Z) close(Z[k]); const c = K.coll(); if (c && list && c.outdoorVisitors === list) delete c.outdoorVisitors; if (selfie) selfie.remove?.(); snd.free(); mat.free(); },
  };
}
