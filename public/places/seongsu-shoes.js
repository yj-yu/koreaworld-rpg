// Seongsu handmade shoe street (성수 수제화거리): a shoe yard on the open forecourt behind the corner block of Seongsui-ro and
//   Achasan-ro. Open workshops, leather on the kerb, a roaster, a shoe-shine stand, a walk-in shoe, painted viaduct pillars.
//   To do: have a pair made and nail the sole yourself, shine shoes, carry a roll of leather to the old master, coffee, sit, a photo.
//   Facts: shops came from Yeomcheon-gyo and Myeongdong after the crisis of the late 1990s, about 300 shoe firms in Seongsu in 2018,
//   Seongsu became the shoe theme station in 2013 (mediahub.seoul.go.kr/archives/1194155). Inside the station and by its exit there
//   are shoe displays and a red shoe sculpture (mediahub.seoul.go.kr/archives/1195073); the one here is an own design.
//   Estimates (추정): that the forecourt is used like this, every stall, size, colour, name, person and price, the pillar paint and
//   the mural. The brick village (붉은벽돌마을) is 1 km west, outside this site: only the brick counter of the roaster hints at it.
//   Drawing: `still` and `lit` (seongsu-shoes-shapes.js), plus one small hammer near the workshop. Ground from the collider.
import { build, pictures, hammer, roll, onePair, wx, wz, YAW, BIG, BENCHES } from './seongsu-shoes-shapes.js';
import { play } from './seongsu-shoes-play.js';
import { loadPerson, releaseCitizen, keepDoing } from '../npc/citizen-double.js';
import { speak, bubble } from '../street/encounters.js';

const { sin, cos, atan2, hypot, min, max, abs, PI, round } = Math, END = Symbol('end'), KEY = 'seoulworld-rpg.seongsu-shoes.v1';
const OPEN = 9, SHUT = 22, SHOW = 115, FULL = 45000;
// middle of the wall piers under the station, from the drawn viaduct (metro-exterior.js): x, z
const PIERS = [[6851.03, 2418.84], [6875.01, 2427.8], [6898.81, 2436.68], [6922.6, 2445.56], [6946.44, 2454.33]], PA = -.379;
const LEATHER = [['밤색 소가죽', '#5b2c1b'], ['검은 송아지가죽', '#1c1a1a'], ['꿀색 통가죽', '#a8683a']];
const STYLES = { m: [['끈 달린 단화', 'm-suit-feet', 'derby'], ['발목 부츠', 'm-worker-feet', 'boot']], f: [['굽 낮은 단화', 'f-formal-feet', 'loafer'], ['굽 있는 구두', 'f-suit-feet', 'pump'], ['발목 부츠', 'f-worker-feet', 'boot']] };

