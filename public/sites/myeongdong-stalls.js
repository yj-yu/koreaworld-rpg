// Myeongdong 8-gil: the food on the carts and a food crawl. The street model has 96 bare carts; 19 of them already sell rice cakes and
//   fish cakes (city-interact 'street'). This file lays food on those and turns 24 others into stalls of their own: food in
//   batches that steam, cool and come fresh again, a cart of the day with orders ahead, food eaten standing with it in the hand,
//   notes that follow freshness and weather, sellers who remember, a card of the street's nine foods, and rubbish handed back to
//   a seller, as the street really works. Hours are those of the carts (lib/shop-hours.js).
// Rubbish: the middle of the street has no bins; sellers take it, also from people who bought nothing, and hang a 50 l bag on the
//   cart (hankyung.com 2026022792567, koreaherald.com 10960300). Which cart sells what, sizes and looks are estimates (추정).
// Draws: the carts 1, steam with the light of the bulbs 1, and the food in the hand 1 for as long as it is held.
import { streetStallHours } from '../lib/shop-hours.js';
import { kstDate } from '../lib/kr-holidays.js';
import { FOODS, OTHERS, CARTS, BATCH, EACH, batch, favourite, ahead, taste, heat, greeting, extra, starText, hash } from './myeongdong-stalls-rules.js';
import { paint, dish, handful, cake } from './myeongdong-stalls-art.js';
const { sin, cos, PI, hypot, min, max, floor } = Math;
// height of the roof of every cart in steps of .034 m over 2.195, read off scripts/blender/myeongdong_street.py; a letter: a counter
//   that was open before, l or r for the side its rice cakes are on
const ROOF = '6544l12l00rl317551ll03r61l200l051l1667r0366l41121l30ll13r702r0147r04r543406515307473210771470634';
const SAY = {
  first: ['어서 오세요! 하나 드셔 보세요.', '맛있어요, 구경하고 가세요!'], again: ['또 오셨네! 아까 그거 맛있었죠?', '하나 더 드시게요? 좋아요!'],
  back: ['어, 지난번에 오셨던 분! 기억나요.', '다시 오셨네요, 반가워요!'], regular: ['우리 단골 오셨다! 제일 좋은 걸로 드릴게요.', '올 줄 알았어요. 늘 드시던 걸로?'],
};
const NOTE = {
  potato: { good: '얇은 결마다 바삭바삭, 끝까지 소리가 나요.', weather: '바람이 차니 뜨거운 감자가 더 고소해요.', wrong: '비 오는 날이라 금세 눅눅해졌어요.', stale: '식어서 기름 맛이 먼저 나요.', burnt: '앗 뜨거! 감자 속이 아직 펄펄 끓어요.' },
  lobster: { good: '탱글한 살에 불향 입은 치즈가 쭉 늘어나요.', weather: '찬 바람 속에서 먹는 뜨거운 버터 향이 최고예요.', wrong: '맛은 있는데 날씨가 아쉬워요.', stale: '치즈가 굳어서 살이 조금 질겨요.', burnt: '앗 뜨거! 치즈가 입천장에 붙었어요.' },
  egg: { good: '달달한 빵에 짭짤한 노른자, 딱 반숙이에요.', weather: '손난로처럼 쥐고 먹으니 속까지 따뜻해요.', wrong: '더운 날엔 조금 텁텁해요.', stale: '빵이 식어서 퍽퍽해요. 우유 생각이 나요.', burnt: '앗 뜨거! 노른자가 용암이에요.' },
  hotteok: { good: '쫀득한 반죽 속에 씨앗이 오독오독 씹혀요.', weather: '추운 날 호떡은 못 이기죠. 꿀이 온몸으로 퍼져요.', wrong: '맛있는데 땀이 나요. 호떡은 겨울이네요.', stale: '속 꿀이 굳었어요. 갓 구운 걸 먹을걸.', burnt: '앗 뜨거! 꿀이 주르륵, 혀를 데었어요.' },
  chicken: { good: '숯불 향에 매콤달콤한 양념, 대파까지 달아요.', weather: '비 냄새에 숯불 냄새, 이 맛에 서서 먹어요.', wrong: '맛은 있는데 날씨가 아쉬워요.', stale: '양념이 식어 살이 뻣뻣해요.', burnt: '앗 뜨거! 대파 속에서 뜨거운 즙이 터졌어요.' },
  mochi: { good: '말랑한 떡을 베어 물면 과일 즙이 톡 터져요.', weather: '날씨까지 상큼해서 과일이 더 달아요.', wrong: '맛은 있는데 날씨가 아쉬워요.', stale: '떡 겉이 살짝 말랐어요.', burnt: '' },
  juice: { good: '새콤하고 진해요. 알알이 바로 짠 맛이에요.', weather: '더위가 싹 가셔요. 얼음까지 씹어 먹었어요.', wrong: '이 추위에 얼음 주스라니, 이가 시려요.', stale: '얼음이 녹아서 조금 싱거워요.', burnt: '' },
};

