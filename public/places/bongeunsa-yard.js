// Bongeunsa, a temple on the slope of Sudosan in Samseong-dong, Seoul (37.5150 N, 127.0575 E): the yard round the halls that the game already has.
//   The way in under strings of paper lanterns, stairs beside the lecture hall, the yard with the wish lanterns, a spring, the bell pavilion,
//   a maru with a wind bell, the square of the Maitreya with its wall of small figures, pines. To do: three bows, water, a wish, the evening
//   bell, sitting on the maru, walking round the pagoda.
// Sources: outlines of halls, paths, wood, parking, the statue's place and heading (130 degrees), the curved wall behind it: OpenStreetMap
//   contributors (ODbL). Look of path, lanterns, bell pavilion, stone lanterns, wall of figures: photographs on Wikimedia Commons, only looked at.
// Estimates (추정): places of bell pavilion, spring, pond, maru, wish rack and pines; all sizes and heights of steps, walls and roofs; how many lanterns
//   hang (far fewer than in summer); hours 5 to 8 pm for the bell; 5,000 won for a wish lantern. At the temple itself the bell is struck by monks.
import { pictures } from './bongeunsa-yard-art.js';
import { build, PAGODA } from './bongeunsa-yard-build.js';
import { speak, bubble } from '../street/encounters.js';
import { solidsOf } from '../traffic-ext/moving-solids.js';

const { sin, cos, atan2, hypot, min, max, PI, random } = Math, ID = 'bongeunsa-yard', FAR = 300, NEAR = 130;
const ease = k => { k = max(0, min(1, k)); return k * k * (3 - 2 * k); }, wait = ms => new Promise(r => setTimeout(r, ms));
const NIGHT = { night: 1, sunset: .45 }; // K.dark() follows the sun at dusk and dawn only
const WISH = [['가족이 건강하기를', '그 마음, 등불이 오래 밝혀 줄 거예요'], ['하는 일이 잘 풀리기를', '애쓴 만큼 꼭 돌아올 거예요'], ['오늘 하루가 평온하기를', '좋은 소원이네요. 저도 같은 걸 빌었어요']];

