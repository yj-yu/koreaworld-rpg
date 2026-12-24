// Dongdaemun after dark. (1) Saebit Market, the yellow tents by apM Place on the south side of Eulji-ro: they go up from 20:00, stand
//   until about 2:00 and are folded away by 3:00; by day the pavement is empty. (2) The wholesale trade on the pavement east of
//   DDP: big bundles by region, porters, loaded motorbikes, lorries and a coach of provincial buyers, 20:00 to 5:00, not on
//   Saturday nights. Only the nearer of the two is drawn. Facts and their sources: dongdaemun-night-rules.js.
// To do: the one good find of the night (another one every night, the sellers' words lead there) and runs for the porters.
// Estimates: which tent stands where, how many bundles, pay and prices, the order in which the tents go up.
import { builder } from './dongdaemun-night-build.js';
import { art, SIGNS } from './dongdaemun-night-art.js';
import * as R from './dongdaemun-night-rules.js';
const { sin, cos, hypot, atan2, max, min, round, floor, PI } = Math, hash = R.hash;
const WINDS = ['북쪽', '동쪽', '남쪽', '서쪽'];
// where the work goes to on the west pavement, three receiving stalls and three bays for lorries to the provinces
const PLACES = [[3041.6, -101], [3040, -86], [3036.6, -66], [3046.6, -92], [3045.6, -78], [3043.2, -62]], START = [3043.6, -118.6];