export async function create(kit) {
  const { THREE, st, g } = kit, G = () => globalThis.__game, pause = () => new Promise(r => requestAnimationFrame(r));
  const rows = (await fetch(new URL('data/seoul-markets.json', document.baseURI)).then(r => r.json())).find(r => r.id === 'myeongdong-central')?.all;
  if (!rows?.length) return {};
  const today = kstDate(Date.now()), month = G()?.month ?? today.m, day = floor(Date.now() / 864e5 + .375);
  const s = new kit.Shape(THREE, { w: 1024, h: 1024 }), { cells: C, foods } = await paint(s, month, pause); await pause();

  // ---- the carts
  const carts = rows.map(([x, z, yaw], id) => ({ id, x, z, yaw, c: cos(yaw), s: sin(yaw), y: kit.ground(x, z), sells: null, base: null }));
  const place = q => (u, y, v) => [q.x + q.c * u + q.s * v, q.y + y, q.z - q.s * u + q.c * v];
  const panel = (at, u, y, v, w, h, cell, o) => s.quad(at(u - w / 2, y, v), at(u + w / 2, y, v), at(u + w / 2, y + h, v), at(u - w / 2, y + h, v), { cell, ...o });
  const side = (at, u, y, v, w, h, cell) => { const k = Math.sign(u); s.quad(at(u, y, v + k * w / 2), at(u, y, v - k * w / 2), at(u, y + h, v - k * w / 2), at(u, y + h, v + k * w / 2), { cell }); };
  CARTS.forEach(([i, f], n) => { const q = carts[i]; if (q) { q.sells = foods[f]; q.no = n; } });
  const stalls = CARTS.map(([i]) => carts[i]).filter(Boolean);
  // food first, then what is always there, then the covers of closed carts: opening and closing only moves the drawn range
  let n = 0; for (const q of stalls) { dish(s, place(q), q.sells.id, C, q.id); if (++n % 6 === 0) await pause(); }
  for (const q of carts) { const k = ROOF[q.id]; if (k === 'l' || k === 'r') { const at = place(q), u = k === 'l' ? -.445 : .445; cake(s, at, u, 1.045, .03, .29, .05, C.rice, { n: 8, long: 1.3, dome: .86 }); cake(s, at, u + .03, 1.09, .02, .19, .045, C.rice, { n: 8, long: 1.35, dome: .6, turn: .4 }); } }
  const food = s.i.length; await pause();
  for (const q of carts) {
    const at = place(q), old = ROOF[q.id] === 'l' || ROOF[q.id] === 'r', roof = old ? 2.37 : 2.195 + (+ROOF[q.id] || 0) * .034;
    panel(at, 0, roof - .43, .80, 2.1, .16, C.garland);
    if (q.sells) {
      const f = foods.indexOf(q.sells); panel(at, 0, roof - .305, .835, 2.33, .31, C.name[f]);
      for (const k of [-1, 1]) { side(at, 1.172 * k, roof - .225, .045, 1.225, .235, C.name[f]); side(at, 1.078 * k, .38, 0, .92, .43, C.photo[f]); }
      panel(at, -.5, .385, .585, .98, .45, C.price[f]); panel(at, .5, .385, .585, .98, .45, C.photo[f]);
      panel(at, 0, roof - .45, -.40, 2.1, .16, C.garland);
    }
    const k = q.id & 1 ? 1 : -1; if (!old) panel(at, .8 * k, 1.13, .492, .36, .16, C.trash); else panel(at, .84 * k, .47, .578, .36, .17, C.trash);
    const u = -1.17 * k, w = .1; for (const [a, b, c, d] of [[-w, .17, w, .17], [w, .17, w, -.17], [w, -.17, -w, -.17], [-w, -.17, -w, .17]]) s.quad(at(u + a * .55, .34, b * .6 - .2), at(u + c * .55, .34, d * .6 - .2), at(u + c, .84, d - .2), at(u + a, .84, b - .2), { cell: C.bag });
  }
  const base = s.i.length;
  for (const q of stalls) { const at = place(q), P = (i, y, k) => at(i * (y > 1.2 ? .9 : 1.06), y, k * (y > 1.2 ? .4 : .555)), a = .97, b = 1.33, o = { cell: C.tarp }; s.quad(P(-1, a, 1), P(1, a, 1), P(1, b, 1), P(-1, b, 1), o); s.quad(P(1, a, 1), P(1, a, -1), P(1, b, -1), P(1, b, 1), o); s.quad(P(1, a, -1), P(-1, a, -1), P(-1, b, -1), P(1, b, -1), o); s.quad(P(-1, a, -1), P(-1, a, 1), P(-1, b, 1), P(-1, b, -1), o); s.quad(P(-1, b, 1), P(1, b, 1), P(1, b, -1), P(-1, b, -1), o); }
  const all = s.i.length, triangles = all / 3, mesh = s.mesh({ roughness: .62, alphaTest: .5, side: THREE.DoubleSide }), mat = mesh.material; mesh.name = 'site-myeongdong-food';
  await pause();

  // ---- the food in the hand: one shape per food, drawn bite by bite
  const shapes = {};
  function handShape(f) {
    if (shapes[f.id]) return shapes[f.id]; const h = Object.create(s); h.p = []; h.n = []; h.u = []; h.c = []; h.i = []; const marks = handful(h, f.id, C, f.bites); return shapes[f.id] = { geo: h.geometry(), marks };
  }
  const plate = new THREE.Mesh(handShape(foods[0]).geo, mat); plate.name = 'site-myeongdong-hand'; plate.visible = false; plate.frustumCulled = false; plate.castShadow = true;

  // ---- steam, and the light the bulbs throw on the paving and into the air. Added light, so that it needs no order
  const STEAM = 40, AIR = STEAM + 4, blob = document.createElement('canvas'); blob.width = blob.height = 64;
  { const c = blob.getContext('2d'), d = c.createRadialGradient(32, 32, 0, 32, 32, 32); d.addColorStop(0, 'rgb(255,255,255)'); d.addColorStop(.35, 'rgb(140,140,140)'); d.addColorStop(.7, 'rgb(34,34,34)'); d.addColorStop(1, 'rgb(0,0,0)'); c.fillStyle = d; c.fillRect(0, 0, 64, 64); }
  const airTex = new THREE.CanvasTexture(blob), airMat = new THREE.MeshBasicMaterial({ map: airTex, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, fog: false, side: THREE.DoubleSide, forceSinglePass: true }), quad = new THREE.PlaneGeometry(1, 1);
  const air = new THREE.InstancedMesh(quad, airMat, AIR + carts.length + stalls.length); air.name = 'site-myeongdong-air'; air.frustumCulled = false; air.renderOrder = 3;
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), flat = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), -PI / 2), V = new THREE.Vector3(), S = new THREE.Vector3(), ink = new THREE.Color(), up3 = new THREE.Vector3(0, 1, 0);
  for (let i = 0; i < AIR; i++) { M.makeScale(0, 0, 0); air.setMatrixAt(i, M); air.setColorAt(i, ink.setRGB(0, 0, 0)); }
  carts.forEach((q, i) => { // lies along the slope of the paving, which is .104 over the ground
    const [x, , z] = place(q)(0, 0, 1.15), k = 1.9, V2 = new THREE.Vector3((kit.ground(x - k, z) - kit.ground(x + k, z)) / k / 2, 1, (kit.ground(x, z - k) - kit.ground(x, z + k)) / k / 2).normalize(), y = (kit.ground(x, z) + kit.ground(x - k, z) + kit.ground(x + k, z) + kit.ground(x, z - k) + kit.ground(x, z + k)) / 5;
    air.setMatrixAt(AIR + i, M.compose(V.set(x, y + .135, z), Q.setFromUnitVectors(up3, V2).multiply(flat), S.set(4.6, 4.6, 1)));
  });
  stalls.forEach((q, i) => { const [x, y, z] = place(q)(0, 1.62, .1); air.setMatrixAt(AIR + carts.length + i, M.compose(V.set(x, y, z), Q.setFromAxisAngle(up3, q.yaw), S.set(3, 1.5, 1))); });
  kit.scene.add(mesh, plate, air);

  // ---- the sellers of the street come to these carts too: the list of open counters, with ours behind it
  const U = g.scene.userData, before = U.myeongdongStalls, marker = Object.assign(new THREE.Object3D(), { name: 'myeongdong-central', instanceMatrix: { array: new Float32Array(16 * 64) }, count: 0 }); let seen = -1, from = null;
  const both = before && ((x, z) => {
    const b = before(x, z); if (!b) return; const v = g.streamer?.committedCount ?? 0;
    if (b !== from || v !== seen) { from = b; seen = v; const a = marker.instanceMatrix.array; a.set(b.instanceMatrix.array.subarray(0, b.count * 16)); marker.count = b.count; for (const q of stalls) if (marker.count < 64) M.makeRotationY(q.yaw).setPosition(q.x, q.y, q.z).toArray(a, 16 * marker.count++); }
    return marker;
  });
  if (both) U.myeongdongStalls = both;

  // ---- time, weather, hours
  let clock = hash(day) * BATCH, open = false, glow = -1, shut = 0, slow = 0, near8 = new Int16Array(8).fill(-1), order = null, hold = null, bag = null;
  const B = {}, wx = () => G()?.weather, wet = () => /rain|storm/.test(wx()?.mode || '');
  const cold = [-2, 1, 6, 13, 18, 23, 26, 26, 22, 15, 8, 0]; // usual air of a Seoul evening by month, for when no weather is known
  const temp = () => { const W = wx(), t = W?.feelsC ?? W?.liveData?.tempC; return Number.isFinite(t) ? t : W?.mode === 'snow' ? -1 : cold[(G()?.month ?? month) - 1]; };
  const hours = () => streetStallHours(592, 421), isOpen = () => { const h = hours(), t = kit.hour(); return !!h && t >= h[0] && t < h[1]; };
  const memory = q => { const m = kit.note('sellers') || {}; return m[q.no] || [0, 0]; };
  const line = (list, k) => list[k % list.length], tr = kit.tr;

  // ---- buying
  function hand(q, fresh, more) {
    const f = q.sells, h = handShape(f); order = null; bag = null; hold = { q, f, fresh, t: 0, left: f.bites + (more ? 1 : 0), burnt: false, late: false, bite: -1, up: 0 };
    plate.geometry = h.geo; plate.geometry.setDrawRange(0, h.marks[0]); plate.visible = true; kit.sfx('tap'); grip();
    kit.toast(more ? '{s} 받았어요. 단골이라고 하나 더 얹어 주셨어요!' : f.hot && fresh > .6 ? '갓 나온 {s}, 받았어요. 뜨거우니 조심하세요!' : '{s} 받았어요. 매대 옆에서 드세요.', { s: tr(f.ko) });
  }
  const arg = { p: [-.17, 1.15, .36], how: 'cup', k: 1 };
  function grip() { arg.how = 'cup'; g.hands ? g.hands.carry('hold_at', { arg }) : G()?.hands?.carry('hold_at', { arg }); }
  const empty = () => { (g.hands || G()?.hands)?.carry(null); plate.visible = false; bag = null; hold = null; };
  function remember(q) { const m = kit.note('sellers') || {}, [k] = m[q.no] || [0]; m[q.no] = [k + 1, day]; kit.note('sellers', m); return k + 1; }
  async function buy(q, wait) {
    const f = q.sells, e = batch(q.no, clock, B), fresh = e.left ? 1 : e.fresh, line0 = ahead(q.no, kit.hour(), day, wet()), secs = max(wait || e.left ? e.next + .5 : 0, line0 * EACH);
    if (order || hold) return false; if (!await kit.pay(f.won)) return false; if (bag) toss(q, true);
    const more = extra(remember(q)); if (secs < 1) return hand(q, fresh, more);
    order = { q, more, due: clock + secs, called: false, won: f.won, n: line0 }; kit.toast('주문했어요. {n}초쯤 걸려요. 구경하다 부르면 오세요.', { n: Math.ceil(secs) });
  }
  function menu(q) {
    const f = q.sells, e = batch(q.no, clock, B), [n, last] = memory(q), k = greeting(n, day - last), T = temp(), line0 = ahead(q.no, kit.hour(), day, wet()), hot = !!f.hot, left = Math.ceil(e.next), sub = [line(SAY[k], n + q.no)];
    if (q.no === favourite(day)) sub.push('오늘 줄이 제일 긴 집이에요.'); if (line0) sub.push(kit.fill('앞 주문 {n}개, {m}초쯤 기다려요.', { n: line0, m: line0 * EACH }));
    if (e.left) sub.push(kit.fill(hot ? '지금 굽는 중이에요. {n}초 뒤에 나와요.' : '새로 만드는 중이에요. {n}초 뒤에 나와요.', { n: left })); else sub.push(e.fresh > .85 ? '방금 나왔어요. 지금이 제일 맛있어요!' : e.fresh > .5 ? '나온 지 조금 됐어요. 아직 괜찮아요.' : '나온 지 꽤 됐어요. 곧 새로 만들어요.');
    if (f.id === 'hotteok' && T <= 5) sub.push('이런 추위엔 호떡이죠.'); if (f.id === 'juice' && T >= 26) sub.push('더운 날엔 얼음 가득 주스가 최고예요.'); if (f.id === 'potato' && wet()) sub.push('비 오는 날엔 감자가 빨리 눅눅해져요.');
    const list = [[e.left ? kit.fill('{s} 나오면 받기', { s: tr(f.ko) }) : tr(f.ko), f.won, () => buy(q, false)]];
    if (!e.left && e.fresh < .85) list.push([kit.fill('새로 나오는 {s} 기다리기', { s: tr(f.ko) }), f.won, () => buy(q, true)]);
    if (bag) list.push(['들고 있는 쓰레기 부탁하기', null, () => toss(q)]);
    list.push(['맛 카드 보기', null, () => { card(); return true; }]); kit.menu(kit.fill('{s} 매대', { s: tr(f.ko) }), sub, list);
  }
  function card() {
    const best = kit.note('best') || {}, got = kit.note('others') || {}, list = FOODS.map((f, i) => [f.icon + ' ' + tr(foods[i].ko), best[f.id] ? starText(best[f.id]) : '아직', () => false]);
    for (const [o, icon] of OTHERS) list.push([icon + ' ' + tr(o), got[o] ? '먹었어요' : '아직', () => false]);
    const n = count(), full = FOODS.filter(f => best[f.id] >= 5).length;
    kit.menu('명동 노점 맛 카드', [kit.fill('{n}가지 중 {m}가지를 맛봤어요.', { n: FOODS.length + OTHERS.length, m: n }), full ? kit.fill('별 다섯 개는 {n}가지예요.', { n: full }) : '갓 나온 것을, 날씨에 맞게, 식기 전에 먹으면 별이 늘어요.', '떡볶이와 어묵은 가격표가 붙은 다른 매대에서 팔아요.'], list);
  }
  const count = () => Object.keys(kit.note('best') || {}).length + Object.keys(kit.note('others') || {}).length;
  function filled() { if (count() >= FOODS.length + OTHERS.length && !kit.done('card')) { void kit.once('card', 60); setTimeout(() => kit.toast('맛 카드를 다 채웠어요! 이제 명동 노점은 훤하네요.'), 2600); } }

  // ---- eating
  function bite() {
    const o = hold; if (!o || o.bite >= 0) return; const how = heat(o.f.hot, o.fresh, o.t);
    if (o.left === o.f.bites || o.left > o.f.bites) { if (how === 'hot') { o.burnt = true; kit.toast(NOTE[o.f.id].burnt); } if (how === 'late') o.late = true; }
    o.bite = 0;
  }
  function swallowed() {
    const o = hold; o.left--; const h = shapes[o.f.id], eaten = o.f.bites - min(o.left, o.f.bites); plate.geometry.setDrawRange(0, h.marks[min(eaten, h.marks.length - 1)]); if (o.left > 0) return;
    const r = taste(o.f.id, { fresh: o.f.hot ? o.fresh : .45 + o.fresh * .55, temp: temp(), wet: wet(), burnt: o.burnt, late: o.late }), best = kit.note('best') || {}, was = best[o.f.id] || 0;
    kit.act('eat', o.f.icon); if (r.stars > was) { best[o.f.id] = r.stars; kit.note('best', best); } void kit.once('ate-' + o.f.id, 15); if (r.stars === 5) void kit.once('five-' + o.f.id, 20);
    kit.toast('{x} {s}', { x: starText(r.stars), s: tr(NOTE[o.f.id][r.why === 'burnt' ? 'good' : r.why]) }); if (was && r.stars > was) setTimeout(() => kit.toast('맛 카드 기록이 올랐어요!'), 2400);
    bag = o.f; hold = null; filled();
    if (!kit.done('hint-trash')) { void kit.once('hint-trash'); setTimeout(() => bag && kit.toast('이 거리엔 쓰레기통이 없어요. 아무 매대에나 부탁하면 버려 주세요.'), 5200); }
  }
  function toss(q, quiet) {
    if (!bag) return; const at = place(q)(q.id & 1 ? -1.17 : 1.17, .84, -.2); if (!quiet) (g.hands || G()?.hands)?.react?.('take', { seconds: .9 }); empty(); globalThis.__koopSfx?.cue?.('kiosk_tap', .2, at[0], at[2]);
    if (!quiet) { kit.toast(q.sells && memory(q)[0] ? '네, 이리 주세요. 맛있게 드셨죠?' : '네, 이리 주세요. 안 사셔도 버려 드려요.'); void kit.once('trash', 10); }
  }

  // ---- the counters that were here before: their rice cakes and fish cakes count on the card as well
  const heard = e => { if (e.detail?.fx !== 'eat' || Math.abs(st.pos.x - 592) > 140 || Math.abs(st.pos.z - 450) > 220) return; setTimeout(() => {
    let sv = G()?.life?.state; try { sv ||= JSON.parse(localStorage.getItem('seoulworld-rpg.life.v1') || '{}'); } catch {} const last = sv?.stallOrders?.[0]?.[1], got = kit.note('others') || {}; if (last && !got[last] && OTHERS.some(([o]) => o === last)) { got[last] = 1; kit.note('others', got); kit.toast('맛 카드에 {s} 칸을 채웠어요.', { s: tr(last) }); filled(); }
  }, 50); };
  addEventListener('koop:act', heard);

  // ---- every frame
  const cam = g.camera, puffs = new Float32Array(AIR); for (let i = 0; i < AIR; i++) puffs[i] = hash(i + 77);
  function pick() { // the eight nearest carts with hot food
    let k = 0; near8.fill(-1); for (let r = 0; r < 8; r++) { let b = 70 * 70, w = -1; for (let i = 0; i < stalls.length; i++) { if (!stalls[i].sells.hot) continue; let dup = false; for (let j = 0; j < k; j++) if (near8[j] === i) dup = true; if (dup) continue; const d = (stalls[i].x - st.pos.x) ** 2 + (stalls[i].z - st.pos.z) ** 2; if (d < b) { b = d; w = i; } } if (w < 0) break; near8[k++] = w; }
  }
  function lights(n) {
    glow = n; mat.emissiveIntensity = (open ? 1.15 : .0) * n; const a = open ? n : 0;
    for (let i = 0; i < carts.length; i++) air.setColorAt(AIR + i, ink.setRGB(.34 * a, .19 * a, .075 * a)); for (let i = 0; i < stalls.length; i++) air.setColorAt(AIR + carts.length + i, ink.setRGB(.13 * a, .075 * a, .03 * a)); air.instanceColor.needsUpdate = true;
  }
  let sizzle = 0;
  function step(dt) {
    clock += dt; const px = st.pos.x, pz = st.pos.z;
    if ((slow -= dt) <= 0) {
      slow = .5; const o = isOpen(), n = kit.night(); if (o !== open || !shut) { shut = 1; open = o; mesh.geometry.setDrawRange(o ? 0 : food, o ? base : all - food); glow = -1; } if (Math.abs(n - glow) > .02) lights(n); pick(); air.visible = open && carts.some(q => Math.hypot(q.x - px, q.z - pz) < 90);
      if (order && !order.called && clock >= order.due) { order.called = true; kit.sfx('chime'); kit.toast('{s} 나왔어요! 받으러 오세요.', { s: tr(order.q.sells.ko) }); }
      if ((hold || bag) && (st.mode !== 'walk' || G()?.loose?.held)) empty();
    }
    // steam: thick when a batch has just come out, thicker in cold air
    const chill = temp() <= 10 ? 1.35 : 1, lit = .24 + .16 * glow; Q.setFromRotationMatrix(cam.matrixWorld);
    for (let i = 0; i < AIR; i++) {
      const p = puffs[i] = (puffs[i] + dt * (.26 + (i % 5) * .03)) % 1; let x = 0, y = 0, z = 0, a = 0, w = 0;
      if (i < STEAM) { const q = open && near8[i % 8] >= 0 ? stalls[near8[i % 8]] : null; if (q) { const b = batch(q.no, clock, B), u = ((i >> 3) - 2) * .34, k = b.left ? .8 : .25 + .75 * b.fresh; x = q.x + q.c * u + p * .22; z = q.z - q.s * u - p * .1; y = q.y + 1.12 + p * .95; w = .2 + p * .55; a = k; } }
      else if (hold && hold.f.hot && hold.t < 40) { x = plate.position.x; z = plate.position.z; y = plate.position.y + .06 + p * .3; w = .05 + p * .14; a = .8 * hold.fresh * (1 - hold.t / 40); }
      a *= sin(p * PI) * lit * chill; air.setMatrixAt(i, M.compose(V.set(x, y, z), Q, S.set(w, w * 1.25, 1))); air.instanceColor.setXYZ(i, a, a * .96, a * .9);
    }
    air.instanceMatrix.needsUpdate = air.instanceColor.needsUpdate = true;
    if ((sizzle -= dt) <= 0) { sizzle = 2.4; const q = near8[0] >= 0 ? stalls[near8[0]] : null; if (open && q && hypot(q.x - px, q.z - pz) < 9 && batch(q.no, clock, B).left) globalThis.__koopSfx?.cue?.('sizzle', .22, q.x, q.z, { dur: 2 }); }
    if (!hold && !bag) return;
    // the hand: at rest before the chest, and up to the mouth for a bite. arg.p is in the person's own space, right is minus
    let up = 0; if (hold) { hold.t += dt; if (hold.bite >= 0) { hold.bite += dt; const b = hold.bite; up = b < .5 ? b / .5 : b < .95 ? 1 : max(0, 1 - (b - .95) / .5); if (b >= .8 && !hold.up) { hold.up = 1; } if (b > 1.45) { hold.bite = -1; hold.up = 0; swallowed(); if (!hold) up = 0; } } }
    up = up * up * (3 - 2 * up); const f = hold?.f || bag, long = f.id === 'potato' ? .30 : f.id === 'chicken' ? .22 : .06, P = arg.p, low = bag && !hold ? 1 : 0;
    P[0] = -.18 + .13 * up; P[1] = 1.13 - .12 * low + (1.52 - long * .82 - 1.13) * up; P[2] = .37 - .09 * up;
    const c = cos(st.yaw), w = sin(st.yaw); plate.position.set(px + P[0] * c + P[2] * w, st.pos.y + P[1], pz - P[0] * w + P[2] * c); plate.rotation.set(long > .1 ? .28 - .62 * up : -.25 * up, st.yaw, 0, 'YXZ');
  }

  function near(x, z, out) {
    if (hold) { const h = heat(hold.f.hot, hold.fresh, hold.t); return void (hold.bite < 0 && kit.point(out, x, z, { x, z, low: -2, icon: hold.f.icon, label: h === 'hot' ? '김이 펄펄 나요, 그래도 한 입' : h === 'late' ? '식어 가요, 한 입 먹기' : '딱 좋아요, 한 입 먹기', run: bite })); }
    if (!open) return;
    for (const q of carts) {
      const dx = x - q.x, dz = z - q.z, d = dx * dx + dz * dz; if (d > 12) continue;
      if (q.sells) for (let i = out.length; i--;) if (out[i].central && Math.abs(out[i].px - q.x) < .1 && Math.abs(out[i].pz - q.z) < .1) out.splice(i, 1);
      if (dx * q.s + dz * q.c < 0) continue; const X = q.x + q.s * .9, Z = q.z + q.c * .9;
      if (q.sells) {
        const f = q.sells; if (order) { if (order.q === q) kit.point(out, x, z, { x: X, z: Z, low: order.called ? -1 : 0, icon: f.icon, label: order.called ? kit.fill('{s} 받기', { s: tr(f.ko) }) : '아직 만들고 있어요', run: () => { if (order?.called) hand(q, max(.3, 1 - (clock - order.due) / 90), order.more); } }); continue; }
        kit.point(out, x, z, { x: X, z: Z, low: -1, icon: f.icon, label: q.no === favourite(day) ? kit.fill('{s} 사 먹기, 오늘 줄 선 집', { s: tr(f.ko) }) : kit.fill('{s} 사 먹기', { s: tr(f.ko) }), run: () => menu(q) });
      } else if (bag) kit.point(out, x, z, { x: X, z: Z, low: -1, icon: '🗑️', label: '쓰레기 부탁하기', run: () => toss(q) });
    }
  }
  return {
    near, step, triangles, stalls, get state() { return { open, clock, order, hold, bag }; }, set clock(v) { clock = v; },
    dispose() {
      removeEventListener('koop:act', heard); if (U.myeongdongStalls === both) U.myeongdongStalls = before; if (hold || bag) empty();
      if (order) { const won = order.won; order = null; g.quests?.().then(q => q?.addWon?.(won), () => {}); } // left without the food: the seller gives the money back
      plate.removeFromParent(); for (const k in shapes) shapes[k]?.geo.dispose(); air.removeFromParent(); air.dispose(); quad.dispose(); airMat.dispose(); airTex.dispose(); s.dispose();
    },
  };
}