export async function create(K) {
  const { THREE, g } = K, T = K.tr, F = (s, o) => K.fill(T(s), o), P = () => g.st.pos, H = (s, t) => K.ground(wx(s, t), wz(s, t), 18.8);
  const pillars = []; for (const [i, [x, z]] of PIERS.entries()) for (const e of [-1, 1]) pillars.push([x + e * sin(PA) * .575, z + e * cos(PA) * .575, K.ground(x + e * sin(PA) * 1.2, z + e * cos(PA) * 1.2, 18.8) + .3, e > 0 ? PA : PA + PI, 2.0]);
  const wallYaw = atan2(7, -18.3), wall = [6917.15 + sin(wallYaw) * .1, 2521.3 + cos(wallYaw) * .1, 18.95, wallYaw, 18.2];
  const B = build(THREE, H, pillars, wall), Y = B.y, tex = pictures(THREE, B.colours, K.low, B.glow);
  const still = B.S.mesh(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .72 }), 'place-seongsu-shoes-levels');
  const litMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .8, map: tex[0], emissiveMap: tex[1], emissive: '#ffffff', emissiveIntensity: .3 });
  const lit = B.L.mesh(litMat, 'place-seongsu-shoes-lit'); lit.castShadow = false;
  const small = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .6 }), tool = new THREE.Mesh(hammer(THREE), small); tool.rotation.order = 'YXZ';
  for (const m of [still, lit, tool]) { m.userData.place = K.site.id; m.matrixAutoUpdate = m === tool; K.add(m); } tool.castShadow = false;
  const visits = []; let mask = 0; K.solid(B.solids);

  // ---- people who stay in place: the street draws them
  const at = (s, t) => ({ x: wx(s, t), z: wz(s, t) }), guest = (i, s, t, y, yaw, sex, age, o) => ({ id: 'shoes-' + i, uid: 'shoes-' + i, ...at(s, t), y, yaw, sex, age, mode: 'stand', p: i / 9, ...o });
  const [b0, b1] = BENCHES, folk = [
    guest(0, 17.9, 8.35, Y.hide, YAW.out, '여자', 52, { task: 'till', duty: true, taskY: .86 }),
    guest(1, 5.7, 8.4, Y.roast, YAW.out, '남자', 31, { task: 'serve', duty: true }),
    guest(2, 39.08, 10.42, Y.shine, YAW.in, '남자', 61, { mode: 'sit', seatHeight: .34, duty: true }),
    guest(3, 39.08, 8.78, Y.shine + .36, YAW.out, '남자', 46, { mode: 'sit', seatHeight: .45 }),
    guest(4, 31.4, 13.1, H(31.4, 13.1), YAW.in + .1, '여자', 27, { an: -1 }), guest(5, 30.7, 13.3, H(30.7, 13.3), YAW.in - .2, '여자', 26, {}),
    guest(6, b1[0] + .1, b1[1] + .1, H(b1[0], b1[1]), YAW.out + .1, '남자', 34, { mode: 'sit', seatHeight: .44, an: -1 }),
  ];
  const open = () => { const h = K.hour(); return h >= OPEN && h < SHUT; };
  function visitors(on) { const c = K.coll(); if (!c) return; if (on && !c.outdoorVisitors) c.outdoorVisitors = folk; else if (!on && c.outdoorVisitors === folk) delete c.outdoorVisitors; }

  // ---- the craftsman and the old master
  const cast = [
    { n: { uuid: 'shoes-craftsman', age: 48, sex: 'm' }, s: 10.9, t: 8.36, y: Y.shop, yaw: YAW.out, home: [10.9, 8.36] },
    { n: { uuid: 'shoes-master', age: 71, sex: 'm' }, s: 22.75, t: 8.38, y: Y.old, yaw: YAW.out, home: [22.75, 8.38], gear: '#4a4038' },
  ];
  const craft = cast[0], master = cast[1], voice = (s, t, y) => ({ ...at(s, t), y, height: 1.65 }), seller = voice(17.9, 8.35, Y.hide), barista = voice(5.7, 8.4, Y.roast), shiner = voice(39.08, 10.42, Y.shine); shiner.height = 1.2; const voices = [craft, master, seller, barista, shiner];
  function enter(A) {
    Object.assign(A, at(A.s, A.t), { closed: false, failed: false, o: new THREE.Group(), pose: { gesture: 'none', yaw: 0 }, here: 1, path: null, face: null, arg: { point: [-.06, 1.12, .34], k: 1, hand: 'shaft', palm: [-1, -.1, 0], fingers: [0, 0, 1] } }); A.o.name = 'shoes-person'; A.o.userData.place = K.site.id;
    loadPerson(A, look => { const arch = 'm-casual2', profile = look.archAvatar(A.n, arch, {}); return { profile, opts: { id: A.n.uuid, age: A.n.age, gear: { chest: [['apron', A.gear || '#5a3a26']] } } }; }, g).then(() => { if (A.d && !A.closed) g.scene.add(A.o); else if (A.d) releaseCitizen(A); });
  }
  function exit(A) { A.here = 0; A.el?.remove(); A.el = null; keepDoing(A, null); releaseCitizen(A); }
  const act = (A, n, o) => A.d?.acts?.start(n, { side: 'R', ...o });
  function stepPerson(A, dt) {
    if (!A.d) return; let v = 0, yaw = A.yaw0 ?? A.yaw; const q = A.path?.[0];
    if (q) { const x = wx(q[0], q[1]) - A.x, z = wz(q[0], q[1]) - A.z, d = hypot(x, z); if (d < .06) { A.path.shift(); if (!A.path.length) A.path = null; } else { v = 1.05; const k = min(1, v * dt / d); A.x += x * k; A.z += z * k; yaw = atan2(x, z); } }
    else if (A.face) yaw = atan2(A.face.x - A.x, A.face.z - A.z);
    const cur = A.o.rotation.y, w = atan2(sin(yaw - cur), cos(yaw - cur)); A.o.rotation.y = cur + w * min(1, dt * 7);
    A.o.position.set(A.x, A.y, A.z); A.pose.yaw = A.o.rotation.y; A.d.step(dt, v, undefined, A.pose);
  }

  // ---- a scene: an async function, let go of when the player walks away
  let S = null, swing = 0, struck = 0, lift = 0, mine = null, rollMesh = null, coupon = 0;
  const until = (ok, s = 60) => new Promise((yes, no) => S ? S.wait.push({ ok, t: s, yes, no }) : no(END)), pause = s => until(() => false, s);
  async function run(name, place, f, far = 16) {
    if (S) return; const me = S = { name, place, far, wait: [], hold: null, off: [] };
    try { await f(me); } catch (e) { if (e !== END) console.warn('[seongsu-shoes]', e); } finally { if (S === me) S = null; for (const u of me.wait.splice(0)) u.no(END); me.hold?.stop(); for (const u of me.off.reverse()) u(); }
  }
  function cancel() { const me = S; if (!me) return; S = null; for (const u of me.wait.splice(0)) u.no(END); me.panel?.close(); document.querySelector('#god-vg.vs')?.remove(); }
  const alive = me => { if (S !== me || K.closed) throw END; };
  const ask = async (me, ...a) => { const i = await K.ask(...a); alive(me); return i; };
  const say = (A, t, s = 5) => speak(A, T(t), s), talk = async (A, t, s = 4.2) => { say(A, t, s); if (A.d) act(A, 'talk_hand'); await pause(s); };
  const stand = (me, s, t, y, yaw, o) => { me.hold?.stop(); return me.hold = K.hold({ ...at(s, t), y, yaw }, o); };
  const view = (yaw, pitch, dist) => { const st = g.st, old = st.camDist; st.camYaw = yaw; st.camPitch = pitch; st.camDist = dist; S?.off.push(() => { st.camDist = old; }); };
  const need = () => { if (open()) return true; K.toast('공방은 아침 9시부터 밤 10시까지예요'); return false; };
  const memo = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } }, note = o => { try { localStorage.setItem(KEY, JSON.stringify({ ...memo(), ...o })); } catch {} };
  coupon = memo().coupon | 0;

  /** the hammer in a hand: grip at x, y, z, looking along yaw, raised by up (radians) */
  const setTool = (x, y, z, yaw, up) => { tool.position.set(x, y, z); tool.rotation.set(-up, yaw, 0); };
  function hands(up) { // the player on the low stool
    const q = g.st.seat, yaw = YAW.out, fx = sin(yaw), fz = cos(yaw), x = wx(13.27, 8.70), z = wz(13.27, 8.70), y = Y.shop + .60 + up * .10; setTool(x, y, z, yaw, up); if (!q) return;
    if (!q.job) { q.job = { do: 'use_at', side: 'R', still: true, sit: .42, arg: { k: 1, hand: 'shaft', palm: [-1, -.1, 0], fingers: [0, 0, 1] }, at: { point: { x, y, z }, other: { x: x + fx * .16 + fz * .11, y: Y.shop + .54, z: z + fz * .16 - fx * .11 } } }; q.doing = q.job; } q.job.at.point.y = y;
  }
  const shoes = async (part, color) => { const p = g.avatar?.profile; if (!p || !g.avatar.apply) return false; const old = { feet: p.feet, color: p.colors?.shoes || null }; p.feet = part; p.colors = { ...p.colors }; if (color) p.colors.shoes = color; else delete p.colors.shoes; return await g.avatar.apply(p, true).catch(() => false) ? old : false; };

  async function pairMade(me) {
    const again = K.times('pair') > 0; craft.face = P(); act(craft, 'nod');
    if (again && !coupon) {
      if (await ask(me, '한땀 수제화 공방', '한 켤레 더 맞추시게요? 밑창은 또 직접 박으셔야 해요.', ['맞출게요 (45,000원)']) !== 0) return; if (!await K.pay(FULL)) return say(craft, '가죽 심부름을 해 주시면 한 켤레 값은 빼 드려요.', 6); coupon = 1; note({ coupon }); alive(me); // paid: kept as a promise until the pair is done
    } else if (again) { say(craft, '값은 이미 받은 걸로 쳤어요. 이리 오세요.', 4); await pause(2.5); }
    else { if (await ask(me, '한땀 수제화 공방', '마침 일손이 모자라요. 밑창 박는 걸 도와주시면 첫 켤레는 그냥 맞춰 드릴게요.', ['좋아요, 해 볼게요']) !== 0) return; }
    // the foot on paper
    const p = g.avatar?.profile, body = p?.body === 'f' ? 'f' : 'm', tall = p?.heightM || (body === 'f' ? 1.62 : 1.74), size = round(tall * (body === 'f' ? 147 : 151) / 5) * 5;
    stand(me, 10.9, 10.5, Y.shop + .03, YAW.in, {}); view(YAW.out + .75, .30, 3.4); craft.path = [[9.32, 8.36], [8.95, 9.4], [8.95, 11.15], [10.35, 11.05]]; craft.path.splice(0, 4, [12.4, 8.36], [12.4, 9.85], [11.62, 10.42]); say(craft, '여기 종이 위에 올라서 보세요.', 4);
    await until(() => !craft.path, 12); craft.face = P(); keepDoing(craft, 'pick_up', { arg: { point: [0, .06, .42], k: 1, two: true, wide: .06 } }); K.cue('note', .15); say(craft, '힘 빼시고요. 연필로 본을 뜰게요.', 3.5); await pause(3.6); keepDoing(craft, null);
    say(craft, size % 10 ? '한쪽 발이 조금 더 크시네요. 큰 쪽에 맞출게요.' : '발볼이 살짝 넓네요. 볼을 조금 늘릴게요.', 4); K.say('발 길이 {n} mm', { n: size }); await pause(3.2); me.hold.stop(); craft.path = [[12.4, 9.85], [12.4, 8.36], [...craft.home]]; craft.face = null;
    const list = STYLES[body], a = await ask(me, '모양 고르기', '어떤 구두로 할까요?', list.map(q => q[0]), '그만두기'); if (a < 0) return;
    const b = await ask(me, '가죽 고르기', '만져 보고 골라 보세요.', LEATHER.map(q => q[0]), '그만두기'); if (b < 0) return;
    const c = await ask(me, '밑창 고르기', '가죽창은 소리가 좋고, 고무창은 비 오는 날 편해요.', ['가죽창', '고무창'], '그만두기'); if (c < 0) return;
    // the stool: nails on the beat
    const geo = onePair(THREE, list[a][2]); mine = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .45, color: LEATHER[b][1] })); mine.userData.place = K.site.id; mine.rotation.order = 'YXZ'; mine.rotation.set(0, YAW.out, PI); const high = .1; mine.position.set(wx(13.3, 8.98), Y.shop + .47 + high, wz(13.3, 8.98)); mine.castShadow = false; K.add(mine); me.off.push(() => { if (mine) { K.drop(mine); mine = null; } });
    await until(() => !craft.path, 8); craft.face = at(13.3, 8.9); stand(me, 13.3, 8.33, Y.shop, YAW.out, { seat: .42, focusY: 1.0 }); view(YAW.out + .62, .16, 2.7); say(craft, '못을 물고, 박자에 맞춰서. 딱, 딱, 딱딱.', 5);
    me.sole = 1; const r = await play(K, { kind: 'nail', soft: c === 1, panel: q => { me.panel = q; }, strike: q => { struck = .16; K.cue('switch', q === 2 ? .55 : .3, P().x, P().z); if (!q) say(craft, '어이쿠, 휘었네. 괜찮아요.', 1.6); } }); me.panel = null; me.sole = 0; alive(me); if (r == null) return;
    const good = r >= .75; say(craft, good ? '처음 맞아요? 못자리가 고르네요.' : r > .4 ? '이만하면 십 년은 신어요.' : '몇 개는 제가 다시 박을게요. 그래도 잘했어요.', 5); act(craft, good ? 'thumb_up' : 'nod'); await pause(2.2);
    // on they go
    K.drop(mine); mine = null; const h = me.hold; if (g.st.seat) { g.st.seat.job = null; g.st.seat.doing = { do: 'tie_shoe', sit: .42, still: true }; } void h; const old = await shoes(list[a][1], LEATHER[b][1]); alive(me); await pause(3); me.hold.stop();
    if (old && !memo().old) note({ old }); if (again) { coupon = 0; note({ coupon }); } await K.reward('pair', 60, { fx: 'fun' }); alive(me);
    if (old) K.say('새 구두를 신었어요: {a}, {b}', { a: T(LEATHER[b][0]), b: T(list[a][0]) }); else K.toast('구두는 완성됐는데 지금은 갈아 신을 수 없어요');
    craft.face = P(); say(craft, '일주일은 집에서 길들이세요. 구두도 발을 외워야 해요.', 6); await pause(5);
  }
  async function shine(me) {
    const i = await ask(me, '구두 닦음', '앉으시든가, 솔 한번 잡아 보시든가.', ['내 구두 맡기기 (5,000원)', '직접 닦아 보기']); if (i < 0) return;
    if (!i) {
      if (!await K.pay(5000)) return; alive(me); stand(me, 40.52, 8.78, Y.shine + .36, YAW.out, { seat: .45, focusY: 1.0 }); view(YAW.out + .5, .12, 3.4); const w = ['날이 추우면 약이 잘 안 먹어요. 입김을 불어야지.', '구두는 앞코만 봐도 주인을 알아요.', '자, 거울이다. 얼굴 비치죠?'];
      for (const t of w) { K.cue('puddle', .06); say(shiner, t, 4.4); await pause(4.6); } me.hold.stop(); await K.reward('shined', 20, { fx: 'talk' }); return;
    }
    stand(me, 40.52, 10.42, Y.shine, YAW.in, { seat: .34, focusY: .9 }); view(YAW.out + 2.35, .22, 2.8); say(shiner, '융을 팽팽하게. 끝에서 탁, 소리가 나야 해요.', 5); me.cloth = 1; swing = 0;
    const r = await play(K, { kind: 'cloth', panel: q => { me.panel = q; }, move: k => { swing = k; }, strike: q => K.cue('switch', q === 2 ? .4 : .18, P().x, P().z) }); me.panel = null; me.cloth = 0; alive(me); if (r == null) return;
    me.hold.stop(); say(shiner, r >= .7 ? '손목이 살아 있네. 이건 품삯이에요.' : '광은 급하면 안 나요. 그래도 수고했어요.', 5); const now = Date.now(), paid = r >= .4 && now - (memo().shine || 0) > 6e5; if (paid) { note({ shine: now }); K.say('품삯 {n}원을 받았어요', { n: '3,000' }); } await K.reward('shine', 40, { won: paid ? 3000 : 0, fx: 'fun' }); await pause(3);
  }
  async function errand(me) {
    me.far = 60; say(seller, '그거 오십년 구두 어르신께 좀 갖다주세요!', 6); const top = at(.9, 13.4); await g.hands?.do?.('pick_up', { x: top.x, y: Y.pallet + .55, z: top.z }, { arg: { two: true, wide: .16 }, away: .75, reach: .5, hold: .15 }); alive(me);
    rollMesh = new THREE.Mesh(roll(THREE), small); rollMesh.userData.place = K.site.id; rollMesh.castShadow = false; K.add(rollMesh); g.hands?.carry?.('carry_thing', { arg: { two: true, wide: .16 } }); K.cue('note', .2); K.toast('가죽 두루마리를 어르신 공방으로 옮기세요');
    me.off.push(() => { g.hands?.carry?.(null); if (rollMesh) { K.drop(rollMesh); rollMesh = null; } }); const map = g.map, before = map?.dest || null, goal = { ...at(20.6, 10.6), label: T('오십년 구두') }; if (map) { map.dest = goal; me.off.push(() => { if (map.dest === goal) { if (before) map.dest = before; else map.clearDest?.(); } }); }
    me.give = 0; await until(() => me.give, 240); if (!me.give) return; g.hands?.carry?.(null); K.drop(rollMesh); rollMesh = null; K.cue('hit_person_2', .12); if (map?.dest === goal) map.clearDest?.(); me.far = 14;
    master.face = P(); act(master, 'take'); say(master, '아이고, 무거운 걸. 앉아요, 앉아.', 3.5); await pause(2.4); stand(me, 21.2, 9.0, Y.old, YAW.east + .25, { seat: .45, doing: 'hands_lap', focusY: 1.05 }); view(YAW.out + .25, .14, 3.6); master.face = at(21.2, 9);
    for (const t of ['열일곱에 명동 살롱화 집에서 시작했어요. 칠십몇 년이지.', '그땐 구두 한 켤레가 한 달 월급이었어요.', '외환위기 나고 다들 밀려서 여기 성수로 왔지. 땅값이 쌌거든.']) await talk(master, t, 4.4);
    const i = await ask(me, '어르신의 문제', '눌러 봐요. 하나는 잔주름이 잡히고, 하나는 자국 없이 펴져요. 진짜 소가죽은?', ['잔주름이 잡히는 쪽', '자국 없이 펴지는 쪽'], '모르겠어요'); act(master, i === 0 ? 'laugh' : 'shake_head');
    await talk(master, i === 0 ? '맞아요. 살아 있던 거니까 주름이 지지. 사람 손처럼.' : '반대예요. 살아 있던 건 주름이 져요. 사람 손처럼.', 4.6); await talk(master, '오십 년을 했는데, 아직도 새 발을 보면 설레요.', 4.2);
    me.hold.stop(); const now = Date.now(), paid = now - (memo().errand || 0) > 6e5; coupon = 1; note({ coupon, ...(paid && { errand: now }) }); act(master, 'give'); await K.reward('errand', 50, { won: paid ? 10000 : 0, fx: 'talk' }); if (paid) K.toast('심부름값 10,000원과 수제화 한 켤레 약속을 받았어요'); else K.toast('수제화 한 켤레 약속을 받았어요'); await pause(3);
  }
  async function coffee(me) {
    const i = await ask(me, '벽돌집 커피볶는곳', '방금 볶은 콩이에요. 향부터 맡아 보세요.', ['고소한 콩으로 (4,500원)', '새콤한 콩으로 (5,000원)']); if (i < 0 || !await K.pay(i ? 5000 : 4500)) return; alive(me);
    stand(me, 5.7, 10.15, Y.roast, YAW.in, { doing: 'counter' }); K.cue('kiosk_tap', .3); say(barista, i ? '귤이랑 꽃 향이 올라올 거예요.' : '땅콩이랑 흑설탕 같은 맛이에요.', 4); await pause(1.6); K.cue('puddle', .12); await pause(2.6); me.hold.stop();
    const c = at(5.5, 9.52), L = g.loose; if (L?.add && !L.held) { const o = L.add('cup', c.x, Y.roast + 1.0, c.z, { moved: true }); await L.pick(o); alive(me); } say(barista, '뜨거워요. 두 손으로 드세요.', 4); await K.reward('coffee', 20, { fx: 'eat', icon: '☕' }); await pause(2);
  }
  async function photo(me) {
    const q = BIG.turn, dz = -BIG.L * .27, x = BIG.s + sin(q) * dz, t = BIG.t + cos(q) * dz; stand(me, x, t, Y.big + 1.02, YAW.out + BIG.turn, { doing: 'v_sign' }); view(YAW.out + BIG.turn - .55, .06, 6.2); K.cue('note', .2); await pause(2.4); K.cue('shutter', .6);
    const f = document.createElement('div'); f.className = 'sx-fl'; document.body.append(f); setTimeout(() => f.remove(), 300); await K.reward('photo', 20, { fx: 'flash' }); K.toast('거인 구두를 신고 한 장 찍었어요. 움직이면 내려와요'); await until(() => !me.hold.on, 40); const o = at(BIG.s - 2.4, BIG.t + 2.6); g.st.pos.set(o.x, H(BIG.s - 2.4, BIG.t + 2.6), o.z);
  }
  const back = async () => { const o = memo().old; if (!o) return; if (await shoes(o.feet, o.color)) { note({ old: null }); K.toast('원래 신발로 갈아 신었어요'); } };

  const q = (s, t, r, icon, label, go, ok) => ({ ...at(s, t), r, icon, label, run: go, ok: () => !S && (!ok || ok()) }), body = () => g.avatar?.profile?.body === 'f' ? 'f' : 'm';
  const spots = [
    q(10.9, 10.7, 2.1, '👞', '수제화 맞추기', () => need() && run('pair', at(11.5, 9.6), pairMade, 10)),
    q(39.8, 11.2, 2.4, '✨', '구두 닦기', () => need() && run('shine', at(39.8, 10), shine, 8)),
    q(.9, 13.4, 1.9, '📦', '가죽 두루마리 나르기', () => need() && run('errand', at(11, 12), errand)),
    { ...q(21.2, 10.4, 2.6, '📦', '가죽 내려놓기', () => { if (S) S.give = 1; }), ok: () => S?.name === 'errand' && rollMesh && !S.give },
    q(5.7, 10.4, 1.8, '☕', '갓 볶은 커피 마시기', () => need() && run('coffee', at(5.7, 10), coffee, 8)),
    q(BIG.s - 1.2, BIG.t + 1.9, 2.4, '📷', '거인 구두 신어 보기', () => run('photo', at(BIG.s, BIG.t), photo, 9)),
    q(b0[0], b0[1], 1.6, '🪑', '구두 의자에 앉기', () => { K.hold({ ...at(b0[0], b0[1]), y: H(b0[0], b0[1] + .8), yaw: YAW.out }, { seat: .44, doing: 'cross_leg' }); }),
    q(9.75, 11, 1.1, '👟', '원래 신발로 갈아 신기', back, () => { const o = memo().old; return !!o && o.feet.startsWith(body()); }),
    q(16, 11.6, 1.3, '✋', '가죽 만져 보기', () => run('feel', at(16, 11), async () => { const p = at(16, 10.9); await g.hands?.do?.('use_at', { x: p.x, y: Y.hide + 1.0, z: p.z }, { hand: 'flat', palm: [0, -1, 0], hold: 1 }); say(seller, ['오일 먹인 소가죽이에요. 긁혀도 문지르면 돌아와요.', '그건 양가죽. 장갑처럼 부드럽죠?', '두루마리 하나면 구두 열 켤레 나와요.'][Math.random() * 3 | 0], 5); await pause(2); await K.reward('feel', 20); }, 8)),
  ];

  let slow = 0, beat = 0, near = false, hailed = 0;
  return {
    near(x, z, out) { if (!near || !K.onFoot() && !S) return; for (const p of spots) K.prompt(out, p); },
    tick(dt) {
      const p = P(), mid = hypot(p.x - wx(20, 10), p.z - wz(20, 10));
      if ((slow -= dt) <= 0) {
        slow = .5; const show = mid < SHOW; still.visible = lit.visible = show; near = mid < 60; const on = open(), d = max({ night: 1, sunset: .5 }[g.env?.tod] || 0, K.dark()); litMat.emissiveIntensity = on ? .28 + 2.2 * d : .03 + .22 * d; visitors(mid < 90 && on);
        for (const A of cast) { const w = on && hypot(p.x - wx(...A.home), p.z - wz(...A.home)) < (A.here ? 40 : 34); if (w && !A.here) { [A.s, A.t] = A.home; enter(A); } else if (!w && A.here && !(S && mid < 40)) exit(A); }
      }
      if (S) {
        const me = S, st = g.st; if (K.closed || st.mode !== 'walk' || st.home?.active || hypot(p.x - me.place.x, p.z - me.place.z) > me.far) { cancel(); if (me.name === 'errand') K.toast('가죽은 도로 가져다 놓을게요'); }
        else if (me.sole || me.cloth) if (!me.hold?.on) cancel(); // stood up in the middle
        if (S) for (let i = S.wait.length; i--;) { const u = S.wait[i]; if (u.ok()) { S.wait.splice(i, 1); u.yes(true); } else if ((u.t -= dt) <= 0) { S.wait.splice(i, 1); u.yes(false); } if (!S) break; }
        S?.panel?.step(dt);
      }
      for (const A of voices) if (A.el) bubble(A, dt);
      if (!near) { tool.visible = false; return; }
      if (rollMesh) { const y = g.st.yaw; rollMesh.position.set(p.x + sin(y) * .36, p.y + 1.02, p.z + cos(y) * .36); rollMesh.rotation.y = y; }
      // hammer: the player's on the stool, otherwise the craftsman's
      struck = max(0, struck - dt);
      if (S?.sole && S.hold?.on) { const up = struck > .1 ? 0 : struck > 0 ? .7 * (1 - struck / .1) : .7; lift += (up - lift) * min(1, dt * (struck > .1 ? 60 : 16)); hands(lift); tool.visible = true; }
      else if (craft.d) {
        const busy = !S && !craft.path; if (busy) { craft.face = null; beat += dt; const c = beat % 3.6, k = c < 2.2 ? (c % .55) / .55 : .8, up = k < .16 ? 0 : min(1, (k - .16) * 2.2) * (k > .85 ? (1 - k) / .15 : 1); if (c < 2.2 && k < .16 && !craft.hit && mid < 40) { craft.hit = 1; if (K.away(craft) < 14) K.cue('switch', .1, craft.x, craft.z); } else if (k > .3) craft.hit = 0; craft.arg.point[1] = 1.12 + up * .12; keepDoing(craft, 'use_at', { arg: craft.arg }); const y = craft.o.rotation.y; setTool(craft.x + cos(y) * -.06 + sin(y) * .36, craft.y + 1.10 + up * .12, craft.z + sin(y) * .06 + cos(y) * .36, y, up * .8); tool.visible = true; }
        else { if (craft.doing?.g?.name === 'use_at') keepDoing(craft, null); tool.position.set(wx(11.5, 9.1), Y.shop + .86, wz(11.5, 9.1)); tool.rotation.set(0, 1, 0); }
      } else { tool.position.set(wx(11.5, 9.1), Y.shop + .86, wz(11.5, 9.1)); tool.rotation.set(0, 1, 0); }
      if (S?.cloth && S.hold?.on) { const c = g.st.seat; if (c) { if (!c.job) { const w = at(40.6, 9.42); c.job = c.doing = { do: 'use_at', side: 'R', still: true, sit: .34, arg: { k: 1, hand: 'shaft', palm: [0, -1, 0] }, at: { point: { x: w.x, y: Y.shine + .66, z: w.z }, other: { x: w.x, y: Y.shine + .66, z: w.z } }, mid: w }; } const j = c.job, ux = cos(YAW.out), uz = -sin(YAW.out), o = swing * .11; j.at.point.x = j.mid.x + ux * (o - .14); j.at.point.z = j.mid.z + uz * (o - .14); j.at.other.x = j.mid.x + ux * (o + .14); j.at.other.z = j.mid.z + uz * (o + .14); } }
      for (const A of cast) if (A.here) stepPerson(A, dt);
      if (!S && master.here && master.d) { const d = K.away(master); if (d < 6) { master.face = p; if (!hailed) { hailed = 1; act(master, 'nod'); say(master, '구경은 공짜예요. 가죽 냄새 좋지요?', 5); } } else { master.face = null; if (d > 25) hailed = 0; } }
    },
    dispose() { cancel(); visitors(false); for (const A of cast) if (A.here) exit(A); for (const A of voices) { A.el?.remove(); A.el = null; } },
    // for tests
    spots, cast, folk, Y, get S() { return S; }, cancel, tri: [B.S.triangles, B.L.triangles, B.colours.length],
  };
}
