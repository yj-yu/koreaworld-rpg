// The top of Namsan beside the tower: hang a lock that is still there next time, match the token of the beacon watch and light the one fire of
// peace at noon or at dusk, look for the eight old views from the pavilion, stand in the very middle of Seoul.
import * as R from './namsan-summit-rules.js';
import { BEACON, CENTRE, MINE, PAV, loc, sheet, build, plume } from './namsan-summit-build.js';
import { solidsOf } from '../traffic-ext/moving-solids.js';
import { sunTimes } from '../lib/sun-times.js';
const { hypot, atan2, sin, cos, PI, round, min } = Math, TOWER = [37.55117, 126.98822], PEACE = 15 * 60; // a fire lit by the player burns a quarter of an hour

export async function create(kit) {
  const { THREE: T, st, g } = kit, G = () => globalThis.__game, [ox, oz] = kit.xz(...TOWER), oy = kit.ground(ox, oz), later = f => setTimeout(f, 0), pause = () => new Promise(r => requestAnimationFrame(r));
  const cue = (n, v = .5, o = {}) => globalThis.__koopSfx?.cue?.(n, v, undefined, undefined, { own: true, ...o }), H = (x, z) => kit.ground(ox + x, oz + z) - oy;
  const all = async it => { for (;;) { const o = it.next(); await pause(); if (o.done) return o.value; } }, out = { solids: [] };
  const { s, C } = await all(sheet(kit.Shape, T));
  await all(build(s, C, H, out));
  const tri = s.triangles, mesh = s.mesh({ roughness: .86, alphaTest: .45 }); mesh.name = 'namsan-summit'; mesh.position.set(ox, oy, oz); mesh.updateMatrix(); kit.scene.add(mesh);
  const smoke = plume(T), [mx, my, mz] = out.mounds[0]; smoke.mesh.position.set(ox + mx, oy + my, oz + mz); smoke.mesh.updateMatrix(); kit.scene.add(smoke.mesh);
  const undo = [kit.glow(mesh.material, 1.1), kit.solid(out.solids.map(b => ({ ...b, x: b.x + ox, z: b.z + oz, y0: b.y0 + oy, y1: b.y1 + oy })))];
  const lamps = kit.spill(out.lamps.map(([x, y, z]) => ({ x: x + ox, y: y + oy, z: z + oz, k: .55, r: 7.5 }))); undo.push(() => lamps(false));
  { const { from: a, to: b, y, foot } = out.stair, solids = solidsOf(g.coll), run = hypot(b[0] - a[0], b[1] - a[1]), end = run + .6, fall = (y - foot) / run; // the walk takes low plain solids for walls, this registry has ramps
    const r = solids?.add([{ low: foot - y - 2, top: 0, rise: [0, 0, end, -fall * end], pts: [[-1.25, 0], [1.25, 0], [1.25, end], [-1.25, end]] }], 'site', 'namsan-beacon-steps'); if (r) { solids.move(r, ox + a[0], oy + y, oz + a[1], (b[0] - a[0]) / run, (b[1] - a[1]) / run); undo.push(() => solids.remove(r)); } }

  // own locks and the watch are always in the mesh: a range of corners is folded into one point while it is not wanted
  const pos = mesh.geometry.attributes.position, col = mesh.geometry.attributes.color, whole = pos.array.slice(), tint = new T.Color();
  const show = ([a, b], on) => { for (let i = a * 3; i < b * 3; i++) pos.array[i] = on ? whole[i] : whole[a * 3 + i % 3]; pos.needsUpdate = true; };
  const locks = () => kit.note('locks') || [];
  function hangAll() { const L = locks(), now = Date.now(); out.slots.forEach((q, i) => { const l = L[i]; show(q, !!l); if (!l) return; tint.setHex(R.COLORS[l.c][1]).lerp(new T.Color(0x8a6a4a), R.patina(R.days(l.t, now)) * .09); for (let k = q[0]; k < q[1]; k++) { col.array[k * 4] = tint.r * 255; col.array[k * 4 + 1] = tint.g * 255; col.array[k * 4 + 2] = tint.b * 255; } }); col.needsUpdate = true; }
  hangAll(); let guards = true;

  // ---- time and sky
  let wait = 0, on = 0, lit = 0, part = null, view = null;
  const wet = () => ['rain', 'snow'].includes(G()?.weather?.mode), dow = () => new Date(Date.now() + 324e5).getUTCDay(), month = () => new Date(Date.now() + 324e5).getUTCMonth() + 1, today = () => floorDay(Date.now()), floorDay = t => Math.floor((t + 324e5) / 864e5), set = () => sunTimes(...TOWER).set;
  const clock = h => String(Math.floor(h)).padStart(2, '0') + ':' + String(Math.floor(h % 1 * 60)).padStart(2, '0');
  function tick() { const h = kit.hour(); part = R.stage(h, dow(), wet()); on = R.burn(h, dow(), wet(), set(), lit > performance.now()); if (guards !== !!part) { guards = !!part; show(out.guards, guards); } smoke.mesh.visible = on > .01; }
  tick(); if (!guards) show(out.guards, false);

  // ---- locks
  const lockMenu = () => { const L = locks(); kit.menu('사랑의 자물쇠 난간', L.length ? kit.fill('내 자물쇠 {n}개가 걸려 있어요. 세월이 가면 색이 조금씩 바래요', { n: L.length }) : '전망대 난간에 자물쇠가 빼곡해요. 하나 걸어 두면 다음에 와도 그대로 있어요', [
    ['새 자물쇠 달기', '₩' + R.PRICE.toLocaleString('en-US'), () => { later(pickColor); }], ...(L.length ? [['내 자물쇠 찾아보기', null, () => { later(readLocks); }]] : []), ['다른 사람들의 자물쇠 구경하기', null, () => { const k = today() * 7 + round(kit.hour() * 3); kit.toast(['"민지랑 준호, 백일!" 옆에 "천 일도 가자"가 새로 걸려 있어요', '"할머니 건강하세요"라고 삐뚤빼뚤 적혀 있어요', '녹슨 자물쇠에 2009라는 숫자만 남아 있어요', '열 개가 한 줄로 묶여 있어요. 우정 여행이었나 봐요', '"떨어져도 괜찮아, 다시 하면 돼"라고 적혀 있어요'][k % 5]); return false; }]]); };
  const pickColor = () => kit.menu('자물쇠 고르기', '마음에 드는 색을 골라요', R.COLORS.map(([ko], c) => [ko, null, () => { later(() => pickWish(c)); }]));
  const pickWish = c => kit.menu('무엇이라고 적을까요?', '유성펜으로 적어서 비가 와도 잘 안 지워져요', R.WISHES.map((ko, w) => [ko, R.PRICE, async () => {
    if (!await kit.pay(R.PRICE)) return false; kit.note('locks', R.hang(locks(), { t: Date.now(), c, w })); hangAll(); cue('switch', .6); kit.act('gift', '🔒'); const n = min(R.KEEP, locks().length) - 1, q = out.slots[n]; face(ox + q[2], oz + q[3], .32); kit.toast('찰칵. 난간에 걸었어요. 열쇠는 산에 던지지 말고 수거함에 넣어요'); kit.once('lock', 25); }]));
  const readLocks = () => { const now = Date.now(), L = locks(); kit.menu('내 자물쇠', '고르면 그 자물쇠를 들여다봐요', L.map((l, i) => { const d = R.days(l.t, now); return [R.WISHES[l.w], d ? kit.fill('{n}일째', { n: d }) : '오늘', () => {
    const q = out.slots[i]; face(ox + q[2], oz + q[3], .32); kit.toast(['오늘 단 자물쇠가 반짝반짝해요', '그날의 마음이 그대로 걸려 있어요', '백 일이 넘었어요. 모서리에 살짝 녹이 앉았어요', '한 해를 넘긴 자물쇠예요. 빗물과 눈을 다 견뎠어요'][R.patina(d)]); if (d) kit.once('back', 20); if (d >= 100) kit.once('hundred', 60); }]; })); };
  const face = (x, z, pitch) => { st.camYaw = atan2(st.pos.x - x, st.pos.z - z); st.yaw = kit.face(st.pos.x, st.pos.z, x, z); st.camPitch = pitch; };

  // ---- beacon
  const PART = { watch: '지금은 수위의식이에요. 군사들이 봉수대를 지키고 서 있어요', patrol: '지금은 순라의식이에요. 군사들이 성벽 길을 돌아보고 있어요', token: '지금은 부신을 맞추는 차례예요. 반쪽이 꼭 맞아야 임무를 넘겨줘요', ready: '곧 정오예요. 봉화 올릴 준비를 하고 있어요', fire: '봉화가 올랐어요! 연기 한 줄기는 평안하다는 뜻이에요' };
  const keeper = () => kit.note('keeper') === today();
  function beacon() {
    const h = kit.hour(), w = wet(), can = R.canLight(h, dow(), w, set()), say = w ? '비나 눈이 와서 오늘은 봉화를 쉬어요' : part ? PART[part] : on > .1 ? '봉화 하나가 타고 있어요. 온 나라가 평안하다는 뜻이에요' : kit.fill('봉화 의식은 월요일을 빼고 11시부터 12시 10분까지, 저녁 봉화는 {t}쯤 올라요', { t: clock(set()) });
    kit.menu('목멱산 봉수대', say, [
      keeper() ? ['오늘의 봉수꾼', '임명됨', () => { kit.toast('봉수꾼 패를 잘 차고 있어요. 정오나 해 질 무렵에 봉화를 올려요'); return false; }] : ['부신 맞추고 봉수꾼 되기', null, () => { later(() => match(today() + round(performance.now()))); }],
      ['봉화 올리기', can ? '지금' : kit.fill('정오, {t}', { t: clock(set()) }), () => { if (!keeper()) { kit.toast('먼저 부신을 맞춰 봉수꾼이 되어야 해요'); return false; } if (!can) { kit.toast(w ? '젖은 땔감에는 불이 붙지 않아요' : '아직 때가 아니에요. 정오나 해 질 무렵에 다시 오세요'); return false; } later(light); }],
      ['다섯 봉수는 어디서 왔을까', null, () => { kit.toast(['첫째는 아차산에서, 멀리 함경도 소식을 받아요', '둘째는 천림산에서, 멀리 부산 소식을 받아요', '셋째는 무악 동쪽에서, 평안도 땅길 소식을 받아요', '넷째는 무악 서쪽에서, 평안도 바닷길 소식을 받아요', '다섯째는 개화산에서, 전라도 바닷길 소식을 받아요'][five++ % 5]); return false; }]]);
  }
  let five = 0;
  const match = seed => { const k = R.token(seed); kit.menu('부신 맞추기', kit.fill('군사가 내민 반쪽은 {p} 이에요. 높은 곳은 낮게, 낮은 곳은 높게, 빈틈없이 맞물리는 반쪽은?', { p: k.show }), k.options.map((o, i) => [o, null, () => {
    if (i !== k.right) { cue('kiosk_tap', .5); kit.toast('덜컥, 틈이 생겨요. 군사가 다른 부신을 꺼냈어요'); later(() => match(seed + 1)); return; }
    kit.note('keeper', today()); cue('ripple_chime', .4); kit.act('gift', '🪵'); kit.once('keeper', 20); const first = !kit.done('invite'); if (first) { kit.once('invite'); kit.carry('tower', 1); } kit.toast(first ? '딱 맞았어요! 오늘의 봉수꾼으로 임명하고, 전망대 초대권을 한 장 드려요' : '딱 맞았어요! 오늘의 봉수꾼으로 임명합니다'); }])); };
  const light = () => kit.menu('봉화를 몇 개 올릴까요?', '오늘은 아무 일 없이 평안한 날이에요', R.FIRES.map((ko, i) => [kit.fill('{n}개', { n: i + 1 }), ko, () => {
    if (i) { kit.toast(i > 3 ? '큰일 날 소리! 온 나라 군사가 다 달려올 뻔했어요' : '군사가 얼른 손을 저어요. 그건 적이 왔을 때예요'); return false; }
    lit = performance.now() + PEACE * 1e3; tick(); cue('sizzle', .5); face(ox + mx, oz + mz, -.12); kit.act('flash', '🔥'); const eve = kit.hour() > 14; kit.toast(eve ? '봉화 하나가 저녁 하늘에 올랐어요. 오늘도 온 나라가 평안해요' : '연기 한 줄기가 하늘로 올라요. 온 나라가 평안하다는 뜻이에요'); kit.once(eve ? 'dusk' : 'noon', 40); }]));

  // ---- pavilion: the eight views, some of them only on a few days of the year
  const q = () => ({ hour: kit.hour(), month: month(), lunar: R.lunar(Date.now()), night: kit.night() > .45, mode: G()?.weather?.mode || 'clear' });
  function eight() {
    const now = q(), seen = kit.note('views') || {}, n = Object.keys(seen).length; kit.menu('남산팔영', kit.fill('600년 전 정이오가 시로 읊은 남산의 여덟 경치예요. 찾은 경치 {n} / 8', { n }), R.VIEWS.map(v => [v.ko, seen[v.id] ? '찾았어요' : v.when(now) ? '지금 보여요' : v.hint, () => {
      if (!v.when(now)) { kit.toast('{h}에 다시 와서 찾아보세요', { h: kit.tr(v.hint) }); return false; } const [x, z] = kit.xz(...v.at); view = { yaw: atan2(st.pos.x - x, st.pos.z - z), t: 0 }; if (!seen[v.id]) { seen[v.id] = Date.now(); kit.note('views', seen); cue('ripple_chime', .35); kit.once('view-' + v.id, 20); if (n === 7) kit.once('eight', 60); } kit.act('look', '🏔'); kit.toast(LINE[v.id]); }]));
  }
  const LINE = { cloud: '흐린 하늘 아래 경복궁 지붕들이 북악산에 안겨 있어요', river: '물이 불어난 한강이 도시를 넓게 안고 흘러요', flower: '바위틈에 작은 꽃이 숨어 있어요. 사진보다 눈이 먼저예요', pine: '잎 진 나무 사이에서 소나무만 짙푸르게 서 있어요', spring: '새 풀 위를 걷는 사람들이 산길을 따라 이어져요', climb: '중양절이에요. 멀리 북한산까지 가을이 물들었어요', lantern: '종로 쪽 연등이 저녁 안개 속에서 켜져요', stream: '북쪽 골짜기 어딘가에서 물소리가 올라와요' };

  // ---- the middle of the city: one slow turn
  function centre() {
    let k = -1; const from = st.camYaw, first = -round(from / (PI / 2)), y = out.centreY + oy + .57, x = ox + CENTRE[0], z = oz + CENTRE[1];
    kit.ride({ leave: true, eye: 1.6, at(t) { const a = min(4, t / 3); st.camYaw = from - a * PI / 2; st.camPitch = .06; const i = Math.floor(a + .15); if (i > k && i < 4) { k = i; const d = ((first + i) % 4 + 4) % 4, [say, lat, lon] = R.AROUND[d], [X, Z] = kit.xz(lat, lon); kit.toast(say, { n: (hypot(X - x, Z - z) / 1000).toFixed(1) }); } return a >= 4 ? null : { x, y, z, yaw: st.camYaw + PI }; },
      done(ok) { st.pos.set(x, out.centreY + oy + .02, z + 1.35); if (ok) { cue('ripple_chime', .4); kit.act('look', '🧭'); kit.toast('서울 한가운데에서 한 바퀴 돌았어요. 지금 도시가 나를 중심으로 돌고 있어요'); kit.once('centre', 30); } } });
  }
  const drinks = () => { const m = month(), cold = m >= 11 || m <= 3, buy = (ko, won, say) => [ko, won, async () => { if (!await kit.pay(won, say)) return false; cue('kiosk_tap', .5); kit.act('eat', '🥤'); }]; // prices are estimates
    kit.menu('음료 자판기', cold ? '빨간 줄은 따뜻한 음료예요' : '산을 올라왔으니 시원한 것부터', cold ? [buy('따뜻한 캔커피', 1500, '손난로처럼 따뜻해요'), buy('따뜻한 유자차', 2000, '유자 향이 코끝까지 올라와요'), buy('생수', 1000, '차가운 물 한 모금, 정신이 번쩍 나요')] : [buy('이온 음료', 2000, '땀 흘린 만큼 맛있어요'), buy('식혜', 1800, '밥알이 동동, 달고 시원해요'), buy('생수', 1000, '꿀꺽꿀꺽, 산꼭대기 물맛이에요')]); };

  const P = (o, x, z, a, b, p) => kit.point(o, x, z, { x: ox + a, z: oz + b, ...p }), foot = loc(BEACON, 0, BEACON.d / 2 + 2.4), hearth = loc(BEACON, 0, 1.4), mid = (MINE[0] + MINE[1]) / 2;
  return {
    near(x, z, o) {
      if (hypot(x - ox, z - oz) > 160) return;
      P(o, x, z, mid, -95.2, { r: 4, icon: '🔒', label: '사랑의 자물쇠', run: lockMenu }); P(o, x, z, -14.5, -86.4, { r: 3, icon: '🔒', label: '사랑의 자물쇠', run: lockMenu });
      P(o, x, z, ...foot, { r: 3, icon: '🔥', label: '목멱산 봉수대', run: beacon }); P(o, x, z, ...hearth, { r: 6, y: oy + out.beaconY, icon: '🔥', label: '목멱산 봉수대', run: beacon });
      P(o, x, z, PAV[0], PAV[1], { r: 6.4, low: 1, icon: '🏔', label: '남산팔영 찾아보기', run: eight }); P(o, x, z, CENTRE[0], CENTRE[1] + 1.2, { r: 2.6, icon: '🧭', label: '서울 한가운데에 서 보기', run: centre });
      for (const d of out.drinks) P(o, x, z, d[0], d[1], { r: 1.3, icon: '🥤', label: '음료 자판기', run: drinks });
    },
    step(dt) {
      if ((wait -= dt) <= 0) { wait = 1; tick(); lamps(kit.night() > .3); }
      if (view) { const d = atan2(sin(view.yaw - st.camYaw), cos(view.yaw - st.camYaw)); st.camYaw += d * min(1, dt * 3); st.camPitch += (.05 - st.camPitch) * min(1, dt * 3); if ((view.t += dt) > 1.8) view = null; }
      if (on > .01) { const c = G()?.camera; if (c) smoke.step(min(dt, .1), on, kit.night(), c); }
    },
    dispose() { undo.forEach(f => f()); smoke.dispose(); s.dispose(); },
    debug: { tri, out, lockMenu, beacon, eight, centre, drinks, tick, light, smoke, get on() { return on; }, burn(k = 1) { lit = performance.now() + 1e6 * k; tick(); }, guards(v) { guards = v; show(out.guards, v); }, origin: [ox, oy, oz] },
  };
}