export async function create(K) {
  const { THREE, g } = K, st = g.st, P = st.pos;
  // the slope is refined when its tiles arrive: wait until the heights stay the same
  const probe = () => [[7050, 5760], [7009, 5676], [6966, 5722], [6912, 5669]].reduce((a, p) => a + K.ground(...p), 0);
  for (let a = probe(), same = 0, i = 0; i < 24 && same < 3 && !K.closed; i++) { await wait(350); const b = probe(); same = Math.abs(a - b) < .01 && b > 40 ? same + 1 : 0; a = b; }
  if (K.closed) return {};
  // the halls become walls a little after the city opens: their outlines decide what is built where
  for (; !K.closed && !K.coll()?.hits?.({ x: 6906, z: 5699 }, .5);) await wait(400); if (K.closed) return {};
  const home = !!K.coll()?.hits?.({ x: 6899, z: 5658 }, .5), art = pictures(THREE, K.low), W = build(K, home), Z = W.Z, at = Z.spots; // home: the statue model stands at its true place
  const day = new THREE.MeshStandardMaterial({ vertexColors: true, map: art.map, roughness: .88 }), lit = new THREE.MeshStandardMaterial({ vertexColors: true, map: art.map, alphaTest: .4, side: THREE.DoubleSide, emissiveMap: art.glow, emissive: new THREE.Color('#ffffff'), emissiveIntensity: 0, roughness: .72 });
  day.polygonOffset = true; day.polygonOffsetFactor = day.polygonOffsetUnits = -1;
  const still = K.add(W.S.mesh(day, 'place-' + ID + '-levels')), soft = K.add(W.P.mesh(lit, 'place-' + ID + '-glow')); soft.castShadow = false; for (const m of [still, soft]) m.userData.place = ID;
  K.solid(W.solids);
  const R = solidsOf(K.coll()), groups = new Map(), floors = []; for (const { F, p } of W.parts) { if (!groups.has(F)) groups.set(F, []); groups.get(F).push(p); }
  if (R) for (const [F, list] of groups) { const b = R.add(list); R.move(b, F.x, 0, F.z, sin(F.yaw), cos(F.yaw)); floors.push(b); }

  // ---- small things of the second mesh
  const pos = soft.geometry.attributes.position; pos.setUsage(THREE.DynamicDrawUsage);
  function put(name, x, y, z, yaw = 0, pitch = 0) { const m = W.movers[name], a = pos.array, c = cos(yaw), s = sin(yaw), cp = cos(pitch), sp = sin(pitch); for (let i = 0; i < m.n; i++) { const o = (m.from + i) * 3, X = m.rest[i * 3], Y0 = m.rest[i * 3 + 1], Z0 = m.rest[i * 3 + 2], Y = Y0 * cp - Z0 * sp, V = Y0 * sp + Z0 * cp; a[o] = x + X * c + V * s; a[o + 1] = y + Y; a[o + 2] = z - X * s + V * c; } pos.addUpdateRange?.(m.from * 3, m.n * 3); pos.needsUpdate = true; }
  const L = Z.log, logAt = u => { const q = L.p(u, L.H + (u - .8) * (u - .8) * .12, L.v); put('log', q[0], q[1], q[2], L.yaw); };
  const lamp = on => { const s = Z.slot; put('lamp', s[0], on ? s[1] : -500, s[2]); };
  const ladleHome = () => { const [q, y] = Z.ladleRest; put('ladle', q[0], q[1], q[2], y + 2.2, -.25); };
  logAt(.8); ladleHome(); lamp(K.times('wish') > 0); put('chime', ...Z.chime.at, Z.chime.yaw);

  // ---- people: guests of the street crowd
  const folk = [], spare = (id, x, z, yaw, o = {}) => { const q = { id: ID + id, uid: ID + id, x, z, y: K.ground(x, z), yaw, face: yaw, home: yaw, mode: 'stand', p: random(), smile: .25, gest: 'none', gestT: 0, h: 0, ...o }; folk.push(q); return q; };
  const bow = at.bow, side = bow.F.at(1.7, 9.3), prayer = spare('-prayer', side[0], side[1], bow.yaw, { age: 61, sex: '여자' }); prayer.y = bow.y;
  const keeper = spare('-keeper', ...(q => q)(at.wish.F.at(-1.5, 1.35)), at.wish.F.yaw + .5, { age: 56, sex: '여자', duty: true, col: 0x6f7376 });
  const monk = at.bell.F.at(-2.6, 1.7), bellman = spare('-bell', monk[0], monk[1], at.bell.F.yaw + 2.2, { age: 47, sex: '남자', duty: true, col: 0x74777a }); bellman.y = at.bell.y;
  const round = [0, 2.4].map((a, i) => spare('-round' + i, PAGODA.x + sin(a) * 4.3, PAGODA.z + cos(a) * 4.3, 0, { age: 34 + i * 30, sex: i ? '여자' : '남자', a }));
  const comers = [0, 1].map(i => spare('-way' + i, 7047 + i, 5751 + i * .5, 0, { age: 28 + i * 3, sex: i ? '남자' : '여자', k: .3 }));
  const WAY = [[7055.4, 5774], [7049, 5760], [7043.8, 5740]], talk = (q, t, s = 5) => { q.height = 1.62; speak(q, K.tr(t), s); };
  const nod = (q, name = 'bow', s = 2) => { q.gest = name; q.gestT = s; };
  function people(dt) {
    for (const q of folk) { if (q.gestT > 0 && (q.gestT -= dt) <= 0) q.gest = 'none'; if (q.lk && q.own !== q.lk) { q.own = q.lk; try { Object.defineProperty(q.lk, 'gesture', { get: () => q.gest, set() {}, configurable: true }); } catch {} } bubble(q, dt); const w = atan2(sin(q.face - q.yaw), cos(q.face - q.yaw)); q.yaw += w * min(1, dt * 5); }
    if (act?.name !== 'bow') { prayer.t = (prayer.t ?? 3) - dt; if (prayer.t < 0) { prayer.t = 7 + random() * 5; nod(prayer, 'bow_deep', 3); } }
    for (const q of round) { if (q.gestT > 0) { q.mode = 'stand'; continue; } const ahead = hypot(q.x - P.x, q.z - P.z) < 1 && (sin(q.yaw) * (P.x - q.x) + cos(q.yaw) * (P.z - q.z)) > 0; q.mode = ahead ? 'stand' : 'walk'; if (ahead) continue; q.a -= dt * .62 / 4.3; q.x = PAGODA.x + sin(q.a) * 4.3; q.z = PAGODA.z + cos(q.a) * 4.3; q.y = K.ground(q.x, q.z, q.y); q.face = q.a - PI / 2; }
    comers.forEach((q, i) => { const d = q.back ? -1 : 1; q.k += d * dt * .9 / 38; if (q.k > .98 || q.k < .02) { q.back = q.k > .5; q.k = max(.02, min(.98, q.k)); } const v = q.k * 2, n = min(1, Math.floor(v)), f = v - n, a = WAY[n], b = WAY[n + 1], o = i ? .55 : -.55, yaw = atan2((b[0] - a[0]) * d, (b[1] - a[1]) * d); q.x = a[0] + (b[0] - a[0]) * f + cos(yaw) * o; q.z = a[1] + (b[1] - a[1]) * f - sin(yaw) * o; q.y = K.ground(q.x, q.z, q.y); q.face = yaw; q.mode = 'walk'; });
  }
  let mine = false; const leave = () => { const c = K.coll(); if (c?.outdoorVisitors === folk) delete c.outdoorVisitors; mine = false; };

  // ---- one thing at a time: the pose, what E does now, and a clean end when the player walks off
  let act = null, key = null;
  function begin(name, spot, o, tick, end) {
    act?.stop(); const a = act = { name, t: 0, on: true, tick, stop() { if (!a.on) return; a.on = false; if (act === a) { act = null; key = null; } a.pose.stop(); end?.(); } };
    a.pose = K.hold({ x: spot.x, y: spot.y, z: spot.z, yaw: spot.yaw }, { ...o, onStop: () => a.stop() }); return a;
  }
  const doing = (n, o = {}) => { const s = st.seat; if (s && act?.on) s.doing = n ? { do: n, arg: o.arg || {}, at: o.at, side: o.side || 'R', still: true, fresh: true } : null; };
  const e = (icon, label, run) => { key = { x: P.x, z: P.z, r: 3, icon, label, low: -3, run: () => { const f = run; key = null; f(); } }; };
  const later = (a, s, f) => { a.next = [a.t + s, f]; };
  const run = a => { if (a.next && a.t >= a.next[0]) { const f = a.next[1]; a.next = null; f(); } };

  function bows() {
    let n = 0; const s = at.bow, down = { x: s.x + sin(s.yaw) * .72, y: s.y + .06, z: s.z + cos(s.yaw) * .72 };
    const a = begin('bow', s, { doing: 'polite', focusY: 1.1 }, () => run(a)); st.camYaw = s.yaw + PI + .5; st.camPitch = -.12;
    const ask = () => { doing('polite'); e('🙏', ['첫 번째 절 올리기', '두 번째 절 올리기', '세 번째 절 올리기'][n], one); };
    const one = () => { doing('tend', { at: { p: down } }); nod(prayer, 'bow_deep', 3); later(a, 2.9, () => { n++; doing('bow'); K.cue('temple_bell', .05 + n * .02, s.x, s.z); later(a, 1.7, () => { if (n < 3) return ask(); doing('polite'); talk(prayer, '성불하세요'); nod(prayer); later(a, 1.4, () => { a.stop(); K.toast('세 번의 절을 마쳤어요. 마음이 조금 가벼워졌어요'); K.reward('bow', 40, { fx: 'fun', icon: '🙏' }); }); }); }); };
    ask();
  }
  function drink() {
    const s = at.spring, b = s.bowl, arg = { p: [-.1, .85, .45], lift: 0, near: 1 }; let paid = false, dip = false;
    const a = begin('drink', s, { focusY: 1.2 }, () => {
      const t = a.t; arg.p[1] = b[1] - P.y + .10 - .1 * ease((t - .5) / .4) + .1 * ease((t - 1.1) / .4); arg.lift = ease((t - 1.7) / .9) - ease((t - 4.4) / .8);
      if (!dip && t > .9) { dip = true; K.cue('puddle', .3, s.x, s.z); }
      if (t > .15 && arg.at) { const q = arg.at, c = cos(st.yaw), v = sin(st.yaw); put('ladle', P.x + q[0] * c + (q[2] + .02) * v, P.y + q[1] + .02, P.z - q[0] * v + (q[2] + .02) * c, st.yaw + .3, -.05 + 1.1 * (arg.tilt || 0)); }
      if (!paid && t > 5.4) { paid = true; a.stop(); K.toast('물이 차고 달아요'); K.reward('spring', 20, { fx: 'reststop', icon: '💧' }); }
    }, ladleHome);
    doing('drink', { arg });
  }
  async function wish() {
    talk(keeper, '소원 하나 골라서 등에 달아 보세요', 6); const i = await K.ask('소원 등', '등 하나에 5,000원이에요. 어떤 소원을 달까요?', WISH.map(w => w[0]), '다음에'); if (i < 0 || K.closed || act || K.away(at.wish) > 4 || !K.onFoot()) return;
    if (!await K.pay(5000) || K.closed) return; const s = at.wish, h = s.hang; lamp(false);
    const ok = await (g.hands?.do?.('use_at', { x: h[0], y: h[1] + .12, z: h[2] }, { stand: { x: s.x, z: s.z }, hand: 'pinch', via: 'index', reach: .7, hold: 1.3, back: .5, palm: [-.3, .2, 1], touch: () => { lamp(true); K.cue('switch', .25, s.x, s.z); } }) ?? true); if (K.closed) return; lamp(true); void ok;
    talk(keeper, WISH[i][1], 6); nod(keeper); K.reward('wish', 40, { fx: 'fun', icon: '🏮' }); K.toast('소원 등을 달았어요. 해가 지면 불이 들어와요');
  }
  const evening = () => { const h = K.hour(); return h >= 17 && h < 20; };
  function bell() {
    let n = 0, swing = null, hum = 0; const s = at.bell, grip = { x: 0, y: 0, z: 0 }, hand = u => { const q = L.p(u + .5, L.H + .1, L.v + .1); grip.x = q[0]; grip.y = q[1]; grip.z = q[2]; };
    hand(.8); const a = begin('bell', s, { focusY: 1.3 }, dt => {
      run(a); hum = max(0, hum - dt); if (!swing) return; const t = a.t - swing.t, u = t < 1.1 ? .8 + .42 * ease(t / 1.1) : t < 1.5 ? 1.22 - .8 * ((t - 1.1) / .4) ** 2 : .42 + .38 * ease((t - 1.5) / 1.1) + .05 * sin((t - 1.5) * 5) * Math.exp(-(t - 1.5) * 2); logAt(u); hand(u);
      if (!swing.hit && t >= 1.5) { swing.hit = true; n++; K.cue('temple_bell', .95, s.x, s.z); for (const q of folk) if (hypot(q.x - P.x, q.z - P.z) < 90 && q !== bellman) { q.face = atan2(s.x - q.x, s.z - q.z); nod(q, 'bow', 2.4); } }
      if (t > 3) { swing = null; logAt(.8); n < 3 ? ready() : later(a, .6, () => { a.stop(); talk(bellman, '좋은 소리였어요. 끝까지 들어 보세요'); nod(bellman); K.toast('종소리가 코엑스 쪽으로 길게 퍼져요'); K.reward('bell', 50, { fx: 'fun', icon: '🔔' }); }); }
    }, () => { logAt(.8); for (const q of [prayer, keeper]) q.face = q.home; });
    st.camYaw = s.yaw + PI - .9; st.camPitch = -.05; const ready = () => e('🔔', ['당목을 당겨 종 치기', '한 번 더 치기', '마지막으로 치기'][n], () => { swing = { t: a.t }; });
    doing('hold_at', { at: { p: grip }, arg: { how: 'handle' } }); talk(bellman, '세 번만, 천천히 치세요', 6); ready();
  }
  function maru() {
    const s = at.maru; let rung = 1, paid = false; const a = begin('maru', s, { seat: s.seat, doing: 'hands_lap', focusY: 1.0 }, dt => {
      run(a); if ((rung -= dt) < 0) { rung = 4 + random() * 4; a.gust = 1.6; window.__koopSfx?.cue?.('temple_bell', .10, Z.chime.at[0], Z.chime.at[2], { rate: 3.6 + random() * .5 }); }
      if (!paid && a.t > 12) { paid = true; K.toast('풍경 소리 너머로 도시가 조용해졌어요'); K.reward('maru', 30, { fx: 'reststop', icon: '🎐' }); }
    }); st.camYaw = s.yaw + PI + .25; st.camPitch = -.02; K.toast('가만히 앉아 풍경 소리를 들어 보세요. 움직이면 일어나요');
  }
  // walking round the pagoda, clockwise: free to walk, the laps are counted
  let laps = null; const PG = { x: PAGODA.x, z: PAGODA.z };
  function tour() { laps = { a: atan2(P.x - PG.x, P.z - PG.z), sum: 0, n: 0, idle: 0 }; K.toast('탑을 오른쪽에 두고 세 바퀴 걸어 보세요'); }
  function lapStep(dt) {
    const d = hypot(P.x - PG.x, P.z - PG.z); if (d > 10 || !K.onFoot() || (laps.idle += dt) > 60) { laps = null; K.toast('탑돌이를 멈췄어요'); return; }
    const a = atan2(P.x - PG.x, P.z - PG.z), w = atan2(sin(laps.a - a), cos(laps.a - a)); laps.a = a; laps.sum = max(0, laps.sum + w); if (w > 0) laps.idle = 0; if (laps.sum < (laps.n + 1) * 2 * PI) return;
    laps.n++; window.__koopSfx?.cue?.('temple_bell', .12, PG.x, PG.z, { rate: 1.8 }); if (laps.n < 3) K.say('{n}바퀴 돌았어요', { n: laps.n }); else { laps = null; const q = round[0]; talk(q, '같이 도니 좋네요'); nod(q); K.toast('탑돌이 세 바퀴를 마쳤어요'); K.reward('pagoda', 40, { fx: 'fun', icon: '🪷' }); }
  }
  const free = () => !act && K.onFoot() && !g.hands?.busy, tourAt = { ...PG, r: 6.5, icon: '🪷', label: '탑돌이 하기', ok: () => free() && !laps, run: tour };
  const list = [
    { x: bow.x, z: bow.z, r: 2.6, icon: '🙏', label: '미륵대불에 삼배하기', ok: free, run: bows }, { x: at.spring.x, z: at.spring.z, r: 1.9, icon: '💧', label: '약수 떠 마시기', ok: free, run: drink },
    { x: at.wish.x, z: at.wish.z, r: 2.3, icon: '🏮', label: '소원 등 달기', ok: free, run: wish }, { x: at.bell.x, z: at.bell.z, r: 2.4, icon: '🔔', label: '저녁 종 치기', ok: () => free() && evening(), run: bell },
    { x: at.bell.x, z: at.bell.z, r: 2.4, icon: '🔔', label: '범종 보기', ok: () => free() && !evening(), run: () => { talk(bellman, '저녁 종은 5시부터 8시 사이에 쳐요'); K.toast('저녁 종은 오후 5시부터 8시 사이에 칠 수 있어요'); } },
    { x: at.maru.foot[0], z: at.maru.foot[1], r: 2.0, icon: '🎐', label: '마루에 앉기', ok: free, run: maru }, tourAt];
  let shown = true, glow = -1, sec = 0, wind = 0; const mid = { x: 6985, z: 5715 }, C = Z.chime;
  return {
    W, folk, at, home, get act() { return act; }, get laps() { return laps; }, // for tests
    near(x, z, out) { if (key && act) { K.prompt(out, key); return; } for (const q of list) K.prompt(out, q); },
    tick(dt) {
      const d = hypot(P.x - mid.x, P.z - mid.z), show = d < FAR && !st.home?.active; if (shown !== show) shown = still.visible = soft.visible = show; if (!show) { act?.stop(); if (mine) leave(); return; }
      const k = max(K.dark(), NIGHT[g.env?.tod] || 0); if (Math.abs(k - glow) > .01) { glow = k; lit.emissiveIntensity = 1.15 * k; }
      if ((sec -= dt) < 0) { sec = .5; const c = K.coll(), want = d < NEAR && !(K.hour() >= 22 || K.hour() < 5); if (c && want && !c.outdoorVisitors) c.outdoorVisitors = folk; mine = c?.outdoorVisitors === folk; if (mine && !want) leave(); }
      if (mine) people(dt); if (act) { act.t += dt; act.tick?.(dt); } if (laps) lapStep(dt);
      wind += dt; if (hypot(P.x - C.at[0], P.z - C.at[2]) < 22) { const gust = act?.gust > 0 ? (act.gust -= dt) : 0; put('chime', C.at[0], C.at[1], C.at[2], C.yaw + .3 * sin(wind * 1.1), .10 * sin(wind * 1.7) + .28 * gust * sin(wind * 9)); }
    },
    dispose() { act?.stop(); leave(); for (const q of folk) q.el?.remove(); for (const b of floors) R.remove(b); art.map.dispose(); art.glow.dispose(); },
  };
}