export async function create(kit) {
  const { THREE, st } = kit, G = () => globalThis.__game, tr = kit.tr, coll = kit.coll, frameOf = () => new Promise(requestAnimationFrame);
  const s = new kit.Shape(THREE, { w: 1024, h: 1024 }), A = art(s); await frameOf();
  const B = builder(s, A, THREE, kit.ground), probe = { x: 0, y: 0, z: 0 };
  const free = (x, z, r) => { probe.x = x; probe.z = z; probe.y = kit.ground(x, z); coll.push(probe, r, probe.y + .5); return hypot(probe.x - x, probe.z - z) < .03 && coll.kindAt?.(x, z) !== 1; };

  // ---- (1) four rows of tents, two lanes between them. u runs along the side street, v towards the building
  const U = [-.464, .886], V = [.886, .464], spots = [];
  [[5, 1], [10.6, -1], [13.1, 1], [18.6, -1]].forEach(([v, way], row) => { for (let i = 0; i < 13; i++) {
    const u = 9 + i * 3.04 + (hash(row, i) - .5) * .12, w = v + (hash(row, i, 2) - .5) * .3, x = 2672 + U[0] * u + V[0] * w, z = 74 + U[1] * u + V[1] * w, yaw = atan2(V[0] * way, V[1] * way) + (hash(row, i, 5) - .5) * .09;
    if (z < 128 && [[0, 0], [-1.2, -.9], [1.2, -.9], [-1.2, 1], [1.2, 1]].every(([a, d]) => free(x + a * cos(yaw) + d * sin(yaw), z - a * sin(yaw) + d * cos(yaw), .3))) spots.push({ x, z, yaw, row, i, k: spots.length });
  } });
  // those with something to rummage through go up first
  const dig = spots.filter((q, k) => k % 4 === 1).slice(0, 10), order = [...dig, ...spots.filter(q => !dig.includes(q)).sort((a, b) => hash(a.k, 3) - hash(b.k, 3))], tentMarks = [0];
  for (let k = 0; k < order.length; k++) { const q = order[k]; q.P = B.tent(q.x, q.z, q.yaw, q.k); tentMarks.push(s.i.length); if (k % 16 === 15) await frameOf(); }
  const tentMesh = s.mesh({ side: THREE.DoubleSide, alphaTest: .45, roughness: .75 }), tris = [s.out.geometry.index.count / 3]; kit.scene.add(tentMesh); await frameOf();
  // warm light of the bulbs on the pavement before each tent
  const dot = document.createElement('canvas'); dot.width = dot.height = 64; { const c = dot.getContext('2d'), g = c.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,190,105,1)'); g.addColorStop(.45, 'rgba(255,170,80,.42)'); g.addColorStop(1, 'rgba(255,150,60,0)'); c.fillStyle = g; c.fillRect(0, 0, 64, 64); }
  const poolMat = new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(dot), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, color: 0x000000, polygonOffset: true, polygonOffsetFactor: -2 });
  const pool = new THREE.InstancedMesh(new THREE.PlaneGeometry(6, 5.4).rotateX(-PI / 2), poolMat, order.length), M = new THREE.Matrix4();
  order.forEach((q, k) => { const p = q.P(0, .07, 1.7); pool.setMatrixAt(k, M.makeRotationY(q.yaw).setPosition(p[0], kit.ground(p[0], p[2]) + .07, p[2])); }); pool.matrixAutoUpdate = false; pool.computeBoundingSphere(); kit.scene.add(pool);

  // ---- (2) the wholesale pavement. First what stays by day, then the trade in the order in which it builds up
  B.cart(3040.2, -113.6, .1, 1, 0); B.cart(3035.6, -58, 2.9, 3, 0); const tradeMarks = [s.i.length], step = () => tradeMarks.push(s.i.length), walls = [], block = (P, w, l, h) => walls.push([tradeMarks.length, { x: P.x, z: P.z, w, d: l, yaw: P.yaw, y0: P.y - .3, y1: P.y + h }]);
  const pile = (x, z, yaw, n, k) => { const P = B.frame(x, z, yaw), w = min(3, n); for (let i = 0; i < n; i++) { const lay = i / 6 | 0, j = i % 6; B.bag(P((j % 3 - (w - 1) / 2) * .86 + (hash(k, i) - .5) * .12 + (lay & 1) * .2, lay * .55, (j / 3 | 0) * .7 - .3), .84, .5 + .16 * hash(k, i, 5), .7, yaw + (hash(k, i, 2) - .5) * .35, hash(k, i, 4) * 4 | 0); } block(P, w * .86, n > 3 ? 1.5 : .8, n > 12 ? 1.7 : n > 6 ? 1.1 : .6); };
  block(B.lorry(3044.9, -124.2, 0, 1, 13), 1.8, 5, 2); step();
  PLACES.forEach(([x, z], i) => { const e = i < 3 ? PI / 2 : -PI / 2, dx = i < 3 ? -1.1 : 1; pile(x + dx, z + 1.5, e, i < 3 ? 6 : 12, i); B.board(x + dx * 1.1, z - .5, PI, i); step(); });
  block(B.lorry(3061.8, -74, PI, 2, 16), 1.8, 5, 2); step(); block(B.coach(3066.6, -92, PI), 2.6, 11.7, 3); step();
  [[3047, -108, .25], [3046.7, -106.4, .3], [3035.4, -72.5, 1.9], [3040.6, -63.5, .3]].forEach(([x, z, yaw], k) => { block(B.frame(x, z, yaw), .7, 2, 1.4); B.bike(x, z, yaw, k); step(); });
  [[3041, -93.5, .5, 2], [3037.6, -76.2, 2.4, 3], [3042.6, -70, .2, 2], [3059.6, -80, 1.2, 3]].forEach(([x, z, yaw, n], k) => { block(B.frame(x, z, yaw), .8, 1.2, 1.5); B.cart(x, z, yaw, k, n); step(); });
  [[3047.2, -113.5, 11, 0], [3046.9, -98.5, 11, 0], [3045.6, -71.5, 9, 0], [3039.7, -108.6, 8, 1], [3036.6, -79.4, 8, 1], [3059.4, -68.4, 5, 0]].forEach(([x, z, n, w], k) => { if (free(x, z, .4)) pile(x, z, w ? PI / 2 : -PI / 2, n, 20 + k); step(); });
  await frameOf();
  const tradeMesh = s.mesh(); tradeMesh.material = tentMesh.material; tris.push(tradeMesh.geometry.index.count / 3); kit.scene.add(tradeMesh);
  // bundles on the move: three porters and the player's own
  const load = B.lump.clone(); { const uv = load.attributes.uv, c = A.bags[0]; for (let i = 0; i < uv.count; i++) uv.setXY(i, c[0] + (c[2] - c[0]) * min(1, max(0, uv.getX(i))), c[1] + (c[3] - c[1]) * min(1, max(0, uv.getY(i)))); load.setAttribute('color', new THREE.BufferAttribute(new Float32Array(uv.count * 3).fill(1), 3)); }
  const moving = new THREE.InstancedMesh(load, tentMesh.material, 4); moving.frustumCulled = false; moving.matrixAutoUpdate = false; moving.castShadow = true; kit.scene.add(moving); B.done();

  // ---- hours
  const offGlow = kit.glow(tentMesh.material, 1.7), now = () => +(G()?.news?.now?.() ?? Date.now()), hour = () => kit.hour(), night = () => R.nightOf(now(), hour());
  const wd = () => R.nightWeekday(G()?.weekday ?? new Date(now() + 324e5).getUTCDay(), hour()), wet = () => /rain|storm|snow/.test(G()?.weather?.mode || '');
  let up = -1, busy = -1, slow = 0, unTents = null, unTrade = null;
  const people = [], sellers = order.filter(q => hash(q.k, 8) < .85).map((q, i) => { const p = q.P(.35 * (hash(q.k, 9) - .5), 0, -.28); return { q, n: order.indexOf(q), g: { id: 'saebit-' + i, uid: 'saebit-seller-' + i, age: 27 + floor(hash(i, 4) * 40), sex: hash(i, 6) < .5 ? '여자' : '남자', x: p[0], y: p[1], z: p[2], yaw: q.yaw, mode: 'stand', task: i % 3 ? 'till' : 'serve', p: hash(i) } }; });
  const buyers = order.filter(q => hash(q.k, 18) < .4 && !dig.includes(q)).map((q, i) => { const p = q.P(.5 * (hash(q.k, 19) - .5), 0, 1.75); return { q, n: order.indexOf(q), g: { id: 'saebit-b' + i, uid: 'saebit-buyer-' + i, age: 19 + floor(hash(i, 14) * 34), sex: hash(i, 16) < .6 ? '여자' : '남자', x: p[0], y: p[1], z: p[2], yaw: q.yaw + PI, mode: 'stand', p: hash(i, 2) } }; });
  const boss = { id: 'ddn-boss', uid: 'ddn-boss', age: 52, sex: '남자', x: 3043.4, y: kit.ground(3043.4, -120.6), z: -120.6, yaw: .3, mode: 'stand', task: 'till', p: .3 };
  // porters walk between the lorry and a pile, loaded one way: [from, to, metres walked so far, speed]
  const porters = [[[3044, -118], [3042, -84]], [[3042.8, -119], [3038.8, -68]], [[3060, -78.6], [3060.4, -69.6]]].map(([a, b], i) => ({ a, b, l: hypot(b[0] - a[0], b[1] - a[1]), t: hash(i, 77) * 40, v: 1.15 + .12 * i, rest: 5, g: { id: 'ddn-p' + i, uid: 'ddn-porter-' + i, age: 34 + i * 9, sex: '남자', x: a[0], y: kit.ground(...a), z: a[1], yaw: 0, mode: 'walk', p: .2 * i } }));
  const zero = new THREE.Matrix4().makeScale(0, 0, 0), size = new THREE.Vector3(.56, .44, .46), scaled = new THREE.Matrix4();
  for (let i = 0; i < 4; i++) moving.setMatrixAt(i, zero);
  const put = (i, x, y, z, yaw, d) => { M.makeRotationY(yaw).setPosition(x + sin(yaw) * d, y, z + cos(yaw) * d).multiply(scaled.makeScale(size.x, size.y, size.z)); moving.setMatrixAt(i, M); };

  function crowd(which, d) { // the nearest people only, and never over another module's list
    if (coll.outdoorVisitors && coll.outdoorVisitors !== people) return; people.length = 0; if (d > 150) { if (coll.outdoorVisitors === people) delete coll.outdoorVisitors; return; }
    if (which) { if (busy > 0) { people.push(boss); for (const p of porters) people.push(p.g); } }
    else { const x = st.pos.x, z = st.pos.z; for (const list of [sellers, buyers]) { for (const e of list) e.d = e.n < up ? hypot(e.g.x - x, e.g.z - z) : 1e9; list.sort((a, b) => a.d - b.d); for (let i = 0; i < (list === sellers ? 11 : 5) && list[i]?.d < 70; i++) people.push(list[i].g); } }
    coll.outdoorVisitors = people;
  }
  function refresh() {
    const h = hour(), n = round(R.tents(h) * order.length), m = R.trade(h, wd()) ? max(2, round(R.trade(h, wd()) * (tradeMarks.length - 1))) : 0;
    if (n !== up) { up = n; tentMesh.geometry.setDrawRange(0, tentMarks[n]); pool.count = n; unTents?.(); unTents = n ? kit.solid(order.slice(0, n).map(q => ({ x: q.x, z: q.z, w: 2.75, d: 2.3, yaw: q.yaw, y0: q.P.y - .3, y1: q.P.y + 2.6 }))) : null; }
    if (m !== busy) { busy = m; tradeMesh.geometry.setDrawRange(0, tradeMarks[m]); unTrade?.(); const w = walls.filter(q => q[0] <= m).map(q => q[1]); unTrade = w.length ? kit.solid(w) : null; }
    const x = st.pos.x, z = st.pos.z, a = hypot(x - 2662, z - 98), b = hypot(x - 3048, z + 90), east = b < a, k = min(1, kit.night());
    tentMesh.visible = !east && up > 0 && a < 175; pool.visible = tentMesh.visible && k > .05 && a < 120; poolMat.color.setScalar(.2 * k); tradeMesh.visible = east && b < 200; moving.visible = east && busy > 0 && b < 160 || !!job; crowd(east, min(a, b));
  }

  // ---- the find of the night
  let seen = new Set(), seenOn = -1;
  const STUFF = ['옷더미 뒤적이기', '모자 써 보기', '가방 살펴보기', '구제 상자 열어 보기', '걸린 옷 넘겨 보기'];
  const MISS = ['여기는 다 어제 본 것들이에요.', '사이즈가 하나씩 빠져 있어요.', '예쁜데 단추가 두 개 없어요.', '먼지만 한 움큼 나왔어요.', '사장님 도시락이 나왔어요. 얼른 덮어 뒀어요.'];
  const TRAIL = ['', '사장님이 턱으로 옆을 가리켜요. 바로 근처래요!', '아까 {w} 천막에서 좋은 물건을 봤대요. 멀지 않대요.', '{w} 끝에 오늘 들어온 구제 짐이 있다고 해요.'];
  async function rummage(q, i) {
    const day = night(), f = R.findOf(day, dig.length), p = q.P(0, .82, .9); if (seenOn !== day) { seen.clear(); seenOn = day; }
    const hands = G()?.hands; if (hands && !await hands.do('use_at', { x: p[0], y: p[1], z: p[2] }, { away: .75, hand: 'cup', palm: [-.3, -.9, .1], push: .07, times: 3, hold: 1.1 })) return;
    if (kit.note('found') === day) return kit.toast('오늘 보물은 벌써 찾았어요. 내일 밤엔 다른 천막에 있을 거예요.');
    seen.add(i); if (i !== f.at) { const t = dig[f.at], w = R.warmth(hypot(t.x - q.x, t.z - q.z)); kit.sfx('tap'); kit.toast(MISS[floor(hash(day, i) * MISS.length)]); return kit.toast(TRAIL[w], { w: tr(WINDS[R.wind(t.x - q.x, t.z - q.z)]) }); }
    kit.sfx('chime'); offer(day, f.item);
  }
  const bagOf = () => kit.note('finds') || [];
  function offer(day, item) {
    const [name, won] = R.FINDS[item], bag = bagOf(), lim = R.gives(day, hour(), wet(), bag.length), key = 'ask' + day, asked = kit.note(key), n = { s: tr(name) };
    const buy = async price => {
      if (!await kit.pay(price)) return false; const list = bagOf(); if (!list.includes(item)) list.push(item); kit.note('finds', list); kit.note('found', day);
      kit.act('shop', '🧥'); const first = await kit.once('find' + item, 20); kit.toast(first ? '{s}, 오늘의 발견! 모은 물건 {k}가지 가운데 {n}가지째예요.' : '{s}, 또 만났네요. 이번 것도 상태가 좋아요.', { ...n, n: list.length, k: R.FINDS.length });
    };
    const ask = pct => () => { const r = R.haggle(won, pct, lim); kit.note(key, r.ok ? r.won : -1); kit.sfx(r.ok ? 'chime' : 'tap'); kit.toast(!r.ok ? '사장님이 고개를 저어요. "그 값엔 나도 못 떼 와요."' : r.mid ? '"그럼 이렇게 해요." 사장님이 가운데서 만나 줬어요.' : '"첫눈에 알아봤으니 그렇게 줄게요."'); offer(day, item); return false; };
    const rows = asked > 0 ? [['깎은 값에 사기', asked, () => buy(asked)]] : [['부르는 값에 사기', won, () => buy(won)]];
    if (!asked) for (const p of [10, 20, 30]) rows.push([kit.fill('{p}% 깎아 달라고 하기', { p }), null, ask(p)]);
    kit.menu(kit.fill('찾았다! {s}', n), ['더미 맨 아래에서 나왔어요. 상표 없는 구제예요.', asked ? '흥정은 한 번뿐이에요.' : hour() < 12 && hour() >= 1 ? '짐 쌀 시간이라 사장님 마음이 조금 급해 보여요.' : '흥정은 딱 한 번, 늦은 밤일수록 잘 통해요.'], rows);
  }
  const album = () => kit.menu('새빛시장', ['노란 천막은 저녁 8시쯤 서기 시작해 새벽 3시 전에 모두 걷혀요.', kit.fill('지금까지 찾은 구제 {n}가지 / {k}가지', { n: bagOf().length, k: R.FINDS.length })], bagOf().map(i => ['🧥 ' + tr(R.FINDS[i][0]), '찾음', () => false]));

  // ---- a run for the porters
  let job = null, chip = null, last = [0, 0], busyHands = false, gone = false;
  const runs = () => { const r = kit.note('runs'); return r?.[0] === night() ? r[1] : 0; };
  function work() {
    const run = runs(), day = night(); if (run >= R.RUNS) return kit.toast('오늘 짐은 다 나갔어요. 내일 밤에 또 봐요!');
    kit.menu('상차 반장', ['차에서 내린 대봉을 자리까지 옮겨요. 제시간이면 웃돈이 붙어요.', '뛰면 빠르지만 손힘이 빠져서 짐이 미끄러져요.'], R.offers(day, run, PLACES, START).map(o => [kit.fill('{s} {kg}kg, {to} 자리까지 {m}m', { s: tr(o.what), kg: o.kg, to: tr(SIGNS[o.to]), m: o.m }), kit.fill('{n}원 벌기', { n: o.won.toLocaleString() }), () => begin(o)]));
  }
  async function begin(o) {
    if (job || busyHands) return; busyHands = true;
    const hands = G()?.hands, y = kit.ground(...START); size.set(.5 + o.kg * .006, .36 + o.kg * .005, .42);
    if (hands) await hands.do('pick_up', { x: 3044.6, y: y + .75, z: -120.9 }, { stand: { x: START[0], z: START[1] }, arg: { two: true, wide: .28 }, reach: .5, back: .4 });
    busyHands = false; if (gone || st.mode !== 'walk' || hypot(st.pos.x - START[0], st.pos.z - START[1]) > 12) return;
    hands?.carry('carry_thing', { arg: { two: true, wide: .3 } }); job = { ...o, t: 0, grip: 1, tick: 0, slip: 0 }; last = [st.pos.x, st.pos.z]; kit.sfx('tap');
    chip = document.createElement('div'); chip.style.cssText = 'position:fixed;left:50%;top:17%;transform:translateX(-50%);padding:7px 14px;border-radius:14px;background:rgba(18,20,24,.78);color:#fff;font:600 15px/1.35 system-ui,sans-serif;pointer-events:none;z-index:30;text-align:center;white-space:nowrap'; document.body.append(chip);
    kit.toast('{to} 간판까지 {s}초 안에 가져다줘요!', { to: tr(SIGNS[o.to]), s: o.limit });
  }
  function end() { job = null; G()?.hands?.carry(null); chip?.remove(); chip = null; moving.setMatrixAt(3, zero); moving.instanceMatrix.needsUpdate = true; }
  async function drop() {
    const o = job, left = o.limit - o.t, won = R.paid(o.won, left, o.limit), n = runs() + 1; end(); kit.sfx('pay'); G()?.hands?.react?.('toss', { arg: { two: true }, seconds: .8 });
    kit.note('runs', [night(), n]); kit.g.quests?.().then(q => q?.addWon?.(won), () => {});
    kit.toast(left > 0 ? '{t}초 남기고 도착! 웃돈까지 {n}원 받았어요.' : '조금 늦었지만 잘 받았어요. {n}원 받았어요.', { t: Math.ceil(left), n: won.toLocaleString() });
    if (left > 0 && await kit.once('run', 30)) kit.toast('동대문 밤일 첫 배달이에요. 손목이 뜨끈해요.'); if (n === R.RUNS) { kit.toast('오늘 짐을 다 비웠어요! 반장님이 따뜻한 율무차를 건네요.'); kit.once('full', 40); }
  }
  function haul(dt) {
    const o = job, x = st.pos.x, z = st.pos.z, v = min(9, hypot(x - last[0], z - last[1]) / max(dt, .001)); last[0] = x; last[1] = z; o.t += dt;
    const [tx, tz] = PLACES[o.to], d = hypot(tx - x, tz - z); if (st.mode !== 'walk' || d > 220) { end(); return kit.toast('짐은 반장님이 도로 가져갔어요. 다음에 또 부탁해요.'); }
    if (o.slip > 0) { if ((o.slip -= dt) <= 0) { G()?.hands?.carry('carry_thing', { arg: { two: true, wide: .3 } }); o.grip = .6; } put(3, o.sx, o.sy, o.sz, o.sa, 0); if (hypot(x - o.sx, z - o.sz) > 1.6) o.slip = max(o.slip, .4); }
    else { o.grip = R.grip(o.grip, v, o.kg, dt); if (o.grip <= 0) { o.slip = 2.5; o.sa = st.yaw; o.sx = x + sin(st.yaw) * .6; o.sz = z + cos(st.yaw) * .6; o.sy = kit.ground(o.sx, o.sz); G()?.hands?.carry(null); kit.sfx('tap'); kit.toast('짐이 미끄러졌어요! 손을 털고 다시 들어요.'); } put(3, x, st.pos.y + .76 + .015 * sin(o.t * 9) * min(1, v), z, st.yaw, .4); }
    moving.instanceMatrix.needsUpdate = true;
    if ((o.tick -= dt) <= 0) { o.tick = .25; const left = Math.ceil(o.limit - o.t); chip.textContent = kit.fill(left > 0 ? '{a} {to} {m}m, {s}초 남음, 손힘 {g}' : '{a} {to} {m}m, 늦었어요, 손힘 {g}', { a: R.arrow(tx - x, tz - z, -sin(st.camYaw), -cos(st.camYaw)), to: tr(SIGNS[o.to]), m: round(d), s: left, g: '●'.repeat(Math.ceil(o.grip * 5)) + '○'.repeat(5 - Math.ceil(o.grip * 5)) }); }
  }
  refresh();

  return {
    info: { tris, tents: order.length, spots: order, dig, marks: [tentMarks, tradeMarks], state: () => ({ up, busy, job, people: people.length }) },
    keep: () => !!job,
    near(x, z, out) {
      if (job) { const [a, b] = PLACES[job.to]; if (job.slip <= 0) kit.point(out, x, z, { x: a, z: b, r: 2.6, low: -2, icon: '📦', label: '여기에 짐 내려놓기', run: drop }); return; }
      if (hypot(x - 2662, z - 98) < 60) {
        if (up) for (let i = 0; i < dig.length && i < up; i++) { const q = dig[i], p = q.at ||= q.P(0, 0, 1.8); kit.point(out, x, z, { x: p[0], z: p[2], r: 1.7, low: -1, icon: '🧥', label: seen.has(i) && seenOn === night() && kit.note('found') !== night() ? '다시 뒤적이기' : STUFF[i % STUFF.length], run: () => i === R.findOf(night(), dig.length).at && seen.has(i) && kit.note('found') !== night() ? offer(night(), R.findOf(night(), dig.length).item) : rummage(q, i) }); }
        kit.point(out, x, z, { x: 2676, z: 88, r: 2.6, low: 1, icon: '⛺', label: up ? '새빛시장 둘러보기' : '새빛시장 자리, 저녁 8시에 열려요', run: album });
      } else if (hypot(x - START[0], z - START[1]) < 8) kit.point(out, x, z, { x: START[0], z: START[1], r: 2.6, icon: '📦', label: busy ? '짐 나르기 거들기' : '밤 8시부터 짐 나르는 자리', run: () => busy ? work() : kit.toast(wd() === 6 ? '토요일 밤은 도매상가가 쉬어요.' : '도매시장은 저녁 8시부터 새벽 5시까지 바빠요.') });
    },
    step(dt) {
      if ((slow -= dt) <= 0) { slow = .7; refresh(); }
      if (job) haul(dt);
      if (!tradeMesh.visible || !busy || !moving.visible) return;
      for (let i = 0; i < 3; i++) porter(porters[i], i, dt); moving.instanceMatrix.needsUpdate = true;
    },
    dispose() { gone = true; if (job) end(); offGlow(); unTents?.(); unTrade?.(); if (coll.outdoorVisitors === people) delete coll.outdoorVisitors; for (const m of [tentMesh, tradeMesh, pool, moving]) { m.removeFromParent(); m.geometry.dispose(); } pool.dispose(); moving.dispose(); poolMat.map.dispose(); poolMat.dispose(); s.dispose(); },
  };
  function porter(p, i, dt) { // there with a bundle, a breath, back with empty hands
    p.t += dt; const T = p.l / p.v, c = (T + p.rest) * 2, t = p.t % c, back = t >= T + p.rest, u = back ? t - T - p.rest : t, k = min(1, u / T), f = back ? 1 - k : k, g = p.g;
    g.x = p.a[0] + (p.b[0] - p.a[0]) * f; g.z = p.a[1] + (p.b[1] - p.a[1]) * f; g.y = kit.ground(g.x, g.z); const go = k < 1; g.mode = go ? 'walk' : 'stand'; g.yaw = back ? atan2(p.a[0] - p.b[0], p.a[1] - p.b[1]) : atan2(p.b[0] - p.a[0], p.b[1] - p.a[1]);
    const full = !back && go; g.task = full ? 'tray' : undefined; if (full) put(i, g.x, g.y + .86, g.z, g.yaw, .42); else moving.setMatrixAt(i, zero);
  }
}
